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

  // ../tmp/pf-build-phaser-shim-HSCTHk/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-HSCTHk/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/VaultScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/wordBank.ts
  var RULES = [
    {
      id: "double",
      index: 0,
      keyNum: "1",
      keyAlpha: "A",
      shortLabel: "DOUBLE FINAL",
      subLabel: "Stressed C-V-C",
      colorHex: "#10b981",
      colorInt: 1096065,
      accentHex: "#6ee7b7"
    },
    {
      id: "drop_e",
      index: 1,
      keyNum: "2",
      keyAlpha: "S",
      shortLabel: "DROP SILENT-E",
      subLabel: "Silent-e + Vowel",
      colorHex: "#38bdf8",
      colorInt: 3718648,
      accentHex: "#7dd3fc"
    },
    {
      id: "keep_e",
      index: 2,
      keyNum: "3",
      keyAlpha: "D",
      shortLabel: "KEEP-E / SOFT C-G",
      subLabel: "Cons. or C/G + A/O",
      colorHex: "#f59e0b",
      colorInt: 16096779,
      accentHex: "#fcd34d"
    },
    {
      id: "exception",
      index: 3,
      keyNum: "4",
      keyAlpha: "F",
      shortLabel: "SPECIAL / EXCEPT.",
      subLabel: "ie/ei \xB7 -ible/-ence",
      colorHex: "#e879f9",
      colorInt: 15235577,
      accentHex: "#f0abfc"
    }
  ];
  var WORD_BANK = [
    // === TIER 1: Core Doubling, Drop-e, Keep-e, & First Exceptions ===
    {
      id: "run_ing",
      prompt: "r\xB7u\xB7n + ing",
      phoneticTag: "1-SYL \xB7 C-V-C",
      welded: "running",
      rule: "double",
      explanation: "run + ing \u2192 running (1-syllable short vowel CVC doubles final n)",
      tier: 1
    },
    {
      id: "stop_ed",
      prompt: "st\xB7o\xB7p + ed",
      phoneticTag: "1-SYL \xB7 C-V-C",
      welded: "stopped",
      rule: "double",
      explanation: "stop + ed \u2192 stopped (short vowel + single consonant doubles p)",
      tier: 1
    },
    {
      id: "plan_ing",
      prompt: "pl\xB7a\xB7n + ing",
      phoneticTag: "1-SYL \xB7 C-V-C",
      welded: "planning",
      rule: "double",
      explanation: "plan + ing \u2192 planning (short vowel CVC doubles n before -ing)",
      tier: 1
    },
    {
      id: "swim_er",
      prompt: "sw\xB7i\xB7m + er",
      phoneticTag: "1-SYL \xB7 C-V-C",
      welded: "swimmer",
      rule: "double",
      explanation: "swim + er \u2192 swimmer (CVC doubles m before vowel suffix -er)",
      tier: 1
    },
    {
      id: "hope_ing",
      prompt: "h\u014Dpe + ing",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "hoping",
      rule: "drop_e",
      explanation: "hope + ing \u2192 hoping (drop silent-e before vowel suffix -ing)",
      tier: 1
    },
    {
      id: "make_er",
      prompt: "m\u0101ke + er",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "maker",
      rule: "drop_e",
      explanation: "make + er \u2192 maker (drop silent-e before vowel suffix -er)",
      tier: 1
    },
    {
      id: "write_ing",
      prompt: "wr\u012Bte + ing",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "writing",
      rule: "drop_e",
      explanation: "write + ing \u2192 writing (drop silent-e before -ing)",
      tier: 1
    },
    {
      id: "shine_ing",
      prompt: "sh\u012Bne + ing",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "shining",
      rule: "drop_e",
      explanation: "shine + ing \u2192 shining (drop silent-e before -ing)",
      tier: 1
    },
    {
      id: "hope_ful",
      prompt: "h\u014Dpe + ful",
      phoneticTag: "SILENT-E + CONS.",
      welded: "hopeful",
      rule: "keep_e",
      explanation: "hope + ful \u2192 hopeful (keep silent-e before consonant suffix -ful)",
      tier: 1
    },
    {
      id: "peace_ful",
      prompt: "p\u0113ace + ful",
      phoneticTag: "SILENT-E + CONS.",
      welded: "peaceful",
      rule: "keep_e",
      explanation: "peace + ful \u2192 peaceful (keep silent-e before consonant suffix -ful)",
      tier: 1
    },
    {
      id: "notice_able",
      prompt: "n\u014D\xB7tice + able",
      phoneticTag: "SOFT C + -ABLE",
      welded: "noticeable",
      rule: "keep_e",
      explanation: "notice + able \u2192 noticeable (keep e to keep the c soft before a)",
      tier: 1,
      isExceptionBadge: true,
      badgeId: "badge_noticeable",
      badgeTitle: "Noticeable Artisan",
      memoryHook: 'Keep the E after C or G before -able so C stays soft ("s")!'
    },
    {
      id: "weird_ie",
      prompt: "w _ _ r d",
      phoneticTag: "IE / EI \xB7 REBEL",
      welded: "weird",
      rule: "exception",
      explanation: 'weird \u2192 breaks "i before e" \u2014 it really IS weird!',
      tier: 1,
      isExceptionBadge: true,
      badgeId: "badge_weird",
      badgeTitle: "Weird Rule-Breaker",
      memoryHook: '"WE are WEIRD" \u2014 starts with W-E, breaking the i-before-e rule!'
    },
    // === TIER 2: Stress Patterns, Soft C/G, & -able/-ible ===
    {
      id: "refer_ed",
      prompt: "re\xB7F\xC9R + ed",
      phoneticTag: "END STRESS \xB7 CVC",
      welded: "referred",
      rule: "double",
      explanation: "re-F\xC9R + ed \u2192 referred (stress on final CVC syllable doubles r)",
      tier: 2
    },
    {
      id: "begin_er",
      prompt: "be\xB7G\xCDN + er",
      phoneticTag: "END STRESS \xB7 CVC",
      welded: "beginner",
      rule: "double",
      explanation: "be-G\xCDN + er \u2192 beginner (final stressed CVC doubles n)",
      tier: 2
    },
    {
      id: "prefer_ed",
      prompt: "pre\xB7F\xC9R + ed",
      phoneticTag: "END STRESS \xB7 CVC",
      welded: "preferred",
      rule: "double",
      explanation: "pre-F\xC9R + ed \u2192 preferred (final stressed syllable doubles r)",
      tier: 2
    },
    {
      id: "believe_able",
      prompt: "be\xB7l\u012Beve + able",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "believable",
      rule: "drop_e",
      explanation: "believe + able \u2192 believable (drop silent-e before -able)",
      tier: 2
    },
    {
      id: "create_ive",
      prompt: "cre\xB7\u0101te + ive",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "creative",
      rule: "drop_e",
      explanation: "create + ive \u2192 creative (drop silent-e before vowel suffix -ive)",
      tier: 2
    },
    {
      id: "desire_able",
      prompt: "de\xB7s\u012Bre + able",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "desirable",
      rule: "drop_e",
      explanation: "desire + able \u2192 desirable (drop silent-e before -able)",
      tier: 2
    },
    {
      id: "courage_ous",
      prompt: "cour\xB7age + ous",
      phoneticTag: "SOFT G + -OUS",
      welded: "courageous",
      rule: "keep_e",
      explanation: 'courage + ous \u2192 courageous (keep e so g stays soft "j" before o)',
      tier: 2,
      isExceptionBadge: true,
      badgeId: "badge_courageous",
      badgeTitle: "Courageous Keeper",
      memoryHook: "Keep the E after soft G before -ous: courage + ous = courageous!"
    },
    {
      id: "change_able",
      prompt: "ch\u0101nge + able",
      phoneticTag: "SOFT G + -ABLE",
      welded: "changeable",
      rule: "keep_e",
      explanation: "change + able \u2192 changeable (keep e to preserve soft g before a)",
      tier: 2,
      isExceptionBadge: true,
      badgeId: "badge_changeable",
      badgeTitle: "Changeable Master",
      memoryHook: 'Without the E, "changable" would sound hard \u2014 keep E for soft G!'
    },
    {
      id: "safe_ty",
      prompt: "s\u0101fe + ty",
      phoneticTag: "SILENT-E + CONS.",
      welded: "safety",
      rule: "keep_e",
      explanation: "safe + ty \u2192 safety (keep silent-e before consonant suffix -ty)",
      tier: 2
    },
    {
      id: "offer_ed",
      prompt: "\xD3F\xB7fer + ed",
      phoneticTag: "1ST STRESS \xB7 NO DBL",
      welded: "offered",
      rule: "exception",
      explanation: "\xD3F-fer + ed \u2192 offered (unstressed final syllable does NOT double)",
      tier: 2,
      isExceptionBadge: true,
      badgeId: "badge_unstressed",
      badgeTitle: "Unstressed Sage",
      memoryHook: "If the stress is on the FIRST syllable (\xD3F-fer), do NOT double the final consonant!"
    },
    {
      id: "seize_ei",
      prompt: "s _ _ z e",
      phoneticTag: "IE / EI \xB7 REBEL",
      welded: "seize",
      rule: "exception",
      explanation: 'seize \u2192 rare E-I exception to "i before e"',
      tier: 2,
      isExceptionBadge: true,
      badgeId: "badge_seize",
      badgeTitle: "Seize the Rule",
      memoryHook: "SEIZE grabs the E first \u2014 memorize alongside weird & leisure!"
    },
    {
      id: "access_ible",
      prompt: "access + able/ible",
      phoneticTag: "LATIN STEM \xB7 -IBLE",
      welded: "accessible",
      rule: "exception",
      explanation: "access + ible \u2192 accessible (Latin -cess stems take -ible)",
      tier: 2,
      isExceptionBadge: true,
      badgeId: "badge_accessible",
      badgeTitle: "Accessible Key",
      memoryHook: "Stems ending in -ss or -mit (access, permit) weld with -IBLE!"
    },
    // === TIER 3: Master Morphology (-ance/-ence, ie/ei, multi-syllable stress) ===
    {
      id: "occur_ence",
      prompt: "oc\xB7C\xDAR + ence",
      phoneticTag: "END STRESS \xB7 CVC",
      welded: "occurrence",
      rule: "double",
      explanation: "oc-C\xDAR + ence \u2192 occurrence (stressed final CVC doubles r)",
      tier: 3
    },
    {
      id: "commit_ed",
      prompt: "com\xB7M\xCDT + ed",
      phoneticTag: "END STRESS \xB7 CVC",
      welded: "committed",
      rule: "double",
      explanation: "com-M\xCDT + ed \u2192 committed (stressed final CVC doubles t)",
      tier: 3
    },
    {
      id: "regret_able",
      prompt: "re\xB7GR\xC9T + able",
      phoneticTag: "END STRESS \xB7 CVC",
      welded: "regrettable",
      rule: "double",
      explanation: "re-GR\xC9T + able \u2192 regrettable (stressed final CVC doubles t)",
      tier: 3
    },
    {
      id: "advise_or",
      prompt: "ad\xB7v\u012Bse + or",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "advisor",
      rule: "drop_e",
      explanation: "advise + or \u2192 advisor (drop silent-e before vowel suffix -or)",
      tier: 3
    },
    {
      id: "excuse_able",
      prompt: "ex\xB7c\u016Bse + able",
      phoneticTag: "SILENT-E + VOWEL",
      welded: "excusable",
      rule: "drop_e",
      explanation: "excuse + able \u2192 excusable (drop silent-e before -able)",
      tier: 3
    },
    {
      id: "manage_able",
      prompt: "man\xB7age + able",
      phoneticTag: "SOFT G + -ABLE",
      welded: "manageable",
      rule: "keep_e",
      explanation: "manage + able \u2192 manageable (keep e to keep g soft before -able)",
      tier: 3
    },
    {
      id: "outrage_ous",
      prompt: "out\xB7rage + ous",
      phoneticTag: "SOFT G + -OUS",
      welded: "outrageous",
      rule: "keep_e",
      explanation: "outrage + ous \u2192 outrageous (keep e to keep g soft before -ous)",
      tier: 3
    },
    {
      id: "receive_ei",
      prompt: "re\xB7c _ _ v e",
      phoneticTag: "AFTER C \xB7 EI",
      welded: "receive",
      rule: "exception",
      explanation: 'receive \u2192 "except after C" takes E-I',
      tier: 3,
      isExceptionBadge: true,
      badgeId: "badge_receive",
      badgeTitle: "Receive Specialist",
      memoryHook: "I before E, except after C \u2014 receive, ceiling, and perceive!"
    },
    {
      id: "exist_ence",
      prompt: "exist + ance/ence",
      phoneticTag: "SUFFIX \xB7 -ENCE",
      welded: "existence",
      rule: "exception",
      explanation: "exist + ence \u2192 existence (pairs with existent \u2192 -ence)",
      tier: 3,
      isExceptionBadge: true,
      badgeId: "badge_existence",
      badgeTitle: "Existence Warden",
      memoryHook: "If the adjective ends in -ENT (existent), the noun welds with -ENCE!"
    },
    {
      id: "foreign_ei",
      prompt: "for\xB7 _ _ g n",
      phoneticTag: "IE / EI \xB7 SCHWA",
      welded: "foreign",
      rule: "exception",
      explanation: 'foreign \u2192 unstressed E-I exception (not a long "ee" sound)',
      tier: 3,
      isExceptionBadge: true,
      badgeId: "badge_foreign",
      badgeTitle: "Foreign Scholar",
      memoryHook: 'When it does NOT say long "ee" (foreign, sovereign), it often spells E-I!'
    },
    {
      id: "benefit_ed",
      prompt: "B\xC9N\xB7e\xB7fit + ed",
      phoneticTag: "1ST STRESS \xB7 NO DBL",
      welded: "benefited",
      rule: "exception",
      explanation: "B\xC9N-e-fit + ed \u2192 benefited (unstressed final syllable does NOT double t)",
      tier: 3
    },
    {
      id: "depend_ence",
      prompt: "depend + ance/ence",
      phoneticTag: "SUFFIX \xB7 -ENCE",
      welded: "dependence",
      rule: "exception",
      explanation: "depend + ence \u2192 dependence (matches dependent \u2192 -ence)",
      tier: 3
    }
  ];
  var COLLECTOR_BADGES = WORD_BANK.filter((w) => w.isExceptionBadge && w.badgeId && w.badgeTitle && w.memoryHook).map((w) => ({
    badgeId: w.badgeId,
    badgeTitle: w.badgeTitle,
    word: w.welded,
    memoryHook: w.memoryHook
  }));
  function getVaultConfig(vaultNumber) {
    if (vaultNumber === 1) {
      return {
        vaultNumber: 1,
        name: "Apprentice Chamber",
        targetWelds: 8,
        timeLimitSec: 75,
        baseBeltSpeed: 0.135,
        spawnIntervalSec: 4.3,
        maxTier: 1,
        overdriveIntervalSec: 21
      };
    }
    if (vaultNumber === 2) {
      return {
        vaultNumber: 2,
        name: "Teller's Treasury",
        targetWelds: 10,
        timeLimitSec: 75,
        baseBeltSpeed: 0.16,
        spawnIntervalSec: 3.7,
        maxTier: 2,
        overdriveIntervalSec: 18
      };
    }
    if (vaultNumber === 3) {
      return {
        vaultNumber: 3,
        name: "Master Bullion Vault",
        targetWelds: 12,
        timeLimitSec: 80,
        baseBeltSpeed: 0.185,
        spawnIntervalSec: 3.25,
        maxTier: 3,
        overdriveIntervalSec: 15.5
      };
    }
    const extra = vaultNumber - 3;
    return {
      vaultNumber,
      name: `Sovereign Vault ${vaultNumber}`,
      targetWelds: 12 + Math.min(extra * 2, 10),
      timeLimitSec: 80,
      baseBeltSpeed: Math.min(0.26, 0.185 + extra * 0.014),
      spawnIntervalSec: Math.max(2.35, 3.25 - extra * 0.18),
      maxTier: 3,
      overdriveIntervalSec: Math.max(11.5, 15.5 - extra * 0.8)
    };
  }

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

  // src/systems/audioManager.ts
  var TRACKS = {
    bgm: "assets/audio/vault_bgm.mp3",
    tick: "assets/audio/conveyor_tick.wav",
    gate: "assets/audio/gate_switch.wav",
    success: "assets/audio/weld_success.wav",
    exception: "assets/audio/weld_exception.wav",
    error: "assets/audio/weld_error.wav",
    overdrive: "assets/audio/overdrive_siren.wav",
    chrono: "assets/audio/chrono_lever.wav",
    unlock: "assets/audio/vault_unlock.wav"
  };
  var VaultAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.72,
        muteStorageKey: "spelling_weld_vault_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async initAndUnlock() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.38, fadeMs: 450 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.38, fadeMs: 250 });
      }
      return muted;
    }
    playTick() {
      this.audio.playSfx("tick", { volume: 0.24, jitter: 0.08, minGapMs: 120 });
    }
    playGateSwitch() {
      this.audio.playSfx("gate", { volume: 0.65, jitter: 0.05 });
    }
    playWeldSuccess(streak = 1) {
      const rate = Math.min(1.22, 0.98 + (streak - 1) * 0.035);
      this.audio.playSfx("success", { volume: 0.75, rate });
    }
    playExceptionBadge() {
      this.audio.playSfx("exception", { volume: 0.88 });
    }
    playError() {
      this.audio.playSfx("error", { volume: 0.78 });
    }
    playOverdriveSiren() {
      this.audio.playSfx("overdrive", { volume: 0.68 });
    }
    playChronoLever() {
      this.audio.playSfx("chrono", { volume: 0.8 });
    }
    playVaultUnlock() {
      this.audio.playSfx("unlock", { volume: 0.9 });
    }
  };
  var vaultAudio = new VaultAudio();

  // src/systems/storageManager.ts
  var SAVE_KEY = "spelling_weld_vault_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestVault: 1,
    totalWeldsCertified: 0,
    collectedBadgeIds: []
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, collectedBadgeIds: [] };
    }
    const obj = raw;
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(obj.highScore) && (obj.highScore ?? 0) >= 0 ? Math.floor(obj.highScore) : 0,
      highestVault: Number.isFinite(obj.highestVault) && (obj.highestVault ?? 1) >= 1 ? Math.floor(obj.highestVault) : 1,
      totalWeldsCertified: Number.isFinite(obj.totalWeldsCertified) && (obj.totalWeldsCertified ?? 0) >= 0 ? Math.floor(obj.totalWeldsCertified) : 0,
      collectedBadgeIds: Array.isArray(obj.collectedBadgeIds) ? Array.from(new Set(obj.collectedBadgeIds.filter((x) => typeof x === "string"))) : []
    };
  }
  var VaultStorage = class {
    data = { ...DEFAULT_SAVE, collectedBadgeIds: [] };
    unsubAutoSave = null;
    async hydrate() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        this.data = sanitizeSave(loaded);
      } catch {
        this.data = { ...DEFAULT_SAVE, collectedBadgeIds: [] };
      }
      return this.data;
    }
    startAutoSave() {
      if (this.unsubAutoSave) return;
      this.unsubAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.data }), {
        intervalMs: 12e3
      });
    }
    stopAutoSave() {
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
    }
    async commit() {
      try {
        await saveState(SAVE_KEY, this.data);
      } catch {
      }
    }
    recordWeld(score, badgeId) {
      this.data.totalWeldsCertified += 1;
      if (score > this.data.highScore) {
        this.data.highScore = score;
      }
      let isNewBadge = false;
      if (badgeId && !this.data.collectedBadgeIds.includes(badgeId)) {
        this.data.collectedBadgeIds.push(badgeId);
        isNewBadge = true;
      }
      return isNewBadge;
    }
    recordVaultClear(nextVault, score) {
      if (nextVault > this.data.highestVault) {
        this.data.highestVault = nextVault;
      }
      if (score > this.data.highScore) {
        this.data.highScore = score;
      }
      void this.commit();
    }
  };
  var vaultStorage = new VaultStorage();

  // src/scenes/VaultScene.ts
  var VaultScene = class extends import_phaser.default.Scene {
    callbacks;
    // Game state
    screen = "title";
    paused = false;
    vaultConfig = getVaultConfig(1);
    score = 0;
    lives = 3;
    weldsDone = 0;
    totalAttempts = 0;
    correctAttempts = 0;
    streak = 0;
    timeLeft = 75;
    spawnTimer = 0;
    beltTickTimer = 0;
    // Overdrive Surge state
    overdriveCooldown = 18;
    overdriveWarningTimer = 0;
    overdriveActiveTimer = 0;
    // Chrono-Brake Slow-Mo state
    chronoCharge = 1;
    // 0..1
    chronoActiveTimer = 0;
    chronoDuration = 4.6;
    chronoRechargeRate = 1 / 12.5;
    // Word queue
    wordBag = [];
    activeTokens = [];
    demoTokens = [];
    // Display objects
    bgFloor;
    vignetteGfx;
    pipesGfx;
    conveyorTile;
    beltOverlayGfx;
    reticleGfx;
    sorterHub;
    vaultDoor;
    vaultGaugeGfx;
    doorTimerText;
    doorLockText;
    // Chrono lever console
    leverContainer;
    leverBgGfx;
    leverSprite;
    leverHitZone;
    leverTitleText;
    leverSubText;
    leverChargeGfx;
    // Rule gate buttons
    gates = [];
    // Top HUD
    hudBgGfx;
    hudVaultText;
    hudScoreText;
    hudStreakText;
    hudSealsGfx;
    muteBtnContainer;
    muteBtnBg;
    muteBtnText;
    ledgerBtnContainer;
    ledgerBtnBg;
    ledgerBtnText;
    // Feedback Toast Banner
    toastContainer;
    toastBg;
    toastTitle;
    toastBody;
    toastTimer = 0;
    toastBadgeIcon;
    // Layout geometry cache
    layoutGeo = {
      w: 1280,
      h: 720,
      topH: 56,
      beltStartX: 0,
      hubX: 600,
      beltY: 380,
      beltH: 130,
      gateX: 880,
      gateW: 240,
      doorX: 1150,
      doorY: 380,
      doorRadius: 72,
      leverX: 180,
      leverY: 590
    };
    // Hardware gamepad edge detection
    prevGamepadButtons = [];
    isCoarsePointer = false;
    constructor() {
      super({ key: "VaultScene" });
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      this.load.image("vault_floor", "assets/backgrounds/vault_floor.png");
      this.load.image("conveyor_tile", "assets/sprites/conveyor_tile.png");
      this.load.image("vault_door", "assets/sprites/vault_door.png");
      this.load.image("sorter_hub", "assets/sprites/sorter_hub.png");
      this.load.image("word_ingot", "assets/sprites/word_ingot.png");
      this.load.image("word_ingot_gold", "assets/sprites/word_ingot_gold.png");
      this.load.image("collector_badge", "assets/sprites/collector_badge.png");
      this.load.spritesheet("chrono_lever", "assets/sprites/chrono_lever_2x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.screen = "title";
      this.paused = false;
      this.activeTokens = [];
      this.demoTokens = [];
      this.gates = [];
      this.prevGamepadButtons = [];
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.ensureParticleTexture();
      this.bgFloor = this.add.image(0, 0, "vault_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.vignetteGfx = this.add.graphics().setDepth(1);
      this.pipesGfx = this.add.graphics().setDepth(2);
      this.conveyorTile = this.add.tileSprite(0, 0, 600, 128, "conveyor_tile").setOrigin(0, 0.5).setDepth(3);
      this.beltOverlayGfx = this.add.graphics().setDepth(4);
      this.reticleGfx = this.add.graphics().setDepth(5);
      this.sorterHub = this.add.image(0, 0, "sorter_hub").setOrigin(0.5, 0.5).setDepth(12);
      this.vaultGaugeGfx = this.add.graphics().setDepth(11);
      this.vaultDoor = this.add.image(0, 0, "vault_door").setOrigin(0.5, 0.5).setDepth(12);
      this.doorTimerText = this.add.text(0, 0, "01:15", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#f8e2a4"
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.doorLockText = this.add.text(0, 0, "0 / 8 WELDS", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#86efac"
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.createRuleGates();
      this.createChronoLever();
      this.createTopHud();
      this.createToastBanner();
      this.bindKeyboardInput();
      this.layout(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.spawnDemoTokens();
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.callbacks?.onSceneReady();
    }
    ensureParticleTexture() {
      if (this.textures.exists("spark_dot")) return;
      const tex = this.textures.createCanvas("spark_dot", 16, 16);
      if (!tex) return;
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
      grad.addColorStop(0, "rgba(255, 252, 225, 1)");
      grad.addColorStop(0.5, "rgba(251, 191, 36, 0.85)");
      grad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 16);
      tex.refresh();
    }
    createRuleGates() {
      for (const rule of RULES) {
        const container = this.add.container(0, 0).setDepth(15);
        const bg = this.add.graphics();
        const hitZone = this.add.rectangle(0, 0, 220, 64, 0, 1e-3).setInteractive({ useHandCursor: true });
        const keyBadge = this.add.text(0, 0, this.isCoarsePointer ? rule.keyNum : `${rule.keyNum}/${rule.keyAlpha}`, {
          fontFamily: "ChakraVault, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#08121c",
          backgroundColor: rule.colorHex,
          padding: { left: 6, right: 6, top: 3, bottom: 3 }
        }).setOrigin(0, 0.5);
        const titleText = this.add.text(0, 0, rule.shortLabel, {
          fontFamily: "ChakraVault, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#f8eed6"
        }).setOrigin(0, 0.5);
        const subText = this.add.text(0, 0, rule.subLabel, {
          fontFamily: "ChakraVault, sans-serif",
          fontSize: "12px",
          color: rule.accentHex
        }).setOrigin(0, 0.5);
        container.add([bg, hitZone, keyBadge, titleText, subText]);
        const gateObj = {
          rule,
          container,
          bg,
          hitZone,
          keyBadge,
          titleText,
          subText,
          flashAlpha: 0,
          flashColor: rule.colorInt,
          x: 0,
          y: 0,
          w: 220,
          h: 64
        };
        hitZone.on("pointerdown", () => {
          if (this.screen !== "playing" || this.paused) return;
          void vaultAudio.initAndUnlock();
          this.routeGate(rule.id);
        });
        hitZone.on("pointerover", () => {
          if (this.screen === "playing") {
            gateObj.flashAlpha = Math.max(gateObj.flashAlpha, 0.25);
            gateObj.flashColor = rule.colorInt;
          }
        });
        this.gates.push(gateObj);
      }
    }
    createChronoLever() {
      this.leverContainer = this.add.container(0, 0).setDepth(15);
      this.leverBgGfx = this.add.graphics();
      this.leverSprite = this.add.sprite(-62, 0, "chrono_lever", 0).setOrigin(0.5, 0.5);
      this.leverTitleText = this.add.text(-16, -15, "CHRONO-BRAKE", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#f8e2a4"
      }).setOrigin(0, 0.5);
      this.leverSubText = this.add.text(-16, 4, this.isCoarsePointer ? "TAP FOR SLOW-MO" : "[SPACE] \xB7 SLOW-MO", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "11px",
        color: "#7dd3fc"
      }).setOrigin(0, 0.5);
      this.leverChargeGfx = this.add.graphics();
      this.leverHitZone = this.add.rectangle(0, 0, 220, 74, 0, 1e-3).setInteractive({ useHandCursor: true });
      this.leverHitZone.on("pointerdown", () => {
        if (this.screen !== "playing" || this.paused) return;
        void vaultAudio.initAndUnlock();
        this.triggerChrono();
      });
      this.leverContainer.add([
        this.leverBgGfx,
        this.leverSprite,
        this.leverTitleText,
        this.leverSubText,
        this.leverChargeGfx,
        this.leverHitZone
      ]);
    }
    createTopHud() {
      this.hudBgGfx = this.add.graphics().setDepth(20);
      this.hudVaultText = this.add.text(0, 0, "VAULT 1 \xB7 APPRENTICE CHAMBER", {
        fontFamily: "SpectralVault, Georgia, serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#f8e2a4"
      }).setOrigin(0, 0.5).setDepth(21);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.hudStreakText = this.add.text(0, 0, "STREAK x1", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#6ee7b7"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.hudSealsGfx = this.add.graphics().setDepth(21);
      this.ledgerBtnContainer = this.add.container(0, 0).setDepth(22);
      this.ledgerBtnBg = this.add.graphics();
      this.ledgerBtnText = this.add.text(0, 0, `BADGES 0/${COLLECTOR_BADGES.length}`, {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f8e2a4"
      }).setOrigin(0.5, 0.5);
      const ledgerHit = this.add.rectangle(0, 0, 108, 36, 0, 1e-3).setInteractive({ useHandCursor: true });
      ledgerHit.on("pointerdown", () => {
        if (this.screen === "playing") {
          void vaultAudio.initAndUnlock();
          this.callbacks?.onOpenLedger();
        }
      });
      this.ledgerBtnContainer.add([this.ledgerBtnBg, this.ledgerBtnText, ledgerHit]);
      this.muteBtnContainer = this.add.container(0, 0).setDepth(22);
      this.muteBtnBg = this.add.graphics();
      this.muteBtnText = this.add.text(0, 0, "SFX ON", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#cbd5e1"
      }).setOrigin(0.5, 0.5);
      const muteHit = this.add.rectangle(0, 0, 74, 36, 0, 1e-3).setInteractive({ useHandCursor: true });
      muteHit.on("pointerdown", () => {
        const muted = vaultAudio.toggleMute();
        this.updateMuteLabel(muted);
      });
      this.muteBtnContainer.add([this.muteBtnBg, this.muteBtnText, muteHit]);
      this.updateMuteLabel(vaultAudio.isMuted());
    }
    updateMuteLabel(muted) {
      this.muteBtnText.setText(muted ? "MUTED" : "SFX ON");
      this.muteBtnText.setColor(muted ? "#fda4af" : "#6ee7b7");
    }
    createToastBanner() {
      this.toastContainer = this.add.container(0, 0).setDepth(18).setAlpha(0);
      this.toastBg = this.add.graphics();
      this.toastBadgeIcon = this.add.image(-190, 0, "collector_badge").setDisplaySize(38, 38).setVisible(false);
      this.toastTitle = this.add.text(0, -10, "", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#f8e2a4"
      }).setOrigin(0.5, 0.5);
      this.toastBody = this.add.text(0, 11, "", {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "13px",
        color: "#e2f1ec",
        align: "center"
      }).setOrigin(0.5, 0.5);
      this.toastContainer.add([this.toastBg, this.toastBadgeIcon, this.toastTitle, this.toastBody]);
    }
    bindKeyboardInput() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown", (ev) => {
        if (this.screen !== "playing" || this.paused) return;
        void vaultAudio.initAndUnlock();
        const key = ev.key.toLowerCase();
        if (key === "1" || key === "a") {
          this.routeGate("double");
        } else if (key === "2" || key === "s") {
          this.routeGate("drop_e");
        } else if (key === "3" || key === "d") {
          this.routeGate("keep_e");
        } else if (key === "4" || key === "f") {
          this.routeGate("exception");
        } else if (ev.code === "Space") {
          ev.preventDefault();
          this.triggerChrono();
        } else if (key === "m") {
          const muted = vaultAudio.toggleMute();
          this.updateMuteLabel(muted);
        }
      });
    }
    handleResize(gameSize) {
      this.layout(gameSize.width, gameSize.height);
    }
    layout(w, h) {
      const compact = h < 480 || w < 860;
      const topH = import_phaser.default.Math.Clamp(Math.round(h * 0.1), 44, 58);
      const playTop = topH + 8;
      const playBot = h - 10;
      const playH = Math.max(200, playBot - playTop);
      const hubX = Math.round(w * (compact ? 0.44 : 0.47));
      const beltY = Math.round(playTop + playH * 0.52);
      const beltH = import_phaser.default.Math.Clamp(Math.round(playH * 0.27), 86, 138);
      const gateW = import_phaser.default.Math.Clamp(Math.round(w * (compact ? 0.27 : 0.24)), 178, 274);
      const gateX = Math.round(hubX + (w - hubX) * 0.36);
      const doorX = Math.round(w - Math.max(70, w * 0.1));
      const doorY = beltY;
      const doorRadius = import_phaser.default.Math.Clamp(Math.round(Math.min(w * 0.08, playH * 0.23)), 46, 86);
      const leverX = Math.round(Math.max(122, hubX * 0.36));
      const leverY = Math.round(beltY + beltH * 0.5 + (playBot - (beltY + beltH * 0.5)) * 0.54);
      this.layoutGeo = {
        w,
        h,
        topH,
        beltStartX: 0,
        hubX,
        beltY,
        beltH,
        gateX,
        gateW,
        doorX,
        doorY,
        doorRadius,
        leverX,
        leverY
      };
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgFloor.setPosition(w / 2, h / 2).setScale(bgScale);
      this.vignetteGfx.clear();
      this.vignetteGfx.fillStyle(264978, 0.42);
      this.vignetteGfx.fillRect(0, 0, w, h);
      this.conveyorTile.setPosition(0, beltY);
      this.conveyorTile.setSize(hubX, beltH);
      const tileScaleY = beltH / 1024;
      this.conveyorTile.setTileScale(tileScaleY, tileScaleY);
      const hubSize = import_phaser.default.Math.Clamp(Math.round(beltH * 1.18), 96, 152);
      this.sorterHub.setPosition(hubX, beltY).setDisplaySize(hubSize, hubSize);
      this.vaultDoor.setPosition(doorX, doorY).setDisplaySize(doorRadius * 2, doorRadius * 2);
      const plaqueY = doorY + doorRadius + (compact ? 32 : 40);
      this.doorTimerText.setPosition(doorX, plaqueY - (compact ? 9 : 11));
      this.doorTimerText.setFontSize(compact ? "16px" : "21px");
      this.doorLockText.setPosition(doorX, plaqueY + (compact ? 10 : 12));
      this.doorLockText.setFontSize(compact ? "11px" : "12px");
      const gateTop = playTop + (compact ? 14 : 38);
      const gateBot = playBot - (compact ? 8 : 18);
      const totalGateSpan = gateBot - gateTop;
      const gap = compact ? 8 : 12;
      const gateH = import_phaser.default.Math.Clamp(Math.floor((totalGateSpan - gap * 3) / 4), 46, 86);
      const actualSpan = gateH * 4 + gap * 3;
      const startY = gateTop + (totalGateSpan - actualSpan) / 2 + gateH / 2;
      for (let i = 0; i < this.gates.length; i++) {
        const g = this.gates[i];
        g.x = gateX;
        g.y = Math.round(startY + i * (gateH + gap));
        g.w = gateW;
        g.h = gateH;
        g.container.setPosition(g.x, g.y);
        g.hitZone.setSize(g.w, g.h);
        const padX = compact ? 10 : 14;
        g.keyBadge.setFontSize(compact ? "11px" : "13px");
        g.keyBadge.setPosition(-g.w / 2 + padX, 0);
        const textX = -g.w / 2 + padX + (compact ? 36 : 46);
        g.titleText.setFontSize(compact ? "13px" : "15px");
        g.titleText.setPosition(textX, -Math.round(g.h * 0.16));
        g.subText.setFontSize(compact ? "10px" : "12px");
        g.subText.setPosition(textX, Math.round(g.h * 0.18));
        this.redrawGate(g);
      }
      this.drawChutePipes();
      const leverW = compact ? 204 : 236;
      const leverH = compact ? 58 : 72;
      this.leverContainer.setPosition(leverX, Math.min(leverY, playBot - leverH / 2 - 4));
      this.leverHitZone.setSize(leverW, leverH);
      this.leverSprite.setPosition(-leverW / 2 + (compact ? 32 : 38), 0);
      this.leverSprite.setDisplaySize(leverH * 1.48, leverH * 1.48);
      this.leverTitleText.setPosition(-leverW / 2 + (compact ? 64 : 76), -Math.round(leverH * 0.22));
      this.leverTitleText.setFontSize(compact ? "12px" : "14px");
      this.leverSubText.setPosition(-leverW / 2 + (compact ? 64 : 76), 0);
      this.leverSubText.setFontSize(compact ? "10px" : "11px");
      this.redrawChronoConsole(leverW, leverH);
      this.layoutTopHud(w, topH, compact);
      const toastY = Math.round(playTop + Math.max(30, (beltY - beltH / 2 - playTop) * 0.48));
      this.toastContainer.setPosition(Math.round(hubX * 0.56), toastY);
      for (const tok of [...this.activeTokens, ...this.demoTokens]) {
        this.positionToken(tok);
      }
      this.drawVaultDoorGauge();
      this.drawInspectionReticle();
    }
    layoutTopHud(w, topH, compact) {
      this.hudBgGfx.clear();
      this.hudBgGfx.fillStyle(464160, 0.92);
      this.hudBgGfx.fillRect(0, 0, w, topH);
      this.hudBgGfx.lineStyle(2, 13936719, 0.9);
      this.hudBgGfx.lineBetween(0, topH, w, topH);
      const leftSafe = this.isCoarsePointer ? 54 : 18;
      this.hudVaultText.setPosition(leftSafe, topH / 2);
      this.hudVaultText.setFontSize(compact ? "14px" : "18px");
      this.hudScoreText.setPosition(Math.round(w * 0.47), topH / 2 - 7);
      this.hudScoreText.setFontSize(compact ? "15px" : "18px");
      this.hudStreakText.setPosition(Math.round(w * 0.47), topH / 2 + 12);
      this.hudStreakText.setFontSize(compact ? "10px" : "12px");
      const muteX = w - 48;
      const ledgerX = muteX - 96;
      this.muteBtnContainer.setPosition(muteX, topH / 2);
      this.ledgerBtnContainer.setPosition(ledgerX, topH / 2);
      this.muteBtnBg.clear();
      this.muteBtnBg.fillStyle(1059128, 1);
      this.muteBtnBg.fillRoundedRect(-36, -15, 72, 30, 6);
      this.muteBtnBg.lineStyle(1.5, 9349535, 0.8);
      this.muteBtnBg.strokeRoundedRect(-36, -15, 72, 30, 6);
      this.ledgerBtnBg.clear();
      this.ledgerBtnBg.fillStyle(1192760, 1);
      this.ledgerBtnBg.fillRoundedRect(-54, -15, 108, 30, 6);
      this.ledgerBtnBg.lineStyle(1.5, 13936719, 0.85);
      this.ledgerBtnBg.strokeRoundedRect(-54, -15, 108, 30, 6);
      this.redrawIntegritySeals();
    }
    redrawIntegritySeals() {
      const { w, topH } = this.layoutGeo;
      this.hudSealsGfx.clear();
      const startX = w - 260;
      const cy = topH / 2;
      for (let i = 0; i < 3; i++) {
        const cx = startX + i * 24;
        const intact = i < this.lives;
        this.hudSealsGfx.fillStyle(intact ? 13936719 : 2372672, 1);
        this.hudSealsGfx.fillCircle(cx, cy, 8);
        this.hudSealsGfx.fillStyle(intact ? 1096065 : 1121316, 1);
        this.hudSealsGfx.fillCircle(cx, cy, 4.5);
        this.hudSealsGfx.lineStyle(1.5, intact ? 16707722 : 4674921, 0.9);
        this.hudSealsGfx.strokeCircle(cx, cy, 8);
      }
    }
    drawChutePipes() {
      const { hubX, beltY, doorX, doorY } = this.layoutGeo;
      this.pipesGfx.clear();
      for (const g of this.gates) {
        const targetX = g.x - g.w / 2;
        const targetY = g.y;
        this.pipesGfx.lineStyle(14, 2570564, 0.92);
        this.pipesGfx.lineBetween(hubX, beltY, targetX, targetY);
        this.pipesGfx.lineStyle(9, 8150310, 0.78);
        this.pipesGfx.lineBetween(hubX, beltY, targetX, targetY);
        this.pipesGfx.lineStyle(2, g.rule.colorInt, 0.5);
        this.pipesGfx.lineBetween(hubX, beltY, targetX, targetY);
        const rightX = g.x + g.w / 2;
        this.pipesGfx.lineStyle(8, 2044219, 0.85);
        this.pipesGfx.lineBetween(rightX, targetY, doorX, doorY);
        this.pipesGfx.lineStyle(2, 13936719, 0.35);
        this.pipesGfx.lineBetween(rightX, targetY, doorX, doorY);
      }
    }
    redrawGate(g) {
      g.bg.clear();
      const hw = g.w / 2;
      const hh = g.h / 2;
      g.bg.fillStyle(729132, 0.95);
      g.bg.fillRoundedRect(-hw, -hh, g.w, g.h, 9);
      g.bg.fillStyle(g.rule.colorInt, 0.85);
      g.bg.fillRoundedRect(-hw, -hh, 6, g.h, { tl: 9, bl: 9, tr: 0, br: 0 });
      if (g.flashAlpha > 0.01) {
        g.bg.fillStyle(g.flashColor, g.flashAlpha);
        g.bg.fillRoundedRect(-hw, -hh, g.w, g.h, 9);
      }
      g.bg.lineStyle(2.2, g.flashAlpha > 0.2 ? g.flashColor : 13936719, 0.92);
      g.bg.strokeRoundedRect(-hw, -hh, g.w, g.h, 9);
    }
    redrawChronoConsole(leverW = 220, leverH = 68) {
      const hw = leverW / 2;
      const hh = leverH / 2;
      const ready = this.chronoCharge >= 0.999 && this.chronoActiveTimer <= 0;
      const active = this.chronoActiveTimer > 0;
      this.leverBgGfx.clear();
      this.leverBgGfx.fillStyle(active ? 1192522 : 728875, 0.94);
      this.leverBgGfx.fillRoundedRect(-hw, -hh, leverW, leverH, 10);
      this.leverBgGfx.lineStyle(2, active ? 3718648 : ready ? 1096065 : 10189112, 0.92);
      this.leverBgGfx.strokeRoundedRect(-hw, -hh, leverW, leverH, 10);
      this.leverSprite.setFrame(active ? 1 : 0);
      this.leverChargeGfx.clear();
      const barX = -hw + (leverW < 215 ? 64 : 76);
      const barY = Math.round(hh * 0.42);
      const barW = leverW - (barX + hw) - 14;
      const barH = 8;
      this.leverChargeGfx.fillStyle(397593, 1);
      this.leverChargeGfx.fillRoundedRect(barX, barY, barW, barH, 4);
      const fillRatio = active ? import_phaser.default.Math.Clamp(this.chronoActiveTimer / this.chronoDuration, 0, 1) : import_phaser.default.Math.Clamp(this.chronoCharge, 0, 1);
      const fillColor = active ? 3718648 : ready ? 1096065 : 13936719;
      if (fillRatio > 0.01) {
        this.leverChargeGfx.fillStyle(fillColor, 1);
        this.leverChargeGfx.fillRoundedRect(barX, barY, Math.max(4, barW * fillRatio), barH, 4);
      }
      if (active) {
        this.leverSubText.setText("SLOW-MO ENGAGED!");
        this.leverSubText.setColor("#7dd3fc");
      } else if (ready) {
        this.leverSubText.setText(this.isCoarsePointer ? "READY \xB7 TAP LEVER" : "READY \xB7 [SPACE]");
        this.leverSubText.setColor("#6ee7b7");
      } else {
        this.leverSubText.setText(`CHARGING ${Math.floor(this.chronoCharge * 100)}%`);
        this.leverSubText.setColor("#d4a84f");
      }
    }
    drawInspectionReticle() {
      const { hubX, beltY, beltH } = this.layoutGeo;
      this.reticleGfx.clear();
      const zoneW = Math.min(220, hubX * 0.4);
      const zoneH = beltH + 10;
      const zoneX = hubX - zoneW - 26;
      const zoneY = beltY - zoneH / 2;
      const color = this.overdriveActiveTimer > 0 ? 16007006 : this.chronoActiveTimer > 0 ? 3718648 : 16096779;
      this.reticleGfx.lineStyle(2.5, color, 0.72);
      const c = 16;
      this.reticleGfx.lineBetween(zoneX, zoneY, zoneX + c, zoneY);
      this.reticleGfx.lineBetween(zoneX, zoneY, zoneX, zoneY + c);
      this.reticleGfx.lineBetween(zoneX + zoneW, zoneY, zoneX + zoneW - c, zoneY);
      this.reticleGfx.lineBetween(zoneX + zoneW, zoneY, zoneX + zoneW, zoneY + c);
      this.reticleGfx.lineBetween(zoneX, zoneY + zoneH, zoneX + c, zoneY + zoneH);
      this.reticleGfx.lineBetween(zoneX, zoneY + zoneH, zoneX, zoneY + zoneH - c);
      this.reticleGfx.lineBetween(zoneX + zoneW, zoneY + zoneH, zoneX + zoneW - c, zoneY + zoneH);
      this.reticleGfx.lineBetween(zoneX + zoneW, zoneY + zoneH, zoneX + zoneW, zoneY + zoneH - c);
    }
    drawVaultDoorGauge() {
      const { doorX, doorY, doorRadius } = this.layoutGeo;
      this.vaultGaugeGfx.clear();
      const ringR = doorRadius + 10;
      this.vaultGaugeGfx.lineStyle(8, 596260, 0.92);
      this.vaultGaugeGfx.strokeCircle(doorX, doorY, ringR);
      const timeRatio = import_phaser.default.Math.Clamp(this.timeLeft / this.vaultConfig.timeLimitSec, 0, 1);
      const timerColor = timeRatio > 0.35 ? 1096065 : timeRatio > 0.18 ? 16096779 : 16007006;
      if (timeRatio > 5e-3) {
        this.vaultGaugeGfx.lineStyle(6, timerColor, 0.95);
        this.vaultGaugeGfx.beginPath();
        this.vaultGaugeGfx.arc(
          doorX,
          doorY,
          ringR,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * timeRatio,
          false
        );
        this.vaultGaugeGfx.strokePath();
      }
      const totalPips = this.vaultConfig.targetWelds;
      const pipR = ringR + 10;
      for (let i = 0; i < totalPips; i++) {
        const ang = -Math.PI / 2 + i / totalPips * Math.PI * 2;
        const px = doorX + Math.cos(ang) * pipR;
        const py = doorY + Math.sin(ang) * pipR;
        const unlocked = i < this.weldsDone;
        this.vaultGaugeGfx.fillStyle(unlocked ? 16498468 : 1978944, 1);
        this.vaultGaugeGfx.fillCircle(px, py, unlocked ? 4.2 : 3);
        if (unlocked) {
          this.vaultGaugeGfx.lineStyle(1.2, 16710083, 0.95);
          this.vaultGaugeGfx.strokeCircle(px, py, 4.2);
        }
      }
      const compact = this.layoutGeo.h < 480 || this.layoutGeo.w < 860;
      const plaqueW = Math.max(110, doorRadius * 1.72);
      const plaqueH = compact ? 46 : 54;
      const plaqueY = doorY + doorRadius + (compact ? 32 : 40);
      this.vaultGaugeGfx.fillStyle(596775, 0.95);
      this.vaultGaugeGfx.fillRoundedRect(doorX - plaqueW / 2, plaqueY - plaqueH / 2, plaqueW, plaqueH, 8);
      this.vaultGaugeGfx.lineStyle(1.8, 13936719, 0.85);
      this.vaultGaugeGfx.strokeRoundedRect(doorX - plaqueW / 2, plaqueY - plaqueH / 2, plaqueW, plaqueH, 8);
      const secs = Math.max(0, Math.ceil(this.timeLeft));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.doorTimerText.setText(`${mm}:${ss}`);
      this.doorTimerText.setColor(timeRatio <= 0.18 ? "#fda4af" : "#f8e2a4");
      this.doorLockText.setText(`${this.weldsDone} / ${this.vaultConfig.targetWelds} WELDS`);
    }
    drawBeltStatusOverlay() {
      const { hubX, beltY, beltH } = this.layoutGeo;
      this.beltOverlayGfx.clear();
      if (this.overdriveActiveTimer > 0 || this.overdriveWarningTimer > 0) {
        const pulse = 0.4 + 0.4 * Math.sin(this.time.now * 0.02);
        const color = this.overdriveActiveTimer > 0 ? 16007006 : 16096779;
        this.beltOverlayGfx.lineStyle(4, color, pulse);
        this.beltOverlayGfx.lineBetween(0, beltY - beltH / 2 + 2, hubX - 18, beltY - beltH / 2 + 2);
        this.beltOverlayGfx.lineBetween(0, beltY + beltH / 2 - 2, hubX - 18, beltY + beltH / 2 - 2);
      } else if (this.chronoActiveTimer > 0) {
        this.beltOverlayGfx.fillStyle(3718648, 0.12);
        this.beltOverlayGfx.fillRect(0, beltY - beltH / 2, hubX - 16, beltH);
        this.beltOverlayGfx.lineStyle(3, 3718648, 0.78);
        this.beltOverlayGfx.lineBetween(0, beltY - beltH / 2 + 2, hubX - 18, beltY - beltH / 2 + 2);
        this.beltOverlayGfx.lineBetween(0, beltY + beltH / 2 - 2, hubX - 18, beltY + beltH / 2 - 2);
      }
    }
    // === PUBLIC LIFECYCLE / CONTROL API ===
    startVault(vaultNumber = 1, keepScore = false) {
      void vaultAudio.initAndUnlock();
      this.clearTokens(this.demoTokens);
      this.clearTokens(this.activeTokens);
      this.vaultConfig = getVaultConfig(vaultNumber);
      this.screen = "playing";
      this.paused = false;
      if (!keepScore) {
        this.score = 0;
      }
      this.lives = 3;
      this.weldsDone = 0;
      this.totalAttempts = 0;
      this.correctAttempts = 0;
      this.streak = 0;
      this.timeLeft = this.vaultConfig.timeLimitSec;
      this.spawnTimer = 0.25;
      this.overdriveCooldown = this.vaultConfig.overdriveIntervalSec;
      this.overdriveWarningTimer = 0;
      this.overdriveActiveTimer = 0;
      this.chronoCharge = 1;
      this.chronoActiveTimer = 0;
      this.toastTimer = 0;
      this.toastContainer.setAlpha(0);
      this.refillWordBag();
      const firstWord = this.drawNextWord();
      this.activeTokens.push(this.createTokenDisplay(firstWord, 0.24));
      this.spawnTimer = this.vaultConfig.spawnIntervalSec * 0.72;
      this.updateHudTexts();
      this.redrawIntegritySeals();
      this.drawVaultDoorGauge();
      this.redrawChronoConsole();
      this.drawInspectionReticle();
    }
    setPaused(p) {
      this.paused = p;
    }
    triggerOverdrive() {
      if (this.screen !== "playing") return;
      this.overdriveWarningTimer = 1.45;
      this.overdriveActiveTimer = 0;
      vaultAudio.playOverdriveSiren();
      this.showToast("\u26A1 OVERDRIVE SURGE INCOMING! \u26A1", "Conveyor speed surge in 1.5s \u2014 brace the Chrono-Brake!", 16096779, false, 2.2);
    }
    triggerChrono() {
      if (this.screen !== "playing" || this.paused) return false;
      if (this.chronoActiveTimer > 0 || this.chronoCharge < 0.999) return false;
      this.chronoCharge = 0;
      this.chronoActiveTimer = this.chronoDuration;
      vaultAudio.playChronoLever();
      this.showToast("CHRONO-BRAKE ENGAGED", "Belt slowed to 35% \u2014 inspect vowel-consonant & stress cues!", 3718648, false, 2.4);
      this.redrawChronoConsole();
      this.drawInspectionReticle();
      return true;
    }
    routeGate(ruleId) {
      if (this.screen !== "playing" || this.paused) return false;
      const gate = this.gates.find((g) => g.rule.id === ruleId);
      if (!gate) return false;
      gate.flashAlpha = 0.55;
      gate.flashColor = gate.rule.colorInt;
      vaultAudio.playGateSwitch();
      const target = this.getLeadingToken();
      if (!target) return false;
      target.routed = true;
      const idx = this.activeTokens.indexOf(target);
      if (idx >= 0) this.activeTokens.splice(idx, 1);
      this.totalAttempts += 1;
      const isCorrect = target.entry.rule === ruleId;
      this.tweens.add({
        targets: target.container,
        x: gate.x - gate.w * 0.15,
        y: gate.y,
        scaleX: 0.45,
        scaleY: 0.45,
        alpha: 0,
        duration: 210,
        ease: "Cubic.easeIn",
        onComplete: () => target.container.destroy()
      });
      this.tweens.add({
        targets: this.sorterHub,
        angle: this.sorterHub.angle + (isCorrect ? 45 : -25),
        duration: 200,
        ease: "Back.easeOut"
      });
      if (isCorrect) {
        this.handleCorrectWeld(target.entry, gate);
      } else {
        this.handleWrongWeld(target.entry, gate, false);
      }
      if (this.activeTokens.length === 0) {
        this.spawnTimer = Math.min(this.spawnTimer, 0.55);
      }
      return isCorrect;
    }
    handleCorrectWeld(entry, gate) {
      this.correctAttempts += 1;
      this.weldsDone += 1;
      this.streak += 1;
      const multiplier = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
      const basePts = entry.isExceptionBadge ? 250 : 100;
      const surgeBonus = this.overdriveActiveTimer > 0 ? 50 : 0;
      const gained = (basePts + surgeBonus) * multiplier;
      this.score += gained;
      if (this.chronoActiveTimer <= 0) {
        this.chronoCharge = Math.min(1, this.chronoCharge + 0.08);
      }
      const isNewBadge = vaultStorage.recordWeld(this.score, entry.badgeId);
      if (entry.isExceptionBadge) {
        vaultAudio.playExceptionBadge();
        const title = isNewBadge ? `\u2605 BADGE UNLOCKED: ${entry.badgeTitle}!` : `\u2605 ${entry.welded.toUpperCase()} (+${gained})`;
        this.showToast(title, entry.memoryHook || entry.explanation, 16498468, true, 3.6);
        void vaultStorage.commit();
      } else {
        vaultAudio.playWeldSuccess(this.streak);
        this.showToast(`\u2713 ${entry.welded.toUpperCase()}  (+${gained})`, entry.explanation, gate.rule.colorInt, false, 2.3);
      }
      this.emitSparks(gate.x - gate.w * 0.3, gate.y, entry.isExceptionBadge ? 16498468 : gate.rule.colorInt, 18);
      this.emitSparks(this.layoutGeo.doorX, this.layoutGeo.doorY, 16498468, 10);
      this.tweens.add({
        targets: this.vaultDoor,
        angle: this.vaultDoor.angle + 60,
        duration: 320,
        ease: "Back.easeOut"
      });
      if (navigator.vibrate) {
        navigator.vibrate(14);
      }
      this.updateHudTexts();
      this.drawVaultDoorGauge();
      if (this.weldsDone >= this.vaultConfig.targetWelds) {
        this.completeVault();
      }
    }
    handleWrongWeld(entry, gate, jammed) {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.timeLeft = Math.max(0, this.timeLeft - 3);
      vaultAudio.playError();
      if (gate) {
        gate.flashAlpha = 0.7;
        gate.flashColor = 16007006;
      }
      this.cameras.main.shake(150, 5e-3);
      const correctRule = RULES.find((r) => r.id === entry.rule);
      const prefix = jammed ? "GATE JAMMED!" : `WRONG CHUTE \xB7 USE [${correctRule.keyNum}] ${correctRule.shortLabel}`;
      this.showToast(prefix, entry.explanation, 16007006, false, 3.6);
      if (navigator.vibrate) {
        navigator.vibrate([25, 30, 25]);
      }
      this.updateHudTexts();
      this.redrawIntegritySeals();
      this.drawVaultDoorGauge();
      if (this.lives <= 0) {
        this.endGame("Vault integrity seals ruptured after 3 misrouted welds.");
      }
    }
    completeVault() {
      this.screen = "cleared";
      this.clearTokens(this.activeTokens);
      const timeBonus = Math.round(this.timeLeft * 15);
      this.score += timeBonus;
      vaultStorage.recordVaultClear(this.vaultConfig.vaultNumber + 1, this.score);
      vaultAudio.playVaultUnlock();
      this.emitSparks(this.layoutGeo.doorX, this.layoutGeo.doorY, 16498468, 34);
      this.tweens.add({
        targets: this.vaultDoor,
        angle: this.vaultDoor.angle + 240,
        duration: 750,
        ease: "Cubic.easeOut"
      });
      const acc = this.totalAttempts > 0 ? Math.round(this.correctAttempts / this.totalAttempts * 100) : 100;
      this.updateHudTexts();
      this.callbacks?.onVaultCleared(this.vaultConfig.vaultNumber, this.vaultConfig.name, this.score, acc);
    }
    endGame(reason) {
      this.screen = "gameover";
      this.clearTokens(this.activeTokens);
      if (this.score > vaultStorage.data.highScore) {
        vaultStorage.data.highScore = this.score;
      }
      void vaultStorage.commit();
      this.callbacks?.onGameOver(reason, this.score, vaultStorage.data.highScore, this.weldsDone);
    }
    showToast(title, body, accentColor, showBadge, duration = 2.5) {
      this.toastTitle.setText(title);
      this.toastBody.setText(body);
      this.toastBadgeIcon.setVisible(showBadge);
      const maxW = Math.min(this.layoutGeo.hubX * 0.96, 460);
      this.toastBody.setWordWrapWidth(maxW - (showBadge ? 74 : 32));
      const boxW = Math.max(280, Math.min(maxW, Math.max(this.toastTitle.width, this.toastBody.width) + (showBadge ? 78 : 38)));
      const boxH = Math.max(54, this.toastTitle.height + this.toastBody.height + 20);
      this.toastBg.clear();
      this.toastBg.fillStyle(464674, 0.94);
      this.toastBg.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 10);
      this.toastBg.lineStyle(2.2, accentColor, 0.95);
      this.toastBg.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 10);
      const textOffsetX = showBadge ? 20 : 0;
      this.toastBadgeIcon.setPosition(-boxW / 2 + 28, 0);
      this.toastTitle.setPosition(textOffsetX, -boxH * 0.2);
      this.toastBody.setPosition(textOffsetX, boxH * 0.18);
      this.toastTimer = duration;
      this.toastContainer.setAlpha(1);
    }
    emitSparks(x, y, tint, count) {
      const emitter = this.add.particles(x, y, "spark_dot", {
        speed: { min: 65, max: 230 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.85, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 260, max: 520 },
        tint,
        blendMode: "ADD",
        emitting: false
      });
      emitter.setDepth(25);
      emitter.explode(count);
      this.time.delayedCall(600, () => emitter.destroy());
    }
    updateHudTexts() {
      this.hudVaultText.setText(`VAULT ${this.vaultConfig.vaultNumber} \xB7 ${this.vaultConfig.name.toUpperCase()}`);
      this.hudScoreText.setText(`SCORE ${this.score.toLocaleString()}`);
      const mult = Math.min(4, 1 + Math.floor(Math.max(0, this.streak - 1) / 3));
      this.hudStreakText.setText(this.streak >= 2 ? `STREAK ${this.streak} \xB7 x${mult}` : "STREAK x1");
      this.hudStreakText.setColor(this.streak >= 3 ? "#fbbf24" : "#6ee7b7");
      this.ledgerBtnText.setText(`BADGES ${vaultStorage.data.collectedBadgeIds.length}/${COLLECTOR_BADGES.length}`);
    }
    // === TOKEN SPAWNING & WORD BAG ===
    refillWordBag() {
      const pool = WORD_BANK.filter((w) => w.tier <= this.vaultConfig.maxTier);
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      this.wordBag = shuffled;
    }
    drawNextWord() {
      if (this.wordBag.length === 0) {
        this.refillWordBag();
      }
      return this.wordBag.pop();
    }
    createTokenDisplay(entry, startProgress) {
      const isGold = Boolean(entry.isExceptionBadge);
      const container = this.add.container(0, 0).setDepth(10);
      const highlightRing = this.add.graphics();
      const bgSprite = this.add.image(0, 0, isGold ? "word_ingot_gold" : "word_ingot").setOrigin(0.5, 0.5);
      const promptText = this.add.text(0, -10, entry.prompt, {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: isGold ? "#fef9c3" : "#f8f2e4"
      }).setOrigin(0.5, 0.5);
      const tagBg = this.add.graphics();
      const tagText = this.add.text(0, 18, entry.phoneticTag, {
        fontFamily: "ChakraVault, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: isGold ? "#071b16" : "#f8e2a4"
      }).setOrigin(0.5, 0.5);
      const children = [highlightRing, bgSprite, promptText, tagBg, tagText];
      let starSprite;
      if (isGold) {
        starSprite = this.add.image(0, 0, "collector_badge").setOrigin(0.5, 0.5);
        children.push(starSprite);
      }
      container.add(children);
      const token = {
        entry,
        progress: startProgress,
        container,
        bgSprite,
        promptText,
        tagBg,
        tagText,
        starSprite,
        highlightRing,
        routed: false
      };
      this.positionToken(token);
      return token;
    }
    positionToken(tok) {
      const { hubX, beltY, beltH } = this.layoutGeo;
      const ingotH = import_phaser.default.Math.Clamp(beltH * 0.86, 76, 114);
      const ingotW = ingotH * 1.92;
      const startX = -ingotW * 0.35;
      const endX = hubX - ingotW * 0.32;
      const x = import_phaser.default.Math.Linear(startX, endX, tok.progress);
      tok.container.setPosition(x, beltY);
      tok.bgSprite.setDisplaySize(ingotW, ingotH);
      const fontScale = ingotH / 104;
      tok.promptText.setFontSize(`${Math.max(13, Math.round(19 * fontScale))}px`);
      tok.promptText.setPosition(0, -Math.round(ingotH * 0.13));
      tok.tagText.setFontSize(`${Math.max(9, Math.round(10.5 * fontScale))}px`);
      tok.tagText.setPosition(0, Math.round(ingotH * 0.19));
      const pillW = tok.tagText.width + 14;
      const pillH = tok.tagText.height + 6;
      tok.tagBg.clear();
      tok.tagBg.fillStyle(tok.entry.isExceptionBadge ? 16498468 : 1060414, 0.92);
      tok.tagBg.fillRoundedRect(-pillW / 2, tok.tagText.y - pillH / 2, pillW, pillH, 5);
      tok.tagBg.lineStyle(1, tok.entry.isExceptionBadge ? 16707722 : 13936719, 0.75);
      tok.tagBg.strokeRoundedRect(-pillW / 2, tok.tagText.y - pillH / 2, pillW, pillH, 5);
      if (tok.starSprite) {
        const sz = Math.round(ingotH * 0.32);
        tok.starSprite.setDisplaySize(sz, sz);
        tok.starSprite.setPosition(ingotW * 0.37, -ingotH * 0.3);
      }
      tok.highlightRing.clear();
      if (this.screen === "playing" && this.getLeadingToken() === tok) {
        const glowColor = tok.entry.isExceptionBadge ? 16498468 : 3462041;
        tok.highlightRing.lineStyle(3, glowColor, 0.85);
        tok.highlightRing.strokeRoundedRect(-ingotW * 0.44, -ingotH * 0.48, ingotW * 0.88, ingotH * 0.96, 10);
      }
    }
    getLeadingToken() {
      let best = null;
      for (const tok of this.activeTokens) {
        if (tok.routed) continue;
        if (!best || tok.progress > best.progress) {
          best = tok;
        }
      }
      return best;
    }
    clearTokens(list) {
      for (const tok of list) {
        tok.container.destroy();
      }
      list.length = 0;
    }
    spawnDemoTokens() {
      this.clearTokens(this.demoTokens);
      const samples = [WORD_BANK[0], WORD_BANK[4], WORD_BANK[10]];
      samples.forEach((entry, idx) => {
        this.demoTokens.push(this.createTokenDisplay(entry, 0.12 + idx * 0.32));
      });
    }
    // === SIMULATION LOOP ===
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.pollHardwareGamepad();
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      if (this.paused) return;
      for (const g of this.gates) {
        if (g.flashAlpha > 0) {
          g.flashAlpha = Math.max(0, g.flashAlpha - dt * 2.4);
          this.redrawGate(g);
        }
      }
      if (this.screen === "title") {
        this.conveyorTile.tilePositionX -= dt * 42;
        this.vaultDoor.angle += dt * 8;
        for (const tok of this.demoTokens) {
          tok.progress += dt * 0.085;
          if (tok.progress > 1.05) {
            tok.progress = -0.05;
          }
          this.positionToken(tok);
        }
        return;
      }
      if (this.screen !== "playing") return;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.drawVaultDoorGauge();
        this.endGame("The vault door timer expired before all welds were certified.");
        return;
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0.35) {
          this.toastContainer.setAlpha(Math.max(0, this.toastTimer / 0.35));
        }
      }
      if (this.chronoActiveTimer > 0) {
        this.chronoActiveTimer = Math.max(0, this.chronoActiveTimer - dt);
        if (this.chronoActiveTimer === 0) {
          this.drawInspectionReticle();
        }
      } else if (this.chronoCharge < 1) {
        this.chronoCharge = Math.min(1, this.chronoCharge + dt * this.chronoRechargeRate);
      }
      this.redrawChronoConsole();
      if (this.overdriveWarningTimer > 0) {
        this.overdriveWarningTimer = Math.max(0, this.overdriveWarningTimer - dt);
        if (this.overdriveWarningTimer === 0) {
          this.overdriveActiveTimer = 6;
          this.showToast("\u26A1 OVERDRIVE SURGE ACTIVE! \u26A1", "Conveyor at 1.85\xD7 speed \u2014 +50 bonus per weld!", 16007006, false, 2.5);
          this.drawInspectionReticle();
        }
      } else if (this.overdriveActiveTimer > 0) {
        this.overdriveActiveTimer = Math.max(0, this.overdriveActiveTimer - dt);
        if (this.overdriveActiveTimer === 0) {
          this.overdriveCooldown = this.vaultConfig.overdriveIntervalSec;
          this.drawInspectionReticle();
        }
      } else {
        this.overdriveCooldown -= dt;
        if (this.overdriveCooldown <= 0) {
          this.triggerOverdrive();
        }
      }
      let speedMult = 1;
      if (this.overdriveActiveTimer > 0) speedMult *= 1.85;
      if (this.chronoActiveTimer > 0) speedMult *= 0.35;
      const beltProgressRate = this.vaultConfig.baseBeltSpeed * speedMult;
      this.conveyorTile.tilePositionX -= beltProgressRate * this.layoutGeo.hubX * dt;
      this.beltTickTimer -= dt * speedMult;
      if (this.beltTickTimer <= 0) {
        this.beltTickTimer = 0.55;
        vaultAudio.playTick();
      }
      this.spawnTimer -= dt * (this.overdriveActiveTimer > 0 ? 1.35 : 1);
      const rightmostProgress = this.activeTokens.reduce((minP, t) => Math.min(minP, t.progress), 1);
      if (this.spawnTimer <= 0 && this.activeTokens.length < 3 && rightmostProgress > 0.36) {
        const entry = this.drawNextWord();
        this.activeTokens.push(this.createTokenDisplay(entry, 0));
        this.spawnTimer = this.vaultConfig.spawnIntervalSec;
      }
      for (let i = this.activeTokens.length - 1; i >= 0; i--) {
        const tok = this.activeTokens[i];
        tok.progress += beltProgressRate * dt;
        if (tok.progress >= 1) {
          this.activeTokens.splice(i, 1);
          const entry = tok.entry;
          tok.container.destroy();
          this.handleWrongWeld(entry, null, true);
          if (this.screen !== "playing") return;
        } else {
          this.positionToken(tok);
        }
      }
      this.drawBeltStatusOverlay();
      this.drawVaultDoorGauge();
    }
    pollHardwareGamepad() {
      if (this.screen !== "playing" || this.paused) return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx) => pressed(idx) && !this.prevGamepadButtons[idx];
      if (justPressed(0) || justPressed(12)) this.routeGate("double");
      else if (justPressed(1) || justPressed(15)) this.routeGate("drop_e");
      else if (justPressed(2) || justPressed(13)) this.routeGate("keep_e");
      else if (justPressed(3) || justPressed(14)) this.routeGate("exception");
      else if (justPressed(4) || justPressed(5) || justPressed(7)) this.triggerChrono();
      this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    }
    getStateSnapshot() {
      const lead = this.getLeadingToken();
      return {
        screen: this.screen,
        vault: this.vaultConfig.vaultNumber,
        score: this.score,
        highScore: Math.max(this.score, vaultStorage.data.highScore),
        lives: this.lives,
        weldsDone: this.weldsDone,
        weldsTarget: this.vaultConfig.targetWelds,
        timeLeft: Math.round(this.timeLeft * 10) / 10,
        streak: this.streak,
        overdriveActive: this.overdriveActiveTimer > 0,
        chronoActive: this.chronoActiveTimer > 0,
        chronoCharge: Math.round(this.chronoCharge * 100) / 100,
        collectedBadges: vaultStorage.data.collectedBadgeIds.length,
        activeToken: lead ? { prompt: lead.entry.prompt, rule: lead.entry.rule, welded: lead.entry.welded } : null,
        player: { x: this.layoutGeo.hubX, y: this.layoutGeo.beltY }
      };
    }
  };

  // src/ui/overlays.ts
  var VaultOverlays = class {
    modalTitle = document.getElementById("modal-title");
    modalCleared = document.getElementById("modal-cleared");
    modalGameover = document.getElementById("modal-gameover");
    modalLedger = document.getElementById("modal-ledger");
    btnStart = document.getElementById("btn-start");
    btnTitleLedger = document.getElementById("btn-title-ledger");
    btnNextVault = document.getElementById("btn-next-vault");
    btnClearedLedger = document.getElementById("btn-cleared-ledger");
    btnRetry = document.getElementById("btn-retry");
    btnGameoverLedger = document.getElementById("btn-gameover-ledger");
    btnCloseLedger = document.getElementById("btn-close-ledger");
    titleBadgeCount = document.getElementById("title-badge-count");
    titleControlsHint = document.getElementById("title-controls-hint");
    clearedTitle = document.getElementById("cleared-title");
    clearedSubtitle = document.getElementById("cleared-subtitle");
    clearedScore = document.getElementById("cleared-score");
    clearedAcc = document.getElementById("cleared-acc");
    clearedBadges = document.getElementById("cleared-badges");
    gameoverReason = document.getElementById("gameover-reason");
    gameoverScore = document.getElementById("gameover-score");
    gameoverHigh = document.getElementById("gameover-high");
    gameoverWelds = document.getElementById("gameover-welds");
    ledgerList = document.getElementById("ledger-list");
    previousModal = null;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.updateDeviceCopy();
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        this.hideAll();
        this.callbacks.onStart();
      });
      this.btnNextVault.addEventListener("click", () => {
        this.hideAll();
        this.callbacks.onNextVault();
      });
      this.btnRetry.addEventListener("click", () => {
        this.hideAll();
        this.callbacks.onRetry();
      });
      this.btnTitleLedger.addEventListener("click", () => this.openLedger(this.modalTitle));
      this.btnClearedLedger.addEventListener("click", () => this.openLedger(this.modalCleared));
      this.btnGameoverLedger.addEventListener("click", () => this.openLedger(this.modalGameover));
      this.btnCloseLedger.addEventListener("click", () => this.closeLedger());
    }
    updateDeviceCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      if (isCoarse) {
        this.titleControlsHint.textContent = "Tap any brass rule chute to route welds \u2022 Tap the Chrono-Brake lever for Slow-Mo";
      } else {
        this.titleControlsHint.textContent = "Keys 1\u20134 or A/S/D/F (or click chutes) to route welds \u2022 Space for Chrono-Brake Slow-Mo";
      }
    }
    setReady() {
      this.btnStart.disabled = false;
      this.refreshBadgeCounts();
    }
    refreshBadgeCounts() {
      const owned = vaultStorage.data.collectedBadgeIds.length;
      const total = COLLECTOR_BADGES.length;
      this.titleBadgeCount.textContent = `${owned}/${total}`;
    }
    hideAll() {
      this.modalTitle.classList.add("hidden");
      this.modalCleared.classList.add("hidden");
      this.modalGameover.classList.add("hidden");
      this.modalLedger.classList.add("hidden");
      this.previousModal = null;
    }
    showTitle() {
      this.hideAll();
      this.refreshBadgeCounts();
      this.modalTitle.classList.remove("hidden");
    }
    showVaultCleared(vaultNum, vaultName, score, accuracyPct) {
      this.hideAll();
      this.clearedTitle.textContent = `Vault ${vaultNum} Unlocked!`;
      this.clearedSubtitle.textContent = `${vaultName} certified. Heavy brass bolts retracted!`;
      this.clearedScore.textContent = score.toLocaleString();
      this.clearedAcc.textContent = `${accuracyPct}%`;
      this.clearedBadges.textContent = `${vaultStorage.data.collectedBadgeIds.length}/${COLLECTOR_BADGES.length}`;
      this.btnNextVault.textContent = `Enter Vault ${vaultNum + 1}`;
      this.modalCleared.classList.remove("hidden");
    }
    showGameOver(reason, score, highScore, welds) {
      this.hideAll();
      this.gameoverReason.textContent = reason;
      this.gameoverScore.textContent = score.toLocaleString();
      this.gameoverHigh.textContent = highScore.toLocaleString();
      this.gameoverWelds.textContent = String(welds);
      this.modalGameover.classList.remove("hidden");
    }
    openLedger(fromModal = null) {
      this.previousModal = fromModal;
      if (fromModal) {
        fromModal.classList.add("hidden");
      }
      this.renderLedger();
      this.modalLedger.classList.remove("hidden");
      this.callbacks.onLedgerToggle(true);
    }
    closeLedger() {
      this.modalLedger.classList.add("hidden");
      if (this.previousModal) {
        this.previousModal.classList.remove("hidden");
        this.previousModal = null;
      }
      this.callbacks.onLedgerToggle(false);
    }
    isLedgerOpen() {
      return !this.modalLedger.classList.contains("hidden");
    }
    renderLedger() {
      const owned = new Set(vaultStorage.data.collectedBadgeIds);
      this.ledgerList.innerHTML = "";
      for (const badge of COLLECTOR_BADGES) {
        const unlocked = owned.has(badge.badgeId);
        const card = document.createElement("div");
        card.className = `badge-item${unlocked ? "" : " locked"}`;
        card.innerHTML = `
        <img class="badge-icon" src="assets/sprites/collector_badge.png" alt="Badge" style="${unlocked ? "" : "filter:grayscale(1) brightness(0.55)"}">
        <div>
          <div class="badge-name">${unlocked ? badge.badgeTitle : "Unclaimed Seal"}</div>
          <div class="badge-word">${unlocked ? badge.word.toUpperCase() : "???"}</div>
          <div class="badge-hook">${unlocked ? badge.memoryHook : "Certify this rare gold exception ingot to reveal its memory hook."}</div>
        </div>
      `;
        this.ledgerList.appendChild(card);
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
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    await vaultStorage.hydrate();
    vaultStorage.startAutoSave();
    let currentVault = 1;
    const vaultScene = new VaultScene();
    const overlays = new VaultOverlays({
      onStart: () => {
        currentVault = 1;
        vaultScene.startVault(1, false);
      },
      onNextVault: () => {
        currentVault += 1;
        vaultScene.startVault(currentVault, true);
      },
      onRetry: () => {
        vaultScene.startVault(currentVault, false);
      },
      onLedgerToggle: (open) => {
        vaultScene.setPaused(open);
      }
    });
    vaultScene.setCallbacks({
      onSceneReady: () => {
        overlays.setReady();
      },
      onVaultCleared: (vaultNum, vaultName, score, accuracyPct) => {
        overlays.showVaultCleared(vaultNum, vaultName, score, accuracyPct);
      },
      onGameOver: (reason, score, highScore, welds) => {
        overlays.showGameOver(reason, score, highScore, welds);
      },
      onOpenLedger: () => {
        overlays.openLedger(null);
      }
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#08121c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [vaultScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      vaultScene.setPaused(true);
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      vaultScene.setPaused(overlays.isLedgerOpen());
    });
    const handle = {
      get state() {
        return vaultScene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          vaultScene.stepSimulation(stepDt);
        }
      },
      pause() {
        vaultScene.setPaused(true);
      },
      resume() {
        vaultScene.setPaused(false);
      },
      startVault(vaultNumber = 1) {
        overlays.hideAll();
        currentVault = vaultNumber;
        vaultScene.startVault(vaultNumber, false);
      },
      routeGate(rule) {
        return vaultScene.routeGate(rule);
      },
      triggerChrono() {
        return vaultScene.triggerChrono();
      },
      triggerOverdrive() {
        vaultScene.triggerOverdrive();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUhTQ1RIay9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvVmF1bHRTY2VuZS50cyIsICIuLi9zcmMvZGF0YS93b3JkQmFuay50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL3N0b3JhZ2VNYW5hZ2VyLnRzIiwgIi4uL3NyYy91aS9vdmVybGF5cy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBWYXVsdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvVmF1bHRTY2VuZSc7XG5pbXBvcnQgeyB2YXVsdFN0b3JhZ2UgfSBmcm9tICcuL3N5c3RlbXMvc3RvcmFnZU1hbmFnZXInO1xuaW1wb3J0IHsgVmF1bHRPdmVybGF5cyB9IGZyb20gJy4vdWkvb3ZlcmxheXMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlLCBSdWxlSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gYW55IH0gfSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3Igb2ZmbGluZSBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgfVxuXG4gIGF3YWl0IHZhdWx0U3RvcmFnZS5oeWRyYXRlKCk7XG4gIHZhdWx0U3RvcmFnZS5zdGFydEF1dG9TYXZlKCk7XG5cbiAgbGV0IGN1cnJlbnRWYXVsdCA9IDE7XG4gIGNvbnN0IHZhdWx0U2NlbmUgPSBuZXcgVmF1bHRTY2VuZSgpO1xuXG4gIGNvbnN0IG92ZXJsYXlzID0gbmV3IFZhdWx0T3ZlcmxheXMoe1xuICAgIG9uU3RhcnQ6ICgpID0+IHtcbiAgICAgIGN1cnJlbnRWYXVsdCA9IDE7XG4gICAgICB2YXVsdFNjZW5lLnN0YXJ0VmF1bHQoMSwgZmFsc2UpO1xuICAgIH0sXG4gICAgb25OZXh0VmF1bHQ6ICgpID0+IHtcbiAgICAgIGN1cnJlbnRWYXVsdCArPSAxO1xuICAgICAgdmF1bHRTY2VuZS5zdGFydFZhdWx0KGN1cnJlbnRWYXVsdCwgdHJ1ZSk7XG4gICAgfSxcbiAgICBvblJldHJ5OiAoKSA9PiB7XG4gICAgICB2YXVsdFNjZW5lLnN0YXJ0VmF1bHQoY3VycmVudFZhdWx0LCBmYWxzZSk7XG4gICAgfSxcbiAgICBvbkxlZGdlclRvZ2dsZTogKG9wZW4pID0+IHtcbiAgICAgIHZhdWx0U2NlbmUuc2V0UGF1c2VkKG9wZW4pO1xuICAgIH0sXG4gIH0pO1xuXG4gIHZhdWx0U2NlbmUuc2V0Q2FsbGJhY2tzKHtcbiAgICBvblNjZW5lUmVhZHk6ICgpID0+IHtcbiAgICAgIG92ZXJsYXlzLnNldFJlYWR5KCk7XG4gICAgfSxcbiAgICBvblZhdWx0Q2xlYXJlZDogKHZhdWx0TnVtLCB2YXVsdE5hbWUsIHNjb3JlLCBhY2N1cmFjeVBjdCkgPT4ge1xuICAgICAgb3ZlcmxheXMuc2hvd1ZhdWx0Q2xlYXJlZCh2YXVsdE51bSwgdmF1bHROYW1lLCBzY29yZSwgYWNjdXJhY3lQY3QpO1xuICAgIH0sXG4gICAgb25HYW1lT3ZlcjogKHJlYXNvbiwgc2NvcmUsIGhpZ2hTY29yZSwgd2VsZHMpID0+IHtcbiAgICAgIG92ZXJsYXlzLnNob3dHYW1lT3ZlcihyZWFzb24sIHNjb3JlLCBoaWdoU2NvcmUsIHdlbGRzKTtcbiAgICB9LFxuICAgIG9uT3BlbkxlZGdlcjogKCkgPT4ge1xuICAgICAgb3ZlcmxheXMub3BlbkxlZGdlcihudWxsKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwODEyMWMnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbdmF1bHRTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHZhdWx0U2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIHZhdWx0U2NlbmUuc2V0UGF1c2VkKG92ZXJsYXlzLmlzTGVkZ2VyT3BlbigpKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uICYgcGxheXRlc3RpbmdcbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB2YXVsdFNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgY29uc3Qgc3RlcER0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHZhdWx0U2NlbmUuc3RlcFNpbXVsYXRpb24oc3RlcER0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgdmF1bHRTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICB2YXVsdFNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydFZhdWx0KHZhdWx0TnVtYmVyID0gMSkge1xuICAgICAgb3ZlcmxheXMuaGlkZUFsbCgpO1xuICAgICAgY3VycmVudFZhdWx0ID0gdmF1bHROdW1iZXI7XG4gICAgICB2YXVsdFNjZW5lLnN0YXJ0VmF1bHQodmF1bHROdW1iZXIsIGZhbHNlKTtcbiAgICB9LFxuICAgIHJvdXRlR2F0ZShydWxlOiBSdWxlSWQpIHtcbiAgICAgIHJldHVybiB2YXVsdFNjZW5lLnJvdXRlR2F0ZShydWxlKTtcbiAgICB9LFxuICAgIHRyaWdnZXJDaHJvbm8oKSB7XG4gICAgICByZXR1cm4gdmF1bHRTY2VuZS50cmlnZ2VyQ2hyb25vKCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyT3ZlcmRyaXZlKCkge1xuICAgICAgdmF1bHRTY2VuZS50cmlnZ2VyT3ZlcmRyaXZlKCk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDT0xMRUNUT1JfQkFER0VTLCBnZXRWYXVsdENvbmZpZywgUlVMRVMsIFdPUkRfQkFOSyB9IGZyb20gJy4uL2RhdGEvd29yZEJhbmsnO1xuaW1wb3J0IHsgdmF1bHRBdWRpbyB9IGZyb20gJy4uL3N5c3RlbXMvYXVkaW9NYW5hZ2VyJztcbmltcG9ydCB7IHZhdWx0U3RvcmFnZSB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZU1hbmFnZXInO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCwgUnVsZURlZmluaXRpb24sIFJ1bGVJZCwgVmF1bHRMZXZlbENvbmZpZywgV29yZEVudHJ5IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQWN0aXZlVG9rZW4ge1xuICBlbnRyeTogV29yZEVudHJ5O1xuICBwcm9ncmVzczogbnVtYmVyOyAvLyAwID0gbGVmdCBlbnRyeSBvZiBiZWx0LCAxID0gc29ydGVyIGh1YiBqYW0gcG9pbnRcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiZ1Nwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcm9tcHRUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdGFnQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgdGFnVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN0YXJTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhpZ2hsaWdodFJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcm91dGVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgR2F0ZUJ1dHRvblVJIHtcbiAgcnVsZTogUnVsZURlZmluaXRpb247XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAga2V5QmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB0aXRsZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdWJUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgZmxhc2hBbHBoYTogbnVtYmVyO1xuICBmbGFzaENvbG9yOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBWYXVsdFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25TY2VuZVJlYWR5OiAoKSA9PiB2b2lkO1xuICBvblZhdWx0Q2xlYXJlZDogKHZhdWx0TnVtOiBudW1iZXIsIHZhdWx0TmFtZTogc3RyaW5nLCBzY29yZTogbnVtYmVyLCBhY2N1cmFjeVBjdDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkdhbWVPdmVyOiAocmVhc29uOiBzdHJpbmcsIHNjb3JlOiBudW1iZXIsIGhpZ2hTY29yZTogbnVtYmVyLCB3ZWxkczogbnVtYmVyKSA9PiB2b2lkO1xuICBvbk9wZW5MZWRnZXI6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBWYXVsdFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M/OiBWYXVsdFNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnY2xlYXJlZCcgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB2YXVsdENvbmZpZzogVmF1bHRMZXZlbENvbmZpZyA9IGdldFZhdWx0Q29uZmlnKDEpO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgd2VsZHNEb25lID0gMDtcbiAgcHJpdmF0ZSB0b3RhbEF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBjb3JyZWN0QXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgdGltZUxlZnQgPSA3NTtcbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBiZWx0VGlja1RpbWVyID0gMDtcblxuICAvLyBPdmVyZHJpdmUgU3VyZ2Ugc3RhdGVcbiAgcHJpdmF0ZSBvdmVyZHJpdmVDb29sZG93biA9IDE4O1xuICBwcml2YXRlIG92ZXJkcml2ZVdhcm5pbmdUaW1lciA9IDA7XG4gIHByaXZhdGUgb3ZlcmRyaXZlQWN0aXZlVGltZXIgPSAwO1xuXG4gIC8vIENocm9uby1CcmFrZSBTbG93LU1vIHN0YXRlXG4gIHByaXZhdGUgY2hyb25vQ2hhcmdlID0gMS4wOyAvLyAwLi4xXG4gIHByaXZhdGUgY2hyb25vQWN0aXZlVGltZXIgPSAwO1xuICBwcml2YXRlIHJlYWRvbmx5IGNocm9ub0R1cmF0aW9uID0gNC42O1xuICBwcml2YXRlIHJlYWRvbmx5IGNocm9ub1JlY2hhcmdlUmF0ZSA9IDEgLyAxMi41O1xuXG4gIC8vIFdvcmQgcXVldWVcbiAgcHJpdmF0ZSB3b3JkQmFnOiBXb3JkRW50cnlbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZVRva2VuczogQWN0aXZlVG9rZW5bXSA9IFtdO1xuICBwcml2YXRlIGRlbW9Ub2tlbnM6IEFjdGl2ZVRva2VuW10gPSBbXTtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0Zsb29yITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHZpZ25ldHRlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHBpcGVzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNvbnZleW9yVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJlbHRPdmVybGF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJldGljbGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc29ydGVySHViITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHZhdWx0RG9vciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB2YXVsdEdhdWdlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGRvb3JUaW1lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBkb29yTG9ja1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBDaHJvbm8gbGV2ZXIgY29uc29sZVxuICBwcml2YXRlIGxldmVyQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBsZXZlckJnR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxldmVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBsZXZlckhpdFpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGxldmVyVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGV2ZXJTdWJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGV2ZXJDaGFyZ2VHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgLy8gUnVsZSBnYXRlIGJ1dHRvbnNcbiAgcHJpdmF0ZSBnYXRlczogR2F0ZUJ1dHRvblVJW10gPSBbXTtcblxuICAvLyBUb3AgSFVEXG4gIHByaXZhdGUgaHVkQmdHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaHVkVmF1bHRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU2NvcmVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFNlYWxzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG11dGVCdG5Db250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIG11dGVCdG5CZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBtdXRlQnRuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxlZGdlckJ0bkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgbGVkZ2VyQnRuQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGVkZ2VyQnRuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIEZlZWRiYWNrIFRvYXN0IEJhbm5lclxuICBwcml2YXRlIHRvYXN0Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0b2FzdEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRvYXN0VGl0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0b2FzdEJvZHkhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0b2FzdEJhZGdlSWNvbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnkgY2FjaGVcbiAgcHJpdmF0ZSBsYXlvdXRHZW8gPSB7XG4gICAgdzogMTI4MCxcbiAgICBoOiA3MjAsXG4gICAgdG9wSDogNTYsXG4gICAgYmVsdFN0YXJ0WDogMCxcbiAgICBodWJYOiA2MDAsXG4gICAgYmVsdFk6IDM4MCxcbiAgICBiZWx0SDogMTMwLFxuICAgIGdhdGVYOiA4ODAsXG4gICAgZ2F0ZVc6IDI0MCxcbiAgICBkb29yWDogMTE1MCxcbiAgICBkb29yWTogMzgwLFxuICAgIGRvb3JSYWRpdXM6IDcyLFxuICAgIGxldmVyWDogMTgwLFxuICAgIGxldmVyWTogNTkwLFxuICB9O1xuXG4gIC8vIEhhcmR3YXJlIGdhbWVwYWQgZWRnZSBkZXRlY3Rpb25cbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnVmF1bHRTY2VuZScgfSk7XG4gIH1cblxuICBzZXRDYWxsYmFja3MoY2I6IFZhdWx0U2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNiO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZhdWx0X2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy92YXVsdF9mbG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbnZleW9yX3RpbGUnLCAnYXNzZXRzL3Nwcml0ZXMvY29udmV5b3JfdGlsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZhdWx0X2Rvb3InLCAnYXNzZXRzL3Nwcml0ZXMvdmF1bHRfZG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NvcnRlcl9odWInLCAnYXNzZXRzL3Nwcml0ZXMvc29ydGVyX2h1Yi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dvcmRfaW5nb3QnLCAnYXNzZXRzL3Nwcml0ZXMvd29yZF9pbmdvdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dvcmRfaW5nb3RfZ29sZCcsICdhc3NldHMvc3ByaXRlcy93b3JkX2luZ290X2dvbGQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb2xsZWN0b3JfYmFkZ2UnLCAnYXNzZXRzL3Nwcml0ZXMvY29sbGVjdG9yX2JhZGdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnY2hyb25vX2xldmVyJywgJ2Fzc2V0cy9zcHJpdGVzL2Nocm9ub19sZXZlcl8yeDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGZsYWdzIHNhZmVseSBmb3IgUGhhc2VyIHNpbmdsZXRvbiBzY2VuZSByZXVzZVxuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuYWN0aXZlVG9rZW5zID0gW107XG4gICAgdGhpcy5kZW1vVG9rZW5zID0gW107XG4gICAgdGhpcy5nYXRlcyA9IFtdO1xuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gW107XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpPy5tYXRjaGVzID8/IGZhbHNlO1xuXG4gICAgdGhpcy5lbnN1cmVQYXJ0aWNsZVRleHR1cmUoKTtcblxuICAgIC8vIDEuIEJhY2tncm91bmQgZmxvb3IgKyB3YXJtIHZpZ25ldHRlXG4gICAgdGhpcy5iZ0Zsb29yID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZhdWx0X2Zsb29yJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLnZpZ25ldHRlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcblxuICAgIC8vIDIuIFBuZXVtYXRpYyBjb25uZWN0aW5nIHBpcGVzIChiZWhpbmQgY29udmV5b3IgJiBodWIpXG4gICAgdGhpcy5waXBlc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyAzLiBDb252ZXlvciBiZWx0IFRpbGVTcHJpdGUgKyByYWlsIG92ZXJsYXlzICsgaW5zcGVjdGlvbiByZXRpY2xlXG4gICAgdGhpcy5jb252ZXlvclRpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIDYwMCwgMTI4LCAnY29udmV5b3JfdGlsZScpLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuYmVsdE92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMucmV0aWNsZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyA0LiBTb3J0ZXIgR2F0ZSBIdWJcbiAgICB0aGlzLnNvcnRlckh1YiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzb3J0ZXJfaHViJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMik7XG5cbiAgICAvLyA1LiBWYXVsdCBEb29yICsgQ2lyY3VsYXIgVGltZXIgLyBMb2NrIEdhdWdlXG4gICAgdGhpcy52YXVsdEdhdWdlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMSk7XG4gICAgdGhpcy52YXVsdERvb3IgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndmF1bHRfZG9vcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMuZG9vclRpbWVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMDE6MTUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmOGUyYTQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuICAgIHRoaXMuZG9vckxvY2tUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcwIC8gOCBXRUxEUycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVZhdWx0LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzg2ZWZhYycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNCk7XG5cbiAgICAvLyA2LiBGb3VyIEJyYXNzIFJ1bGUgQ2h1dGUgR2F0ZXNcbiAgICB0aGlzLmNyZWF0ZVJ1bGVHYXRlcygpO1xuXG4gICAgLy8gNy4gQ2hyb25vLUJyYWtlIFNsb3ctTW90aW9uIExldmVyIENvbnNvbGVcbiAgICB0aGlzLmNyZWF0ZUNocm9ub0xldmVyKCk7XG5cbiAgICAvLyA4LiBUb3AgSFVEIEJhclxuICAgIHRoaXMuY3JlYXRlVG9wSHVkKCk7XG5cbiAgICAvLyA5LiBGZWVkYmFjayBUb2FzdCBCYW5uZXJcbiAgICB0aGlzLmNyZWF0ZVRvYXN0QmFubmVyKCk7XG5cbiAgICAvLyAxMC4gSW5wdXQgYmluZGluZ3NcbiAgICB0aGlzLmJpbmRLZXlib2FyZElucHV0KCk7XG5cbiAgICAvLyAxMS4gTGF5b3V0ICYgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcblxuICAgIC8vIDEyLiBTcGF3biBkZWNvcmF0aXZlIGxpdmUgaW5nb3RzIGZvciB0aXRsZSBzY3JlZW4gYmFja2Ryb3BcbiAgICB0aGlzLnNwYXduRGVtb1Rva2VucygpO1xuXG4gICAgLy8gQ2xlYW4gdXAgcmVzaXplIGxpc3RlbmVyIG9uIHNodXRkb3duXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uU2NlbmVSZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVQYXJ0aWNsZVRleHR1cmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcGFya19kb3QnKSkgcmV0dXJuO1xuICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdzcGFya19kb3QnLCAxNiwgMTYpO1xuICAgIGlmICghdGV4KSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDgsIDgsIDEsIDgsIDgsIDgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjUyLCAyMjUsIDEpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgyNTEsIDE5MSwgMzYsIDAuODUpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCAxNiwgMTYpO1xuICAgIHRleC5yZWZyZXNoKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVJ1bGVHYXRlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHJ1bGUgb2YgUlVMRVMpIHtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxNSk7XG4gICAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSgwLCAwLCAyMjAsIDY0LCAweDAwMDAwMCwgMC4wMDEpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGNvbnN0IGtleUJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyBydWxlLmtleU51bSA6IGAke3J1bGUua2V5TnVtfS8ke3J1bGUua2V5QWxwaGF9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyMwODEyMWMnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogcnVsZS5jb2xvckhleCxcbiAgICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDYsIHJpZ2h0OiA2LCB0b3A6IDMsIGJvdHRvbTogMyB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG5cbiAgICAgIGNvbnN0IHRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIHJ1bGUuc2hvcnRMYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmOGVlZDYnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG5cbiAgICAgIGNvbnN0IHN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBydWxlLnN1YkxhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVZhdWx0LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiBydWxlLmFjY2VudEhleCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtiZywgaGl0Wm9uZSwga2V5QmFkZ2UsIHRpdGxlVGV4dCwgc3ViVGV4dF0pO1xuXG4gICAgICBjb25zdCBnYXRlT2JqOiBHYXRlQnV0dG9uVUkgPSB7XG4gICAgICAgIHJ1bGUsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgYmcsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICAgIGtleUJhZGdlLFxuICAgICAgICB0aXRsZVRleHQsXG4gICAgICAgIHN1YlRleHQsXG4gICAgICAgIGZsYXNoQWxwaGE6IDAsXG4gICAgICAgIGZsYXNoQ29sb3I6IHJ1bGUuY29sb3JJbnQsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIHc6IDIyMCxcbiAgICAgICAgaDogNjQsXG4gICAgICB9O1xuXG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgICAgdm9pZCB2YXVsdEF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgICAgdGhpcy5yb3V0ZUdhdGUocnVsZS5pZCk7XG4gICAgICB9KTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgZ2F0ZU9iai5mbGFzaEFscGhhID0gTWF0aC5tYXgoZ2F0ZU9iai5mbGFzaEFscGhhLCAwLjI1KTtcbiAgICAgICAgICBnYXRlT2JqLmZsYXNoQ29sb3IgPSBydWxlLmNvbG9ySW50O1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5nYXRlcy5wdXNoKGdhdGVPYmopO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQ2hyb25vTGV2ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlckNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxNSk7XG4gICAgdGhpcy5sZXZlckJnR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmxldmVyU3ByaXRlID0gdGhpcy5hZGQuc3ByaXRlKC02MiwgMCwgJ2Nocm9ub19sZXZlcicsIDApLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5sZXZlclRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtMTYsIC0xNSwgJ0NIUk9OTy1CUkFLRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVZhdWx0LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Y4ZTJhNCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMubGV2ZXJTdWJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KC0xNiwgNCwgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnVEFQIEZPUiBTTE9XLU1PJyA6ICdbU1BBQ0VdIFx1MDBCNyBTTE9XLU1PJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhVmF1bHQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyM3ZGQzZmMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLmxldmVyQ2hhcmdlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmxldmVySGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDIyMCwgNzQsIDB4MDAwMDAwLCAwLjAwMSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLmxldmVySGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgdm9pZCB2YXVsdEF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMudHJpZ2dlckNocm9ubygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sZXZlckNvbnRhaW5lci5hZGQoW1xuICAgICAgdGhpcy5sZXZlckJnR2Z4LFxuICAgICAgdGhpcy5sZXZlclNwcml0ZSxcbiAgICAgIHRoaXMubGV2ZXJUaXRsZVRleHQsXG4gICAgICB0aGlzLmxldmVyU3ViVGV4dCxcbiAgICAgIHRoaXMubGV2ZXJDaGFyZ2VHZngsXG4gICAgICB0aGlzLmxldmVySGl0Wm9uZSxcbiAgICBdKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlVG9wSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkQmdHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIwKTtcbiAgICB0aGlzLmh1ZFZhdWx0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVkFVTFQgMSBcdTAwQjcgQVBQUkVOVElDRSBDSEFNQkVSJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWxWYXVsdCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjhlMmE0JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICB0aGlzLmh1ZFNjb3JlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0NPUkUgMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVZhdWx0LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICB0aGlzLmh1ZFN0cmVha1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NUUkVBSyB4MScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVZhdWx0LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzZlZTdiNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICB0aGlzLmh1ZFNlYWxzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMSk7XG5cbiAgICAvLyBMZWRnZXIgYnV0dG9uXG4gICAgdGhpcy5sZWRnZXJCdG5Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMjIpO1xuICAgIHRoaXMubGVkZ2VyQnRuQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubGVkZ2VyQnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCBgQkFER0VTIDAvJHtDT0xMRUNUT1JfQkFER0VTLmxlbmd0aH1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmOGUyYTQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIGNvbnN0IGxlZGdlckhpdCA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEwOCwgMzYsIDB4MDAwMDAwLCAwLjAwMSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgbGVkZ2VySGl0Lm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHZvaWQgdmF1bHRBdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbk9wZW5MZWRnZXIoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLmxlZGdlckJ0bkNvbnRhaW5lci5hZGQoW3RoaXMubGVkZ2VyQnRuQmcsIHRoaXMubGVkZ2VyQnRuVGV4dCwgbGVkZ2VySGl0XSk7XG5cbiAgICAvLyBNdXRlIGJ1dHRvblxuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgyMik7XG4gICAgdGhpcy5tdXRlQnRuQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NGWCBPTicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVZhdWx0LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2NiZDVlMScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgY29uc3QgbXV0ZUhpdCA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDc0LCAzNiwgMHgwMDAwMDAsIDAuMDAxKVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBtdXRlSGl0Lm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdmF1bHRBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbChtdXRlZCk7XG4gICAgfSk7XG4gICAgdGhpcy5tdXRlQnRuQ29udGFpbmVyLmFkZChbdGhpcy5tdXRlQnRuQmcsIHRoaXMubXV0ZUJ0blRleHQsIG11dGVIaXRdKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCh2YXVsdEF1ZGlvLmlzTXV0ZWQoKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0VGV4dChtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJyk7XG4gICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRDb2xvcihtdXRlZCA/ICcjZmRhNGFmJyA6ICcjNmVlN2I3Jyk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVRvYXN0QmFubmVyKCk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTgpLnNldEFscGhhKDApO1xuICAgIHRoaXMudG9hc3RCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy50b2FzdEJhZGdlSWNvbiA9IHRoaXMuYWRkLmltYWdlKC0xOTAsIDAsICdjb2xsZWN0b3JfYmFkZ2UnKS5zZXREaXNwbGF5U2l6ZSgzOCwgMzgpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMudG9hc3RUaXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmOGUyYTQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMudG9hc3RCb2R5ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDExLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhVmF1bHQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyNlMmYxZWMnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy50b2FzdENvbnRhaW5lci5hZGQoW3RoaXMudG9hc3RCZywgdGhpcy50b2FzdEJhZGdlSWNvbiwgdGhpcy50b2FzdFRpdGxlLCB0aGlzLnRvYXN0Qm9keV0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRJbnB1dCgpOiB2b2lkIHtcbiAgICBjb25zdCBrYiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQ7XG4gICAgaWYgKCFrYikgcmV0dXJuO1xuICAgIGtiLm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgdm9pZCB2YXVsdEF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIGNvbnN0IGtleSA9IGV2LmtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKGtleSA9PT0gJzEnIHx8IGtleSA9PT0gJ2EnKSB7XG4gICAgICAgIHRoaXMucm91dGVHYXRlKCdkb3VibGUnKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnMicgfHwga2V5ID09PSAncycpIHtcbiAgICAgICAgdGhpcy5yb3V0ZUdhdGUoJ2Ryb3BfZScpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICczJyB8fCBrZXkgPT09ICdkJykge1xuICAgICAgICB0aGlzLnJvdXRlR2F0ZSgna2VlcF9lJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJzQnIHx8IGtleSA9PT0gJ2YnKSB7XG4gICAgICAgIHRoaXMucm91dGVHYXRlKCdleGNlcHRpb24nKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRyaWdnZXJDaHJvbm8oKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnbScpIHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB2YXVsdEF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLmxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IGggPCA0ODAgfHwgdyA8IDg2MDtcbiAgICBjb25zdCB0b3BIID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChoICogMC4xKSwgNDQsIDU4KTtcbiAgICBjb25zdCBwbGF5VG9wID0gdG9wSCArIDg7XG4gICAgY29uc3QgcGxheUJvdCA9IGggLSAxMDtcbiAgICBjb25zdCBwbGF5SCA9IE1hdGgubWF4KDIwMCwgcGxheUJvdCAtIHBsYXlUb3ApO1xuXG4gICAgY29uc3QgaHViWCA9IE1hdGgucm91bmQodyAqIChjb21wYWN0ID8gMC40NCA6IDAuNDcpKTtcbiAgICBjb25zdCBiZWx0WSA9IE1hdGgucm91bmQocGxheVRvcCArIHBsYXlIICogMC41Mik7XG4gICAgY29uc3QgYmVsdEggPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKHBsYXlIICogMC4yNyksIDg2LCAxMzgpO1xuXG4gICAgY29uc3QgZ2F0ZVcgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKHcgKiAoY29tcGFjdCA/IDAuMjcgOiAwLjI0KSksIDE3OCwgMjc0KTtcbiAgICBjb25zdCBnYXRlWCA9IE1hdGgucm91bmQoaHViWCArICh3IC0gaHViWCkgKiAwLjM2KTtcblxuICAgIGNvbnN0IGRvb3JYID0gTWF0aC5yb3VuZCh3IC0gTWF0aC5tYXgoNzAsIHcgKiAwLjEpKTtcbiAgICBjb25zdCBkb29yWSA9IGJlbHRZO1xuICAgIGNvbnN0IGRvb3JSYWRpdXMgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKE1hdGgubWluKHcgKiAwLjA4LCBwbGF5SCAqIDAuMjMpKSwgNDYsIDg2KTtcblxuICAgIGNvbnN0IGxldmVyWCA9IE1hdGgucm91bmQoTWF0aC5tYXgoMTIyLCBodWJYICogMC4zNikpO1xuICAgIGNvbnN0IGxldmVyWSA9IE1hdGgucm91bmQoYmVsdFkgKyBiZWx0SCAqIDAuNSArIChwbGF5Qm90IC0gKGJlbHRZICsgYmVsdEggKiAwLjUpKSAqIDAuNTQpO1xuXG4gICAgdGhpcy5sYXlvdXRHZW8gPSB7XG4gICAgICB3LFxuICAgICAgaCxcbiAgICAgIHRvcEgsXG4gICAgICBiZWx0U3RhcnRYOiAwLFxuICAgICAgaHViWCxcbiAgICAgIGJlbHRZLFxuICAgICAgYmVsdEgsXG4gICAgICBnYXRlWCxcbiAgICAgIGdhdGVXLFxuICAgICAgZG9vclgsXG4gICAgICBkb29yWSxcbiAgICAgIGRvb3JSYWRpdXMsXG4gICAgICBsZXZlclgsXG4gICAgICBsZXZlclksXG4gICAgfTtcblxuICAgIC8vIEJhY2tncm91bmQgY292ZXJcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnRmxvb3Iuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIFZpZ25ldHRlXG4gICAgdGhpcy52aWduZXR0ZUdmeC5jbGVhcigpO1xuICAgIHRoaXMudmlnbmV0dGVHZnguZmlsbFN0eWxlKDB4MDQwYjEyLCAwLjQyKTtcbiAgICB0aGlzLnZpZ25ldHRlR2Z4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQ29udmV5b3IgYmVsdFxuICAgIHRoaXMuY29udmV5b3JUaWxlLnNldFBvc2l0aW9uKDAsIGJlbHRZKTtcbiAgICB0aGlzLmNvbnZleW9yVGlsZS5zZXRTaXplKGh1YlgsIGJlbHRIKTtcbiAgICBjb25zdCB0aWxlU2NhbGVZID0gYmVsdEggLyAxMDI0O1xuICAgIHRoaXMuY29udmV5b3JUaWxlLnNldFRpbGVTY2FsZSh0aWxlU2NhbGVZLCB0aWxlU2NhbGVZKTtcblxuICAgIC8vIFNvcnRlciBIdWJcbiAgICBjb25zdCBodWJTaXplID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChiZWx0SCAqIDEuMTgpLCA5NiwgMTUyKTtcbiAgICB0aGlzLnNvcnRlckh1Yi5zZXRQb3NpdGlvbihodWJYLCBiZWx0WSkuc2V0RGlzcGxheVNpemUoaHViU2l6ZSwgaHViU2l6ZSk7XG5cbiAgICAvLyBWYXVsdCBEb29yXG4gICAgdGhpcy52YXVsdERvb3Iuc2V0UG9zaXRpb24oZG9vclgsIGRvb3JZKS5zZXREaXNwbGF5U2l6ZShkb29yUmFkaXVzICogMiwgZG9vclJhZGl1cyAqIDIpO1xuICAgIGNvbnN0IHBsYXF1ZVkgPSBkb29yWSArIGRvb3JSYWRpdXMgKyAoY29tcGFjdCA/IDMyIDogNDApO1xuICAgIHRoaXMuZG9vclRpbWVyVGV4dC5zZXRQb3NpdGlvbihkb29yWCwgcGxhcXVlWSAtIChjb21wYWN0ID8gOSA6IDExKSk7XG4gICAgdGhpcy5kb29yVGltZXJUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTZweCcgOiAnMjFweCcpO1xuICAgIHRoaXMuZG9vckxvY2tUZXh0LnNldFBvc2l0aW9uKGRvb3JYLCBwbGFxdWVZICsgKGNvbXBhY3QgPyAxMCA6IDEyKSk7XG4gICAgdGhpcy5kb29yTG9ja1RleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMXB4JyA6ICcxMnB4Jyk7XG5cbiAgICAvLyA0IFJ1bGUgQ2h1dGUgR2F0ZXMgc3RhY2tlZCB2ZXJ0aWNhbGx5XG4gICAgY29uc3QgZ2F0ZVRvcCA9IHBsYXlUb3AgKyAoY29tcGFjdCA/IDE0IDogMzgpO1xuICAgIGNvbnN0IGdhdGVCb3QgPSBwbGF5Qm90IC0gKGNvbXBhY3QgPyA4IDogMTgpO1xuICAgIGNvbnN0IHRvdGFsR2F0ZVNwYW4gPSBnYXRlQm90IC0gZ2F0ZVRvcDtcbiAgICBjb25zdCBnYXAgPSBjb21wYWN0ID8gOCA6IDEyO1xuICAgIGNvbnN0IGdhdGVIID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5mbG9vcigodG90YWxHYXRlU3BhbiAtIGdhcCAqIDMpIC8gNCksIDQ2LCA4Nik7XG4gICAgY29uc3QgYWN0dWFsU3BhbiA9IGdhdGVIICogNCArIGdhcCAqIDM7XG4gICAgY29uc3Qgc3RhcnRZID0gZ2F0ZVRvcCArICh0b3RhbEdhdGVTcGFuIC0gYWN0dWFsU3BhbikgLyAyICsgZ2F0ZUggLyAyO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmdhdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5nYXRlc1tpXTtcbiAgICAgIGcueCA9IGdhdGVYO1xuICAgICAgZy55ID0gTWF0aC5yb3VuZChzdGFydFkgKyBpICogKGdhdGVIICsgZ2FwKSk7XG4gICAgICBnLncgPSBnYXRlVztcbiAgICAgIGcuaCA9IGdhdGVIO1xuICAgICAgZy5jb250YWluZXIuc2V0UG9zaXRpb24oZy54LCBnLnkpO1xuICAgICAgZy5oaXRab25lLnNldFNpemUoZy53LCBnLmgpO1xuXG4gICAgICBjb25zdCBwYWRYID0gY29tcGFjdCA/IDEwIDogMTQ7XG4gICAgICBnLmtleUJhZGdlLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcpO1xuICAgICAgZy5rZXlCYWRnZS5zZXRQb3NpdGlvbigtZy53IC8gMiArIHBhZFgsIDApO1xuXG4gICAgICBjb25zdCB0ZXh0WCA9IC1nLncgLyAyICsgcGFkWCArIChjb21wYWN0ID8gMzYgOiA0Nik7XG4gICAgICBnLnRpdGxlVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEzcHgnIDogJzE1cHgnKTtcbiAgICAgIGcudGl0bGVUZXh0LnNldFBvc2l0aW9uKHRleHRYLCAtTWF0aC5yb3VuZChnLmggKiAwLjE2KSk7XG5cbiAgICAgIGcuc3ViVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKTtcbiAgICAgIGcuc3ViVGV4dC5zZXRQb3NpdGlvbih0ZXh0WCwgTWF0aC5yb3VuZChnLmggKiAwLjE4KSk7XG4gICAgICB0aGlzLnJlZHJhd0dhdGUoZyk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBicmFzcyBwbmV1bWF0aWMgY2h1dGUgcGlwZXMgY29ubmVjdGluZyBodWIgdG8gZWFjaCBnYXRlIGFuZCBnYXRlcyB0byB2YXVsdCBkb29yXG4gICAgdGhpcy5kcmF3Q2h1dGVQaXBlcygpO1xuXG4gICAgLy8gQ2hyb25vLUJyYWtlIExldmVyIENvbnNvbGVcbiAgICBjb25zdCBsZXZlclcgPSBjb21wYWN0ID8gMjA0IDogMjM2O1xuICAgIGNvbnN0IGxldmVySCA9IGNvbXBhY3QgPyA1OCA6IDcyO1xuICAgIHRoaXMubGV2ZXJDb250YWluZXIuc2V0UG9zaXRpb24obGV2ZXJYLCBNYXRoLm1pbihsZXZlclksIHBsYXlCb3QgLSBsZXZlckggLyAyIC0gNCkpO1xuICAgIHRoaXMubGV2ZXJIaXRab25lLnNldFNpemUobGV2ZXJXLCBsZXZlckgpO1xuICAgIHRoaXMubGV2ZXJTcHJpdGUuc2V0UG9zaXRpb24oLWxldmVyVyAvIDIgKyAoY29tcGFjdCA/IDMyIDogMzgpLCAwKTtcbiAgICB0aGlzLmxldmVyU3ByaXRlLnNldERpc3BsYXlTaXplKGxldmVySCAqIDEuNDgsIGxldmVySCAqIDEuNDgpO1xuICAgIHRoaXMubGV2ZXJUaXRsZVRleHQuc2V0UG9zaXRpb24oLWxldmVyVyAvIDIgKyAoY29tcGFjdCA/IDY0IDogNzYpLCAtTWF0aC5yb3VuZChsZXZlckggKiAwLjIyKSk7XG4gICAgdGhpcy5sZXZlclRpdGxlVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKTtcbiAgICB0aGlzLmxldmVyU3ViVGV4dC5zZXRQb3NpdGlvbigtbGV2ZXJXIC8gMiArIChjb21wYWN0ID8gNjQgOiA3NiksIDApO1xuICAgIHRoaXMubGV2ZXJTdWJUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTBweCcgOiAnMTFweCcpO1xuICAgIHRoaXMucmVkcmF3Q2hyb25vQ29uc29sZShsZXZlclcsIGxldmVySCk7XG5cbiAgICAvLyBUb3AgSFVEXG4gICAgdGhpcy5sYXlvdXRUb3BIdWQodywgdG9wSCwgY29tcGFjdCk7XG5cbiAgICAvLyBUb2FzdCBiYW5uZXIgcG9zaXRpb25lZCBjbGVhbmx5IGFib3ZlIGNvbnZleW9yXG4gICAgY29uc3QgdG9hc3RZID0gTWF0aC5yb3VuZChwbGF5VG9wICsgTWF0aC5tYXgoMzAsIChiZWx0WSAtIGJlbHRIIC8gMiAtIHBsYXlUb3ApICogMC40OCkpO1xuICAgIHRoaXMudG9hc3RDb250YWluZXIuc2V0UG9zaXRpb24oTWF0aC5yb3VuZChodWJYICogMC41NiksIHRvYXN0WSk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIGFjdGl2ZSAmIGRlbW8gdG9rZW5zIHRvIG1hdGNoIG5ldyBiZWx0IGdlb21ldHJ5XG4gICAgZm9yIChjb25zdCB0b2sgb2YgWy4uLnRoaXMuYWN0aXZlVG9rZW5zLCAuLi50aGlzLmRlbW9Ub2tlbnNdKSB7XG4gICAgICB0aGlzLnBvc2l0aW9uVG9rZW4odG9rKTtcbiAgICB9XG4gICAgdGhpcy5kcmF3VmF1bHREb29yR2F1Z2UoKTtcbiAgICB0aGlzLmRyYXdJbnNwZWN0aW9uUmV0aWNsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRUb3BIdWQodzogbnVtYmVyLCB0b3BIOiBudW1iZXIsIGNvbXBhY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZEJnR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5odWRCZ0dmeC5maWxsU3R5bGUoMHgwNzE1MjAsIDAuOTIpO1xuICAgIHRoaXMuaHVkQmdHZnguZmlsbFJlY3QoMCwgMCwgdywgdG9wSCk7XG4gICAgdGhpcy5odWRCZ0dmeC5saW5lU3R5bGUoMiwgMHhkNGE4NGYsIDAuOSk7XG4gICAgdGhpcy5odWRCZ0dmeC5saW5lQmV0d2VlbigwLCB0b3BILCB3LCB0b3BIKTtcblxuICAgIGNvbnN0IGxlZnRTYWZlID0gdGhpcy5pc0NvYXJzZVBvaW50ZXIgPyA1NCA6IDE4O1xuICAgIHRoaXMuaHVkVmF1bHRUZXh0LnNldFBvc2l0aW9uKGxlZnRTYWZlLCB0b3BIIC8gMik7XG4gICAgdGhpcy5odWRWYXVsdFRleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxNHB4JyA6ICcxOHB4Jyk7XG5cbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRQb3NpdGlvbihNYXRoLnJvdW5kKHcgKiAwLjQ3KSwgdG9wSCAvIDIgLSA3KTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzE1cHgnIDogJzE4cHgnKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0UG9zaXRpb24oTWF0aC5yb3VuZCh3ICogMC40NyksIHRvcEggLyAyICsgMTIpO1xuICAgIHRoaXMuaHVkU3RyZWFrVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKTtcblxuICAgIGNvbnN0IG11dGVYID0gdyAtIDQ4O1xuICAgIGNvbnN0IGxlZGdlclggPSBtdXRlWCAtIDk2O1xuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lci5zZXRQb3NpdGlvbihtdXRlWCwgdG9wSCAvIDIpO1xuICAgIHRoaXMubGVkZ2VyQnRuQ29udGFpbmVyLnNldFBvc2l0aW9uKGxlZGdlclgsIHRvcEggLyAyKTtcblxuICAgIHRoaXMubXV0ZUJ0bkJnLmNsZWFyKCk7XG4gICAgdGhpcy5tdXRlQnRuQmcuZmlsbFN0eWxlKDB4MTAyOTM4LCAxKTtcbiAgICB0aGlzLm11dGVCdG5CZy5maWxsUm91bmRlZFJlY3QoLTM2LCAtMTUsIDcyLCAzMCwgNik7XG4gICAgdGhpcy5tdXRlQnRuQmcubGluZVN0eWxlKDEuNSwgMHg4ZWE5OWYsIDAuOCk7XG4gICAgdGhpcy5tdXRlQnRuQmcuc3Ryb2tlUm91bmRlZFJlY3QoLTM2LCAtMTUsIDcyLCAzMCwgNik7XG5cbiAgICB0aGlzLmxlZGdlckJ0bkJnLmNsZWFyKCk7XG4gICAgdGhpcy5sZWRnZXJCdG5CZy5maWxsU3R5bGUoMHgxMjMzMzgsIDEpO1xuICAgIHRoaXMubGVkZ2VyQnRuQmcuZmlsbFJvdW5kZWRSZWN0KC01NCwgLTE1LCAxMDgsIDMwLCA2KTtcbiAgICB0aGlzLmxlZGdlckJ0bkJnLmxpbmVTdHlsZSgxLjUsIDB4ZDRhODRmLCAwLjg1KTtcbiAgICB0aGlzLmxlZGdlckJ0bkJnLnN0cm9rZVJvdW5kZWRSZWN0KC01NCwgLTE1LCAxMDgsIDMwLCA2KTtcblxuICAgIHRoaXMucmVkcmF3SW50ZWdyaXR5U2VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3SW50ZWdyaXR5U2VhbHMoKTogdm9pZCB7XG4gICAgY29uc3QgeyB3LCB0b3BIIH0gPSB0aGlzLmxheW91dEdlbztcbiAgICB0aGlzLmh1ZFNlYWxzR2Z4LmNsZWFyKCk7XG4gICAgY29uc3Qgc3RhcnRYID0gdyAtIDI2MDtcbiAgICBjb25zdCBjeSA9IHRvcEggLyAyO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCBjeCA9IHN0YXJ0WCArIGkgKiAyNDtcbiAgICAgIGNvbnN0IGludGFjdCA9IGkgPCB0aGlzLmxpdmVzO1xuICAgICAgdGhpcy5odWRTZWFsc0dmeC5maWxsU3R5bGUoaW50YWN0ID8gMHhkNGE4NGYgOiAweDI0MzQ0MCwgMSk7XG4gICAgICB0aGlzLmh1ZFNlYWxzR2Z4LmZpbGxDaXJjbGUoY3gsIGN5LCA4KTtcbiAgICAgIHRoaXMuaHVkU2VhbHNHZnguZmlsbFN0eWxlKGludGFjdCA/IDB4MTBiOTgxIDogMHgxMTFjMjQsIDEpO1xuICAgICAgdGhpcy5odWRTZWFsc0dmeC5maWxsQ2lyY2xlKGN4LCBjeSwgNC41KTtcbiAgICAgIHRoaXMuaHVkU2VhbHNHZngubGluZVN0eWxlKDEuNSwgaW50YWN0ID8gMHhmZWYwOGEgOiAweDQ3NTU2OSwgMC45KTtcbiAgICAgIHRoaXMuaHVkU2VhbHNHZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgOCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2h1dGVQaXBlcygpOiB2b2lkIHtcbiAgICBjb25zdCB7IGh1YlgsIGJlbHRZLCBkb29yWCwgZG9vclkgfSA9IHRoaXMubGF5b3V0R2VvO1xuICAgIHRoaXMucGlwZXNHZnguY2xlYXIoKTtcblxuICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdhdGVzKSB7XG4gICAgICBjb25zdCB0YXJnZXRYID0gZy54IC0gZy53IC8gMjtcbiAgICAgIGNvbnN0IHRhcmdldFkgPSBnLnk7XG4gICAgICAvLyBPdXRlciBicmFzcyBwaXBlIGNhc2luZ1xuICAgICAgdGhpcy5waXBlc0dmeC5saW5lU3R5bGUoMTQsIDB4MjczOTQ0LCAwLjkyKTtcbiAgICAgIHRoaXMucGlwZXNHZngubGluZUJldHdlZW4oaHViWCwgYmVsdFksIHRhcmdldFgsIHRhcmdldFkpO1xuICAgICAgdGhpcy5waXBlc0dmeC5saW5lU3R5bGUoOSwgMHg3YzVkMjYsIDAuNzgpO1xuICAgICAgdGhpcy5waXBlc0dmeC5saW5lQmV0d2VlbihodWJYLCBiZWx0WSwgdGFyZ2V0WCwgdGFyZ2V0WSk7XG4gICAgICB0aGlzLnBpcGVzR2Z4LmxpbmVTdHlsZSgyLCBnLnJ1bGUuY29sb3JJbnQsIDAuNSk7XG4gICAgICB0aGlzLnBpcGVzR2Z4LmxpbmVCZXR3ZWVuKGh1YlgsIGJlbHRZLCB0YXJnZXRYLCB0YXJnZXRZKTtcblxuICAgICAgLy8gT3V0cHV0IGZlZWQgcGlwZSBpbnRvIHZhdWx0IGRvb3JcbiAgICAgIGNvbnN0IHJpZ2h0WCA9IGcueCArIGcudyAvIDI7XG4gICAgICB0aGlzLnBpcGVzR2Z4LmxpbmVTdHlsZSg4LCAweDFmMzEzYiwgMC44NSk7XG4gICAgICB0aGlzLnBpcGVzR2Z4LmxpbmVCZXR3ZWVuKHJpZ2h0WCwgdGFyZ2V0WSwgZG9vclgsIGRvb3JZKTtcbiAgICAgIHRoaXMucGlwZXNHZngubGluZVN0eWxlKDIsIDB4ZDRhODRmLCAwLjM1KTtcbiAgICAgIHRoaXMucGlwZXNHZngubGluZUJldHdlZW4ocmlnaHRYLCB0YXJnZXRZLCBkb29yWCwgZG9vclkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3R2F0ZShnOiBHYXRlQnV0dG9uVUkpOiB2b2lkIHtcbiAgICBnLmJnLmNsZWFyKCk7XG4gICAgY29uc3QgaHcgPSBnLncgLyAyO1xuICAgIGNvbnN0IGhoID0gZy5oIC8gMjtcblxuICAgIC8vIERlZXAgZW5hbWVsIHBsYXRlXG4gICAgZy5iZy5maWxsU3R5bGUoMHgwYjIwMmMsIDAuOTUpO1xuICAgIGcuYmcuZmlsbFJvdW5kZWRSZWN0KC1odywgLWhoLCBnLncsIGcuaCwgOSk7XG5cbiAgICAvLyBTdWJ0bGUgY29sb3JlZCBsZWZ0IGFjY2VudCBiYXJcbiAgICBnLmJnLmZpbGxTdHlsZShnLnJ1bGUuY29sb3JJbnQsIDAuODUpO1xuICAgIGcuYmcuZmlsbFJvdW5kZWRSZWN0KC1odywgLWhoLCA2LCBnLmgsIHsgdGw6IDksIGJsOiA5LCB0cjogMCwgYnI6IDAgfSk7XG5cbiAgICAvLyBGbGFzaCBvdmVybGF5XG4gICAgaWYgKGcuZmxhc2hBbHBoYSA+IDAuMDEpIHtcbiAgICAgIGcuYmcuZmlsbFN0eWxlKGcuZmxhc2hDb2xvciwgZy5mbGFzaEFscGhhKTtcbiAgICAgIGcuYmcuZmlsbFJvdW5kZWRSZWN0KC1odywgLWhoLCBnLncsIGcuaCwgOSk7XG4gICAgfVxuXG4gICAgLy8gQnJ1c2hlZCBicmFzcyBmcmFtZVxuICAgIGcuYmcubGluZVN0eWxlKDIuMiwgZy5mbGFzaEFscGhhID4gMC4yID8gZy5mbGFzaENvbG9yIDogMHhkNGE4NGYsIDAuOTIpO1xuICAgIGcuYmcuc3Ryb2tlUm91bmRlZFJlY3QoLWh3LCAtaGgsIGcudywgZy5oLCA5KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3Q2hyb25vQ29uc29sZShsZXZlclcgPSAyMjAsIGxldmVySCA9IDY4KTogdm9pZCB7XG4gICAgY29uc3QgaHcgPSBsZXZlclcgLyAyO1xuICAgIGNvbnN0IGhoID0gbGV2ZXJIIC8gMjtcbiAgICBjb25zdCByZWFkeSA9IHRoaXMuY2hyb25vQ2hhcmdlID49IDAuOTk5ICYmIHRoaXMuY2hyb25vQWN0aXZlVGltZXIgPD0gMDtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmNocm9ub0FjdGl2ZVRpbWVyID4gMDtcblxuICAgIHRoaXMubGV2ZXJCZ0dmeC5jbGVhcigpO1xuICAgIHRoaXMubGV2ZXJCZ0dmeC5maWxsU3R5bGUoYWN0aXZlID8gMHgxMjMyNGEgOiAweDBiMWYyYiwgMC45NCk7XG4gICAgdGhpcy5sZXZlckJnR2Z4LmZpbGxSb3VuZGVkUmVjdCgtaHcsIC1oaCwgbGV2ZXJXLCBsZXZlckgsIDEwKTtcbiAgICB0aGlzLmxldmVyQmdHZngubGluZVN0eWxlKDIsIGFjdGl2ZSA/IDB4MzhiZGY4IDogcmVhZHkgPyAweDEwYjk4MSA6IDB4OWI3OTM4LCAwLjkyKTtcbiAgICB0aGlzLmxldmVyQmdHZnguc3Ryb2tlUm91bmRlZFJlY3QoLWh3LCAtaGgsIGxldmVyVywgbGV2ZXJILCAxMCk7XG5cbiAgICAvLyBMZXZlciBzcHJpdGUgc3RhdGU6IDAgPSBVUCAocmVhZHkpLCAxID0gRE9XTiAoZW5nYWdlZClcbiAgICB0aGlzLmxldmVyU3ByaXRlLnNldEZyYW1lKGFjdGl2ZSA/IDEgOiAwKTtcblxuICAgIC8vIENoYXJnZSBiYXJcbiAgICB0aGlzLmxldmVyQ2hhcmdlR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgYmFyWCA9IC1odyArIChsZXZlclcgPCAyMTUgPyA2NCA6IDc2KTtcbiAgICBjb25zdCBiYXJZID0gTWF0aC5yb3VuZChoaCAqIDAuNDIpO1xuICAgIGNvbnN0IGJhclcgPSBsZXZlclcgLSAoYmFyWCArIGh3KSAtIDE0O1xuICAgIGNvbnN0IGJhckggPSA4O1xuXG4gICAgdGhpcy5sZXZlckNoYXJnZUdmeC5maWxsU3R5bGUoMHgwNjExMTksIDEpO1xuICAgIHRoaXMubGV2ZXJDaGFyZ2VHZnguZmlsbFJvdW5kZWRSZWN0KGJhclgsIGJhclksIGJhclcsIGJhckgsIDQpO1xuXG4gICAgY29uc3QgZmlsbFJhdGlvID0gYWN0aXZlXG4gICAgICA/IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuY2hyb25vQWN0aXZlVGltZXIgLyB0aGlzLmNocm9ub0R1cmF0aW9uLCAwLCAxKVxuICAgICAgOiBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmNocm9ub0NoYXJnZSwgMCwgMSk7XG4gICAgY29uc3QgZmlsbENvbG9yID0gYWN0aXZlID8gMHgzOGJkZjggOiByZWFkeSA/IDB4MTBiOTgxIDogMHhkNGE4NGY7XG4gICAgaWYgKGZpbGxSYXRpbyA+IDAuMDEpIHtcbiAgICAgIHRoaXMubGV2ZXJDaGFyZ2VHZnguZmlsbFN0eWxlKGZpbGxDb2xvciwgMSk7XG4gICAgICB0aGlzLmxldmVyQ2hhcmdlR2Z4LmZpbGxSb3VuZGVkUmVjdChiYXJYLCBiYXJZLCBNYXRoLm1heCg0LCBiYXJXICogZmlsbFJhdGlvKSwgYmFySCwgNCk7XG4gICAgfVxuXG4gICAgaWYgKGFjdGl2ZSkge1xuICAgICAgdGhpcy5sZXZlclN1YlRleHQuc2V0VGV4dCgnU0xPVy1NTyBFTkdBR0VEIScpO1xuICAgICAgdGhpcy5sZXZlclN1YlRleHQuc2V0Q29sb3IoJyM3ZGQzZmMnKTtcbiAgICB9IGVsc2UgaWYgKHJlYWR5KSB7XG4gICAgICB0aGlzLmxldmVyU3ViVGV4dC5zZXRUZXh0KHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1JFQURZIFx1MDBCNyBUQVAgTEVWRVInIDogJ1JFQURZIFx1MDBCNyBbU1BBQ0VdJyk7XG4gICAgICB0aGlzLmxldmVyU3ViVGV4dC5zZXRDb2xvcignIzZlZTdiNycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxldmVyU3ViVGV4dC5zZXRUZXh0KGBDSEFSR0lORyAke01hdGguZmxvb3IodGhpcy5jaHJvbm9DaGFyZ2UgKiAxMDApfSVgKTtcbiAgICAgIHRoaXMubGV2ZXJTdWJUZXh0LnNldENvbG9yKCcjZDRhODRmJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SW5zcGVjdGlvblJldGljbGUoKTogdm9pZCB7XG4gICAgY29uc3QgeyBodWJYLCBiZWx0WSwgYmVsdEggfSA9IHRoaXMubGF5b3V0R2VvO1xuICAgIHRoaXMucmV0aWNsZUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IHpvbmVXID0gTWF0aC5taW4oMjIwLCBodWJYICogMC40KTtcbiAgICBjb25zdCB6b25lSCA9IGJlbHRIICsgMTA7XG4gICAgY29uc3Qgem9uZVggPSBodWJYIC0gem9uZVcgLSAyNjtcbiAgICBjb25zdCB6b25lWSA9IGJlbHRZIC0gem9uZUggLyAyO1xuXG4gICAgY29uc3QgY29sb3IgPVxuICAgICAgdGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA+IDBcbiAgICAgICAgPyAweGY0M2Y1ZVxuICAgICAgICA6IHRoaXMuY2hyb25vQWN0aXZlVGltZXIgPiAwXG4gICAgICAgID8gMHgzOGJkZjhcbiAgICAgICAgOiAweGY1OWUwYjtcblxuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lU3R5bGUoMi41LCBjb2xvciwgMC43Mik7XG4gICAgLy8gQ29ybmVyIGJyYWNrZXRzIGFyb3VuZCBpbnNwZWN0aW9uIHdlbGQgem9uZVxuICAgIGNvbnN0IGMgPSAxNjtcbiAgICAvLyBUb3AtbGVmdFxuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lQmV0d2Vlbih6b25lWCwgem9uZVksIHpvbmVYICsgYywgem9uZVkpO1xuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lQmV0d2Vlbih6b25lWCwgem9uZVksIHpvbmVYLCB6b25lWSArIGMpO1xuICAgIC8vIFRvcC1yaWdodFxuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lQmV0d2Vlbih6b25lWCArIHpvbmVXLCB6b25lWSwgem9uZVggKyB6b25lVyAtIGMsIHpvbmVZKTtcbiAgICB0aGlzLnJldGljbGVHZngubGluZUJldHdlZW4oem9uZVggKyB6b25lVywgem9uZVksIHpvbmVYICsgem9uZVcsIHpvbmVZICsgYyk7XG4gICAgLy8gQm90dG9tLWxlZnRcbiAgICB0aGlzLnJldGljbGVHZngubGluZUJldHdlZW4oem9uZVgsIHpvbmVZICsgem9uZUgsIHpvbmVYICsgYywgem9uZVkgKyB6b25lSCk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LmxpbmVCZXR3ZWVuKHpvbmVYLCB6b25lWSArIHpvbmVILCB6b25lWCwgem9uZVkgKyB6b25lSCAtIGMpO1xuICAgIC8vIEJvdHRvbS1yaWdodFxuICAgIHRoaXMucmV0aWNsZUdmeC5saW5lQmV0d2Vlbih6b25lWCArIHpvbmVXLCB6b25lWSArIHpvbmVILCB6b25lWCArIHpvbmVXIC0gYywgem9uZVkgKyB6b25lSCk7XG4gICAgdGhpcy5yZXRpY2xlR2Z4LmxpbmVCZXR3ZWVuKHpvbmVYICsgem9uZVcsIHpvbmVZICsgem9uZUgsIHpvbmVYICsgem9uZVcsIHpvbmVZICsgem9uZUggLSBjKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ZhdWx0RG9vckdhdWdlKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgZG9vclgsIGRvb3JZLCBkb29yUmFkaXVzIH0gPSB0aGlzLmxheW91dEdlbztcbiAgICB0aGlzLnZhdWx0R2F1Z2VHZnguY2xlYXIoKTtcblxuICAgIC8vIFJlY2Vzc2VkIGdhdWdlIGJhY2tkcm9wIHJpbmdcbiAgICBjb25zdCByaW5nUiA9IGRvb3JSYWRpdXMgKyAxMDtcbiAgICB0aGlzLnZhdWx0R2F1Z2VHZngubGluZVN0eWxlKDgsIDB4MDkxOTI0LCAwLjkyKTtcbiAgICB0aGlzLnZhdWx0R2F1Z2VHZnguc3Ryb2tlQ2lyY2xlKGRvb3JYLCBkb29yWSwgcmluZ1IpO1xuXG4gICAgLy8gVGltZXIgYXJjXG4gICAgY29uc3QgdGltZVJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy50aW1lTGVmdCAvIHRoaXMudmF1bHRDb25maWcudGltZUxpbWl0U2VjLCAwLCAxKTtcbiAgICBjb25zdCB0aW1lckNvbG9yID0gdGltZVJhdGlvID4gMC4zNSA/IDB4MTBiOTgxIDogdGltZVJhdGlvID4gMC4xOCA/IDB4ZjU5ZTBiIDogMHhmNDNmNWU7XG4gICAgaWYgKHRpbWVSYXRpbyA+IDAuMDA1KSB7XG4gICAgICB0aGlzLnZhdWx0R2F1Z2VHZngubGluZVN0eWxlKDYsIHRpbWVyQ29sb3IsIDAuOTUpO1xuICAgICAgdGhpcy52YXVsdEdhdWdlR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy52YXVsdEdhdWdlR2Z4LmFyYyhcbiAgICAgICAgZG9vclgsXG4gICAgICAgIGRvb3JZLFxuICAgICAgICByaW5nUixcbiAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAtTWF0aC5QSSAvIDIgKyBNYXRoLlBJICogMiAqIHRpbWVSYXRpbyxcbiAgICAgICAgZmFsc2UsXG4gICAgICApO1xuICAgICAgdGhpcy52YXVsdEdhdWdlR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBMb2NrIHByb2dyZXNzIHBpcHMgYXJvdW5kIG91dGVyIGVkZ2VcbiAgICBjb25zdCB0b3RhbFBpcHMgPSB0aGlzLnZhdWx0Q29uZmlnLnRhcmdldFdlbGRzO1xuICAgIGNvbnN0IHBpcFIgPSByaW5nUiArIDEwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdG90YWxQaXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IC1NYXRoLlBJIC8gMiArIChpIC8gdG90YWxQaXBzKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgcHggPSBkb29yWCArIE1hdGguY29zKGFuZykgKiBwaXBSO1xuICAgICAgY29uc3QgcHkgPSBkb29yWSArIE1hdGguc2luKGFuZykgKiBwaXBSO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBpIDwgdGhpcy53ZWxkc0RvbmU7XG4gICAgICB0aGlzLnZhdWx0R2F1Z2VHZnguZmlsbFN0eWxlKHVubG9ja2VkID8gMHhmYmJmMjQgOiAweDFlMzI0MCwgMSk7XG4gICAgICB0aGlzLnZhdWx0R2F1Z2VHZnguZmlsbENpcmNsZShweCwgcHksIHVubG9ja2VkID8gNC4yIDogMyk7XG4gICAgICBpZiAodW5sb2NrZWQpIHtcbiAgICAgICAgdGhpcy52YXVsdEdhdWdlR2Z4LmxpbmVTdHlsZSgxLjIsIDB4ZmVmOWMzLCAwLjk1KTtcbiAgICAgICAgdGhpcy52YXVsdEdhdWdlR2Z4LnN0cm9rZUNpcmNsZShweCwgcHksIDQuMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVhZG91dCBwbGFxdWUgYmVsb3cgdmF1bHQgZG9vclxuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmxheW91dEdlby5oIDwgNDgwIHx8IHRoaXMubGF5b3V0R2VvLncgPCA4NjA7XG4gICAgY29uc3QgcGxhcXVlVyA9IE1hdGgubWF4KDExMCwgZG9vclJhZGl1cyAqIDEuNzIpO1xuICAgIGNvbnN0IHBsYXF1ZUggPSBjb21wYWN0ID8gNDYgOiA1NDtcbiAgICBjb25zdCBwbGFxdWVZID0gZG9vclkgKyBkb29yUmFkaXVzICsgKGNvbXBhY3QgPyAzMiA6IDQwKTtcbiAgICB0aGlzLnZhdWx0R2F1Z2VHZnguZmlsbFN0eWxlKDB4MDkxYjI3LCAwLjk1KTtcbiAgICB0aGlzLnZhdWx0R2F1Z2VHZnguZmlsbFJvdW5kZWRSZWN0KGRvb3JYIC0gcGxhcXVlVyAvIDIsIHBsYXF1ZVkgLSBwbGFxdWVIIC8gMiwgcGxhcXVlVywgcGxhcXVlSCwgOCk7XG4gICAgdGhpcy52YXVsdEdhdWdlR2Z4LmxpbmVTdHlsZSgxLjgsIDB4ZDRhODRmLCAwLjg1KTtcbiAgICB0aGlzLnZhdWx0R2F1Z2VHZnguc3Ryb2tlUm91bmRlZFJlY3QoZG9vclggLSBwbGFxdWVXIC8gMiwgcGxhcXVlWSAtIHBsYXF1ZUggLyAyLCBwbGFxdWVXLCBwbGFxdWVILCA4KTtcblxuICAgIGNvbnN0IHNlY3MgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy50aW1lTGVmdCkpO1xuICAgIGNvbnN0IG1tID0gU3RyaW5nKE1hdGguZmxvb3Ioc2VjcyAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICBjb25zdCBzcyA9IFN0cmluZyhzZWNzICUgNjApLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgdGhpcy5kb29yVGltZXJUZXh0LnNldFRleHQoYCR7bW19OiR7c3N9YCk7XG4gICAgdGhpcy5kb29yVGltZXJUZXh0LnNldENvbG9yKHRpbWVSYXRpbyA8PSAwLjE4ID8gJyNmZGE0YWYnIDogJyNmOGUyYTQnKTtcbiAgICB0aGlzLmRvb3JMb2NrVGV4dC5zZXRUZXh0KGAke3RoaXMud2VsZHNEb25lfSAvICR7dGhpcy52YXVsdENvbmZpZy50YXJnZXRXZWxkc30gV0VMRFNgKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JlbHRTdGF0dXNPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IHsgaHViWCwgYmVsdFksIGJlbHRIIH0gPSB0aGlzLmxheW91dEdlbztcbiAgICB0aGlzLmJlbHRPdmVybGF5R2Z4LmNsZWFyKCk7XG5cbiAgICBpZiAodGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA+IDAgfHwgdGhpcy5vdmVyZHJpdmVXYXJuaW5nVGltZXIgPiAwKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNCArIDAuNCAqIE1hdGguc2luKHRoaXMudGltZS5ub3cgKiAwLjAyKTtcbiAgICAgIGNvbnN0IGNvbG9yID0gdGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA+IDAgPyAweGY0M2Y1ZSA6IDB4ZjU5ZTBiO1xuICAgICAgdGhpcy5iZWx0T3ZlcmxheUdmeC5saW5lU3R5bGUoNCwgY29sb3IsIHB1bHNlKTtcbiAgICAgIHRoaXMuYmVsdE92ZXJsYXlHZngubGluZUJldHdlZW4oMCwgYmVsdFkgLSBiZWx0SCAvIDIgKyAyLCBodWJYIC0gMTgsIGJlbHRZIC0gYmVsdEggLyAyICsgMik7XG4gICAgICB0aGlzLmJlbHRPdmVybGF5R2Z4LmxpbmVCZXR3ZWVuKDAsIGJlbHRZICsgYmVsdEggLyAyIC0gMiwgaHViWCAtIDE4LCBiZWx0WSArIGJlbHRIIC8gMiAtIDIpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jaHJvbm9BY3RpdmVUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYmVsdE92ZXJsYXlHZnguZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjEyKTtcbiAgICAgIHRoaXMuYmVsdE92ZXJsYXlHZnguZmlsbFJlY3QoMCwgYmVsdFkgLSBiZWx0SCAvIDIsIGh1YlggLSAxNiwgYmVsdEgpO1xuICAgICAgdGhpcy5iZWx0T3ZlcmxheUdmeC5saW5lU3R5bGUoMywgMHgzOGJkZjgsIDAuNzgpO1xuICAgICAgdGhpcy5iZWx0T3ZlcmxheUdmeC5saW5lQmV0d2VlbigwLCBiZWx0WSAtIGJlbHRIIC8gMiArIDIsIGh1YlggLSAxOCwgYmVsdFkgLSBiZWx0SCAvIDIgKyAyKTtcbiAgICAgIHRoaXMuYmVsdE92ZXJsYXlHZngubGluZUJldHdlZW4oMCwgYmVsdFkgKyBiZWx0SCAvIDIgLSAyLCBodWJYIC0gMTgsIGJlbHRZICsgYmVsdEggLyAyIC0gMik7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09IFBVQkxJQyBMSUZFQ1lDTEUgLyBDT05UUk9MIEFQSSA9PT1cblxuICBwdWJsaWMgc3RhcnRWYXVsdCh2YXVsdE51bWJlciA9IDEsIGtlZXBTY29yZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgdm9pZCB2YXVsdEF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICB0aGlzLmNsZWFyVG9rZW5zKHRoaXMuZGVtb1Rva2Vucyk7XG4gICAgdGhpcy5jbGVhclRva2Vucyh0aGlzLmFjdGl2ZVRva2Vucyk7XG5cbiAgICB0aGlzLnZhdWx0Q29uZmlnID0gZ2V0VmF1bHRDb25maWcodmF1bHROdW1iZXIpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgaWYgKCFrZWVwU2NvcmUpIHtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIH1cbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLndlbGRzRG9uZSA9IDA7XG4gICAgdGhpcy50b3RhbEF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmNvcnJlY3RBdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMudGltZUxlZnQgPSB0aGlzLnZhdWx0Q29uZmlnLnRpbWVMaW1pdFNlYztcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjI1OyAvLyBGaXJzdCB0b2tlbiBhcnJpdmVzIHJpZ2h0IGF3YXkhXG4gICAgdGhpcy5vdmVyZHJpdmVDb29sZG93biA9IHRoaXMudmF1bHRDb25maWcub3ZlcmRyaXZlSW50ZXJ2YWxTZWM7XG4gICAgdGhpcy5vdmVyZHJpdmVXYXJuaW5nVGltZXIgPSAwO1xuICAgIHRoaXMub3ZlcmRyaXZlQWN0aXZlVGltZXIgPSAwO1xuICAgIHRoaXMuY2hyb25vQ2hhcmdlID0gMS4wO1xuICAgIHRoaXMuY2hyb25vQWN0aXZlVGltZXIgPSAwO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IDA7XG4gICAgdGhpcy50b2FzdENvbnRhaW5lci5zZXRBbHBoYSgwKTtcblxuICAgIHRoaXMucmVmaWxsV29yZEJhZygpO1xuICAgIGNvbnN0IGZpcnN0V29yZCA9IHRoaXMuZHJhd05leHRXb3JkKCk7XG4gICAgdGhpcy5hY3RpdmVUb2tlbnMucHVzaCh0aGlzLmNyZWF0ZVRva2VuRGlzcGxheShmaXJzdFdvcmQsIDAuMjQpKTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSB0aGlzLnZhdWx0Q29uZmlnLnNwYXduSW50ZXJ2YWxTZWMgKiAwLjcyO1xuICAgIHRoaXMudXBkYXRlSHVkVGV4dHMoKTtcbiAgICB0aGlzLnJlZHJhd0ludGVncml0eVNlYWxzKCk7XG4gICAgdGhpcy5kcmF3VmF1bHREb29yR2F1Z2UoKTtcbiAgICB0aGlzLnJlZHJhd0Nocm9ub0NvbnNvbGUoKTtcbiAgICB0aGlzLmRyYXdJbnNwZWN0aW9uUmV0aWNsZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJPdmVyZHJpdmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLm92ZXJkcml2ZVdhcm5pbmdUaW1lciA9IDEuNDU7XG4gICAgdGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA9IDA7XG4gICAgdmF1bHRBdWRpby5wbGF5T3ZlcmRyaXZlU2lyZW4oKTtcbiAgICB0aGlzLnNob3dUb2FzdCgnXHUyNkExIE9WRVJEUklWRSBTVVJHRSBJTkNPTUlORyEgXHUyNkExJywgJ0NvbnZleW9yIHNwZWVkIHN1cmdlIGluIDEuNXMgXHUyMDE0IGJyYWNlIHRoZSBDaHJvbm8tQnJha2UhJywgMHhmNTllMGIsIGZhbHNlLCAyLjIpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDaHJvbm8oKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5jaHJvbm9BY3RpdmVUaW1lciA+IDAgfHwgdGhpcy5jaHJvbm9DaGFyZ2UgPCAwLjk5OSkgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuY2hyb25vQ2hhcmdlID0gMDtcbiAgICB0aGlzLmNocm9ub0FjdGl2ZVRpbWVyID0gdGhpcy5jaHJvbm9EdXJhdGlvbjtcbiAgICB2YXVsdEF1ZGlvLnBsYXlDaHJvbm9MZXZlcigpO1xuICAgIHRoaXMuc2hvd1RvYXN0KCdDSFJPTk8tQlJBS0UgRU5HQUdFRCcsICdCZWx0IHNsb3dlZCB0byAzNSUgXHUyMDE0IGluc3BlY3Qgdm93ZWwtY29uc29uYW50ICYgc3RyZXNzIGN1ZXMhJywgMHgzOGJkZjgsIGZhbHNlLCAyLjQpO1xuICAgIHRoaXMucmVkcmF3Q2hyb25vQ29uc29sZSgpO1xuICAgIHRoaXMuZHJhd0luc3BlY3Rpb25SZXRpY2xlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgcm91dGVHYXRlKHJ1bGVJZDogUnVsZUlkKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBnYXRlID0gdGhpcy5nYXRlcy5maW5kKChnKSA9PiBnLnJ1bGUuaWQgPT09IHJ1bGVJZCk7XG4gICAgaWYgKCFnYXRlKSByZXR1cm4gZmFsc2U7XG5cbiAgICBnYXRlLmZsYXNoQWxwaGEgPSAwLjU1O1xuICAgIGdhdGUuZmxhc2hDb2xvciA9IGdhdGUucnVsZS5jb2xvckludDtcbiAgICB2YXVsdEF1ZGlvLnBsYXlHYXRlU3dpdGNoKCk7XG5cbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdldExlYWRpbmdUb2tlbigpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0YXJnZXQucm91dGVkID0gdHJ1ZTtcbiAgICBjb25zdCBpZHggPSB0aGlzLmFjdGl2ZVRva2Vucy5pbmRleE9mKHRhcmdldCk7XG4gICAgaWYgKGlkeCA+PSAwKSB0aGlzLmFjdGl2ZVRva2Vucy5zcGxpY2UoaWR4LCAxKTtcblxuICAgIHRoaXMudG90YWxBdHRlbXB0cyArPSAxO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IHRhcmdldC5lbnRyeS5ydWxlID09PSBydWxlSWQ7XG5cbiAgICAvLyBBbmltYXRlIGluZ290IHNob290aW5nIGludG8gdGhlIGNob3NlbiBnYXRlIGNodXRlXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRhcmdldC5jb250YWluZXIsXG4gICAgICB4OiBnYXRlLnggLSBnYXRlLncgKiAwLjE1LFxuICAgICAgeTogZ2F0ZS55LFxuICAgICAgc2NhbGVYOiAwLjQ1LFxuICAgICAgc2NhbGVZOiAwLjQ1LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMjEwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0YXJnZXQuY29udGFpbmVyLmRlc3Ryb3koKSxcbiAgICB9KTtcblxuICAgIC8vIFB1bHNlIHRoZSBzb3J0ZXIgaHViXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuc29ydGVySHViLFxuICAgICAgYW5nbGU6IHRoaXMuc29ydGVySHViLmFuZ2xlICsgKGlzQ29ycmVjdCA/IDQ1IDogLTI1KSxcbiAgICAgIGR1cmF0aW9uOiAyMDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuaGFuZGxlQ29ycmVjdFdlbGQodGFyZ2V0LmVudHJ5LCBnYXRlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5oYW5kbGVXcm9uZ1dlbGQodGFyZ2V0LmVudHJ5LCBnYXRlLCBmYWxzZSk7XG4gICAgfVxuXG4gICAgLy8gRW5zdXJlIG5leHQgdG9rZW4gc3Bhd25zIHN3aWZ0bHkgaWYgYmVsdCBpcyBub3cgZW1wdHlcbiAgICBpZiAodGhpcy5hY3RpdmVUb2tlbnMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSBNYXRoLm1pbih0aGlzLnNwYXduVGltZXIsIDAuNTUpO1xuICAgIH1cbiAgICByZXR1cm4gaXNDb3JyZWN0O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb3JyZWN0V2VsZChlbnRyeTogV29yZEVudHJ5LCBnYXRlOiBHYXRlQnV0dG9uVUkpOiB2b2lkIHtcbiAgICB0aGlzLmNvcnJlY3RBdHRlbXB0cyArPSAxO1xuICAgIHRoaXMud2VsZHNEb25lICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICBjb25zdCBtdWx0aXBsaWVyID0gTWF0aC5taW4oNCwgMSArIE1hdGguZmxvb3IoKHRoaXMuc3RyZWFrIC0gMSkgLyAzKSk7XG4gICAgY29uc3QgYmFzZVB0cyA9IGVudHJ5LmlzRXhjZXB0aW9uQmFkZ2UgPyAyNTAgOiAxMDA7XG4gICAgY29uc3Qgc3VyZ2VCb251cyA9IHRoaXMub3ZlcmRyaXZlQWN0aXZlVGltZXIgPiAwID8gNTAgOiAwO1xuICAgIGNvbnN0IGdhaW5lZCA9IChiYXNlUHRzICsgc3VyZ2VCb251cykgKiBtdWx0aXBsaWVyO1xuICAgIHRoaXMuc2NvcmUgKz0gZ2FpbmVkO1xuXG4gICAgLy8gQm9udXMgQ2hyb25vLUJyYWtlIHJlY2hhcmdlIG9uIHN0cmVha3NcbiAgICBpZiAodGhpcy5jaHJvbm9BY3RpdmVUaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLmNocm9ub0NoYXJnZSA9IE1hdGgubWluKDEsIHRoaXMuY2hyb25vQ2hhcmdlICsgMC4wOCk7XG4gICAgfVxuXG4gICAgY29uc3QgaXNOZXdCYWRnZSA9IHZhdWx0U3RvcmFnZS5yZWNvcmRXZWxkKHRoaXMuc2NvcmUsIGVudHJ5LmJhZGdlSWQpO1xuICAgIGlmIChlbnRyeS5pc0V4Y2VwdGlvbkJhZGdlKSB7XG4gICAgICB2YXVsdEF1ZGlvLnBsYXlFeGNlcHRpb25CYWRnZSgpO1xuICAgICAgY29uc3QgdGl0bGUgPSBpc05ld0JhZGdlXG4gICAgICAgID8gYFx1MjYwNSBCQURHRSBVTkxPQ0tFRDogJHtlbnRyeS5iYWRnZVRpdGxlfSFgXG4gICAgICAgIDogYFx1MjYwNSAke2VudHJ5LndlbGRlZC50b1VwcGVyQ2FzZSgpfSAoKyR7Z2FpbmVkfSlgO1xuICAgICAgdGhpcy5zaG93VG9hc3QodGl0bGUsIGVudHJ5Lm1lbW9yeUhvb2sgfHwgZW50cnkuZXhwbGFuYXRpb24sIDB4ZmJiZjI0LCB0cnVlLCAzLjYpO1xuICAgICAgdm9pZCB2YXVsdFN0b3JhZ2UuY29tbWl0KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHZhdWx0QXVkaW8ucGxheVdlbGRTdWNjZXNzKHRoaXMuc3RyZWFrKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBcdTI3MTMgJHtlbnRyeS53ZWxkZWQudG9VcHBlckNhc2UoKX0gICgrJHtnYWluZWR9KWAsIGVudHJ5LmV4cGxhbmF0aW9uLCBnYXRlLnJ1bGUuY29sb3JJbnQsIGZhbHNlLCAyLjMpO1xuICAgIH1cblxuICAgIC8vIFNwYXJrIGJ1cnN0IGF0IGdhdGUgJiB2YXVsdCBkb29yXG4gICAgdGhpcy5lbWl0U3BhcmtzKGdhdGUueCAtIGdhdGUudyAqIDAuMywgZ2F0ZS55LCBlbnRyeS5pc0V4Y2VwdGlvbkJhZGdlID8gMHhmYmJmMjQgOiBnYXRlLnJ1bGUuY29sb3JJbnQsIDE4KTtcbiAgICB0aGlzLmVtaXRTcGFya3ModGhpcy5sYXlvdXRHZW8uZG9vclgsIHRoaXMubGF5b3V0R2VvLmRvb3JZLCAweGZiYmYyNCwgMTApO1xuXG4gICAgLy8gUm90YXRlIHZhdWx0IGhhbmR3aGVlbFxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnZhdWx0RG9vcixcbiAgICAgIGFuZ2xlOiB0aGlzLnZhdWx0RG9vci5hbmdsZSArIDYwLFxuICAgICAgZHVyYXRpb246IDMyMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxNCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIdWRUZXh0cygpO1xuICAgIHRoaXMuZHJhd1ZhdWx0RG9vckdhdWdlKCk7XG5cbiAgICAvLyBDaGVjayB2YXVsdCBjbGVhcmVkXG4gICAgaWYgKHRoaXMud2VsZHNEb25lID49IHRoaXMudmF1bHRDb25maWcudGFyZ2V0V2VsZHMpIHtcbiAgICAgIHRoaXMuY29tcGxldGVWYXVsdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlV3JvbmdXZWxkKGVudHJ5OiBXb3JkRW50cnksIGdhdGU6IEdhdGVCdXR0b25VSSB8IG51bGwsIGphbW1lZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gMyk7XG4gICAgdmF1bHRBdWRpby5wbGF5RXJyb3IoKTtcblxuICAgIGlmIChnYXRlKSB7XG4gICAgICBnYXRlLmZsYXNoQWxwaGEgPSAwLjc7XG4gICAgICBnYXRlLmZsYXNoQ29sb3IgPSAweGY0M2Y1ZTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNTAsIDAuMDA1KTtcbiAgICBjb25zdCBjb3JyZWN0UnVsZSA9IFJVTEVTLmZpbmQoKHIpID0+IHIuaWQgPT09IGVudHJ5LnJ1bGUpITtcbiAgICBjb25zdCBwcmVmaXggPSBqYW1tZWQgPyAnR0FURSBKQU1NRUQhJyA6IGBXUk9ORyBDSFVURSBcdTAwQjcgVVNFIFske2NvcnJlY3RSdWxlLmtleU51bX1dICR7Y29ycmVjdFJ1bGUuc2hvcnRMYWJlbH1gO1xuICAgIHRoaXMuc2hvd1RvYXN0KHByZWZpeCwgZW50cnkuZXhwbGFuYXRpb24sIDB4ZjQzZjVlLCBmYWxzZSwgMy42KTtcblxuICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoWzI1LCAzMCwgMjVdKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZFRleHRzKCk7XG4gICAgdGhpcy5yZWRyYXdJbnRlZ3JpdHlTZWFscygpO1xuICAgIHRoaXMuZHJhd1ZhdWx0RG9vckdhdWdlKCk7XG5cbiAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICB0aGlzLmVuZEdhbWUoJ1ZhdWx0IGludGVncml0eSBzZWFscyBydXB0dXJlZCBhZnRlciAzIG1pc3JvdXRlZCB3ZWxkcy4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlVmF1bHQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnY2xlYXJlZCc7XG4gICAgdGhpcy5jbGVhclRva2Vucyh0aGlzLmFjdGl2ZVRva2Vucyk7XG4gICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnRpbWVMZWZ0ICogMTUpO1xuICAgIHRoaXMuc2NvcmUgKz0gdGltZUJvbnVzO1xuICAgIHZhdWx0U3RvcmFnZS5yZWNvcmRWYXVsdENsZWFyKHRoaXMudmF1bHRDb25maWcudmF1bHROdW1iZXIgKyAxLCB0aGlzLnNjb3JlKTtcbiAgICB2YXVsdEF1ZGlvLnBsYXlWYXVsdFVubG9jaygpO1xuXG4gICAgdGhpcy5lbWl0U3BhcmtzKHRoaXMubGF5b3V0R2VvLmRvb3JYLCB0aGlzLmxheW91dEdlby5kb29yWSwgMHhmYmJmMjQsIDM0KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy52YXVsdERvb3IsXG4gICAgICBhbmdsZTogdGhpcy52YXVsdERvb3IuYW5nbGUgKyAyNDAsXG4gICAgICBkdXJhdGlvbjogNzUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgY29uc3QgYWNjID0gdGhpcy50b3RhbEF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuY29ycmVjdEF0dGVtcHRzIC8gdGhpcy50b3RhbEF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG4gICAgdGhpcy51cGRhdGVIdWRUZXh0cygpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblZhdWx0Q2xlYXJlZCh0aGlzLnZhdWx0Q29uZmlnLnZhdWx0TnVtYmVyLCB0aGlzLnZhdWx0Q29uZmlnLm5hbWUsIHRoaXMuc2NvcmUsIGFjYyk7XG4gIH1cblxuICBwcml2YXRlIGVuZEdhbWUocmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5jbGVhclRva2Vucyh0aGlzLmFjdGl2ZVRva2Vucyk7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB2YXVsdFN0b3JhZ2UuZGF0YS5oaWdoU2NvcmUpIHtcbiAgICAgIHZhdWx0U3RvcmFnZS5kYXRhLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgfVxuICAgIHZvaWQgdmF1bHRTdG9yYWdlLmNvbW1pdCgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkdhbWVPdmVyKHJlYXNvbiwgdGhpcy5zY29yZSwgdmF1bHRTdG9yYWdlLmRhdGEuaGlnaFNjb3JlLCB0aGlzLndlbGRzRG9uZSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdCh0aXRsZTogc3RyaW5nLCBib2R5OiBzdHJpbmcsIGFjY2VudENvbG9yOiBudW1iZXIsIHNob3dCYWRnZTogYm9vbGVhbiwgZHVyYXRpb24gPSAyLjUpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0VGl0bGUuc2V0VGV4dCh0aXRsZSk7XG4gICAgdGhpcy50b2FzdEJvZHkuc2V0VGV4dChib2R5KTtcbiAgICB0aGlzLnRvYXN0QmFkZ2VJY29uLnNldFZpc2libGUoc2hvd0JhZGdlKTtcblxuICAgIGNvbnN0IG1heFcgPSBNYXRoLm1pbih0aGlzLmxheW91dEdlby5odWJYICogMC45NiwgNDYwKTtcbiAgICB0aGlzLnRvYXN0Qm9keS5zZXRXb3JkV3JhcFdpZHRoKG1heFcgLSAoc2hvd0JhZGdlID8gNzQgOiAzMikpO1xuICAgIGNvbnN0IGJveFcgPSBNYXRoLm1heCgyODAsIE1hdGgubWluKG1heFcsIE1hdGgubWF4KHRoaXMudG9hc3RUaXRsZS53aWR0aCwgdGhpcy50b2FzdEJvZHkud2lkdGgpICsgKHNob3dCYWRnZSA/IDc4IDogMzgpKSk7XG4gICAgY29uc3QgYm94SCA9IE1hdGgubWF4KDU0LCB0aGlzLnRvYXN0VGl0bGUuaGVpZ2h0ICsgdGhpcy50b2FzdEJvZHkuaGVpZ2h0ICsgMjApO1xuXG4gICAgdGhpcy50b2FzdEJnLmNsZWFyKCk7XG4gICAgdGhpcy50b2FzdEJnLmZpbGxTdHlsZSgweDA3MTcyMiwgMC45NCk7XG4gICAgdGhpcy50b2FzdEJnLmZpbGxSb3VuZGVkUmVjdCgtYm94VyAvIDIsIC1ib3hIIC8gMiwgYm94VywgYm94SCwgMTApO1xuICAgIHRoaXMudG9hc3RCZy5saW5lU3R5bGUoMi4yLCBhY2NlbnRDb2xvciwgMC45NSk7XG4gICAgdGhpcy50b2FzdEJnLnN0cm9rZVJvdW5kZWRSZWN0KC1ib3hXIC8gMiwgLWJveEggLyAyLCBib3hXLCBib3hILCAxMCk7XG5cbiAgICBjb25zdCB0ZXh0T2Zmc2V0WCA9IHNob3dCYWRnZSA/IDIwIDogMDtcbiAgICB0aGlzLnRvYXN0QmFkZ2VJY29uLnNldFBvc2l0aW9uKC1ib3hXIC8gMiArIDI4LCAwKTtcbiAgICB0aGlzLnRvYXN0VGl0bGUuc2V0UG9zaXRpb24odGV4dE9mZnNldFgsIC1ib3hIICogMC4yKTtcbiAgICB0aGlzLnRvYXN0Qm9keS5zZXRQb3NpdGlvbih0ZXh0T2Zmc2V0WCwgYm94SCAqIDAuMTgpO1xuXG4gICAgdGhpcy50b2FzdFRpbWVyID0gZHVyYXRpb247XG4gICAgdGhpcy50b2FzdENvbnRhaW5lci5zZXRBbHBoYSgxKTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgdGludDogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZW1pdHRlciA9IHRoaXMuYWRkLnBhcnRpY2xlcyh4LCB5LCAnc3BhcmtfZG90Jywge1xuICAgICAgc3BlZWQ6IHsgbWluOiA2NSwgbWF4OiAyMzAgfSxcbiAgICAgIGFuZ2xlOiB7IG1pbjogMCwgbWF4OiAzNjAgfSxcbiAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjg1LCBlbmQ6IDAgfSxcbiAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgIGxpZmVzcGFuOiB7IG1pbjogMjYwLCBtYXg6IDUyMCB9LFxuICAgICAgdGludCxcbiAgICAgIGJsZW5kTW9kZTogJ0FERCcsXG4gICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgfSk7XG4gICAgZW1pdHRlci5zZXREZXB0aCgyNSk7XG4gICAgZW1pdHRlci5leHBsb2RlKGNvdW50KTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNjAwLCAoKSA9PiBlbWl0dGVyLmRlc3Ryb3koKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZFRleHRzKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkVmF1bHRUZXh0LnNldFRleHQoYFZBVUxUICR7dGhpcy52YXVsdENvbmZpZy52YXVsdE51bWJlcn0gXHUwMEI3ICR7dGhpcy52YXVsdENvbmZpZy5uYW1lLnRvVXBwZXJDYXNlKCl9YCk7XG4gICAgdGhpcy5odWRTY29yZVRleHQuc2V0VGV4dChgU0NPUkUgJHt0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9YCk7XG4gICAgY29uc3QgbXVsdCA9IE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKE1hdGgubWF4KDAsIHRoaXMuc3RyZWFrIC0gMSkgLyAzKSk7XG4gICAgdGhpcy5odWRTdHJlYWtUZXh0LnNldFRleHQodGhpcy5zdHJlYWsgPj0gMiA/IGBTVFJFQUsgJHt0aGlzLnN0cmVha30gXHUwMEI3IHgke211bHR9YCA6ICdTVFJFQUsgeDEnKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0Q29sb3IodGhpcy5zdHJlYWsgPj0gMyA/ICcjZmJiZjI0JyA6ICcjNmVlN2I3Jyk7XG4gICAgdGhpcy5sZWRnZXJCdG5UZXh0LnNldFRleHQoYEJBREdFUyAke3ZhdWx0U3RvcmFnZS5kYXRhLmNvbGxlY3RlZEJhZGdlSWRzLmxlbmd0aH0vJHtDT0xMRUNUT1JfQkFER0VTLmxlbmd0aH1gKTtcbiAgfVxuXG4gIC8vID09PSBUT0tFTiBTUEFXTklORyAmIFdPUkQgQkFHID09PVxuXG4gIHByaXZhdGUgcmVmaWxsV29yZEJhZygpOiB2b2lkIHtcbiAgICBjb25zdCBwb29sID0gV09SRF9CQU5LLmZpbHRlcigodykgPT4gdy50aWVyIDw9IHRoaXMudmF1bHRDb25maWcubWF4VGllcik7XG4gICAgY29uc3Qgc2h1ZmZsZWQgPSBbLi4ucG9vbF07XG4gICAgZm9yIChsZXQgaSA9IHNodWZmbGVkLmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICAgIFtzaHVmZmxlZFtpXSwgc2h1ZmZsZWRbal1dID0gW3NodWZmbGVkW2pdLCBzaHVmZmxlZFtpXV07XG4gICAgfVxuICAgIHRoaXMud29yZEJhZyA9IHNodWZmbGVkO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TmV4dFdvcmQoKTogV29yZEVudHJ5IHtcbiAgICBpZiAodGhpcy53b3JkQmFnLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5yZWZpbGxXb3JkQmFnKCk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLndvcmRCYWcucG9wKCkhO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVUb2tlbkRpc3BsYXkoZW50cnk6IFdvcmRFbnRyeSwgc3RhcnRQcm9ncmVzczogbnVtYmVyKTogQWN0aXZlVG9rZW4ge1xuICAgIGNvbnN0IGlzR29sZCA9IEJvb2xlYW4oZW50cnkuaXNFeGNlcHRpb25CYWRnZSk7XG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEwKTtcblxuICAgIGNvbnN0IGhpZ2hsaWdodFJpbmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGJnU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgaXNHb2xkID8gJ3dvcmRfaW5nb3RfZ29sZCcgOiAnd29yZF9pbmdvdCcpLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCBwcm9tcHRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC0xMCwgZW50cnkucHJvbXB0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogaXNHb2xkID8gJyNmZWY5YzMnIDogJyNmOGYyZTQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgdGFnQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IHRhZ1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTgsIGVudHJ5LnBob25ldGljVGFnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFWYXVsdCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogaXNHb2xkID8gJyMwNzFiMTYnIDogJyNmOGUyYTQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgY2hpbGRyZW46IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0W10gPSBbaGlnaGxpZ2h0UmluZywgYmdTcHJpdGUsIHByb21wdFRleHQsIHRhZ0JnLCB0YWdUZXh0XTtcbiAgICBsZXQgc3RhclNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgIGlmIChpc0dvbGQpIHtcbiAgICAgIHN0YXJTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29sbGVjdG9yX2JhZGdlJykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNoaWxkcmVuLnB1c2goc3RhclNwcml0ZSk7XG4gICAgfVxuXG4gICAgY29udGFpbmVyLmFkZChjaGlsZHJlbik7XG5cbiAgICBjb25zdCB0b2tlbjogQWN0aXZlVG9rZW4gPSB7XG4gICAgICBlbnRyeSxcbiAgICAgIHByb2dyZXNzOiBzdGFydFByb2dyZXNzLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgYmdTcHJpdGUsXG4gICAgICBwcm9tcHRUZXh0LFxuICAgICAgdGFnQmcsXG4gICAgICB0YWdUZXh0LFxuICAgICAgc3RhclNwcml0ZSxcbiAgICAgIGhpZ2hsaWdodFJpbmcsXG4gICAgICByb3V0ZWQ6IGZhbHNlLFxuICAgIH07XG5cbiAgICB0aGlzLnBvc2l0aW9uVG9rZW4odG9rZW4pO1xuICAgIHJldHVybiB0b2tlbjtcbiAgfVxuXG4gIHByaXZhdGUgcG9zaXRpb25Ub2tlbih0b2s6IEFjdGl2ZVRva2VuKTogdm9pZCB7XG4gICAgY29uc3QgeyBodWJYLCBiZWx0WSwgYmVsdEggfSA9IHRoaXMubGF5b3V0R2VvO1xuICAgIGNvbnN0IGluZ290SCA9IFBoYXNlci5NYXRoLkNsYW1wKGJlbHRIICogMC44NiwgNzYsIDExNCk7XG4gICAgY29uc3QgaW5nb3RXID0gaW5nb3RIICogMS45MjtcbiAgICBjb25zdCBzdGFydFggPSAtaW5nb3RXICogMC4zNTtcbiAgICBjb25zdCBlbmRYID0gaHViWCAtIGluZ290VyAqIDAuMzI7XG4gICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkxpbmVhcihzdGFydFgsIGVuZFgsIHRvay5wcm9ncmVzcyk7XG5cbiAgICB0b2suY29udGFpbmVyLnNldFBvc2l0aW9uKHgsIGJlbHRZKTtcbiAgICB0b2suYmdTcHJpdGUuc2V0RGlzcGxheVNpemUoaW5nb3RXLCBpbmdvdEgpO1xuXG4gICAgY29uc3QgZm9udFNjYWxlID0gaW5nb3RIIC8gMTA0O1xuICAgIHRvay5wcm9tcHRUZXh0LnNldEZvbnRTaXplKGAke01hdGgubWF4KDEzLCBNYXRoLnJvdW5kKDE5ICogZm9udFNjYWxlKSl9cHhgKTtcbiAgICB0b2sucHJvbXB0VGV4dC5zZXRQb3NpdGlvbigwLCAtTWF0aC5yb3VuZChpbmdvdEggKiAwLjEzKSk7XG5cbiAgICB0b2sudGFnVGV4dC5zZXRGb250U2l6ZShgJHtNYXRoLm1heCg5LCBNYXRoLnJvdW5kKDEwLjUgKiBmb250U2NhbGUpKX1weGApO1xuICAgIHRvay50YWdUZXh0LnNldFBvc2l0aW9uKDAsIE1hdGgucm91bmQoaW5nb3RIICogMC4xOSkpO1xuXG4gICAgY29uc3QgcGlsbFcgPSB0b2sudGFnVGV4dC53aWR0aCArIDE0O1xuICAgIGNvbnN0IHBpbGxIID0gdG9rLnRhZ1RleHQuaGVpZ2h0ICsgNjtcbiAgICB0b2sudGFnQmcuY2xlYXIoKTtcbiAgICB0b2sudGFnQmcuZmlsbFN0eWxlKHRvay5lbnRyeS5pc0V4Y2VwdGlvbkJhZGdlID8gMHhmYmJmMjQgOiAweDEwMmUzZSwgMC45Mik7XG4gICAgdG9rLnRhZ0JnLmZpbGxSb3VuZGVkUmVjdCgtcGlsbFcgLyAyLCB0b2sudGFnVGV4dC55IC0gcGlsbEggLyAyLCBwaWxsVywgcGlsbEgsIDUpO1xuICAgIHRvay50YWdCZy5saW5lU3R5bGUoMSwgdG9rLmVudHJ5LmlzRXhjZXB0aW9uQmFkZ2UgPyAweGZlZjA4YSA6IDB4ZDRhODRmLCAwLjc1KTtcbiAgICB0b2sudGFnQmcuc3Ryb2tlUm91bmRlZFJlY3QoLXBpbGxXIC8gMiwgdG9rLnRhZ1RleHQueSAtIHBpbGxIIC8gMiwgcGlsbFcsIHBpbGxILCA1KTtcblxuICAgIGlmICh0b2suc3RhclNwcml0ZSkge1xuICAgICAgY29uc3Qgc3ogPSBNYXRoLnJvdW5kKGluZ290SCAqIDAuMzIpO1xuICAgICAgdG9rLnN0YXJTcHJpdGUuc2V0RGlzcGxheVNpemUoc3osIHN6KTtcbiAgICAgIHRvay5zdGFyU3ByaXRlLnNldFBvc2l0aW9uKGluZ290VyAqIDAuMzcsIC1pbmdvdEggKiAwLjMpO1xuICAgIH1cblxuICAgIC8vIEhpZ2hsaWdodCByaW5nIGlmIHRoaXMgaXMgdGhlIGxlYWRpbmcgYWN0aXZlIHRva2VuXG4gICAgdG9rLmhpZ2hsaWdodFJpbmcuY2xlYXIoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmdldExlYWRpbmdUb2tlbigpID09PSB0b2spIHtcbiAgICAgIGNvbnN0IGdsb3dDb2xvciA9IHRvay5lbnRyeS5pc0V4Y2VwdGlvbkJhZGdlID8gMHhmYmJmMjQgOiAweDM0ZDM5OTtcbiAgICAgIHRvay5oaWdobGlnaHRSaW5nLmxpbmVTdHlsZSgzLCBnbG93Q29sb3IsIDAuODUpO1xuICAgICAgdG9rLmhpZ2hsaWdodFJpbmcuc3Ryb2tlUm91bmRlZFJlY3QoLWluZ290VyAqIDAuNDQsIC1pbmdvdEggKiAwLjQ4LCBpbmdvdFcgKiAwLjg4LCBpbmdvdEggKiAwLjk2LCAxMCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRMZWFkaW5nVG9rZW4oKTogQWN0aXZlVG9rZW4gfCBudWxsIHtcbiAgICBsZXQgYmVzdDogQWN0aXZlVG9rZW4gfCBudWxsID0gbnVsbDtcbiAgICBmb3IgKGNvbnN0IHRvayBvZiB0aGlzLmFjdGl2ZVRva2Vucykge1xuICAgICAgaWYgKHRvay5yb3V0ZWQpIGNvbnRpbnVlO1xuICAgICAgaWYgKCFiZXN0IHx8IHRvay5wcm9ncmVzcyA+IGJlc3QucHJvZ3Jlc3MpIHtcbiAgICAgICAgYmVzdCA9IHRvaztcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVG9rZW5zKGxpc3Q6IEFjdGl2ZVRva2VuW10pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHRvayBvZiBsaXN0KSB7XG4gICAgICB0b2suY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgbGlzdC5sZW5ndGggPSAwO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkRlbW9Ub2tlbnMoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclRva2Vucyh0aGlzLmRlbW9Ub2tlbnMpO1xuICAgIGNvbnN0IHNhbXBsZXMgPSBbV09SRF9CQU5LWzBdLCBXT1JEX0JBTktbNF0sIFdPUkRfQkFOS1sxMF1dO1xuICAgIHNhbXBsZXMuZm9yRWFjaCgoZW50cnksIGlkeCkgPT4ge1xuICAgICAgdGhpcy5kZW1vVG9rZW5zLnB1c2godGhpcy5jcmVhdGVUb2tlbkRpc3BsYXkoZW50cnksIDAuMTIgKyBpZHggKiAwLjMyKSk7XG4gICAgfSk7XG4gIH1cblxuICAvLyA9PT0gU0lNVUxBVElPTiBMT09QID09PVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMucG9sbEhhcmR3YXJlR2FtZXBhZCgpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIC8vIEZhZGUgZ2F0ZSBmbGFzaGVzXG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ2F0ZXMpIHtcbiAgICAgIGlmIChnLmZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICAgIGcuZmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIGcuZmxhc2hBbHBoYSAtIGR0ICogMi40KTtcbiAgICAgICAgdGhpcy5yZWRyYXdHYXRlKGcpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRpdGxlIGlkbGUgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmNvbnZleW9yVGlsZS50aWxlUG9zaXRpb25YIC09IGR0ICogNDI7XG4gICAgICB0aGlzLnZhdWx0RG9vci5hbmdsZSArPSBkdCAqIDg7XG4gICAgICBmb3IgKGNvbnN0IHRvayBvZiB0aGlzLmRlbW9Ub2tlbnMpIHtcbiAgICAgICAgdG9rLnByb2dyZXNzICs9IGR0ICogMC4wODU7XG4gICAgICAgIGlmICh0b2sucHJvZ3Jlc3MgPiAxLjA1KSB7XG4gICAgICAgICAgdG9rLnByb2dyZXNzID0gLTAuMDU7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5wb3NpdGlvblRva2VuKHRvayk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIENvdW50ZG93biB2YXVsdCB0aW1lclxuICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gZHQpO1xuICAgIGlmICh0aGlzLnRpbWVMZWZ0IDw9IDApIHtcbiAgICAgIHRoaXMuZHJhd1ZhdWx0RG9vckdhdWdlKCk7XG4gICAgICB0aGlzLmVuZEdhbWUoJ1RoZSB2YXVsdCBkb29yIHRpbWVyIGV4cGlyZWQgYmVmb3JlIGFsbCB3ZWxkcyB3ZXJlIGNlcnRpZmllZC4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBUb2FzdCBmYWRlIHRpbWVyXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudG9hc3RUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPD0gMC4zNSkge1xuICAgICAgICB0aGlzLnRvYXN0Q29udGFpbmVyLnNldEFscGhhKE1hdGgubWF4KDAsIHRoaXMudG9hc3RUaW1lciAvIDAuMzUpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaHJvbm8tQnJha2UgU2xvdy1NbyBzdGF0ZVxuICAgIGlmICh0aGlzLmNocm9ub0FjdGl2ZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5jaHJvbm9BY3RpdmVUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuY2hyb25vQWN0aXZlVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5jaHJvbm9BY3RpdmVUaW1lciA9PT0gMCkge1xuICAgICAgICB0aGlzLmRyYXdJbnNwZWN0aW9uUmV0aWNsZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5jaHJvbm9DaGFyZ2UgPCAxKSB7XG4gICAgICB0aGlzLmNocm9ub0NoYXJnZSA9IE1hdGgubWluKDEsIHRoaXMuY2hyb25vQ2hhcmdlICsgZHQgKiB0aGlzLmNocm9ub1JlY2hhcmdlUmF0ZSk7XG4gICAgfVxuICAgIHRoaXMucmVkcmF3Q2hyb25vQ29uc29sZSgpO1xuXG4gICAgLy8gT3ZlcmRyaXZlIFN1cmdlIGV2ZW50IHNjaGVkdWxpbmdcbiAgICBpZiAodGhpcy5vdmVyZHJpdmVXYXJuaW5nVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLm92ZXJkcml2ZVdhcm5pbmdUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMub3ZlcmRyaXZlV2FybmluZ1RpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMub3ZlcmRyaXZlV2FybmluZ1RpbWVyID09PSAwKSB7XG4gICAgICAgIHRoaXMub3ZlcmRyaXZlQWN0aXZlVGltZXIgPSA2LjA7XG4gICAgICAgIHRoaXMuc2hvd1RvYXN0KCdcdTI2QTEgT1ZFUkRSSVZFIFNVUkdFIEFDVElWRSEgXHUyNkExJywgJ0NvbnZleW9yIGF0IDEuODVcdTAwRDcgc3BlZWQgXHUyMDE0ICs1MCBib251cyBwZXIgd2VsZCEnLCAweGY0M2Y1ZSwgZmFsc2UsIDIuNSk7XG4gICAgICAgIHRoaXMuZHJhd0luc3BlY3Rpb25SZXRpY2xlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLm92ZXJkcml2ZUFjdGl2ZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMub3ZlcmRyaXZlQWN0aXZlVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA9PT0gMCkge1xuICAgICAgICB0aGlzLm92ZXJkcml2ZUNvb2xkb3duID0gdGhpcy52YXVsdENvbmZpZy5vdmVyZHJpdmVJbnRlcnZhbFNlYztcbiAgICAgICAgdGhpcy5kcmF3SW5zcGVjdGlvblJldGljbGUoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5vdmVyZHJpdmVDb29sZG93biAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm92ZXJkcml2ZUNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyT3ZlcmRyaXZlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRWZmZWN0aXZlIGJlbHQgc3BlZWQgbXVsdGlwbGllclxuICAgIGxldCBzcGVlZE11bHQgPSAxLjA7XG4gICAgaWYgKHRoaXMub3ZlcmRyaXZlQWN0aXZlVGltZXIgPiAwKSBzcGVlZE11bHQgKj0gMS44NTtcbiAgICBpZiAodGhpcy5jaHJvbm9BY3RpdmVUaW1lciA+IDApIHNwZWVkTXVsdCAqPSAwLjM1O1xuXG4gICAgY29uc3QgYmVsdFByb2dyZXNzUmF0ZSA9IHRoaXMudmF1bHRDb25maWcuYmFzZUJlbHRTcGVlZCAqIHNwZWVkTXVsdDtcbiAgICB0aGlzLmNvbnZleW9yVGlsZS50aWxlUG9zaXRpb25YIC09IGJlbHRQcm9ncmVzc1JhdGUgKiB0aGlzLmxheW91dEdlby5odWJYICogZHQ7XG5cbiAgICAvLyBTdWJ0bGUgbWVjaGFuaWNhbCBjb252ZXlvciB0aWNrIFNGWFxuICAgIHRoaXMuYmVsdFRpY2tUaW1lciAtPSBkdCAqIHNwZWVkTXVsdDtcbiAgICBpZiAodGhpcy5iZWx0VGlja1RpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuYmVsdFRpY2tUaW1lciA9IDAuNTU7XG4gICAgICB2YXVsdEF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gaW5jb21pbmcgd29yZCBpbmdvdHNcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQgKiAodGhpcy5vdmVyZHJpdmVBY3RpdmVUaW1lciA+IDAgPyAxLjM1IDogMS4wKTtcbiAgICBjb25zdCByaWdodG1vc3RQcm9ncmVzcyA9IHRoaXMuYWN0aXZlVG9rZW5zLnJlZHVjZSgobWluUCwgdCkgPT4gTWF0aC5taW4obWluUCwgdC5wcm9ncmVzcyksIDEpO1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiB0aGlzLmFjdGl2ZVRva2Vucy5sZW5ndGggPCAzICYmIHJpZ2h0bW9zdFByb2dyZXNzID4gMC4zNikge1xuICAgICAgY29uc3QgZW50cnkgPSB0aGlzLmRyYXdOZXh0V29yZCgpO1xuICAgICAgdGhpcy5hY3RpdmVUb2tlbnMucHVzaCh0aGlzLmNyZWF0ZVRva2VuRGlzcGxheShlbnRyeSwgMCkpO1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gdGhpcy52YXVsdENvbmZpZy5zcGF3bkludGVydmFsU2VjO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgdG9rZW5zIGFsb25nIGNvbnZleW9yXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlVG9rZW5zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCB0b2sgPSB0aGlzLmFjdGl2ZVRva2Vuc1tpXTtcbiAgICAgIHRvay5wcm9ncmVzcyArPSBiZWx0UHJvZ3Jlc3NSYXRlICogZHQ7XG4gICAgICBpZiAodG9rLnByb2dyZXNzID49IDEuMCkge1xuICAgICAgICB0aGlzLmFjdGl2ZVRva2Vucy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnN0IGVudHJ5ID0gdG9rLmVudHJ5O1xuICAgICAgICB0b2suY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5oYW5kbGVXcm9uZ1dlbGQoZW50cnksIG51bGwsIHRydWUpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wb3NpdGlvblRva2VuKHRvayk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3QmVsdFN0YXR1c092ZXJsYXkoKTtcbiAgICB0aGlzLmRyYXdWYXVsdERvb3JHYXVnZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsSGFyZHdhcmVHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkcy5maW5kKChwKSA9PiBwICYmIHAuY29ubmVjdGVkKTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4gcHJlc3NlZChpZHgpICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpZHhdO1xuXG4gICAgaWYgKGp1c3RQcmVzc2VkKDApIHx8IGp1c3RQcmVzc2VkKDEyKSkgdGhpcy5yb3V0ZUdhdGUoJ2RvdWJsZScpO1xuICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDEpIHx8IGp1c3RQcmVzc2VkKDE1KSkgdGhpcy5yb3V0ZUdhdGUoJ2Ryb3BfZScpO1xuICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDIpIHx8IGp1c3RQcmVzc2VkKDEzKSkgdGhpcy5yb3V0ZUdhdGUoJ2tlZXBfZScpO1xuICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDMpIHx8IGp1c3RQcmVzc2VkKDE0KSkgdGhpcy5yb3V0ZUdhdGUoJ2V4Y2VwdGlvbicpO1xuICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDQpIHx8IGp1c3RQcmVzc2VkKDUpIHx8IGp1c3RQcmVzc2VkKDcpKSB0aGlzLnRyaWdnZXJDaHJvbm8oKTtcblxuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBCb29sZWFuKGI/LnByZXNzZWQpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBsZWFkID0gdGhpcy5nZXRMZWFkaW5nVG9rZW4oKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHZhdWx0OiB0aGlzLnZhdWx0Q29uZmlnLnZhdWx0TnVtYmVyLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2NvcmUsIHZhdWx0U3RvcmFnZS5kYXRhLmhpZ2hTY29yZSksXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHdlbGRzRG9uZTogdGhpcy53ZWxkc0RvbmUsXG4gICAgICB3ZWxkc1RhcmdldDogdGhpcy52YXVsdENvbmZpZy50YXJnZXRXZWxkcyxcbiAgICAgIHRpbWVMZWZ0OiBNYXRoLnJvdW5kKHRoaXMudGltZUxlZnQgKiAxMCkgLyAxMCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBvdmVyZHJpdmVBY3RpdmU6IHRoaXMub3ZlcmRyaXZlQWN0aXZlVGltZXIgPiAwLFxuICAgICAgY2hyb25vQWN0aXZlOiB0aGlzLmNocm9ub0FjdGl2ZVRpbWVyID4gMCxcbiAgICAgIGNocm9ub0NoYXJnZTogTWF0aC5yb3VuZCh0aGlzLmNocm9ub0NoYXJnZSAqIDEwMCkgLyAxMDAsXG4gICAgICBjb2xsZWN0ZWRCYWRnZXM6IHZhdWx0U3RvcmFnZS5kYXRhLmNvbGxlY3RlZEJhZGdlSWRzLmxlbmd0aCxcbiAgICAgIGFjdGl2ZVRva2VuOiBsZWFkXG4gICAgICAgID8geyBwcm9tcHQ6IGxlYWQuZW50cnkucHJvbXB0LCBydWxlOiBsZWFkLmVudHJ5LnJ1bGUsIHdlbGRlZDogbGVhZC5lbnRyeS53ZWxkZWQgfVxuICAgICAgICA6IG51bGwsXG4gICAgICBwbGF5ZXI6IHsgeDogdGhpcy5sYXlvdXRHZW8uaHViWCwgeTogdGhpcy5sYXlvdXRHZW8uYmVsdFkgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb2xsZWN0b3JCYWRnZUluZm8sIFJ1bGVEZWZpbml0aW9uLCBWYXVsdExldmVsQ29uZmlnLCBXb3JkRW50cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBSVUxFUzogUnVsZURlZmluaXRpb25bXSA9IFtcbiAge1xuICAgIGlkOiAnZG91YmxlJyxcbiAgICBpbmRleDogMCxcbiAgICBrZXlOdW06ICcxJyxcbiAgICBrZXlBbHBoYTogJ0EnLFxuICAgIHNob3J0TGFiZWw6ICdET1VCTEUgRklOQUwnLFxuICAgIHN1YkxhYmVsOiAnU3RyZXNzZWQgQy1WLUMnLFxuICAgIGNvbG9ySGV4OiAnIzEwYjk4MScsXG4gICAgY29sb3JJbnQ6IDB4MTBiOTgxLFxuICAgIGFjY2VudEhleDogJyM2ZWU3YjcnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkcm9wX2UnLFxuICAgIGluZGV4OiAxLFxuICAgIGtleU51bTogJzInLFxuICAgIGtleUFscGhhOiAnUycsXG4gICAgc2hvcnRMYWJlbDogJ0RST1AgU0lMRU5ULUUnLFxuICAgIHN1YkxhYmVsOiAnU2lsZW50LWUgKyBWb3dlbCcsXG4gICAgY29sb3JIZXg6ICcjMzhiZGY4JyxcbiAgICBjb2xvckludDogMHgzOGJkZjgsXG4gICAgYWNjZW50SGV4OiAnIzdkZDNmYycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2tlZXBfZScsXG4gICAgaW5kZXg6IDIsXG4gICAga2V5TnVtOiAnMycsXG4gICAga2V5QWxwaGE6ICdEJyxcbiAgICBzaG9ydExhYmVsOiAnS0VFUC1FIC8gU09GVCBDLUcnLFxuICAgIHN1YkxhYmVsOiAnQ29ucy4gb3IgQy9HICsgQS9PJyxcbiAgICBjb2xvckhleDogJyNmNTllMGInLFxuICAgIGNvbG9ySW50OiAweGY1OWUwYixcbiAgICBhY2NlbnRIZXg6ICcjZmNkMzRkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXhjZXB0aW9uJyxcbiAgICBpbmRleDogMyxcbiAgICBrZXlOdW06ICc0JyxcbiAgICBrZXlBbHBoYTogJ0YnLFxuICAgIHNob3J0TGFiZWw6ICdTUEVDSUFMIC8gRVhDRVBULicsXG4gICAgc3ViTGFiZWw6ICdpZS9laSBcdTAwQjcgLWlibGUvLWVuY2UnLFxuICAgIGNvbG9ySGV4OiAnI2U4NzlmOScsXG4gICAgY29sb3JJbnQ6IDB4ZTg3OWY5LFxuICAgIGFjY2VudEhleDogJyNmMGFiZmMnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFdPUkRfQkFOSzogV29yZEVudHJ5W10gPSBbXG4gIC8vID09PSBUSUVSIDE6IENvcmUgRG91YmxpbmcsIERyb3AtZSwgS2VlcC1lLCAmIEZpcnN0IEV4Y2VwdGlvbnMgPT09XG4gIHtcbiAgICBpZDogJ3J1bl9pbmcnLFxuICAgIHByb21wdDogJ3JcdTAwQjd1XHUwMEI3biArIGluZycsXG4gICAgcGhvbmV0aWNUYWc6ICcxLVNZTCBcdTAwQjcgQy1WLUMnLFxuICAgIHdlbGRlZDogJ3J1bm5pbmcnLFxuICAgIHJ1bGU6ICdkb3VibGUnLFxuICAgIGV4cGxhbmF0aW9uOiAncnVuICsgaW5nIFx1MjE5MiBydW5uaW5nICgxLXN5bGxhYmxlIHNob3J0IHZvd2VsIENWQyBkb3VibGVzIGZpbmFsIG4pJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdG9wX2VkJyxcbiAgICBwcm9tcHQ6ICdzdFx1MDBCN29cdTAwQjdwICsgZWQnLFxuICAgIHBob25ldGljVGFnOiAnMS1TWUwgXHUwMEI3IEMtVi1DJyxcbiAgICB3ZWxkZWQ6ICdzdG9wcGVkJyxcbiAgICBydWxlOiAnZG91YmxlJyxcbiAgICBleHBsYW5hdGlvbjogJ3N0b3AgKyBlZCBcdTIxOTIgc3RvcHBlZCAoc2hvcnQgdm93ZWwgKyBzaW5nbGUgY29uc29uYW50IGRvdWJsZXMgcCknLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BsYW5faW5nJyxcbiAgICBwcm9tcHQ6ICdwbFx1MDBCN2FcdTAwQjduICsgaW5nJyxcbiAgICBwaG9uZXRpY1RhZzogJzEtU1lMIFx1MDBCNyBDLVYtQycsXG4gICAgd2VsZGVkOiAncGxhbm5pbmcnLFxuICAgIHJ1bGU6ICdkb3VibGUnLFxuICAgIGV4cGxhbmF0aW9uOiAncGxhbiArIGluZyBcdTIxOTIgcGxhbm5pbmcgKHNob3J0IHZvd2VsIENWQyBkb3VibGVzIG4gYmVmb3JlIC1pbmcpJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzd2ltX2VyJyxcbiAgICBwcm9tcHQ6ICdzd1x1MDBCN2lcdTAwQjdtICsgZXInLFxuICAgIHBob25ldGljVGFnOiAnMS1TWUwgXHUwMEI3IEMtVi1DJyxcbiAgICB3ZWxkZWQ6ICdzd2ltbWVyJyxcbiAgICBydWxlOiAnZG91YmxlJyxcbiAgICBleHBsYW5hdGlvbjogJ3N3aW0gKyBlciBcdTIxOTIgc3dpbW1lciAoQ1ZDIGRvdWJsZXMgbSBiZWZvcmUgdm93ZWwgc3VmZml4IC1lciknLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvcGVfaW5nJyxcbiAgICBwcm9tcHQ6ICdoXHUwMTREcGUgKyBpbmcnLFxuICAgIHBob25ldGljVGFnOiAnU0lMRU5ULUUgKyBWT1dFTCcsXG4gICAgd2VsZGVkOiAnaG9waW5nJyxcbiAgICBydWxlOiAnZHJvcF9lJyxcbiAgICBleHBsYW5hdGlvbjogJ2hvcGUgKyBpbmcgXHUyMTkyIGhvcGluZyAoZHJvcCBzaWxlbnQtZSBiZWZvcmUgdm93ZWwgc3VmZml4IC1pbmcpJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtYWtlX2VyJyxcbiAgICBwcm9tcHQ6ICdtXHUwMTAxa2UgKyBlcicsXG4gICAgcGhvbmV0aWNUYWc6ICdTSUxFTlQtRSArIFZPV0VMJyxcbiAgICB3ZWxkZWQ6ICdtYWtlcicsXG4gICAgcnVsZTogJ2Ryb3BfZScsXG4gICAgZXhwbGFuYXRpb246ICdtYWtlICsgZXIgXHUyMTkyIG1ha2VyIChkcm9wIHNpbGVudC1lIGJlZm9yZSB2b3dlbCBzdWZmaXggLWVyKScsXG4gICAgdGllcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnd3JpdGVfaW5nJyxcbiAgICBwcm9tcHQ6ICd3clx1MDEyQnRlICsgaW5nJyxcbiAgICBwaG9uZXRpY1RhZzogJ1NJTEVOVC1FICsgVk9XRUwnLFxuICAgIHdlbGRlZDogJ3dyaXRpbmcnLFxuICAgIHJ1bGU6ICdkcm9wX2UnLFxuICAgIGV4cGxhbmF0aW9uOiAnd3JpdGUgKyBpbmcgXHUyMTkyIHdyaXRpbmcgKGRyb3Agc2lsZW50LWUgYmVmb3JlIC1pbmcpJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaGluZV9pbmcnLFxuICAgIHByb21wdDogJ3NoXHUwMTJCbmUgKyBpbmcnLFxuICAgIHBob25ldGljVGFnOiAnU0lMRU5ULUUgKyBWT1dFTCcsXG4gICAgd2VsZGVkOiAnc2hpbmluZycsXG4gICAgcnVsZTogJ2Ryb3BfZScsXG4gICAgZXhwbGFuYXRpb246ICdzaGluZSArIGluZyBcdTIxOTIgc2hpbmluZyAoZHJvcCBzaWxlbnQtZSBiZWZvcmUgLWluZyknLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hvcGVfZnVsJyxcbiAgICBwcm9tcHQ6ICdoXHUwMTREcGUgKyBmdWwnLFxuICAgIHBob25ldGljVGFnOiAnU0lMRU5ULUUgKyBDT05TLicsXG4gICAgd2VsZGVkOiAnaG9wZWZ1bCcsXG4gICAgcnVsZTogJ2tlZXBfZScsXG4gICAgZXhwbGFuYXRpb246ICdob3BlICsgZnVsIFx1MjE5MiBob3BlZnVsIChrZWVwIHNpbGVudC1lIGJlZm9yZSBjb25zb25hbnQgc3VmZml4IC1mdWwpJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwZWFjZV9mdWwnLFxuICAgIHByb21wdDogJ3BcdTAxMTNhY2UgKyBmdWwnLFxuICAgIHBob25ldGljVGFnOiAnU0lMRU5ULUUgKyBDT05TLicsXG4gICAgd2VsZGVkOiAncGVhY2VmdWwnLFxuICAgIHJ1bGU6ICdrZWVwX2UnLFxuICAgIGV4cGxhbmF0aW9uOiAncGVhY2UgKyBmdWwgXHUyMTkyIHBlYWNlZnVsIChrZWVwIHNpbGVudC1lIGJlZm9yZSBjb25zb25hbnQgc3VmZml4IC1mdWwpJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdub3RpY2VfYWJsZScsXG4gICAgcHJvbXB0OiAnblx1MDE0RFx1MDBCN3RpY2UgKyBhYmxlJyxcbiAgICBwaG9uZXRpY1RhZzogJ1NPRlQgQyArIC1BQkxFJyxcbiAgICB3ZWxkZWQ6ICdub3RpY2VhYmxlJyxcbiAgICBydWxlOiAna2VlcF9lJyxcbiAgICBleHBsYW5hdGlvbjogJ25vdGljZSArIGFibGUgXHUyMTkyIG5vdGljZWFibGUgKGtlZXAgZSB0byBrZWVwIHRoZSBjIHNvZnQgYmVmb3JlIGEpJyxcbiAgICB0aWVyOiAxLFxuICAgIGlzRXhjZXB0aW9uQmFkZ2U6IHRydWUsXG4gICAgYmFkZ2VJZDogJ2JhZGdlX25vdGljZWFibGUnLFxuICAgIGJhZGdlVGl0bGU6ICdOb3RpY2VhYmxlIEFydGlzYW4nLFxuICAgIG1lbW9yeUhvb2s6ICdLZWVwIHRoZSBFIGFmdGVyIEMgb3IgRyBiZWZvcmUgLWFibGUgc28gQyBzdGF5cyBzb2Z0IChcInNcIikhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2VpcmRfaWUnLFxuICAgIHByb21wdDogJ3cgXyBfIHIgZCcsXG4gICAgcGhvbmV0aWNUYWc6ICdJRSAvIEVJIFx1MDBCNyBSRUJFTCcsXG4gICAgd2VsZGVkOiAnd2VpcmQnLFxuICAgIHJ1bGU6ICdleGNlcHRpb24nLFxuICAgIGV4cGxhbmF0aW9uOiAnd2VpcmQgXHUyMTkyIGJyZWFrcyBcImkgYmVmb3JlIGVcIiBcdTIwMTQgaXQgcmVhbGx5IElTIHdlaXJkIScsXG4gICAgdGllcjogMSxcbiAgICBpc0V4Y2VwdGlvbkJhZGdlOiB0cnVlLFxuICAgIGJhZGdlSWQ6ICdiYWRnZV93ZWlyZCcsXG4gICAgYmFkZ2VUaXRsZTogJ1dlaXJkIFJ1bGUtQnJlYWtlcicsXG4gICAgbWVtb3J5SG9vazogJ1wiV0UgYXJlIFdFSVJEXCIgXHUyMDE0IHN0YXJ0cyB3aXRoIFctRSwgYnJlYWtpbmcgdGhlIGktYmVmb3JlLWUgcnVsZSEnLFxuICB9LFxuXG4gIC8vID09PSBUSUVSIDI6IFN0cmVzcyBQYXR0ZXJucywgU29mdCBDL0csICYgLWFibGUvLWlibGUgPT09XG4gIHtcbiAgICBpZDogJ3JlZmVyX2VkJyxcbiAgICBwcm9tcHQ6ICdyZVx1MDBCN0ZcdTAwQzlSICsgZWQnLFxuICAgIHBob25ldGljVGFnOiAnRU5EIFNUUkVTUyBcdTAwQjcgQ1ZDJyxcbiAgICB3ZWxkZWQ6ICdyZWZlcnJlZCcsXG4gICAgcnVsZTogJ2RvdWJsZScsXG4gICAgZXhwbGFuYXRpb246ICdyZS1GXHUwMEM5UiArIGVkIFx1MjE5MiByZWZlcnJlZCAoc3RyZXNzIG9uIGZpbmFsIENWQyBzeWxsYWJsZSBkb3VibGVzIHIpJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiZWdpbl9lcicsXG4gICAgcHJvbXB0OiAnYmVcdTAwQjdHXHUwMENETiArIGVyJyxcbiAgICBwaG9uZXRpY1RhZzogJ0VORCBTVFJFU1MgXHUwMEI3IENWQycsXG4gICAgd2VsZGVkOiAnYmVnaW5uZXInLFxuICAgIHJ1bGU6ICdkb3VibGUnLFxuICAgIGV4cGxhbmF0aW9uOiAnYmUtR1x1MDBDRE4gKyBlciBcdTIxOTIgYmVnaW5uZXIgKGZpbmFsIHN0cmVzc2VkIENWQyBkb3VibGVzIG4pJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcmVmZXJfZWQnLFxuICAgIHByb21wdDogJ3ByZVx1MDBCN0ZcdTAwQzlSICsgZWQnLFxuICAgIHBob25ldGljVGFnOiAnRU5EIFNUUkVTUyBcdTAwQjcgQ1ZDJyxcbiAgICB3ZWxkZWQ6ICdwcmVmZXJyZWQnLFxuICAgIHJ1bGU6ICdkb3VibGUnLFxuICAgIGV4cGxhbmF0aW9uOiAncHJlLUZcdTAwQzlSICsgZWQgXHUyMTkyIHByZWZlcnJlZCAoZmluYWwgc3RyZXNzZWQgc3lsbGFibGUgZG91YmxlcyByKScsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnYmVsaWV2ZV9hYmxlJyxcbiAgICBwcm9tcHQ6ICdiZVx1MDBCN2xcdTAxMkJldmUgKyBhYmxlJyxcbiAgICBwaG9uZXRpY1RhZzogJ1NJTEVOVC1FICsgVk9XRUwnLFxuICAgIHdlbGRlZDogJ2JlbGlldmFibGUnLFxuICAgIHJ1bGU6ICdkcm9wX2UnLFxuICAgIGV4cGxhbmF0aW9uOiAnYmVsaWV2ZSArIGFibGUgXHUyMTkyIGJlbGlldmFibGUgKGRyb3Agc2lsZW50LWUgYmVmb3JlIC1hYmxlKScsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnY3JlYXRlX2l2ZScsXG4gICAgcHJvbXB0OiAnY3JlXHUwMEI3XHUwMTAxdGUgKyBpdmUnLFxuICAgIHBob25ldGljVGFnOiAnU0lMRU5ULUUgKyBWT1dFTCcsXG4gICAgd2VsZGVkOiAnY3JlYXRpdmUnLFxuICAgIHJ1bGU6ICdkcm9wX2UnLFxuICAgIGV4cGxhbmF0aW9uOiAnY3JlYXRlICsgaXZlIFx1MjE5MiBjcmVhdGl2ZSAoZHJvcCBzaWxlbnQtZSBiZWZvcmUgdm93ZWwgc3VmZml4IC1pdmUpJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkZXNpcmVfYWJsZScsXG4gICAgcHJvbXB0OiAnZGVcdTAwQjdzXHUwMTJCcmUgKyBhYmxlJyxcbiAgICBwaG9uZXRpY1RhZzogJ1NJTEVOVC1FICsgVk9XRUwnLFxuICAgIHdlbGRlZDogJ2Rlc2lyYWJsZScsXG4gICAgcnVsZTogJ2Ryb3BfZScsXG4gICAgZXhwbGFuYXRpb246ICdkZXNpcmUgKyBhYmxlIFx1MjE5MiBkZXNpcmFibGUgKGRyb3Agc2lsZW50LWUgYmVmb3JlIC1hYmxlKScsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnY291cmFnZV9vdXMnLFxuICAgIHByb21wdDogJ2NvdXJcdTAwQjdhZ2UgKyBvdXMnLFxuICAgIHBob25ldGljVGFnOiAnU09GVCBHICsgLU9VUycsXG4gICAgd2VsZGVkOiAnY291cmFnZW91cycsXG4gICAgcnVsZTogJ2tlZXBfZScsXG4gICAgZXhwbGFuYXRpb246ICdjb3VyYWdlICsgb3VzIFx1MjE5MiBjb3VyYWdlb3VzIChrZWVwIGUgc28gZyBzdGF5cyBzb2Z0IFwialwiIGJlZm9yZSBvKScsXG4gICAgdGllcjogMixcbiAgICBpc0V4Y2VwdGlvbkJhZGdlOiB0cnVlLFxuICAgIGJhZGdlSWQ6ICdiYWRnZV9jb3VyYWdlb3VzJyxcbiAgICBiYWRnZVRpdGxlOiAnQ291cmFnZW91cyBLZWVwZXInLFxuICAgIG1lbW9yeUhvb2s6ICdLZWVwIHRoZSBFIGFmdGVyIHNvZnQgRyBiZWZvcmUgLW91czogY291cmFnZSArIG91cyA9IGNvdXJhZ2VvdXMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hhbmdlX2FibGUnLFxuICAgIHByb21wdDogJ2NoXHUwMTAxbmdlICsgYWJsZScsXG4gICAgcGhvbmV0aWNUYWc6ICdTT0ZUIEcgKyAtQUJMRScsXG4gICAgd2VsZGVkOiAnY2hhbmdlYWJsZScsXG4gICAgcnVsZTogJ2tlZXBfZScsXG4gICAgZXhwbGFuYXRpb246ICdjaGFuZ2UgKyBhYmxlIFx1MjE5MiBjaGFuZ2VhYmxlIChrZWVwIGUgdG8gcHJlc2VydmUgc29mdCBnIGJlZm9yZSBhKScsXG4gICAgdGllcjogMixcbiAgICBpc0V4Y2VwdGlvbkJhZGdlOiB0cnVlLFxuICAgIGJhZGdlSWQ6ICdiYWRnZV9jaGFuZ2VhYmxlJyxcbiAgICBiYWRnZVRpdGxlOiAnQ2hhbmdlYWJsZSBNYXN0ZXInLFxuICAgIG1lbW9yeUhvb2s6ICdXaXRob3V0IHRoZSBFLCBcImNoYW5nYWJsZVwiIHdvdWxkIHNvdW5kIGhhcmQgXHUyMDE0IGtlZXAgRSBmb3Igc29mdCBHIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhZmVfdHknLFxuICAgIHByb21wdDogJ3NcdTAxMDFmZSArIHR5JyxcbiAgICBwaG9uZXRpY1RhZzogJ1NJTEVOVC1FICsgQ09OUy4nLFxuICAgIHdlbGRlZDogJ3NhZmV0eScsXG4gICAgcnVsZTogJ2tlZXBfZScsXG4gICAgZXhwbGFuYXRpb246ICdzYWZlICsgdHkgXHUyMTkyIHNhZmV0eSAoa2VlcCBzaWxlbnQtZSBiZWZvcmUgY29uc29uYW50IHN1ZmZpeCAtdHkpJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvZmZlcl9lZCcsXG4gICAgcHJvbXB0OiAnXHUwMEQzRlx1MDBCN2ZlciArIGVkJyxcbiAgICBwaG9uZXRpY1RhZzogJzFTVCBTVFJFU1MgXHUwMEI3IE5PIERCTCcsXG4gICAgd2VsZGVkOiAnb2ZmZXJlZCcsXG4gICAgcnVsZTogJ2V4Y2VwdGlvbicsXG4gICAgZXhwbGFuYXRpb246ICdcdTAwRDNGLWZlciArIGVkIFx1MjE5MiBvZmZlcmVkICh1bnN0cmVzc2VkIGZpbmFsIHN5bGxhYmxlIGRvZXMgTk9UIGRvdWJsZSknLFxuICAgIHRpZXI6IDIsXG4gICAgaXNFeGNlcHRpb25CYWRnZTogdHJ1ZSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfdW5zdHJlc3NlZCcsXG4gICAgYmFkZ2VUaXRsZTogJ1Vuc3RyZXNzZWQgU2FnZScsXG4gICAgbWVtb3J5SG9vazogJ0lmIHRoZSBzdHJlc3MgaXMgb24gdGhlIEZJUlNUIHN5bGxhYmxlIChcdTAwRDNGLWZlciksIGRvIE5PVCBkb3VibGUgdGhlIGZpbmFsIGNvbnNvbmFudCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzZWl6ZV9laScsXG4gICAgcHJvbXB0OiAncyBfIF8geiBlJyxcbiAgICBwaG9uZXRpY1RhZzogJ0lFIC8gRUkgXHUwMEI3IFJFQkVMJyxcbiAgICB3ZWxkZWQ6ICdzZWl6ZScsXG4gICAgcnVsZTogJ2V4Y2VwdGlvbicsXG4gICAgZXhwbGFuYXRpb246ICdzZWl6ZSBcdTIxOTIgcmFyZSBFLUkgZXhjZXB0aW9uIHRvIFwiaSBiZWZvcmUgZVwiJyxcbiAgICB0aWVyOiAyLFxuICAgIGlzRXhjZXB0aW9uQmFkZ2U6IHRydWUsXG4gICAgYmFkZ2VJZDogJ2JhZGdlX3NlaXplJyxcbiAgICBiYWRnZVRpdGxlOiAnU2VpemUgdGhlIFJ1bGUnLFxuICAgIG1lbW9yeUhvb2s6ICdTRUlaRSBncmFicyB0aGUgRSBmaXJzdCBcdTIwMTQgbWVtb3JpemUgYWxvbmdzaWRlIHdlaXJkICYgbGVpc3VyZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhY2Nlc3NfaWJsZScsXG4gICAgcHJvbXB0OiAnYWNjZXNzICsgYWJsZS9pYmxlJyxcbiAgICBwaG9uZXRpY1RhZzogJ0xBVElOIFNURU0gXHUwMEI3IC1JQkxFJyxcbiAgICB3ZWxkZWQ6ICdhY2Nlc3NpYmxlJyxcbiAgICBydWxlOiAnZXhjZXB0aW9uJyxcbiAgICBleHBsYW5hdGlvbjogJ2FjY2VzcyArIGlibGUgXHUyMTkyIGFjY2Vzc2libGUgKExhdGluIC1jZXNzIHN0ZW1zIHRha2UgLWlibGUpJyxcbiAgICB0aWVyOiAyLFxuICAgIGlzRXhjZXB0aW9uQmFkZ2U6IHRydWUsXG4gICAgYmFkZ2VJZDogJ2JhZGdlX2FjY2Vzc2libGUnLFxuICAgIGJhZGdlVGl0bGU6ICdBY2Nlc3NpYmxlIEtleScsXG4gICAgbWVtb3J5SG9vazogJ1N0ZW1zIGVuZGluZyBpbiAtc3Mgb3IgLW1pdCAoYWNjZXNzLCBwZXJtaXQpIHdlbGQgd2l0aCAtSUJMRSEnLFxuICB9LFxuXG4gIC8vID09PSBUSUVSIDM6IE1hc3RlciBNb3JwaG9sb2d5ICgtYW5jZS8tZW5jZSwgaWUvZWksIG11bHRpLXN5bGxhYmxlIHN0cmVzcykgPT09XG4gIHtcbiAgICBpZDogJ29jY3VyX2VuY2UnLFxuICAgIHByb21wdDogJ29jXHUwMEI3Q1x1MDBEQVIgKyBlbmNlJyxcbiAgICBwaG9uZXRpY1RhZzogJ0VORCBTVFJFU1MgXHUwMEI3IENWQycsXG4gICAgd2VsZGVkOiAnb2NjdXJyZW5jZScsXG4gICAgcnVsZTogJ2RvdWJsZScsXG4gICAgZXhwbGFuYXRpb246ICdvYy1DXHUwMERBUiArIGVuY2UgXHUyMTkyIG9jY3VycmVuY2UgKHN0cmVzc2VkIGZpbmFsIENWQyBkb3VibGVzIHIpJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21taXRfZWQnLFxuICAgIHByb21wdDogJ2NvbVx1MDBCN01cdTAwQ0RUICsgZWQnLFxuICAgIHBob25ldGljVGFnOiAnRU5EIFNUUkVTUyBcdTAwQjcgQ1ZDJyxcbiAgICB3ZWxkZWQ6ICdjb21taXR0ZWQnLFxuICAgIHJ1bGU6ICdkb3VibGUnLFxuICAgIGV4cGxhbmF0aW9uOiAnY29tLU1cdTAwQ0RUICsgZWQgXHUyMTkyIGNvbW1pdHRlZCAoc3RyZXNzZWQgZmluYWwgQ1ZDIGRvdWJsZXMgdCknLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlZ3JldF9hYmxlJyxcbiAgICBwcm9tcHQ6ICdyZVx1MDBCN0dSXHUwMEM5VCArIGFibGUnLFxuICAgIHBob25ldGljVGFnOiAnRU5EIFNUUkVTUyBcdTAwQjcgQ1ZDJyxcbiAgICB3ZWxkZWQ6ICdyZWdyZXR0YWJsZScsXG4gICAgcnVsZTogJ2RvdWJsZScsXG4gICAgZXhwbGFuYXRpb246ICdyZS1HUlx1MDBDOVQgKyBhYmxlIFx1MjE5MiByZWdyZXR0YWJsZSAoc3RyZXNzZWQgZmluYWwgQ1ZDIGRvdWJsZXMgdCknLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FkdmlzZV9vcicsXG4gICAgcHJvbXB0OiAnYWRcdTAwQjd2XHUwMTJCc2UgKyBvcicsXG4gICAgcGhvbmV0aWNUYWc6ICdTSUxFTlQtRSArIFZPV0VMJyxcbiAgICB3ZWxkZWQ6ICdhZHZpc29yJyxcbiAgICBydWxlOiAnZHJvcF9lJyxcbiAgICBleHBsYW5hdGlvbjogJ2FkdmlzZSArIG9yIFx1MjE5MiBhZHZpc29yIChkcm9wIHNpbGVudC1lIGJlZm9yZSB2b3dlbCBzdWZmaXggLW9yKScsXG4gICAgdGllcjogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXhjdXNlX2FibGUnLFxuICAgIHByb21wdDogJ2V4XHUwMEI3Y1x1MDE2QnNlICsgYWJsZScsXG4gICAgcGhvbmV0aWNUYWc6ICdTSUxFTlQtRSArIFZPV0VMJyxcbiAgICB3ZWxkZWQ6ICdleGN1c2FibGUnLFxuICAgIHJ1bGU6ICdkcm9wX2UnLFxuICAgIGV4cGxhbmF0aW9uOiAnZXhjdXNlICsgYWJsZSBcdTIxOTIgZXhjdXNhYmxlIChkcm9wIHNpbGVudC1lIGJlZm9yZSAtYWJsZSknLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21hbmFnZV9hYmxlJyxcbiAgICBwcm9tcHQ6ICdtYW5cdTAwQjdhZ2UgKyBhYmxlJyxcbiAgICBwaG9uZXRpY1RhZzogJ1NPRlQgRyArIC1BQkxFJyxcbiAgICB3ZWxkZWQ6ICdtYW5hZ2VhYmxlJyxcbiAgICBydWxlOiAna2VlcF9lJyxcbiAgICBleHBsYW5hdGlvbjogJ21hbmFnZSArIGFibGUgXHUyMTkyIG1hbmFnZWFibGUgKGtlZXAgZSB0byBrZWVwIGcgc29mdCBiZWZvcmUgLWFibGUpJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvdXRyYWdlX291cycsXG4gICAgcHJvbXB0OiAnb3V0XHUwMEI3cmFnZSArIG91cycsXG4gICAgcGhvbmV0aWNUYWc6ICdTT0ZUIEcgKyAtT1VTJyxcbiAgICB3ZWxkZWQ6ICdvdXRyYWdlb3VzJyxcbiAgICBydWxlOiAna2VlcF9lJyxcbiAgICBleHBsYW5hdGlvbjogJ291dHJhZ2UgKyBvdXMgXHUyMTkyIG91dHJhZ2VvdXMgKGtlZXAgZSB0byBrZWVwIGcgc29mdCBiZWZvcmUgLW91cyknLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlY2VpdmVfZWknLFxuICAgIHByb21wdDogJ3JlXHUwMEI3YyBfIF8gdiBlJyxcbiAgICBwaG9uZXRpY1RhZzogJ0FGVEVSIEMgXHUwMEI3IEVJJyxcbiAgICB3ZWxkZWQ6ICdyZWNlaXZlJyxcbiAgICBydWxlOiAnZXhjZXB0aW9uJyxcbiAgICBleHBsYW5hdGlvbjogJ3JlY2VpdmUgXHUyMTkyIFwiZXhjZXB0IGFmdGVyIENcIiB0YWtlcyBFLUknLFxuICAgIHRpZXI6IDMsXG4gICAgaXNFeGNlcHRpb25CYWRnZTogdHJ1ZSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfcmVjZWl2ZScsXG4gICAgYmFkZ2VUaXRsZTogJ1JlY2VpdmUgU3BlY2lhbGlzdCcsXG4gICAgbWVtb3J5SG9vazogJ0kgYmVmb3JlIEUsIGV4Y2VwdCBhZnRlciBDIFx1MjAxNCByZWNlaXZlLCBjZWlsaW5nLCBhbmQgcGVyY2VpdmUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXhpc3RfZW5jZScsXG4gICAgcHJvbXB0OiAnZXhpc3QgKyBhbmNlL2VuY2UnLFxuICAgIHBob25ldGljVGFnOiAnU1VGRklYIFx1MDBCNyAtRU5DRScsXG4gICAgd2VsZGVkOiAnZXhpc3RlbmNlJyxcbiAgICBydWxlOiAnZXhjZXB0aW9uJyxcbiAgICBleHBsYW5hdGlvbjogJ2V4aXN0ICsgZW5jZSBcdTIxOTIgZXhpc3RlbmNlIChwYWlycyB3aXRoIGV4aXN0ZW50IFx1MjE5MiAtZW5jZSknLFxuICAgIHRpZXI6IDMsXG4gICAgaXNFeGNlcHRpb25CYWRnZTogdHJ1ZSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfZXhpc3RlbmNlJyxcbiAgICBiYWRnZVRpdGxlOiAnRXhpc3RlbmNlIFdhcmRlbicsXG4gICAgbWVtb3J5SG9vazogJ0lmIHRoZSBhZGplY3RpdmUgZW5kcyBpbiAtRU5UIChleGlzdGVudCksIHRoZSBub3VuIHdlbGRzIHdpdGggLUVOQ0UhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZm9yZWlnbl9laScsXG4gICAgcHJvbXB0OiAnZm9yXHUwMEI3IF8gXyBnIG4nLFxuICAgIHBob25ldGljVGFnOiAnSUUgLyBFSSBcdTAwQjcgU0NIV0EnLFxuICAgIHdlbGRlZDogJ2ZvcmVpZ24nLFxuICAgIHJ1bGU6ICdleGNlcHRpb24nLFxuICAgIGV4cGxhbmF0aW9uOiAnZm9yZWlnbiBcdTIxOTIgdW5zdHJlc3NlZCBFLUkgZXhjZXB0aW9uIChub3QgYSBsb25nIFwiZWVcIiBzb3VuZCknLFxuICAgIHRpZXI6IDMsXG4gICAgaXNFeGNlcHRpb25CYWRnZTogdHJ1ZSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfZm9yZWlnbicsXG4gICAgYmFkZ2VUaXRsZTogJ0ZvcmVpZ24gU2Nob2xhcicsXG4gICAgbWVtb3J5SG9vazogJ1doZW4gaXQgZG9lcyBOT1Qgc2F5IGxvbmcgXCJlZVwiIChmb3JlaWduLCBzb3ZlcmVpZ24pLCBpdCBvZnRlbiBzcGVsbHMgRS1JIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JlbmVmaXRfZWQnLFxuICAgIHByb21wdDogJ0JcdTAwQzlOXHUwMEI3ZVx1MDBCN2ZpdCArIGVkJyxcbiAgICBwaG9uZXRpY1RhZzogJzFTVCBTVFJFU1MgXHUwMEI3IE5PIERCTCcsXG4gICAgd2VsZGVkOiAnYmVuZWZpdGVkJyxcbiAgICBydWxlOiAnZXhjZXB0aW9uJyxcbiAgICBleHBsYW5hdGlvbjogJ0JcdTAwQzlOLWUtZml0ICsgZWQgXHUyMTkyIGJlbmVmaXRlZCAodW5zdHJlc3NlZCBmaW5hbCBzeWxsYWJsZSBkb2VzIE5PVCBkb3VibGUgdCknLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlcGVuZF9lbmNlJyxcbiAgICBwcm9tcHQ6ICdkZXBlbmQgKyBhbmNlL2VuY2UnLFxuICAgIHBob25ldGljVGFnOiAnU1VGRklYIFx1MDBCNyAtRU5DRScsXG4gICAgd2VsZGVkOiAnZGVwZW5kZW5jZScsXG4gICAgcnVsZTogJ2V4Y2VwdGlvbicsXG4gICAgZXhwbGFuYXRpb246ICdkZXBlbmQgKyBlbmNlIFx1MjE5MiBkZXBlbmRlbmNlIChtYXRjaGVzIGRlcGVuZGVudCBcdTIxOTIgLWVuY2UpJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTExFQ1RPUl9CQURHRVM6IENvbGxlY3RvckJhZGdlSW5mb1tdID0gV09SRF9CQU5LXG4gIC5maWx0ZXIoKHcpID0+IHcuaXNFeGNlcHRpb25CYWRnZSAmJiB3LmJhZGdlSWQgJiYgdy5iYWRnZVRpdGxlICYmIHcubWVtb3J5SG9vaylcbiAgLm1hcCgodykgPT4gKHtcbiAgICBiYWRnZUlkOiB3LmJhZGdlSWQhLFxuICAgIGJhZGdlVGl0bGU6IHcuYmFkZ2VUaXRsZSEsXG4gICAgd29yZDogdy53ZWxkZWQsXG4gICAgbWVtb3J5SG9vazogdy5tZW1vcnlIb29rISxcbiAgfSkpO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VmF1bHRDb25maWcodmF1bHROdW1iZXI6IG51bWJlcik6IFZhdWx0TGV2ZWxDb25maWcge1xuICBpZiAodmF1bHROdW1iZXIgPT09IDEpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdmF1bHROdW1iZXI6IDEsXG4gICAgICBuYW1lOiAnQXBwcmVudGljZSBDaGFtYmVyJyxcbiAgICAgIHRhcmdldFdlbGRzOiA4LFxuICAgICAgdGltZUxpbWl0U2VjOiA3NSxcbiAgICAgIGJhc2VCZWx0U3BlZWQ6IDAuMTM1LFxuICAgICAgc3Bhd25JbnRlcnZhbFNlYzogNC4zLFxuICAgICAgbWF4VGllcjogMSxcbiAgICAgIG92ZXJkcml2ZUludGVydmFsU2VjOiAyMSxcbiAgICB9O1xuICB9XG4gIGlmICh2YXVsdE51bWJlciA9PT0gMikge1xuICAgIHJldHVybiB7XG4gICAgICB2YXVsdE51bWJlcjogMixcbiAgICAgIG5hbWU6IFwiVGVsbGVyJ3MgVHJlYXN1cnlcIixcbiAgICAgIHRhcmdldFdlbGRzOiAxMCxcbiAgICAgIHRpbWVMaW1pdFNlYzogNzUsXG4gICAgICBiYXNlQmVsdFNwZWVkOiAwLjE2LFxuICAgICAgc3Bhd25JbnRlcnZhbFNlYzogMy43LFxuICAgICAgbWF4VGllcjogMixcbiAgICAgIG92ZXJkcml2ZUludGVydmFsU2VjOiAxOCxcbiAgICB9O1xuICB9XG4gIGlmICh2YXVsdE51bWJlciA9PT0gMykge1xuICAgIHJldHVybiB7XG4gICAgICB2YXVsdE51bWJlcjogMyxcbiAgICAgIG5hbWU6ICdNYXN0ZXIgQnVsbGlvbiBWYXVsdCcsXG4gICAgICB0YXJnZXRXZWxkczogMTIsXG4gICAgICB0aW1lTGltaXRTZWM6IDgwLFxuICAgICAgYmFzZUJlbHRTcGVlZDogMC4xODUsXG4gICAgICBzcGF3bkludGVydmFsU2VjOiAzLjI1LFxuICAgICAgbWF4VGllcjogMyxcbiAgICAgIG92ZXJkcml2ZUludGVydmFsU2VjOiAxNS41LFxuICAgIH07XG4gIH1cbiAgY29uc3QgZXh0cmEgPSB2YXVsdE51bWJlciAtIDM7XG4gIHJldHVybiB7XG4gICAgdmF1bHROdW1iZXIsXG4gICAgbmFtZTogYFNvdmVyZWlnbiBWYXVsdCAke3ZhdWx0TnVtYmVyfWAsXG4gICAgdGFyZ2V0V2VsZHM6IDEyICsgTWF0aC5taW4oZXh0cmEgKiAyLCAxMCksXG4gICAgdGltZUxpbWl0U2VjOiA4MCxcbiAgICBiYXNlQmVsdFNwZWVkOiBNYXRoLm1pbigwLjI2LCAwLjE4NSArIGV4dHJhICogMC4wMTQpLFxuICAgIHNwYXduSW50ZXJ2YWxTZWM6IE1hdGgubWF4KDIuMzUsIDMuMjUgLSBleHRyYSAqIDAuMTgpLFxuICAgIG1heFRpZXI6IDMsXG4gICAgb3ZlcmRyaXZlSW50ZXJ2YWxTZWM6IE1hdGgubWF4KDExLjUsIDE1LjUgLSBleHRyYSAqIDAuOCksXG4gIH07XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1MgPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby92YXVsdF9iZ20ubXAzJyxcbiAgdGljazogJ2Fzc2V0cy9hdWRpby9jb252ZXlvcl90aWNrLndhdicsXG4gIGdhdGU6ICdhc3NldHMvYXVkaW8vZ2F0ZV9zd2l0Y2gud2F2JyxcbiAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby93ZWxkX3N1Y2Nlc3Mud2F2JyxcbiAgZXhjZXB0aW9uOiAnYXNzZXRzL2F1ZGlvL3dlbGRfZXhjZXB0aW9uLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3dlbGRfZXJyb3Iud2F2JyxcbiAgb3ZlcmRyaXZlOiAnYXNzZXRzL2F1ZGlvL292ZXJkcml2ZV9zaXJlbi53YXYnLFxuICBjaHJvbm86ICdhc3NldHMvYXVkaW8vY2hyb25vX2xldmVyLndhdicsXG4gIHVubG9jazogJ2Fzc2V0cy9hdWRpby92YXVsdF91bmxvY2sud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBWYXVsdEF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzcGVsbGluZ193ZWxkX3ZhdWx0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zOCwgZmFkZU1zOiA0NTAgfSk7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQgJiYgdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM4LCBmYWRlTXM6IDI1MCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcGxheVRpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuMjQsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHBsYXlHYXRlU3dpdGNoKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZ2F0ZScsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5V2VsZFN1Y2Nlc3Moc3RyZWFrID0gMSk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLjIyLCAwLjk4ICsgKHN0cmVhayAtIDEpICogMC4wMzUpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3VjY2VzcycsIHsgdm9sdW1lOiAwLjc1LCByYXRlIH0pO1xuICB9XG5cbiAgcGxheUV4Y2VwdGlvbkJhZGdlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZXhjZXB0aW9uJywgeyB2b2x1bWU6IDAuODggfSk7XG4gIH1cblxuICBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICB9XG5cbiAgcGxheU92ZXJkcml2ZVNpcmVuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnb3ZlcmRyaXZlJywgeyB2b2x1bWU6IDAuNjggfSk7XG4gIH1cblxuICBwbGF5Q2hyb25vTGV2ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjaHJvbm8nLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcGxheVZhdWx0VW5sb2NrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndW5sb2NrJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgdmF1bHRBdWRpbyA9IG5ldyBWYXVsdEF1ZGlvKCk7XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3NwZWxsaW5nX3dlbGRfdmF1bHRfc2F2ZV92MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGhpZ2hlc3RWYXVsdDogMSxcbiAgdG90YWxXZWxkc0NlcnRpZmllZDogMCxcbiAgY29sbGVjdGVkQmFkZ2VJZHM6IFtdLFxufTtcblxuZnVuY3Rpb24gc2FuaXRpemVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUsIGNvbGxlY3RlZEJhZGdlSWRzOiBbXSB9O1xuICB9XG4gIGNvbnN0IG9iaiA9IHJhdyBhcyBQYXJ0aWFsPFNhdmVEYXRhPjtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKG9iai5oaWdoU2NvcmUpICYmIChvYmouaGlnaFNjb3JlID8/IDApID49IDAgPyBNYXRoLmZsb29yKG9iai5oaWdoU2NvcmUhKSA6IDAsXG4gICAgaGlnaGVzdFZhdWx0OiBOdW1iZXIuaXNGaW5pdGUob2JqLmhpZ2hlc3RWYXVsdCkgJiYgKG9iai5oaWdoZXN0VmF1bHQgPz8gMSkgPj0gMSA/IE1hdGguZmxvb3Iob2JqLmhpZ2hlc3RWYXVsdCEpIDogMSxcbiAgICB0b3RhbFdlbGRzQ2VydGlmaWVkOlxuICAgICAgTnVtYmVyLmlzRmluaXRlKG9iai50b3RhbFdlbGRzQ2VydGlmaWVkKSAmJiAob2JqLnRvdGFsV2VsZHNDZXJ0aWZpZWQgPz8gMCkgPj0gMFxuICAgICAgICA/IE1hdGguZmxvb3Iob2JqLnRvdGFsV2VsZHNDZXJ0aWZpZWQhKVxuICAgICAgICA6IDAsXG4gICAgY29sbGVjdGVkQmFkZ2VJZHM6IEFycmF5LmlzQXJyYXkob2JqLmNvbGxlY3RlZEJhZGdlSWRzKVxuICAgICAgPyBBcnJheS5mcm9tKG5ldyBTZXQob2JqLmNvbGxlY3RlZEJhZGdlSWRzLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJykpKVxuICAgICAgOiBbXSxcbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIFZhdWx0U3RvcmFnZSB7XG4gIGRhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUsIGNvbGxlY3RlZEJhZGdlSWRzOiBbXSB9O1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGFzeW5jIGh5ZHJhdGUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgdGhpcy5kYXRhID0gc2FuaXRpemVTYXZlKGxvYWRlZCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmRhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSwgY29sbGVjdGVkQmFkZ2VJZHM6IFtdIH07XG4gICAgfVxuICAgIHJldHVybiB0aGlzLmRhdGE7XG4gIH1cblxuICBzdGFydEF1dG9TYXZlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuc3ViQXV0b1NhdmUpIHJldHVybjtcbiAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuZGF0YSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG4gIH1cblxuICBzdG9wQXV0b1NhdmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudW5zdWJBdXRvU2F2ZSkge1xuICAgICAgdGhpcy51bnN1YkF1dG9TYXZlKCk7XG4gICAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGNvbW1pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLmRhdGEpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIHNhbmRib3hlZC9vZmZsaW5lIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHJlY29yZFdlbGQoc2NvcmU6IG51bWJlciwgYmFkZ2VJZD86IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIHRoaXMuZGF0YS50b3RhbFdlbGRzQ2VydGlmaWVkICs9IDE7XG4gICAgaWYgKHNjb3JlID4gdGhpcy5kYXRhLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5kYXRhLmhpZ2hTY29yZSA9IHNjb3JlO1xuICAgIH1cbiAgICBsZXQgaXNOZXdCYWRnZSA9IGZhbHNlO1xuICAgIGlmIChiYWRnZUlkICYmICF0aGlzLmRhdGEuY29sbGVjdGVkQmFkZ2VJZHMuaW5jbHVkZXMoYmFkZ2VJZCkpIHtcbiAgICAgIHRoaXMuZGF0YS5jb2xsZWN0ZWRCYWRnZUlkcy5wdXNoKGJhZGdlSWQpO1xuICAgICAgaXNOZXdCYWRnZSA9IHRydWU7XG4gICAgfVxuICAgIHJldHVybiBpc05ld0JhZGdlO1xuICB9XG5cbiAgcmVjb3JkVmF1bHRDbGVhcihuZXh0VmF1bHQ6IG51bWJlciwgc2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChuZXh0VmF1bHQgPiB0aGlzLmRhdGEuaGlnaGVzdFZhdWx0KSB7XG4gICAgICB0aGlzLmRhdGEuaGlnaGVzdFZhdWx0ID0gbmV4dFZhdWx0O1xuICAgIH1cbiAgICBpZiAoc2NvcmUgPiB0aGlzLmRhdGEuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLmRhdGEuaGlnaFNjb3JlID0gc2NvcmU7XG4gICAgfVxuICAgIHZvaWQgdGhpcy5jb21taXQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgdmF1bHRTdG9yYWdlID0gbmV3IFZhdWx0U3RvcmFnZSgpO1xuIiwgImltcG9ydCB7IENPTExFQ1RPUl9CQURHRVMgfSBmcm9tICcuLi9kYXRhL3dvcmRCYW5rJztcbmltcG9ydCB7IHZhdWx0U3RvcmFnZSB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZU1hbmFnZXInO1xuXG5leHBvcnQgaW50ZXJmYWNlIE92ZXJsYXlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbk5leHRWYXVsdDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeTogKCkgPT4gdm9pZDtcbiAgb25MZWRnZXJUb2dnbGU6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVmF1bHRPdmVybGF5cyB7XG4gIHByaXZhdGUgbW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpITtcbiAgcHJpdmF0ZSBtb2RhbENsZWFyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2xlYXJlZCcpITtcbiAgcHJpdmF0ZSBtb2RhbEdhbWVvdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWdhbWVvdmVyJykhO1xuICBwcml2YXRlIG1vZGFsTGVkZ2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWxlZGdlcicpITtcblxuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRpdGxlTGVkZ2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1sZWRnZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5OZXh0VmF1bHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtdmF1bHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhcmVkTGVkZ2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhcmVkLWxlZGdlcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJldHJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXRyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdhbWVvdmVyTGVkZ2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYW1lb3Zlci1sZWRnZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbG9zZUxlZGdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtbGVkZ2VyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZUJhZGdlQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmFkZ2UtY291bnQnKSE7XG4gIHByaXZhdGUgdGl0bGVDb250cm9sc0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtaGludCcpITtcbiAgcHJpdmF0ZSBjbGVhcmVkVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXJlZC10aXRsZScpITtcbiAgcHJpdmF0ZSBjbGVhcmVkU3VidGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXJlZC1zdWJ0aXRsZScpITtcbiAgcHJpdmF0ZSBjbGVhcmVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXJlZC1zY29yZScpITtcbiAgcHJpdmF0ZSBjbGVhcmVkQWNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyZWQtYWNjJykhO1xuICBwcml2YXRlIGNsZWFyZWRCYWRnZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXJlZC1iYWRnZXMnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJSZWFzb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItcmVhc29uJykhO1xuICBwcml2YXRlIGdhbWVvdmVyU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItc2NvcmUnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJIaWdoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLWhpZ2gnKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJXZWxkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci13ZWxkcycpITtcbiAgcHJpdmF0ZSBsZWRnZXJMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlZGdlci1saXN0JykhO1xuXG4gIHByaXZhdGUgcHJldmlvdXNNb2RhbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IE92ZXJsYXlDYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBPdmVybGF5Q2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy51cGRhdGVEZXZpY2VDb3B5KCk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuaGlkZUFsbCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXh0VmF1bHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVBbGwoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTmV4dFZhdWx0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJldHJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlQWxsKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJldHJ5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blRpdGxlTGVkZ2VyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5vcGVuTGVkZ2VyKHRoaXMubW9kYWxUaXRsZSkpO1xuICAgIHRoaXMuYnRuQ2xlYXJlZExlZGdlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMub3BlbkxlZGdlcih0aGlzLm1vZGFsQ2xlYXJlZCkpO1xuICAgIHRoaXMuYnRuR2FtZW92ZXJMZWRnZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5MZWRnZXIodGhpcy5tb2RhbEdhbWVvdmVyKSk7XG4gICAgdGhpcy5idG5DbG9zZUxlZGdlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VMZWRnZXIoKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURldmljZUNvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpPy5tYXRjaGVzID8/IGZhbHNlO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy50aXRsZUNvbnRyb2xzSGludC50ZXh0Q29udGVudCA9XG4gICAgICAgICdUYXAgYW55IGJyYXNzIHJ1bGUgY2h1dGUgdG8gcm91dGUgd2VsZHMgXHUyMDIyIFRhcCB0aGUgQ2hyb25vLUJyYWtlIGxldmVyIGZvciBTbG93LU1vJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZUNvbnRyb2xzSGludC50ZXh0Q29udGVudCA9XG4gICAgICAgICdLZXlzIDFcdTIwMTM0IG9yIEEvUy9EL0YgKG9yIGNsaWNrIGNodXRlcykgdG8gcm91dGUgd2VsZHMgXHUyMDIyIFNwYWNlIGZvciBDaHJvbm8tQnJha2UgU2xvdy1Nbyc7XG4gICAgfVxuICB9XG5cbiAgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVmcmVzaEJhZGdlQ291bnRzKCk7XG4gIH1cblxuICByZWZyZXNoQmFkZ2VDb3VudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgb3duZWQgPSB2YXVsdFN0b3JhZ2UuZGF0YS5jb2xsZWN0ZWRCYWRnZUlkcy5sZW5ndGg7XG4gICAgY29uc3QgdG90YWwgPSBDT0xMRUNUT1JfQkFER0VTLmxlbmd0aDtcbiAgICB0aGlzLnRpdGxlQmFkZ2VDb3VudC50ZXh0Q29udGVudCA9IGAke293bmVkfS8ke3RvdGFsfWA7XG4gIH1cblxuICBoaWRlQWxsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ2xlYXJlZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsR2FtZW92ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbExlZGdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnByZXZpb3VzTW9kYWwgPSBudWxsO1xuICB9XG5cbiAgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuaGlkZUFsbCgpO1xuICAgIHRoaXMucmVmcmVzaEJhZGdlQ291bnRzKCk7XG4gICAgdGhpcy5tb2RhbFRpdGxlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd1ZhdWx0Q2xlYXJlZCh2YXVsdE51bTogbnVtYmVyLCB2YXVsdE5hbWU6IHN0cmluZywgc2NvcmU6IG51bWJlciwgYWNjdXJhY3lQY3Q6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaGlkZUFsbCgpO1xuICAgIHRoaXMuY2xlYXJlZFRpdGxlLnRleHRDb250ZW50ID0gYFZhdWx0ICR7dmF1bHROdW19IFVubG9ja2VkIWA7XG4gICAgdGhpcy5jbGVhcmVkU3VidGl0bGUudGV4dENvbnRlbnQgPSBgJHt2YXVsdE5hbWV9IGNlcnRpZmllZC4gSGVhdnkgYnJhc3MgYm9sdHMgcmV0cmFjdGVkIWA7XG4gICAgdGhpcy5jbGVhcmVkU2NvcmUudGV4dENvbnRlbnQgPSBzY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuY2xlYXJlZEFjYy50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5UGN0fSVgO1xuICAgIHRoaXMuY2xlYXJlZEJhZGdlcy50ZXh0Q29udGVudCA9IGAke3ZhdWx0U3RvcmFnZS5kYXRhLmNvbGxlY3RlZEJhZGdlSWRzLmxlbmd0aH0vJHtDT0xMRUNUT1JfQkFER0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuYnRuTmV4dFZhdWx0LnRleHRDb250ZW50ID0gYEVudGVyIFZhdWx0ICR7dmF1bHROdW0gKyAxfWA7XG4gICAgdGhpcy5tb2RhbENsZWFyZWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93R2FtZU92ZXIocmVhc29uOiBzdHJpbmcsIHNjb3JlOiBudW1iZXIsIGhpZ2hTY29yZTogbnVtYmVyLCB3ZWxkczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5oaWRlQWxsKCk7XG4gICAgdGhpcy5nYW1lb3ZlclJlYXNvbi50ZXh0Q29udGVudCA9IHJlYXNvbjtcbiAgICB0aGlzLmdhbWVvdmVyU2NvcmUudGV4dENvbnRlbnQgPSBzY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuZ2FtZW92ZXJIaWdoLnRleHRDb250ZW50ID0gaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy5nYW1lb3ZlcldlbGRzLnRleHRDb250ZW50ID0gU3RyaW5nKHdlbGRzKTtcbiAgICB0aGlzLm1vZGFsR2FtZW92ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBvcGVuTGVkZ2VyKGZyb21Nb2RhbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbCk6IHZvaWQge1xuICAgIHRoaXMucHJldmlvdXNNb2RhbCA9IGZyb21Nb2RhbDtcbiAgICBpZiAoZnJvbU1vZGFsKSB7XG4gICAgICBmcm9tTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyTGVkZ2VyKCk7XG4gICAgdGhpcy5tb2RhbExlZGdlci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkxlZGdlclRvZ2dsZSh0cnVlKTtcbiAgfVxuXG4gIGNsb3NlTGVkZ2VyKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxMZWRnZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMucHJldmlvdXNNb2RhbCkge1xuICAgICAgdGhpcy5wcmV2aW91c01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5wcmV2aW91c01vZGFsID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5jYWxsYmFja3Mub25MZWRnZXJUb2dnbGUoZmFsc2UpO1xuICB9XG5cbiAgaXNMZWRnZXJPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5tb2RhbExlZGdlci5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMZWRnZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgb3duZWQgPSBuZXcgU2V0KHZhdWx0U3RvcmFnZS5kYXRhLmNvbGxlY3RlZEJhZGdlSWRzKTtcbiAgICB0aGlzLmxlZGdlckxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBiYWRnZSBvZiBDT0xMRUNUT1JfQkFER0VTKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IG93bmVkLmhhcyhiYWRnZS5iYWRnZUlkKTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYGJhZGdlLWl0ZW0ke3VubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIGNsYXNzPVwiYmFkZ2UtaWNvblwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2NvbGxlY3Rvcl9iYWRnZS5wbmdcIiBhbHQ9XCJCYWRnZVwiIHN0eWxlPVwiJHt1bmxvY2tlZCA/ICcnIDogJ2ZpbHRlcjpncmF5c2NhbGUoMSkgYnJpZ2h0bmVzcygwLjU1KSd9XCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLW5hbWVcIj4ke3VubG9ja2VkID8gYmFkZ2UuYmFkZ2VUaXRsZSA6ICdVbmNsYWltZWQgU2VhbCd9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLXdvcmRcIj4ke3VubG9ja2VkID8gYmFkZ2Uud29yZC50b1VwcGVyQ2FzZSgpIDogJz8/Pyd9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLWhvb2tcIj4ke3VubG9ja2VkID8gYmFkZ2UubWVtb3J5SG9vayA6ICdDZXJ0aWZ5IHRoaXMgcmFyZSBnb2xkIGV4Y2VwdGlvbiBpbmdvdCB0byByZXZlYWwgaXRzIG1lbW9yeSBob29rLid9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMubGVkZ2VyTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDRVosTUFBTSxRQUEwQjtBQUFBLElBQ3JDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFlBQXlCO0FBQUE7QUFBQSxJQUVwQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsTUFDTixrQkFBa0I7QUFBQSxNQUNsQixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxNQUNOLGtCQUFrQjtBQUFBLE1BQ2xCLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxJQUNkO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsTUFDTixrQkFBa0I7QUFBQSxNQUNsQixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxNQUNOLGtCQUFrQjtBQUFBLE1BQ2xCLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsYUFBYTtBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixhQUFhO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsTUFDTixrQkFBa0I7QUFBQSxNQUNsQixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsTUFDWixZQUFZO0FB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QSxNQUN2RDtBQUFBLE1BQ0EsY0FBYyxNQUFNO0FBQ2xCLGlCQUFTLFdBQVcsSUFBSTtBQUFBLE1BQzFCO0FBQUEsSUFDRixDQUFDO0FBRUQsVUFBTSxTQUF1QztBQUFBLE1BQzNDLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFdBQVc7QUFBQSxRQUNULFVBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxPQUFPLENBQUMsVUFBVTtBQUFBLElBQ3BCO0FBRUEsVUFBTSxPQUFPLElBQUksZUFBQUEsUUFBTyxLQUFLLE1BQU07QUFHbkMsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUNqQixpQkFBVyxVQUFVLElBQUk7QUFBQSxJQUMzQixDQUFDO0FBQ0QsU0FBSyxRQUFRLGlCQUFpQix3QkFBd0IsTUFBTTtBQUMxRCxpQkFBVyxVQUFVLFNBQVMsYUFBYSxDQUFDO0FBQUEsSUFDOUMsQ0FBQztBQUdELFVBQU0sU0FBcUI7QUFBQSxNQUN6QixJQUFJLFFBQVE7QUFDVixlQUFPLFdBQVcsaUJBQWlCO0FBQUEsTUFDckM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3ZELGNBQU0sU0FBUyxVQUFVO0FBQ3pCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixxQkFBVyxlQUFlLE1BQU07QUFBQSxRQUNsQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixtQkFBVyxVQUFVLElBQUk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsU0FBUztBQUNQLG1CQUFXLFVBQVUsS0FBSztBQUFBLE1BQzVCO0FBQUEsTUFDQSxXQUFXLGNBQWMsR0FBRztBQUMxQixpQkFBUyxRQUFRO0FBQ2pCLHVCQUFlO0FBQ2YsbUJBQVcsV0FBVyxhQUFhLEtBQUs7QUFBQSxNQUMxQztBQUFBLE1BQ0EsVUFBVSxNQUFjO0FBQ3RCLGVBQU8sV0FBVyxVQUFVLElBQUk7QUFBQSxNQUNsQztBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsZUFBTyxXQUFXLGNBQWM7QUFBQSxNQUNsQztBQUFBLE1BQ0EsbUJBQW1CO0FBQ2pCLG1CQUFXLGlCQUFpQjtBQUFBLE1BQzlCO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
