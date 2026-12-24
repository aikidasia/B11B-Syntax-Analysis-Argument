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

  // ../tmp/pf-build-phaser-shim-hFufjL/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-hFufjL/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data/puzzles.ts
  var UPGRADES = [
    {
      id: "stabilizerHook",
      name: "Stabilizer Gyro-Hook",
      cost: 40,
      description: "Twin brass gyroscopes dampen outdoor wind sway by 70% while hoisting clauses."
    },
    {
      id: "quickWinch",
      name: "Quick-Lift Winch",
      cost: 35,
      description: "Doubles crane hoist & lower speed for faster testing during Golden Clause Rushes."
    },
    {
      id: "blueprintMagnifier",
      name: "Blueprint Magnifier",
      cost: 50,
      description: "Highlights the exact subject noun on the track while hoisted to reveal if it is general or unique."
    }
  ];
  var LEVELS = [
    // === INDOOR WORKSHOP (Levels 1–4) ===
    {
      level: 1,
      title: "Workshop Basics",
      environment: "workshop",
      windStrength: 0,
      gustIntervalSec: 0,
      puzzles: [
        {
          id: "w1-1",
          prefix: "The student",
          clauseBody: "who wore a red hat",
          hasThatWhich: false,
          suffix: "won the medal.",
          isEssential: true,
          targetNoun: "The student",
          coreHint: "Which student? Without the clause, we cannot tell!",
          explanation: '"who wore a red hat" identifies which student won \u2014 Essential, so NO commas.'
        },
        {
          id: "w1-2",
          prefix: "Maya",
          clauseBody: "who wore a red hat",
          hasThatWhich: false,
          suffix: "won the medal.",
          isEssential: false,
          targetNoun: "Maya",
          coreHint: 'Still clear! "Maya" already names the exact person.',
          explanation: '"Maya" is already a specific person, so "who wore a red hat" is extra info \u2014 wrap in commas.'
        },
        {
          id: "w1-3",
          prefix: "The baker",
          clauseBody: "who lives next door",
          hasThatWhich: false,
          suffix: "makes sourdough.",
          isEssential: true,
          targetNoun: "The baker",
          coreHint: "Which baker? We need the clause to identify them!",
          explanation: '"who lives next door" specifies which baker \u2014 Essential, so NO commas.'
        }
      ]
    },
    {
      level: 2,
      title: "Named vs. General",
      environment: "workshop",
      windStrength: 0,
      gustIntervalSec: 0,
      puzzles: [
        {
          id: "w2-1",
          prefix: "Dr. Patel",
          clauseBody: "who teaches robotics",
          hasThatWhich: false,
          suffix: "built the crane.",
          isEssential: false,
          targetNoun: "Dr. Patel",
          coreHint: 'Still clear! "Dr. Patel" already identifies the exact person.',
          explanation: 'Because "Dr. Patel" is a proper name, "who teaches robotics" is Nonessential \u2014 wrap in commas.'
        },
        {
          id: "w2-2",
          prefix: "Athletes",
          clauseBody: "who practice daily",
          hasThatWhich: false,
          suffix: "improve quickly.",
          isEssential: true,
          targetNoun: "Athletes",
          coreHint: "All athletes, or only certain ones? Meaning changes!",
          explanation: '"who practice daily" narrows down which athletes \u2014 Essential, so NO commas.'
        },
        {
          id: "w2-3",
          prefix: "Uncle Leo",
          clauseBody: "who loves sailing",
          hasThatWhich: false,
          suffix: "repaired the mast.",
          isEssential: false,
          targetNoun: "Uncle Leo",
          coreHint: 'Still clear! "Uncle Leo" already names the exact person.',
          explanation: '"who loves sailing" adds bonus detail about Uncle Leo \u2014 Nonessential, wrap in commas.'
        }
      ]
    },
    {
      level: 3,
      title: "That vs. Which Switch",
      environment: "workshop",
      windStrength: 0,
      gustIntervalSec: 0,
      puzzles: [
        {
          id: "w3-1",
          prefix: "The wagon",
          clauseBody: "has a broken wheel",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "is in the shed.",
          isEssential: true,
          targetNoun: "The wagon",
          coreHint: 'Which wagon? Essential clauses use "that" with NO commas.',
          explanation: 'Essential object clause: use "that" and NO commas to identify which wagon.'
        },
        {
          id: "w3-2",
          prefix: "The Eiffel Tower",
          clauseBody: "stands in Paris",
          hasThatWhich: true,
          defaultPronoun: "that",
          suffix: "glows at night.",
          isEssential: false,
          targetNoun: "The Eiffel Tower",
          coreHint: 'Still clear! Extra detail uses commas + "which".',
          explanation: '"The Eiffel Tower" is unique \u2014 Nonessential clauses use "which" wrapped in commas.'
        },
        {
          id: "w3-3",
          prefix: "The key",
          clauseBody: "opens the vault",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "hangs by the door.",
          isEssential: true,
          targetNoun: "The key",
          coreHint: "Which key? Without the clause, you could grab the wrong one!",
          explanation: '"that opens the vault" identifies the exact key \u2014 Essential: use "that", NO commas.'
        }
      ]
    },
    {
      level: 4,
      title: "Workshop Certification",
      environment: "workshop",
      windStrength: 0,
      gustIntervalSec: 0,
      puzzles: [
        {
          id: "w4-1",
          prefix: "Mars",
          clauseBody: "orbits near Earth",
          hasThatWhich: true,
          defaultPronoun: "that",
          suffix: "has red dust.",
          isEssential: false,
          targetNoun: "Mars",
          coreHint: 'Still clear! "Mars" is already one specific planet.',
          explanation: 'Proper noun "Mars" needs no narrowing \u2014 Nonessential: commas + "which".'
        },
        {
          id: "w4-2",
          prefix: "Books",
          clauseBody: "have missing pages",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "go to repair.",
          isEssential: true,
          targetNoun: "Books",
          coreHint: "All books, or only damaged ones? Core meaning breaks!",
          explanation: 'Without the clause, it says ALL books go to repair! Essential: "that", NO commas.'
        },
        {
          id: "w4-3",
          prefix: "My oldest brother",
          clauseBody: "who plays cello",
          hasThatWhich: false,
          suffix: "toured Japan.",
          isEssential: false,
          targetNoun: "My oldest brother",
          coreHint: "Still clear! You can only have one oldest brother.",
          explanation: '"My oldest brother" already identifies one unique person \u2014 Nonessential: wrap in commas.'
        }
      ]
    },
    // === OUTDOOR COURSES (Levels 5–10, with Wind Gusts!) ===
    {
      level: 5,
      title: "Breezy Rail Yard",
      environment: "outdoor",
      windStrength: 0.42,
      gustIntervalSec: 4.5,
      puzzles: [
        {
          id: "o5-1",
          prefix: "The bridge",
          clauseBody: "spans the gorge",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "needs fresh paint.",
          isEssential: true,
          targetNoun: "The bridge",
          coreHint: "Which bridge? The clause specifies which structure!",
          explanation: '"that spans the gorge" tells us which bridge \u2014 Essential: "that", NO commas.'
        },
        {
          id: "o5-2",
          prefix: "Mount Rainier",
          clauseBody: "rises in Washington",
          hasThatWhich: true,
          defaultPronoun: "that",
          suffix: "wears snow.",
          isEssential: false,
          targetNoun: "Mount Rainier",
          coreHint: 'Still clear! "Mount Rainier" is already a unique peak.',
          explanation: '"Mount Rainier" is a proper name \u2014 Nonessential: commas + "which".'
        },
        {
          id: "o5-3",
          prefix: "Passengers",
          clauseBody: "who hold express passes",
          hasThatWhich: false,
          suffix: "board first.",
          isEssential: true,
          targetNoun: "Passengers",
          coreHint: "Not all passengers! Only the ones with express passes.",
          explanation: '"who hold express passes" restricts which passengers board first \u2014 Essential, NO commas.'
        }
      ]
    },
    {
      level: 6,
      title: "Crosswind Span",
      environment: "outdoor",
      windStrength: 0.58,
      gustIntervalSec: 4,
      puzzles: [
        {
          id: "o6-1",
          prefix: "Our school library",
          clauseBody: "was built in 1920",
          hasThatWhich: true,
          defaultPronoun: "that",
          suffix: "has oak shelves.",
          isEssential: false,
          targetNoun: "Our school library",
          coreHint: 'Still clear! "Our school library" is one specific place.',
          explanation: 'There is only one school library, so the year is extra info \u2014 commas + "which".'
        },
        {
          id: "o6-2",
          prefix: "The blueprint",
          clauseBody: "shows the wiring",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "is on the desk.",
          isEssential: true,
          targetNoun: "The blueprint",
          coreHint: "Which blueprint? There are many rolled up in the yard!",
          explanation: '"that shows the wiring" identifies the needed blueprint \u2014 Essential: "that", NO commas.'
        },
        {
          id: "o6-3",
          prefix: "Captain Ortiz",
          clauseBody: "who charted the cove",
          hasThatWhich: false,
          suffix: "rang the bell.",
          isEssential: false,
          targetNoun: "Captain Ortiz",
          coreHint: 'Still clear! "Captain Ortiz" already names the person.',
          explanation: 'Proper name "Captain Ortiz" makes the clause extra \u2014 wrap in commas.'
        }
      ]
    },
    {
      level: 7,
      title: "Timber Trestle",
      environment: "outdoor",
      windStrength: 0.7,
      gustIntervalSec: 3.6,
      puzzles: [
        {
          id: "o7-1",
          prefix: "Dogs",
          clauseBody: "bark all night",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "wake the street.",
          isEssential: true,
          targetNoun: "Dogs",
          coreHint: "Not all dogs! Only the ones that bark all night.",
          explanation: 'Restricts "Dogs" to a specific group \u2014 Essential: "that", NO commas.'
        },
        {
          id: "o7-2",
          prefix: "My beagle Pip",
          clauseBody: "who loves chasing leaves",
          hasThatWhich: false,
          suffix: "naps at noon.",
          isEssential: false,
          targetNoun: "My beagle Pip",
          coreHint: 'Still clear! "My beagle Pip" already names the exact dog.',
          explanation: '"Pip" uniquely identifies the dog \u2014 Nonessential: wrap in commas.'
        },
        {
          id: "o7-3",
          prefix: "The train",
          clauseBody: "leaves at seven",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "stops in Dover.",
          isEssential: true,
          targetNoun: "The train",
          coreHint: "Which train? Essential to know which departure!",
          explanation: '"that leaves at seven" narrows down which train \u2014 Essential: "that", NO commas.'
        }
      ]
    },
    {
      level: 8,
      title: "Gale-Force Gantry",
      environment: "outdoor",
      windStrength: 0.84,
      gustIntervalSec: 3.2,
      puzzles: [
        {
          id: "o8-1",
          prefix: "The Nile River",
          clauseBody: "flows northward",
          hasThatWhich: true,
          defaultPronoun: "that",
          suffix: "feeds Egypt.",
          isEssential: false,
          targetNoun: "The Nile River",
          coreHint: 'Still clear! "The Nile River" is already one unique river.',
          explanation: 'Proper geographic name \u2014 Nonessential: commas + "which".'
        },
        {
          id: "o8-2",
          prefix: "Any crane",
          clauseBody: "lifts steel beams",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "needs inspections.",
          isEssential: true,
          targetNoun: "Any crane",
          coreHint: "Which cranes? The clause defines the exact category!",
          explanation: '"that lifts steel beams" defines which cranes \u2014 Essential: "that", NO commas.'
        },
        {
          id: "o8-3",
          prefix: "Ms. Vance",
          clauseBody: "whose sketches won gold",
          hasThatWhich: false,
          suffix: "leads the tour.",
          isEssential: false,
          targetNoun: "Ms. Vance",
          coreHint: 'Still clear! "Ms. Vance" already identifies the person.',
          explanation: '"whose sketches won gold" adds extra info about Ms. Vance \u2014 wrap in commas.'
        }
      ]
    },
    {
      level: 9,
      title: "Blueprint Mastery",
      environment: "outdoor",
      windStrength: 0.92,
      gustIntervalSec: 2.9,
      puzzles: [
        {
          id: "o9-1",
          prefix: "Students",
          clauseBody: "whose forms are signed",
          hasThatWhich: false,
          suffix: "may board.",
          isEssential: true,
          targetNoun: "Students",
          coreHint: "Only those with signed forms! Core rule breaks without it.",
          explanation: "Specifies which students may board \u2014 Essential: NO commas."
        },
        {
          id: "o9-2",
          prefix: "My mother",
          clauseBody: "who designed this arch",
          hasThatWhich: false,
          suffix: "spoke today.",
          isEssential: false,
          targetNoun: "My mother",
          coreHint: 'Still clear! "My mother" uniquely identifies the person.',
          explanation: '"My mother" is already specific \u2014 Nonessential: wrap in commas.'
        },
        {
          id: "o9-3",
          prefix: "The compass",
          clauseBody: "points to true north",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "costs more.",
          isEssential: true,
          targetNoun: "The compass",
          coreHint: "Which compass? Distinguishes it from magnetic ones!",
          explanation: 'Essential distinction among compasses \u2014 use "that" and NO commas.'
        }
      ]
    },
    {
      level: 10,
      title: "Grand Bridge Finale",
      environment: "outdoor",
      windStrength: 1,
      gustIntervalSec: 2.6,
      puzzles: [
        {
          id: "o10-1",
          prefix: "The Golden Gate Bridge",
          clauseBody: "opened in 1937",
          hasThatWhich: true,
          defaultPronoun: "that",
          suffix: "is painted orange.",
          isEssential: false,
          targetNoun: "The Golden Gate Bridge",
          coreHint: "Still clear! Famous unique landmark.",
          explanation: 'Unique proper landmark \u2014 Nonessential: commas + "which".'
        },
        {
          id: "o10-2",
          prefix: "The cable",
          clauseBody: "holds the center span",
          hasThatWhich: true,
          defaultPronoun: "which",
          suffix: "is braided steel.",
          isEssential: true,
          targetNoun: "The cable",
          coreHint: "Which cable? Essential to identify the main cable!",
          explanation: 'Identifies which cable \u2014 Essential: "that", NO commas.'
        },
        {
          id: "o10-3",
          prefix: "Chief Engineer Sato",
          clauseBody: "who inspected every bolt",
          hasThatWhich: false,
          suffix: "stamped the plan.",
          isEssential: false,
          targetNoun: "Chief Engineer Sato",
          coreHint: "Still clear! Named person needs no restriction.",
          explanation: "Proper name + title makes the clause extra detail \u2014 wrap in commas."
        }
      ]
    }
  ];
  var GOLDEN_RUSH_POOL = [
    {
      id: "gr-1",
      prefix: "The clock",
      clauseBody: "chimes every hour",
      hasThatWhich: true,
      defaultPronoun: "which",
      suffix: "is antique.",
      isEssential: true,
      targetNoun: "The clock",
      coreHint: "Which clock? Essential!",
      explanation: 'Essential: "that", NO commas.'
    },
    {
      id: "gr-2",
      prefix: "Jupiter",
      clauseBody: "is the largest planet",
      hasThatWhich: true,
      defaultPronoun: "that",
      suffix: "spins fast.",
      isEssential: false,
      targetNoun: "Jupiter",
      coreHint: "Unique planet! Still clear.",
      explanation: 'Nonessential: commas + "which".'
    },
    {
      id: "gr-3",
      prefix: "The pilot",
      clauseBody: "who landed the glider",
      hasThatWhich: false,
      suffix: "waved to us.",
      isEssential: true,
      targetNoun: "The pilot",
      coreHint: "Which pilot? Essential!",
      explanation: "Essential: NO commas."
    },
    {
      id: "gr-4",
      prefix: "Elena",
      clauseBody: "who won the chess cup",
      hasThatWhich: false,
      suffix: "smiled proudly.",
      isEssential: false,
      targetNoun: "Elena",
      coreHint: "Named person! Still clear.",
      explanation: "Nonessential: wrap in commas."
    },
    {
      id: "gr-5",
      prefix: "Cars",
      clauseBody: "run on solar power",
      hasThatWhich: true,
      defaultPronoun: "which",
      suffix: "emit no smoke.",
      isEssential: true,
      targetNoun: "Cars",
      coreHint: "Only solar cars! Essential.",
      explanation: 'Essential: "that", NO commas.'
    },
    {
      id: "gr-6",
      prefix: "The Sahara",
      clauseBody: "covers North Africa",
      hasThatWhich: true,
      defaultPronoun: "that",
      suffix: "is vast.",
      isEssential: false,
      targetNoun: "The Sahara",
      coreHint: "Unique desert! Still clear.",
      explanation: 'Nonessential: commas + "which".'
    },
    {
      id: "gr-7",
      prefix: "The coat",
      clauseBody: "hangs on the brass hook",
      hasThatWhich: true,
      defaultPronoun: "which",
      suffix: "is mine.",
      isEssential: true,
      targetNoun: "The coat",
      coreHint: "Which coat? Essential!",
      explanation: 'Essential: "that", NO commas.'
    },
    {
      id: "gr-8",
      prefix: "Our principal",
      clauseBody: "who loves jazz",
      hasThatWhich: false,
      suffix: "plays trumpet.",
      isEssential: false,
      targetNoun: "Our principal",
      coreHint: "One principal! Still clear.",
      explanation: "Nonessential: wrap in commas."
    }
  ];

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
  var TRACKS = {
    bgm: "assets/audio/workshop_bgm.mp3",
    lift_up: "assets/audio/lift_up.wav",
    lift_down: "assets/audio/lift_down.wav",
    comma_snap: "assets/audio/comma_snap.wav",
    toggle_click: "assets/audio/toggle_click.wav",
    stamp_success: "assets/audio/stamp_success.wav",
    stamp_error: "assets/audio/stamp_error.wav",
    wind_gust: "assets/audio/wind_gust.wav",
    rush_fanfare: "assets/audio/rush_fanfare.wav",
    upgrade_buy: "assets/audio/upgrade_buy.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.68,
        muteStorageKey: "clause_crane_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      void this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.72, jitter = 0.04) {
      this.audio.playSfx(key, { volume, jitter });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "clause_crane_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 1,
    completedLevels: [],
    highScore: 0,
    coins: 0,
    bestStreak: 0,
    upgrades: {
      stabilizerHook: false,
      quickWinch: false,
      blueprintMagnifier: false
    }
  };
  async function hydrateSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const rawUpgrades = raw.upgrades && typeof raw.upgrades === "object" ? raw.upgrades : {};
    return {
      schemaVersion: 1,
      unlockedLevel: Number.isFinite(raw.unlockedLevel) ? Math.max(1, Math.min(10, Number(raw.unlockedLevel))) : 1,
      completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isFinite(n)) : [],
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      coins: Number.isFinite(raw.coins) ? Math.max(0, Number(raw.coins)) : 0,
      bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
      upgrades: {
        stabilizerHook: Boolean(rawUpgrades.stabilizerHook),
        quickWinch: Boolean(rawUpgrades.quickWinch),
        blueprintMagnifier: Boolean(rawUpgrades.blueprintMagnifier)
      }
    };
  }
  async function persistSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }

  // src/scenes/WorkshopScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WorkshopScene = class extends import_phaser.default.Scene {
    bgWorkshop;
    bgOutdoor;
    rushTintOverlay;
    gantryGfx;
    cableGfx;
    trackGfx;
    windGfx;
    gaugeGfx;
    flashGfx;
    trolleySprite;
    hookSprite;
    operatorSprite;
    stampSprite;
    // Sentence block containers
    prefixContainer;
    prefixBg;
    prefixText;
    suffixContainer;
    suffixBg;
    suffixText;
    clauseContainer;
    clauseBg;
    clauseText;
    leftCommaContainer;
    leftCommaBg;
    leftCommaText;
    rightCommaContainer;
    rightCommaBg;
    rightCommaText;
    // Fulcrum Meaning Integrity Gauge labels
    gaugeTitleText;
    gaugeHintText;
    windBadgeText;
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    gantryY = 120;
    trackY = 420;
    hoistedOffsetY = 155;
    // Block dimensions
    prefixW = 180;
    clauseW = 280;
    suffixW = 180;
    blockH = 68;
    // Dynamic animation values
    liftProgress = 0;
    // 0 = seated on track, 1 = hoisted up
    targetLift = 0;
    commaProgress = 0;
    // 0 = retracted, 1 = snapped tight
    targetComma = 0;
    gaugeTilt = 0;
    // 0 = level, -1 = broken tilt
    targetGaugeTilt = 0;
    flashAlpha = 0;
    flashColor = 15911275;
    elapsed = 0;
    // Wind physics
    windTimer = 0;
    windActive = false;
    windActiveRemaining = 0;
    windDir = 1;
    swayAngle = 0;
    swayVel = 0;
    windStreaks = [];
    // Current visual state
    visState = null;
    onReadyCallback;
    constructor() {
      super({ key: "WorkshopScene" });
    }
    setOnReady(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("bg_workshop", "assets/backgrounds/workshop_bg.png");
      this.load.image("bg_outdoor", "assets/backgrounds/outdoor_bg.png");
      this.load.image("crane_trolley", "assets/sprites/crane_trolley.png");
      this.load.image("crane_hook", "assets/sprites/crane_hook.png");
      this.load.image("crane_hook_stabilizer", "assets/sprites/crane_hook_stabilizer.png");
      this.load.image("operator", "assets/sprites/operator.png");
      this.load.image("blueprint_stamp", "assets/sprites/blueprint_stamp.png");
    }
    create() {
      this.liftProgress = 0;
      this.targetLift = 0;
      this.commaProgress = 0;
      this.targetComma = 0;
      this.gaugeTilt = 0;
      this.targetGaugeTilt = 0;
      this.flashAlpha = 0;
      this.swayAngle = 0;
      this.swayVel = 0;
      this.windTimer = 0;
      this.windActive = false;
      this.windActiveRemaining = 0;
      this.windStreaks = [];
      this.bgWorkshop = this.add.image(0, 0, "bg_workshop").setOrigin(0.5).setDepth(0);
      this.bgOutdoor = this.add.image(0, 0, "bg_outdoor").setOrigin(0.5).setDepth(0).setVisible(false);
      this.rushTintOverlay = this.add.rectangle(0, 0, 1280, 720, 16107596, 0).setOrigin(0.5).setDepth(1);
      this.gantryGfx = this.add.graphics().setDepth(4);
      this.trackGfx = this.add.graphics().setDepth(5);
      this.cableGfx = this.add.graphics().setDepth(8);
      this.gaugeGfx = this.add.graphics().setDepth(6);
      this.windGfx = this.add.graphics().setDepth(18);
      this.flashGfx = this.add.graphics().setDepth(22);
      this.trolleySprite = this.add.image(640, 120, "crane_trolley").setOrigin(0.5, 0.48).setDepth(9);
      this.hookSprite = this.add.image(640, 260, "crane_hook").setOrigin(0.5, 0.15).setDepth(12);
      this.operatorSprite = this.add.image(110, 620, "operator").setOrigin(0.5, 1).setDepth(7);
      this.stampSprite = this.add.image(640, 360, "blueprint_stamp").setOrigin(0.5).setDepth(25).setAlpha(0).setScale(1.8);
      this.prefixBg = this.add.graphics();
      this.prefixText = this.add.text(0, 0, "", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#24303e"
      }).setOrigin(0.5);
      this.prefixContainer = this.add.container(0, 0, [this.prefixBg, this.prefixText]).setDepth(10);
      this.suffixBg = this.add.graphics();
      this.suffixText = this.add.text(0, 0, "", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#24303e"
      }).setOrigin(0.5);
      this.suffixContainer = this.add.container(0, 0, [this.suffixBg, this.suffixText]).setDepth(10);
      this.clauseBg = this.add.graphics();
      this.clauseText = this.add.text(0, 0, "", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#10345c"
      }).setOrigin(0.5);
      this.clauseContainer = this.add.container(0, 0, [this.clauseBg, this.clauseText]).setDepth(13);
      this.leftCommaBg = this.add.graphics();
      this.leftCommaText = this.add.text(0, -4, ",", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "42px",
        fontStyle: "bold",
        color: "#fff6d6"
      }).setOrigin(0.5);
      this.leftCommaContainer = this.add.container(0, 0, [this.leftCommaBg, this.leftCommaText]).setDepth(14);
      this.rightCommaBg = this.add.graphics();
      this.rightCommaText = this.add.text(0, -4, ",", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "42px",
        fontStyle: "bold",
        color: "#fff6d6"
      }).setOrigin(0.5);
      this.rightCommaContainer = this.add.container(0, 0, [this.rightCommaBg, this.rightCommaText]).setDepth(14);
      this.gaugeTitleText = this.add.text(0, 0, "MEANING INTEGRITY \xB7 HOIST TO TEST", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#f7eedb",
        stroke: "#163253",
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(16);
      this.gaugeHintText = this.add.text(0, 0, "", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#24303e",
        align: "center"
      }).setOrigin(0.5).setDepth(16);
      this.windBadgeText = this.add.text(0, 0, "\u{1F4A8} GUSTY CROSSWIND!", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#ffffff",
        backgroundColor: "#1f5c7a",
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5).setDepth(19).setVisible(false);
      for (let i = 0; i < 16; i++) {
        this.windStreaks.push({
          x: Math.random() * 1280,
          y: 120 + Math.random() * 440,
          len: 70 + Math.random() * 110,
          speed: 480 + Math.random() * 340,
          alpha: 0.25 + Math.random() * 0.4
        });
      }
      this.layout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.onReadyCallback?.();
    }
    applyState(state, isNewPuzzle = false) {
      this.visState = state;
      this.bgWorkshop.setVisible(state.environment === "workshop");
      this.bgOutdoor.setVisible(state.environment === "outdoor");
      const hookKey = state.upgrades.stabilizerHook ? "crane_hook_stabilizer" : "crane_hook";
      if (this.hookSprite && this.hookSprite.texture.key !== hookKey) {
        this.hookSprite.setTexture(hookKey);
      }
      this.targetLift = state.isHoisted ? 1 : 0;
      this.targetComma = state.commasOn ? 1 : 0;
      if (isNewPuzzle) {
        this.liftProgress = 0;
        this.targetLift = 0;
        this.swayAngle = 0;
        this.swayVel = 0;
        this.windActive = false;
        this.windActiveRemaining = 0;
        this.windTimer = state.gustIntervalSec > 0 ? state.gustIntervalSec * 0.55 : 0;
        this.stampSprite.setAlpha(0);
      }
      this.rebuildSentenceBlocks();
      this.updateGaugeTarget();
    }
    dampWindSway() {
      this.swayVel *= 0.15;
      this.swayAngle *= 0.22;
    }
    getWindTelemetry() {
      return {
        windActive: this.windActive,
        swayMagnitude: Math.abs(this.swayAngle)
      };
    }
    playStampEffect(success) {
      this.flashColor = success ? 16108380 : 13189688;
      this.flashAlpha = 1;
      if (success) {
        this.stampSprite.setPosition(this.viewW * 0.5, this.trackY - 12).setAlpha(1).setScale(1.65).setAngle(-18);
        this.tweens.add({
          targets: this.stampSprite,
          scale: this.viewH < 460 ? 0.42 : 0.62,
          angle: -6,
          duration: 240,
          ease: "Back.easeOut",
          onComplete: () => {
            this.tweens.add({
              targets: this.stampSprite,
              alpha: 0,
              duration: 500,
              delay: 520
            });
          }
        });
        const baseOpY = this.operatorSprite.y;
        this.tweens.add({
          targets: this.operatorSprite,
          y: baseOpY - 22,
          duration: 160,
          yoyo: true,
          ease: "Quad.easeOut"
        });
      } else {
        this.cameras.main.shake(180, 5e-3);
      }
    }
    stepSimulation(dtSec) {
      this.elapsed += dtSec;
      if (!this.visState) return;
      const winchSpeed = this.visState.upgrades.quickWinch ? 6.2 : 3.4;
      this.liftProgress += (this.targetLift - this.liftProgress) * Math.min(1, dtSec * winchSpeed);
      if (Math.abs(this.targetLift - this.liftProgress) < 4e-3) {
        this.liftProgress = this.targetLift;
      }
      this.commaProgress += (this.targetComma - this.commaProgress) * Math.min(1, dtSec * 12);
      this.gaugeTilt += (this.targetGaugeTilt - this.gaugeTilt) * Math.min(1, dtSec * 6.5);
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dtSec * 1.35);
      }
      const targetRushAlpha = this.visState.goldenRushActive ? 0.14 + Math.sin(this.elapsed * 3.5) * 0.04 : 0;
      this.rushTintOverlay.setAlpha(targetRushAlpha);
      if (this.visState.environment === "outdoor" && this.visState.windStrength > 0) {
        if (this.windActive) {
          this.windActiveRemaining -= dtSec;
          if (this.windActiveRemaining <= 0) {
            this.windActive = false;
            this.windTimer = this.visState.gustIntervalSec;
          }
        } else {
          this.windTimer -= dtSec;
          if (this.windTimer <= 0) {
            this.windActive = true;
            this.windActiveRemaining = 2.4;
            this.windDir = Math.random() < 0.5 ? -1 : 1;
            this.visState.onWindGust?.();
          }
        }
        const dampMult = this.visState.upgrades.stabilizerHook ? 0.3 : 1;
        if (this.liftProgress > 0.18) {
          const windForce = this.windActive ? this.windDir * this.visState.windStrength * 2.4 * dampMult : 0;
          const spring = -9.5 * this.swayAngle;
          const damping = -2.2 * this.swayVel;
          this.swayVel += (windForce + spring + damping) * dtSec;
          this.swayAngle += this.swayVel * dtSec;
          this.swayAngle = import_phaser.default.Math.Clamp(this.swayAngle, -0.45, 0.45);
        } else {
          this.swayAngle *= Math.max(0, 1 - dtSec * 10);
          this.swayVel *= Math.max(0, 1 - dtSec * 10);
        }
        for (const s of this.windStreaks) {
          s.x += this.windDir * s.speed * (this.windActive ? 1.35 : 0.35) * dtSec;
          if (s.x > this.viewW + 140) s.x = -140;
          if (s.x < -140) s.x = this.viewW + 140;
        }
      } else {
        this.windActive = false;
        this.swayAngle = Math.sin(this.elapsed * 1.4) * 0.015 * this.liftProgress;
        this.swayVel = 0;
      }
      this.windBadgeText.setVisible(this.windActive && this.visState.environment === "outdoor");
      if (this.windBadgeText.visible) {
        this.windBadgeText.setText(
          this.windDir > 0 ? "\u{1F4A8} CROSSWIND GUST \u2192" : "\u2190 CROSSWIND GUST \u{1F4A8}"
        );
      }
      this.updateGaugeTarget();
      this.renderDynamicFrame();
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dtSec);
    }
    updateGaugeTarget() {
      if (!this.visState) return;
      const isTesting = this.liftProgress > 0.45;
      if (!isTesting) {
        this.targetGaugeTilt = 0;
        this.gaugeTitleText.setText("MEANING FULCRUM \xB7 PRESS HOIST TO TEST");
        this.gaugeTitleText.setColor("#f7eedb");
        this.gaugeHintText.setText("");
        return;
      }
      if (this.visState.puzzle.isEssential) {
        this.targetGaugeTilt = -1;
        this.gaugeTitleText.setText("\u26A0 MEANING BREAKS \u2014 ESSENTIAL CLAUSE (NO COMMAS)");
        this.gaugeTitleText.setColor("#ffcdc7");
      } else {
        this.targetGaugeTilt = 0.02;
        this.gaugeTitleText.setText("\u2713 MEANING INTACT \u2014 NONESSENTIAL EXTRA INFO (COMMAS)");
        this.gaugeTitleText.setColor("#b8f5e8");
      }
      const magBonus = this.visState.upgrades.blueprintMagnifier ? ` [Subject: "${this.visState.puzzle.targetNoun}"]` : "";
      this.gaugeHintText.setText(`${this.visState.puzzle.coreHint}${magBonus}`);
    }
    rebuildSentenceBlocks() {
      if (!this.visState) return;
      const p = this.visState.puzzle;
      const compact = this.viewW < 920 || this.viewH < 460;
      const fontSize = compact ? 18 : 25;
      const padX = compact ? 16 : 24;
      this.blockH = compact ? 52 : 66;
      const clauseFull = p.hasThatWhich ? `${this.visState.selectedPronoun} ${p.clauseBody}` : p.clauseBody;
      this.prefixText.setFontSize(fontSize).setText(p.prefix);
      this.clauseText.setFontSize(fontSize).setText(clauseFull);
      this.suffixText.setFontSize(fontSize).setText(p.suffix);
      const maxTotal = this.viewW - (compact ? 64 : 150);
      let rawPre = Math.max(96, this.prefixText.width + padX * 2);
      let rawCla = Math.max(140, this.clauseText.width + padX * 2 + 10);
      let rawSuf = Math.max(96, this.suffixText.width + padX * 2);
      const total = rawPre + rawCla + rawSuf + 32;
      if (total > maxTotal) {
        const shrink = maxTotal / total;
        const newSize = Math.max(14, Math.floor(fontSize * shrink));
        this.prefixText.setFontSize(newSize);
        this.clauseText.setFontSize(newSize);
        this.suffixText.setFontSize(newSize);
        rawPre = Math.max(76, this.prefixText.width + padX * 1.4);
        rawCla = Math.max(110, this.clauseText.width + padX * 1.5);
        rawSuf = Math.max(76, this.suffixText.width + padX * 1.4);
      }
      this.prefixW = rawPre;
      this.clauseW = rawCla;
      this.suffixW = rawSuf;
      this.drawSolidBlock(
        this.prefixBg,
        this.prefixW,
        this.blockH,
        this.visState.upgrades.blueprintMagnifier && this.visState.isHoisted
      );
      this.drawSolidBlock(this.suffixBg, this.suffixW, this.blockH, false);
      this.drawClauseBlock(this.clauseBg, this.clauseW, this.blockH, this.visState.goldenRushActive);
      this.drawCommaBracket(this.leftCommaBg, compact);
      this.drawCommaBracket(this.rightCommaBg, compact);
      this.leftCommaText.setFontSize(compact ? 30 : 40);
      this.rightCommaText.setFontSize(compact ? 30 : 40);
    }
    drawSolidBlock(gfx, w, h, highlightNoun) {
      gfx.clear();
      gfx.fillStyle(1253940, 0.25);
      gfx.fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 10);
      gfx.fillStyle(highlightNoun ? 16774084 : 16248539, 0.97);
      gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
      gfx.lineStyle(3, highlightNoun ? 14261030 : 2770275, 1);
      gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
      gfx.fillStyle(13210680, 0.9);
      const rx = w / 2 - 9;
      const ry = h / 2 - 9;
      gfx.fillCircle(-rx, -ry, 2.5);
      gfx.fillCircle(rx, -ry, 2.5);
      gfx.fillCircle(-rx, ry, 2.5);
      gfx.fillCircle(rx, ry, 2.5);
    }
    drawClauseBlock(gfx, w, h, golden) {
      gfx.clear();
      gfx.fillStyle(1123644, 0.22);
      gfx.fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 12);
      gfx.fillStyle(golden ? 16576706 : 14085375, 0.78);
      gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
      gfx.lineStyle(1, golden ? 13210680 : 2911400, 0.22);
      for (let gx = -w / 2 + 16; gx < w / 2; gx += 20) {
        gfx.lineBetween(gx, -h / 2 + 4, gx, h / 2 - 4);
      }
      gfx.fillStyle(16777215, 0.42);
      gfx.fillRoundedRect(-w / 2 + 6, -h / 2 + 4, w - 12, 11, 5);
      gfx.lineStyle(3, golden ? 13210680 : 2251412, 0.95);
      gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
      gfx.fillStyle(13210680, 1);
      gfx.fillRoundedRect(-22, -h / 2 - 11, 44, 12, 4);
      gfx.lineStyle(2, 7030544, 1);
      gfx.strokeRoundedRect(-22, -h / 2 - 11, 44, 12, 4);
    }
    drawCommaBracket(gfx, compact) {
      const bw = compact ? 24 : 30;
      const bh = this.blockH + 8;
      gfx.clear();
      gfx.fillStyle(1722224, 0.96);
      gfx.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 7);
      gfx.lineStyle(2.5, 15780206, 1);
      gfx.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 7);
    }
    layout(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(260, h);
      const compact = this.viewH < 460 || this.viewW < 900;
      for (const bg of [this.bgWorkshop, this.bgOutdoor]) {
        if (!bg) continue;
        const scale = Math.max(this.viewW / 2048, this.viewH / 1024);
        bg.setPosition(this.viewW * 0.5, this.viewH * 0.5).setScale(scale);
      }
      this.rushTintOverlay.setPosition(this.viewW * 0.5, this.viewH * 0.5).setSize(this.viewW, this.viewH);
      this.gantryY = compact ? Math.max(66, this.viewH * 0.19) : Math.max(92, this.viewH * 0.16);
      this.trackY = compact ? this.viewH * 0.64 : this.viewH * 0.61;
      this.hoistedOffsetY = compact ? Math.min(102, this.viewH * 0.26) : Math.min(170, this.viewH * 0.24);
      const trolleyScale = compact ? 0.28 : 0.42;
      this.trolleySprite.setScale(trolleyScale);
      const hookScale = compact ? 0.26 : 0.38;
      this.hookSprite.setScale(hookScale);
      const opScale = compact ? 0.3 : 0.48;
      this.operatorSprite.setScale(opScale).setPosition(compact ? 62 : 104, this.viewH + 14);
      this.gantryGfx.clear();
      this.gantryGfx.fillStyle(2045517, 0.95);
      this.gantryGfx.fillRect(0, this.gantryY - 14, this.viewW, 24);
      this.gantryGfx.fillStyle(13210680, 1);
      this.gantryGfx.fillRect(0, this.gantryY - 14, this.viewW, 4);
      this.gantryGfx.fillRect(0, this.gantryY + 7, this.viewW, 4);
      this.gantryGfx.fillStyle(10138572, 0.7);
      for (let x = 24; x < this.viewW; x += 48) {
        this.gantryGfx.fillCircle(x, this.gantryY - 2, 2.5);
      }
      this.trackGfx.clear();
      const beamY = this.trackY + (compact ? 29 : 36);
      this.trackGfx.fillStyle(5388580, 0.95);
      this.trackGfx.fillRect(0, beamY, this.viewW, compact ? 16 : 22);
      this.trackGfx.fillStyle(13210680, 1);
      this.trackGfx.fillRect(0, beamY, this.viewW, 4);
      this.trackGfx.fillStyle(2891025, 0.8);
      this.trackGfx.fillRect(0, beamY + (compact ? 12 : 18), this.viewW, 4);
      this.windBadgeText.setPosition(this.viewW * 0.5, this.gantryY + (compact ? 26 : 36));
      this.gaugeTitleText.setFontSize(compact ? 11 : 13);
      this.gaugeHintText.setFontSize(compact ? 14 : 17);
      if (this.visState) {
        this.rebuildSentenceBlocks();
      }
      this.renderDynamicFrame();
    }
    renderDynamicFrame() {
      const cx = this.viewW * 0.5;
      const compact = this.viewH < 460 || this.viewW < 900;
      const gapBase = 10 + this.commaProgress * (compact ? 24 : 30);
      const totalSeatedW = this.prefixW + this.clauseW + this.suffixW + gapBase * 2;
      const leftEdge = cx - totalSeatedW / 2;
      const seatedPrefixX = leftEdge + this.prefixW / 2;
      const seatedClauseX = leftEdge + this.prefixW + gapBase + this.clauseW / 2;
      const seatedSuffixX = leftEdge + this.prefixW + gapBase * 2 + this.clauseW + this.suffixW / 2;
      const closedTotalW = this.prefixW + this.suffixW + 14;
      const closedPrefixX = cx - closedTotalW / 2 + this.prefixW / 2;
      const closedSuffixX = cx + closedTotalW / 2 - this.suffixW / 2;
      const slideT = import_phaser.default.Math.Easing.Cubic.InOut(this.liftProgress);
      const prefixX = import_phaser.default.Math.Linear(seatedPrefixX, closedPrefixX, slideT);
      const suffixX = import_phaser.default.Math.Linear(seatedSuffixX, closedSuffixX, slideT);
      this.prefixContainer.setPosition(prefixX, this.trackY);
      this.suffixContainer.setPosition(suffixX, this.trackY);
      this.trolleySprite.setPosition(seatedClauseX, this.gantryY + (compact ? 4 : 8));
      const liftY = this.trackY - this.hoistedOffsetY * slideT;
      const cableLen = Math.max(30, liftY - this.blockH / 2 - this.gantryY);
      const swayOffsetX = Math.sin(this.swayAngle) * cableLen * 0.65;
      const clauseX = seatedClauseX + swayOffsetX;
      const clauseY = liftY;
      this.clauseContainer.setPosition(clauseX, clauseY).setRotation(this.swayAngle * 0.42);
      const hookTopOffset = this.blockH / 2 + (compact ? 34 : 52);
      const hookX = clauseX - Math.sin(this.swayAngle * 0.42) * 14;
      const hookY = clauseY - hookTopOffset;
      this.hookSprite.setPosition(hookX, hookY).setRotation(this.swayAngle * 0.55);
      this.cableGfx.clear();
      const trolleyBottomY = this.trolleySprite.y + (compact ? 22 : 34);
      const hookRingY = hookY + (compact ? 4 : 8);
      this.cableGfx.lineStyle(3, 2504781, 0.95);
      this.cableGfx.lineBetween(seatedClauseX - 10, trolleyBottomY, hookX - 4, hookRingY);
      this.cableGfx.lineBetween(seatedClauseX + 10, trolleyBottomY, hookX + 4, hookRingY);
      this.cableGfx.lineStyle(1, 11060188, 0.65);
      this.cableGfx.lineBetween(seatedClauseX - 9, trolleyBottomY, hookX - 3, hookRingY);
      this.cableGfx.lineBetween(seatedClauseX + 11, trolleyBottomY, hookX + 5, hookRingY);
      const bracketSpread = this.clauseW / 2 + (compact ? 14 : 18) + (1 - this.commaProgress) * 28;
      const cosR = Math.cos(this.clauseContainer.rotation);
      const sinR = Math.sin(this.clauseContainer.rotation);
      this.leftCommaContainer.setPosition(clauseX - bracketSpread * cosR, clauseY - bracketSpread * sinR).setRotation(this.clauseContainer.rotation).setAlpha(this.commaProgress).setScale(0.7 + 0.3 * this.commaProgress);
      this.rightCommaContainer.setPosition(clauseX + bracketSpread * cosR, clauseY + bracketSpread * sinR).setRotation(this.clauseContainer.rotation).setAlpha(this.commaProgress).setScale(0.7 + 0.3 * this.commaProgress);
      this.drawFulcrumGauge(cx, this.trackY + (compact ? 56 : 86), compact);
      this.windGfx.clear();
      if (this.visState && this.visState.environment === "outdoor") {
        const alphaMult = this.windActive ? 0.85 : 0.16;
        for (const s of this.windStreaks) {
          this.windGfx.lineStyle(this.windActive ? 3 : 1.5, 16777215, s.alpha * alphaMult);
          this.windGfx.lineBetween(s.x, s.y, s.x + s.len * this.windDir, s.y - 6);
        }
      }
      this.flashGfx.clear();
      if (this.flashAlpha > 0.01) {
        const boxW = totalSeatedW + 34;
        const boxH = this.blockH + 26;
        this.flashGfx.lineStyle(5, this.flashColor, this.flashAlpha);
        this.flashGfx.strokeRoundedRect(cx - boxW / 2, this.trackY - boxH / 2, boxW, boxH, 14);
        this.flashGfx.lineStyle(2, 16777215, this.flashAlpha * 0.8);
        this.flashGfx.strokeRoundedRect(
          cx - boxW / 2 - 6,
          this.trackY - boxH / 2 - 6,
          boxW + 12,
          boxH + 12,
          17
        );
      }
    }
    drawFulcrumGauge(cx, cy, compact) {
      const plateW = Math.min(this.viewW - 40, compact ? 520 : 650);
      const plateH = compact ? 52 : 66;
      const isTesting = this.liftProgress > 0.45;
      const isBroken = isTesting && Boolean(this.visState?.puzzle.isEssential);
      const isIntact = isTesting && !isBroken;
      this.gaugeGfx.clear();
      const bgCol = isBroken ? 7020572 : isIntact ? 1397837 : 1586260;
      const borderCol = isBroken ? 16747133 : isIntact ? 6742991 : 13210680;
      this.gaugeGfx.fillStyle(bgCol, 0.9);
      this.gaugeGfx.fillRoundedRect(cx - plateW / 2, cy - plateH / 2, plateW, plateH, 12);
      this.gaugeGfx.lineStyle(2.5, borderCol, 1);
      this.gaugeGfx.strokeRoundedRect(cx - plateW / 2, cy - plateH / 2, plateW, plateH, 12);
      const fx = cx - plateW / 2 + (compact ? 26 : 34);
      const fy = cy + 6;
      const angle = this.gaugeTilt * 0.36;
      const armLen = compact ? 14 : 18;
      const lx = fx - Math.cos(angle) * armLen;
      const ly = fy - Math.sin(angle) * armLen - 8;
      const rx = fx + Math.cos(angle) * armLen;
      const ry = fy + Math.sin(angle) * armLen - 8;
      this.gaugeGfx.fillStyle(15780206, 1);
      this.gaugeGfx.fillTriangle(fx, fy - 8, fx - 7, fy + 6, fx + 7, fy + 6);
      this.gaugeGfx.lineStyle(3, 16248539, 1);
      this.gaugeGfx.lineBetween(lx, ly, rx, ry);
      this.gaugeGfx.fillStyle(borderCol, 1);
      this.gaugeGfx.fillCircle(lx, ly + 4, 4);
      this.gaugeGfx.fillCircle(rx, ry + 4, 4);
      const textCenterX = cx + 16;
      if (isTesting) {
        this.gaugeTitleText.setPosition(textCenterX, cy - (compact ? 11 : 14));
        this.gaugeHintText.setPosition(textCenterX, cy + (compact ? 11 : 14)).setColor("#fff8e6").setVisible(true);
      } else {
        this.gaugeTitleText.setPosition(textCenterX, cy);
        this.gaugeHintText.setVisible(false);
      }
    }
  };

  // src/ui/HudOverlay.ts
  var HudOverlay = class {
    root;
    cb;
    hudTop;
    levelPill;
    scoreVal;
    streakVal;
    coinsVal;
    rushPill;
    rushTimerVal;
    rushBtn;
    muteBtn;
    feedbackBanner;
    feedbackBadge;
    feedbackText;
    feedbackNextBtn;
    deskWrap;
    hoistBtn;
    commasBtn;
    commasChip;
    pronounBtn;
    pronounChip;
    steadyBtn;
    stampBtn;
    titleOverlay;
    modalBackdrop;
    modalTitle;
    modalBody;
    activeModal = "none";
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
      this.buildDom();
    }
    buildDom() {
      this.root.innerHTML = `
      <div class="hud-top hidden" id="hud-top">
        <div class="hud-group">
          <div class="hud-pill" id="hud-level-pill">
            <span class="label">Workshop</span>
            <span class="val" id="hud-level-val">L1 \xB7 1/3</span>
          </div>
          <div class="hud-pill">
            <span class="label">Score</span>
            <span class="val" id="hud-score-val">0</span>
          </div>
          <div class="hud-pill">
            <span class="label">Streak</span>
            <span class="val" id="hud-streak-val">0</span>
          </div>
          <div class="hud-pill">
            <span class="label">Coins</span>
            <span class="val" id="hud-coins-val">0</span>
          </div>
          <div class="hud-pill rush-active" id="hud-rush-pill" style="display:none;">
            <span class="label">GOLDEN RUSH</span>
            <span class="val" id="hud-rush-timer">35s</span>
          </div>
        </div>
        <div class="hud-group">
          <button class="hud-btn rush-ready" id="btn-rush" style="display:none;" type="button">\u2605 GOLDEN RUSH</button>
          <button class="hud-btn" id="btn-upgrades" type="button">\u2699 HOOKS</button>
          <button class="hud-btn" id="btn-levels" type="button">\u2630 LEVELS</button>
          <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle Sound">\u{1F50A}</button>
        </div>
      </div>

      <div class="feedback-banner" id="feedback-banner" role="status" aria-live="polite">
        <span class="feedback-badge" id="feedback-badge">STAMPED</span>
        <span class="feedback-text" id="feedback-text"></span>
        <button class="feedback-next-btn" id="feedback-next-btn" type="button">NEXT \u2192</button>
      </div>

      <div class="control-desk-wrap hidden" id="control-desk-wrap">
        <div class="control-desk">
          <button class="desk-btn hoist-btn" id="btn-hoist" type="button">
            <span id="hoist-label">\u25B2 HOIST TEST</span>
            <span class="key-hint">SPACE</span>
          </button>
          <button class="desk-btn" id="btn-commas" type="button">
            <span>COMMAS</span>
            <span class="state-chip" id="commas-chip">OFF</span>
            <span class="key-hint">C</span>
          </button>
          <button class="desk-btn hidden-btn" id="btn-pronoun" type="button">
            <span>WORD</span>
            <span class="state-chip" id="pronoun-chip">that</span>
            <span class="key-hint">T</span>
          </button>
          <button class="desk-btn steady-btn hidden-btn" id="btn-steady" type="button">
            <span>\u2693 STEADY</span>
            <span class="key-hint">S</span>
          </button>
          <button class="desk-btn stamp-btn" id="btn-stamp" type="button">
            <span>\u2713 STAMP</span>
            <span class="key-hint">ENTER</span>
          </button>
        </div>
      </div>

      <div class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-kicker">Syntax Engineering Workshop \xB7 Grades 6\u20138</div>
          <h1 class="title-heading">Clause Crane</h1>
          <p class="title-subtitle">
            Hoist relative clauses straight out of each sentence to test whether the core meaning breaks or stays intact.
          </p>
          <div class="title-steps">
            <div class="title-step">
              <strong>1. HOIST TEST</strong>
              Lift the clause block to inspect the core sentence.
            </div>
            <div class="title-step">
              <strong>2. COMMAS &amp; WORD</strong>
              Essential = no commas &amp; <em>that</em>. Extra = commas &amp; <em>which</em>.
            </div>
            <div class="title-step">
              <strong>3. STAMP PLAN</strong>
              Brave outdoor gusts, upgrade hooks &amp; trigger Golden Rushes!
            </div>
          </div>
          <button class="primary-cta" id="btn-play" type="button">Start Shift</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <h2 class="modal-title" id="modal-title">Workshop</h2>
            <button class="modal-close" id="modal-close" type="button">\u2715</button>
          </div>
          <div id="modal-body"></div>
        </div>
      </div>
    `;
      this.hudTop = this.root.querySelector("#hud-top");
      this.levelPill = this.root.querySelector("#hud-level-pill");
      this.scoreVal = this.root.querySelector("#hud-score-val");
      this.streakVal = this.root.querySelector("#hud-streak-val");
      this.coinsVal = this.root.querySelector("#hud-coins-val");
      this.rushPill = this.root.querySelector("#hud-rush-pill");
      this.rushTimerVal = this.root.querySelector("#hud-rush-timer");
      this.rushBtn = this.root.querySelector("#btn-rush");
      this.muteBtn = this.root.querySelector("#btn-mute");
      this.feedbackBanner = this.root.querySelector("#feedback-banner");
      this.feedbackBadge = this.root.querySelector("#feedback-badge");
      this.feedbackText = this.root.querySelector("#feedback-text");
      this.feedbackNextBtn = this.root.querySelector("#feedback-next-btn");
      this.deskWrap = this.root.querySelector("#control-desk-wrap");
      this.hoistBtn = this.root.querySelector("#btn-hoist");
      this.commasBtn = this.root.querySelector("#btn-commas");
      this.commasChip = this.root.querySelector("#commas-chip");
      this.pronounBtn = this.root.querySelector("#btn-pronoun");
      this.pronounChip = this.root.querySelector("#pronoun-chip");
      this.steadyBtn = this.root.querySelector("#btn-steady");
      this.stampBtn = this.root.querySelector("#btn-stamp");
      this.titleOverlay = this.root.querySelector("#title-overlay");
      this.modalBackdrop = this.root.querySelector("#modal-backdrop");
      this.modalTitle = this.root.querySelector("#modal-title");
      this.modalBody = this.root.querySelector("#modal-body");
      this.root.querySelector("#btn-play").addEventListener("click", () => {
        this.cb.onStartGame();
      });
      this.hoistBtn.addEventListener("click", () => this.cb.onToggleHoist());
      this.commasBtn.addEventListener("click", () => this.cb.onToggleCommas());
      this.pronounBtn.addEventListener("click", () => this.cb.onTogglePronoun());
      this.steadyBtn.addEventListener("click", () => this.cb.onSteady());
      this.stampBtn.addEventListener("click", () => this.cb.onStamp());
      this.feedbackNextBtn.addEventListener("click", () => this.cb.onNextAfterFeedback());
      this.rushBtn.addEventListener("click", () => this.cb.onStartGoldenRush());
      this.muteBtn.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMutedVisual(muted);
      });
      this.root.querySelector("#btn-levels").addEventListener("click", () => {
        this.openLevelsModal();
      });
      this.root.querySelector("#btn-upgrades").addEventListener("click", () => {
        this.openUpgradesModal();
      });
      this.root.querySelector("#modal-close").addEventListener("click", () => {
        this.closeModal();
      });
      this.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop) this.closeModal();
      });
    }
    lastSave = null;
    lastState = null;
    setMutedVisual(muted) {
      this.muteBtn.textContent = muted ? "MUTE" : "SFX ON";
    }
    sync(state, save) {
      this.lastSave = save;
      this.lastState = state;
      const playing = state.screen === "playing";
      this.titleOverlay.classList.toggle("hidden", state.screen !== "title");
      this.hudTop.classList.toggle("hidden", !playing);
      this.deskWrap.classList.toggle("hidden", !playing);
      const envLabel = state.goldenRushActive ? "Golden Rush" : state.environment === "workshop" ? "Workshop" : "Outdoor Yard";
      const lvlLabelEl = this.levelPill.querySelector(".label");
      const lvlValEl = this.levelPill.querySelector("#hud-level-val");
      lvlLabelEl.textContent = envLabel;
      lvlValEl.textContent = state.goldenRushActive ? `Clause #${state.puzzleIndex + 1}` : `L${state.level} \xB7 ${state.puzzleIndex + 1}/${state.totalPuzzlesInLevel}`;
      this.scoreVal.textContent = String(state.score);
      this.streakVal.textContent = state.streak > 0 ? `${state.streak}x` : "0";
      this.coinsVal.textContent = String(state.coins);
      if (state.goldenRushActive) {
        this.rushPill.style.display = "inline-flex";
        this.rushTimerVal.textContent = `${Math.ceil(state.goldenRushTimer)}s`;
        this.rushBtn.style.display = "none";
      } else {
        this.rushPill.style.display = "none";
        this.rushBtn.style.display = state.rushCharge >= 3 ? "inline-flex" : "none";
      }
      const hoistLabel = this.hoistBtn.querySelector("#hoist-label");
      hoistLabel.textContent = state.isHoisted ? "\u25BC LOWER BLOCK" : "\u25B2 HOIST TEST";
      this.hoistBtn.classList.toggle("hoisted", state.isHoisted);
      this.commasBtn.classList.toggle("active-on", state.commasOn);
      this.commasChip.textContent = state.commasOn ? ", ON ," : "OFF";
      this.pronounBtn.classList.toggle("hidden-btn", !state.hasThatWhich);
      this.pronounBtn.classList.toggle("active-on", state.selectedPronoun === "which");
      this.pronounChip.textContent = state.selectedPronoun;
      const showSteady = state.environment === "outdoor" && state.isHoisted;
      this.steadyBtn.classList.toggle("hidden-btn", !showSteady);
      this.stampBtn.disabled = !state.canSubmit;
      if (this.activeModal === "upgrades") {
        this.renderUpgradesBody();
      } else if (this.activeModal === "levels") {
        this.renderLevelsBody();
      }
    }
    showFeedback(kind, badge, text, showNext) {
      this.feedbackBanner.className = `feedback-banner visible ${kind}`;
      this.feedbackBadge.textContent = badge;
      this.feedbackText.textContent = text;
      this.feedbackNextBtn.style.display = showNext ? "inline-block" : "none";
    }
    hideFeedback() {
      this.feedbackBanner.classList.remove("visible");
    }
    openLevelsModal() {
      this.activeModal = "levels";
      this.modalTitle.textContent = "Select Course Level";
      this.renderLevelsBody();
      this.modalBackdrop.classList.remove("hidden");
    }
    renderLevelsBody() {
      if (!this.lastSave || !this.lastState) return;
      const save = this.lastSave;
      const cur = this.lastState.level;
      const cards = LEVELS.map((lvl) => {
        const unlocked = lvl.level <= save.unlockedLevel;
        const done = save.completedLevels.includes(lvl.level);
        const envTag = lvl.environment === "workshop" ? "Workshop" : "Outdoor \u{1F4A8}";
        return `
        <button class="level-card ${lvl.level === cur ? "current" : ""} ${done ? "completed" : ""}"
                data-lvl="${lvl.level}" ${unlocked ? "" : "disabled"}>
          <div class="lvl-tag">
            <span>LVL ${lvl.level} \xB7 ${envTag}</span>
            <span>${done ? "\u2713" : unlocked ? "OPEN" : "\u{1F512}"}</span>
          </div>
          <div class="lvl-name">${lvl.title}</div>
        </button>
      `;
      }).join("");
      this.modalBody.innerHTML = `
      <div class="level-grid">${cards}</div>
      <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <span style="font-size:14px; color:#3d4e61;">Best Score: <strong>${save.highScore}</strong> \xB7 Best Streak: <strong>${save.bestStreak}</strong></span>
        <button class="upgrade-buy-btn" id="modal-rush-btn" type="button">\u2605 Play Golden Clause Rush (2x Coins)</button>
      </div>
    `;
      this.modalBody.querySelectorAll(".level-card[data-lvl]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lvl = Number(btn.dataset.lvl);
          this.closeModal();
          this.cb.onSelectLevel(lvl);
        });
      });
      this.modalBody.querySelector("#modal-rush-btn")?.addEventListener("click", () => {
        this.closeModal();
        this.cb.onStartGoldenRush();
      });
    }
    openUpgradesModal() {
      this.activeModal = "upgrades";
      this.modalTitle.textContent = "Mechanical Hook Upgrades";
      this.renderUpgradesBody();
      this.modalBackdrop.classList.remove("hidden");
    }
    renderUpgradesBody() {
      if (!this.lastSave) return;
      const save = this.lastSave;
      const rows = UPGRADES.map((up) => {
        const owned = save.upgrades[up.id];
        const canAfford = save.coins >= up.cost;
        return `
        <div class="upgrade-row">
          <div class="upgrade-info">
            <h4>${up.name}</h4>
            <p>${up.description}</p>
          </div>
          <button class="upgrade-buy-btn ${owned ? "owned" : ""}"
                  data-up="${up.id}" ${owned || !canAfford ? "disabled" : ""}>
            ${owned ? "INSTALLED \u2713" : `\u{1FA99} ${up.cost}`}
          </button>
        </div>
      `;
      }).join("");
      this.modalBody.innerHTML = `
      <p style="margin:0 0 12px 0; font-size:14px; color:#3d4e61;">
        Available Blueprint Coins: <strong>\u{1FA99} ${save.coins}</strong>
      </p>
      <div class="upgrade-list">${rows}</div>
    `;
      this.modalBody.querySelectorAll(".upgrade-buy-btn[data-up]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.up;
          this.cb.onBuyUpgrade(id);
        });
      });
    }
    openSummaryModal(title, subtitle, primaryLabel, onPrimary) {
      this.activeModal = "summary";
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = `
      <p style="font-size:17px; line-height:1.45; margin:0 0 18px 0; color:#24303e;">${subtitle}</p>
      <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
        <button class="hud-btn" id="sum-upgrades" type="button" style="color:#fff;">\u2699 Upgrades</button>
        <button class="primary-cta" id="sum-primary" type="button" style="font-size:18px; padding:10px 26px; min-height:46px;">${primaryLabel}</button>
      </div>
    `;
      this.modalBackdrop.classList.remove("hidden");
      this.modalBody.querySelector("#sum-upgrades")?.addEventListener("click", () => {
        this.openUpgradesModal();
      });
      this.modalBody.querySelector("#sum-primary")?.addEventListener("click", () => {
        this.closeModal();
        onPrimary();
      });
    }
    closeModal() {
      this.activeModal = "none";
      this.modalBackdrop.classList.add("hidden");
    }
    isModalOpen() {
      return this.activeModal !== "none";
    }
  };

  // src/main.ts
  var ClauseCraneApp = class {
    sound = new SoundController();
    save = structuredClone(DEFAULT_SAVE);
    scene;
    hud;
    phaserGame;
    sceneReady = false;
    paused = false;
    screen = "title";
    currentLevel = 1;
    puzzleIndex = 0;
    score = 0;
    streak = 0;
    lives = 3;
    rushCharge = 0;
    isHoisted = false;
    commasOn = false;
    selectedPronoun = "that";
    waitingForNext = false;
    // Golden Rush mode
    goldenRushActive = false;
    goldenRushTimer = 0;
    goldenRushDeck = [];
    goldenRushSolved = 0;
    rushIntervalHandle = null;
    async init() {
      await Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        this.sound.preload(),
        hydrateSave().then((s) => {
          this.save = s;
          this.currentLevel = Math.min(LEVELS.length, Math.max(1, s.unlockedLevel));
        })
      ]);
      const overlayEl = document.getElementById("ui-overlay");
      this.hud = new HudOverlay(overlayEl, {
        onStartGame: () => this.startGame(),
        onToggleHoist: () => this.toggleHoist(),
        onToggleCommas: () => this.toggleCommas(),
        onTogglePronoun: () => this.togglePronoun(),
        onSteady: () => this.steadyCrane(),
        onStamp: () => this.submitAnswer(),
        onNextAfterFeedback: () => this.advancePuzzle(),
        onSelectLevel: (lvl) => this.selectLevel(lvl),
        onBuyUpgrade: (id) => this.buyUpgrade(id),
        onToggleMute: () => this.sound.toggleMute(),
        onStartGoldenRush: () => this.startGoldenRush()
      });
      this.hud.setMutedVisual(this.sound.isMuted());
      this.scene = new WorkshopScene();
      this.scene.setOnReady(() => {
        this.sceneReady = true;
        this.loadCurrentPuzzle(true);
        this.syncUi();
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#1c2c3f",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
        ev.preventDefault();
      });
      this.bindKeyboard();
      bindAutoSave(() => this.save);
      this.registerWindowGame();
      this.rushIntervalHandle = window.setInterval(() => {
        if (!this.paused && this.screen === "playing" && this.goldenRushActive) {
          this.tickGoldenRush(0.1);
        }
      }, 100);
    }
    getCurrentLevelConfig() {
      return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, this.currentLevel - 1))];
    }
    getCurrentPuzzle() {
      if (this.goldenRushActive) {
        return this.goldenRushDeck[this.puzzleIndex % this.goldenRushDeck.length];
      }
      const lvl = this.getCurrentLevelConfig();
      return lvl.puzzles[Math.max(0, Math.min(lvl.puzzles.length - 1, this.puzzleIndex))];
    }
    loadCurrentPuzzle(isNew = true) {
      const p = this.getCurrentPuzzle();
      this.isHoisted = false;
      this.commasOn = false;
      this.selectedPronoun = p.defaultPronoun ?? "that";
      this.waitingForNext = false;
      this.hud.hideFeedback();
      this.pushSceneState(isNew);
      this.syncUi();
    }
    pushSceneState(isNewPuzzle = false) {
      if (!this.sceneReady) return;
      const lvl = this.getCurrentLevelConfig();
      const puzzle = this.getCurrentPuzzle();
      this.scene.applyState(
        {
          environment: this.goldenRushActive ? "outdoor" : lvl.environment,
          puzzle,
          isHoisted: this.isHoisted,
          commasOn: this.commasOn,
          selectedPronoun: this.selectedPronoun,
          windStrength: this.goldenRushActive ? 0.35 : lvl.windStrength,
          gustIntervalSec: this.goldenRushActive ? 5 : lvl.gustIntervalSec,
          goldenRushActive: this.goldenRushActive,
          upgrades: this.save.upgrades,
          onWindGust: () => {
            if (this.screen === "playing") {
              this.sound.playSfx("wind_gust", 0.45, 0.08);
            }
          }
        },
        isNewPuzzle
      );
    }
    startGame() {
      this.sound.unlockAndStartBgm();
      this.sound.playSfx("toggle_click", 0.65);
      this.screen = "playing";
      this.goldenRushActive = false;
      this.puzzleIndex = 0;
      this.lives = 3;
      this.loadCurrentPuzzle(true);
      this.syncUi();
    }
    selectLevel(level) {
      this.sound.unlockAndStartBgm();
      this.sound.playSfx("toggle_click", 0.65);
      this.goldenRushActive = false;
      this.currentLevel = Math.max(1, Math.min(LEVELS.length, level));
      this.puzzleIndex = 0;
      this.screen = "playing";
      this.loadCurrentPuzzle(true);
    }
    startGoldenRush() {
      this.sound.unlockAndStartBgm();
      this.sound.playSfx("rush_fanfare", 0.8);
      this.screen = "playing";
      this.goldenRushActive = true;
      this.goldenRushTimer = 35;
      this.goldenRushSolved = 0;
      this.rushCharge = 0;
      this.puzzleIndex = 0;
      this.goldenRushDeck = [...GOLDEN_RUSH_POOL].sort(() => Math.random() - 0.5);
      this.loadCurrentPuzzle(true);
      this.hud.showFeedback(
        "info",
        "GOLDEN RUSH!",
        "35 seconds of rapid-fire clauses \u2014 2x Coins & Score!",
        false
      );
      window.setTimeout(() => {
        if (!this.waitingForNext && this.goldenRushActive) {
          this.hud.hideFeedback();
        }
      }, 2200);
    }
    tickGoldenRush(dtSec) {
      this.goldenRushTimer = Math.max(0, this.goldenRushTimer - dtSec);
      if (this.goldenRushTimer <= 0) {
        this.goldenRushActive = false;
        this.sound.playSfx("rush_fanfare", 0.7);
        void persistSave(this.save);
        this.hud.openSummaryModal(
          "Golden Clause Rush Complete!",
          `You stamped ${this.goldenRushSolved} golden clauses in 35 seconds! Total Blueprint Coins: \u{1FA99} ${this.save.coins}.`,
          "Return to Course",
          () => {
            this.puzzleIndex = 0;
            this.loadCurrentPuzzle(true);
          }
        );
      }
      this.syncUi();
    }
    toggleHoist() {
      if (this.screen !== "playing" || this.waitingForNext) return;
      this.sound.unlockAndStartBgm();
      this.isHoisted = !this.isHoisted;
      this.sound.playSfx(this.isHoisted ? "lift_up" : "lift_down", 0.72);
      this.pushSceneState(false);
      this.syncUi();
    }
    toggleCommas() {
      if (this.screen !== "playing" || this.waitingForNext) return;
      this.sound.unlockAndStartBgm();
      this.commasOn = !this.commasOn;
      this.sound.playSfx("comma_snap", 0.75);
      this.pushSceneState(false);
      this.syncUi();
    }
    togglePronoun() {
      if (this.screen !== "playing" || this.waitingForNext) return;
      const p = this.getCurrentPuzzle();
      if (!p.hasThatWhich) return;
      this.sound.unlockAndStartBgm();
      this.selectedPronoun = this.selectedPronoun === "that" ? "which" : "that";
      this.sound.playSfx("toggle_click", 0.7);
      this.pushSceneState(false);
      this.syncUi();
    }
    steadyCrane() {
      if (this.screen !== "playing" || !this.isHoisted) return;
      this.sound.unlockAndStartBgm();
      this.sound.playSfx("comma_snap", 0.55);
      this.scene.dampWindSway();
      this.syncUi();
    }
    submitAnswer() {
      if (this.screen !== "playing" || this.waitingForNext) return;
      this.sound.unlockAndStartBgm();
      const wind = this.scene.getWindTelemetry();
      if (this.isHoisted && wind.swayMagnitude > 0.22) {
        this.sound.playSfx("stamp_error", 0.65);
        this.hud.showFeedback(
          "error",
          "WIND SWAY!",
          "The hoisted block is swaying in the gust! Tap STEADY or LOWER it into the track before stamping.",
          false
        );
        return;
      }
      if (this.isHoisted) {
        this.isHoisted = false;
        this.pushSceneState(false);
      }
      const p = this.getCurrentPuzzle();
      const expectedCommas = !p.isEssential;
      const expectedPronoun = p.isEssential ? "that" : "which";
      const commasCorrect = this.commasOn === expectedCommas;
      const pronounCorrect = !p.hasThatWhich || this.selectedPronoun === expectedPronoun;
      const isCorrect = commasCorrect && pronounCorrect;
      if (isCorrect) {
        this.streak += 1;
        const mult = this.goldenRushActive ? 2 : 1;
        const pts = (100 + Math.min(5, this.streak) * 20) * mult;
        const coinGain = (10 + (this.streak >= 3 ? 5 : 0)) * mult;
        this.score += pts;
        this.save.coins += coinGain;
        this.save.highScore = Math.max(this.save.highScore, this.score);
        this.save.bestStreak = Math.max(this.save.bestStreak, this.streak);
        if (!this.goldenRushActive) {
          this.rushCharge = Math.min(3, this.rushCharge + 1);
        } else {
          this.goldenRushSolved += 1;
        }
        this.sound.playSfx("stamp_success", 0.8);
        this.scene.playStampEffect(true);
        void persistSave(this.save);
        if (this.goldenRushActive) {
          this.hud.showFeedback("success", `+${pts} \xB7 +${coinGain}\u{1FA99}`, p.explanation, false);
          this.waitingForNext = true;
          window.setTimeout(() => {
            if (this.waitingForNext && this.goldenRushActive) {
              this.advancePuzzle();
            }
          }, 650);
        } else {
          this.waitingForNext = true;
          this.hud.showFeedback(
            "success",
            `BLUEPRINT STAMPED! +${pts}`,
            p.explanation,
            true
          );
        }
      } else {
        this.streak = 0;
        this.sound.playSfx("stamp_error", 0.78);
        this.scene.playStampEffect(false);
        let tip = p.explanation;
        if (!commasCorrect && !pronounCorrect) {
          tip = `Check both Commas and that/which! ${p.explanation}`;
        } else if (!pronounCorrect) {
          tip = `Almost! Check "that" vs. "which" \u2014 ${p.explanation}`;
        } else {
          tip = `Hoist the clause to test the core meaning! ${p.explanation}`;
        }
        this.hud.showFeedback("error", "RECHECK CLAUSE", tip, false);
      }
      this.syncUi();
    }
    advancePuzzle() {
      if (!this.waitingForNext) return;
      this.waitingForNext = false;
      this.hud.hideFeedback();
      if (this.goldenRushActive) {
        this.puzzleIndex += 1;
        this.loadCurrentPuzzle(true);
        return;
      }
      const lvl = this.getCurrentLevelConfig();
      if (this.puzzleIndex + 1 < lvl.puzzles.length) {
        this.puzzleIndex += 1;
        this.loadCurrentPuzzle(true);
      } else {
        if (!this.save.completedLevels.includes(this.currentLevel)) {
          this.save.completedLevels.push(this.currentLevel);
        }
        const nextLvl = Math.min(LEVELS.length, this.currentLevel + 1);
        this.save.unlockedLevel = Math.max(this.save.unlockedLevel, nextLvl);
        this.save.coins += 20;
        void persistSave(this.save);
        this.sound.playSfx("rush_fanfare", 0.75);
        const isGraduating = this.currentLevel === 4;
        const isFinale = this.currentLevel === LEVELS.length;
        const title = isFinale ? "Master Syntax Crane Operator!" : isGraduating ? "Workshop Certified! Outdoor Yard Unlocked!" : `Level ${this.currentLevel} Complete!`;
        const subtitle = isFinale ? `You completed all 10 courses with a score of ${this.score} and \u{1FA99} ${this.save.coins} Blueprint Coins! Try Golden Clause Rush or replay any course.` : isGraduating ? `Great work! You earned +20 bonus coins. Next up: Outdoor Courses with gusty crosswinds \u2014 consider buying the Stabilizer Gyro-Hook in Upgrades!` : `You earned +20 bonus Blueprint Coins! Ready for Level ${nextLvl}: ${LEVELS[nextLvl - 1].title}?`;
        this.hud.openSummaryModal(
          title,
          subtitle,
          isFinale ? "Play Golden Rush" : `Start Level ${nextLvl}`,
          () => {
            if (isFinale) {
              this.startGoldenRush();
            } else {
              this.selectLevel(nextLvl);
            }
          }
        );
        this.syncUi();
      }
    }
    buyUpgrade(id) {
      const def = UPGRADES.find((u) => u.id === id);
      if (!def || this.save.upgrades[id] || this.save.coins < def.cost) return;
      this.save.coins -= def.cost;
      this.save.upgrades[id] = true;
      this.sound.playSfx("upgrade_buy", 0.8);
      void persistSave(this.save);
      this.pushSceneState(false);
      this.syncUi();
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.hud.isModalOpen()) {
          if (e.key === "Escape") this.hud.closeModal();
          return;
        }
        if (this.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.startGame();
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Space") {
          e.preventDefault();
          if (this.waitingForNext) {
            this.advancePuzzle();
          } else {
            this.toggleHoist();
          }
        } else if (e.key === "c" || e.key === "C") {
          e.preventDefault();
          this.toggleCommas();
        } else if (e.key === "t" || e.key === "T") {
          e.preventDefault();
          this.togglePronoun();
        } else if (e.key === "s" || e.key === "S") {
          e.preventDefault();
          this.steadyCrane();
        } else if (e.code === "Enter") {
          e.preventDefault();
          if (this.waitingForNext) {
            this.advancePuzzle();
          } else {
            this.submitAnswer();
          }
        }
      });
    }
    buildRuntimeState() {
      const lvl = this.getCurrentLevelConfig();
      const p = this.getCurrentPuzzle();
      const wind = this.sceneReady ? this.scene.getWindTelemetry() : { windActive: false, swayMagnitude: 0 };
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        level: this.currentLevel,
        puzzleIndex: this.puzzleIndex,
        totalPuzzlesInLevel: lvl.puzzles.length,
        streak: this.streak,
        coins: this.save.coins,
        isHoisted: this.isHoisted,
        commasOn: this.commasOn,
        selectedPronoun: this.selectedPronoun,
        hasThatWhich: p.hasThatWhich,
        environment: this.goldenRushActive ? "outdoor" : lvl.environment,
        windActive: wind.windActive,
        swayMagnitude: wind.swayMagnitude,
        goldenRushActive: this.goldenRushActive,
        goldenRushTimer: this.goldenRushTimer,
        rushCharge: this.rushCharge,
        canSubmit: !this.waitingForNext,
        player: { x: 0.5, y: this.isHoisted ? 0.35 : 0.6 }
      };
    }
    syncUi() {
      const state = this.buildRuntimeState();
      this.hud.sync(state, this.save);
      if (window.game) {
        window.game.state = state;
      }
    }
    registerWindowGame() {
      window.game = {
        state: this.buildRuntimeState(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            if (this.sceneReady) {
              this.scene.stepSimulation(dt);
            }
            if (this.goldenRushActive && this.screen === "playing") {
              this.tickGoldenRush(dt);
            }
          }
          this.syncUi();
        },
        pause: () => {
          this.paused = true;
          this.phaserGame?.scene.pause("WorkshopScene");
        },
        resume: () => {
          this.paused = false;
          this.phaserGame?.scene.resume("WorkshopScene");
        },
        startGame: () => this.startGame(),
        toggleHoist: () => this.toggleHoist(),
        toggleCommas: () => this.toggleCommas(),
        togglePronoun: () => this.togglePronoun(),
        steadyCrane: () => this.steadyCrane(),
        submitAnswer: () => this.submitAnswer(),
        selectLevel: (lvl) => this.selectLevel(lvl),
        startGoldenRush: () => this.startGoldenRush()
      };
    }
  };
  var app = new ClauseCraneApp();
  void app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWhGdWZqTC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9kYXRhL3B1enpsZXMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvc2NlbmVzL1dvcmtzaG9wU2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZE92ZXJsYXkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR09MREVOX1JVU0hfUE9PTCwgTEVWRUxTLCBVUEdSQURFUyB9IGZyb20gJy4vZGF0YS9wdXp6bGVzJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgYmluZEF1dG9TYXZlLCBERUZBVUxUX1NBVkUsIGh5ZHJhdGVTYXZlLCBwZXJzaXN0U2F2ZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBXb3Jrc2hvcFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvV29ya3Nob3BTY2VuZSc7XG5pbXBvcnQgeyBIdWRPdmVybGF5IH0gZnJvbSAnLi91aS9IdWRPdmVybGF5JztcbmltcG9ydCB0eXBlIHsgQ2xhdXNlUHV6emxlLCBHYW1lUnVudGltZVN0YXRlLCBTYXZlRGF0YSwgVXBncmFkZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNsYXNzIENsYXVzZUNyYW5lQXBwIHtcbiAgcHJpdmF0ZSBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHNjZW5lITogV29ya3Nob3BTY2VuZTtcbiAgcHJpdmF0ZSBodWQhOiBIdWRPdmVybGF5O1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBzY2VuZVJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVSdW50aW1lU3RhdGVbJ3NjcmVlbiddID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBjdXJyZW50TGV2ZWwgPSAxO1xuICBwcml2YXRlIHB1enpsZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgcnVzaENoYXJnZSA9IDA7XG5cbiAgcHJpdmF0ZSBpc0hvaXN0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjb21tYXNPbiA9IGZhbHNlO1xuICBwcml2YXRlIHNlbGVjdGVkUHJvbm91bjogJ3RoYXQnIHwgJ3doaWNoJyA9ICd0aGF0JztcbiAgcHJpdmF0ZSB3YWl0aW5nRm9yTmV4dCA9IGZhbHNlO1xuXG4gIC8vIEdvbGRlbiBSdXNoIG1vZGVcbiAgcHJpdmF0ZSBnb2xkZW5SdXNoQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgZ29sZGVuUnVzaFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBnb2xkZW5SdXNoRGVjazogQ2xhdXNlUHV6emxlW10gPSBbXTtcbiAgcHJpdmF0ZSBnb2xkZW5SdXNoU29sdmVkID0gMDtcbiAgcHJpdmF0ZSBydXNoSW50ZXJ2YWxIYW5kbGU6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHB1YmxpYyBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeSA/PyBQcm9taXNlLnJlc29sdmUoKSxcbiAgICAgIHRoaXMuc291bmQucHJlbG9hZCgpLFxuICAgICAgaHlkcmF0ZVNhdmUoKS50aGVuKChzKSA9PiB7XG4gICAgICAgIHRoaXMuc2F2ZSA9IHM7XG4gICAgICAgIHRoaXMuY3VycmVudExldmVsID0gTWF0aC5taW4oTEVWRUxTLmxlbmd0aCwgTWF0aC5tYXgoMSwgcy51bmxvY2tlZExldmVsKSk7XG4gICAgICB9KSxcbiAgICBdKTtcblxuICAgIGNvbnN0IG92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1vdmVybGF5JykhO1xuICAgIHRoaXMuaHVkID0gbmV3IEh1ZE92ZXJsYXkob3ZlcmxheUVsLCB7XG4gICAgICBvblN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uVG9nZ2xlSG9pc3Q6ICgpID0+IHRoaXMudG9nZ2xlSG9pc3QoKSxcbiAgICAgIG9uVG9nZ2xlQ29tbWFzOiAoKSA9PiB0aGlzLnRvZ2dsZUNvbW1hcygpLFxuICAgICAgb25Ub2dnbGVQcm9ub3VuOiAoKSA9PiB0aGlzLnRvZ2dsZVByb25vdW4oKSxcbiAgICAgIG9uU3RlYWR5OiAoKSA9PiB0aGlzLnN0ZWFkeUNyYW5lKCksXG4gICAgICBvblN0YW1wOiAoKSA9PiB0aGlzLnN1Ym1pdEFuc3dlcigpLFxuICAgICAgb25OZXh0QWZ0ZXJGZWVkYmFjazogKCkgPT4gdGhpcy5hZHZhbmNlUHV6emxlKCksXG4gICAgICBvblNlbGVjdExldmVsOiAobHZsKSA9PiB0aGlzLnNlbGVjdExldmVsKGx2bCksXG4gICAgICBvbkJ1eVVwZ3JhZGU6IChpZCkgPT4gdGhpcy5idXlVcGdyYWRlKGlkKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5zb3VuZC50b2dnbGVNdXRlKCksXG4gICAgICBvblN0YXJ0R29sZGVuUnVzaDogKCkgPT4gdGhpcy5zdGFydEdvbGRlblJ1c2goKSxcbiAgICB9KTtcbiAgICB0aGlzLmh1ZC5zZXRNdXRlZFZpc3VhbCh0aGlzLnNvdW5kLmlzTXV0ZWQoKSk7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFdvcmtzaG9wU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLnNldE9uUmVhZHkoKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZVJlYWR5ID0gdHJ1ZTtcbiAgICAgIHRoaXMubG9hZEN1cnJlbnRQdXp6bGUodHJ1ZSk7XG4gICAgICB0aGlzLnN5bmNVaSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMWMyYzNmJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICB0aGlzLnBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcbiAgICBiaW5kQXV0b1NhdmUoKCkgPT4gdGhpcy5zYXZlKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93R2FtZSgpO1xuXG4gICAgLy8gVGljayBHb2xkZW4gUnVzaCB0aW1lciBjbGVhbmx5XG4gICAgdGhpcy5ydXNoSW50ZXJ2YWxIYW5kbGUgPSB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuZ29sZGVuUnVzaEFjdGl2ZSkge1xuICAgICAgICB0aGlzLnRpY2tHb2xkZW5SdXNoKDAuMSk7XG4gICAgICB9XG4gICAgfSwgMTAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudExldmVsQ29uZmlnKCkge1xuICAgIHJldHVybiBMRVZFTFNbTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIHRoaXMuY3VycmVudExldmVsIC0gMSkpXTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudFB1enpsZSgpOiBDbGF1c2VQdXp6bGUge1xuICAgIGlmICh0aGlzLmdvbGRlblJ1c2hBY3RpdmUpIHtcbiAgICAgIHJldHVybiB0aGlzLmdvbGRlblJ1c2hEZWNrW3RoaXMucHV6emxlSW5kZXggJSB0aGlzLmdvbGRlblJ1c2hEZWNrLmxlbmd0aF07XG4gICAgfVxuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsQ29uZmlnKCk7XG4gICAgcmV0dXJuIGx2bC5wdXp6bGVzW01hdGgubWF4KDAsIE1hdGgubWluKGx2bC5wdXp6bGVzLmxlbmd0aCAtIDEsIHRoaXMucHV6emxlSW5kZXgpKV07XG4gIH1cblxuICBwcml2YXRlIGxvYWRDdXJyZW50UHV6emxlKGlzTmV3ID0gdHJ1ZSk6IHZvaWQge1xuICAgIGNvbnN0IHAgPSB0aGlzLmdldEN1cnJlbnRQdXp6bGUoKTtcbiAgICB0aGlzLmlzSG9pc3RlZCA9IGZhbHNlO1xuICAgIHRoaXMuY29tbWFzT24gPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkUHJvbm91biA9IHAuZGVmYXVsdFByb25vdW4gPz8gJ3RoYXQnO1xuICAgIHRoaXMud2FpdGluZ0Zvck5leHQgPSBmYWxzZTtcbiAgICB0aGlzLmh1ZC5oaWRlRmVlZGJhY2soKTtcbiAgICB0aGlzLnB1c2hTY2VuZVN0YXRlKGlzTmV3KTtcbiAgICB0aGlzLnN5bmNVaSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwdXNoU2NlbmVTdGF0ZShpc05ld1B1enpsZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNjZW5lUmVhZHkpIHJldHVybjtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbENvbmZpZygpO1xuICAgIGNvbnN0IHB1enpsZSA9IHRoaXMuZ2V0Q3VycmVudFB1enpsZSgpO1xuICAgIHRoaXMuc2NlbmUuYXBwbHlTdGF0ZShcbiAgICAgIHtcbiAgICAgICAgZW52aXJvbm1lbnQ6IHRoaXMuZ29sZGVuUnVzaEFjdGl2ZSA/ICdvdXRkb29yJyA6IGx2bC5lbnZpcm9ubWVudCxcbiAgICAgICAgcHV6emxlLFxuICAgICAgICBpc0hvaXN0ZWQ6IHRoaXMuaXNIb2lzdGVkLFxuICAgICAgICBjb21tYXNPbjogdGhpcy5jb21tYXNPbixcbiAgICAgICAgc2VsZWN0ZWRQcm9ub3VuOiB0aGlzLnNlbGVjdGVkUHJvbm91bixcbiAgICAgICAgd2luZFN0cmVuZ3RoOiB0aGlzLmdvbGRlblJ1c2hBY3RpdmUgPyAwLjM1IDogbHZsLndpbmRTdHJlbmd0aCxcbiAgICAgICAgZ3VzdEludGVydmFsU2VjOiB0aGlzLmdvbGRlblJ1c2hBY3RpdmUgPyA1LjAgOiBsdmwuZ3VzdEludGVydmFsU2VjLFxuICAgICAgICBnb2xkZW5SdXNoQWN0aXZlOiB0aGlzLmdvbGRlblJ1c2hBY3RpdmUsXG4gICAgICAgIHVwZ3JhZGVzOiB0aGlzLnNhdmUudXBncmFkZXMsXG4gICAgICAgIG9uV2luZEd1c3Q6ICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCd3aW5kX2d1c3QnLCAwLjQ1LCAwLjA4KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgaXNOZXdQdXp6bGUsXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgndG9nZ2xlX2NsaWNrJywgMC42NSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5nb2xkZW5SdXNoQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wdXp6bGVJbmRleCA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5sb2FkQ3VycmVudFB1enpsZSh0cnVlKTtcbiAgICB0aGlzLnN5bmNVaSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdExldmVsKGxldmVsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCd0b2dnbGVfY2xpY2snLCAwLjY1KTtcbiAgICB0aGlzLmdvbGRlblJ1c2hBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmN1cnJlbnRMZXZlbCA9IE1hdGgubWF4KDEsIE1hdGgubWluKExFVkVMUy5sZW5ndGgsIGxldmVsKSk7XG4gICAgdGhpcy5wdXp6bGVJbmRleCA9IDA7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkQ3VycmVudFB1enpsZSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdvbGRlblJ1c2goKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgncnVzaF9mYW5mYXJlJywgMC44KTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmdvbGRlblJ1c2hBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuZ29sZGVuUnVzaFRpbWVyID0gMzU7XG4gICAgdGhpcy5nb2xkZW5SdXNoU29sdmVkID0gMDtcbiAgICB0aGlzLnJ1c2hDaGFyZ2UgPSAwO1xuICAgIHRoaXMucHV6emxlSW5kZXggPSAwO1xuICAgIC8vIFNodWZmbGUgcnVzaCBkZWNrXG4gICAgdGhpcy5nb2xkZW5SdXNoRGVjayA9IFsuLi5HT0xERU5fUlVTSF9QT09MXS5zb3J0KCgpID0+IE1hdGgucmFuZG9tKCkgLSAwLjUpO1xuICAgIHRoaXMubG9hZEN1cnJlbnRQdXp6bGUodHJ1ZSk7XG4gICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKFxuICAgICAgJ2luZm8nLFxuICAgICAgJ0dPTERFTiBSVVNIIScsXG4gICAgICAnMzUgc2Vjb25kcyBvZiByYXBpZC1maXJlIGNsYXVzZXMgXHUyMDE0IDJ4IENvaW5zICYgU2NvcmUhJyxcbiAgICAgIGZhbHNlLFxuICAgICk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLndhaXRpbmdGb3JOZXh0ICYmIHRoaXMuZ29sZGVuUnVzaEFjdGl2ZSkge1xuICAgICAgICB0aGlzLmh1ZC5oaWRlRmVlZGJhY2soKTtcbiAgICAgIH1cbiAgICB9LCAyMjAwKTtcbiAgfVxuXG4gIHByaXZhdGUgdGlja0dvbGRlblJ1c2goZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZ29sZGVuUnVzaFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5nb2xkZW5SdXNoVGltZXIgLSBkdFNlYyk7XG4gICAgaWYgKHRoaXMuZ29sZGVuUnVzaFRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuZ29sZGVuUnVzaEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCdydXNoX2ZhbmZhcmUnLCAwLjcpO1xuICAgICAgdm9pZCBwZXJzaXN0U2F2ZSh0aGlzLnNhdmUpO1xuICAgICAgdGhpcy5odWQub3BlblN1bW1hcnlNb2RhbChcbiAgICAgICAgJ0dvbGRlbiBDbGF1c2UgUnVzaCBDb21wbGV0ZSEnLFxuICAgICAgICBgWW91IHN0YW1wZWQgJHt0aGlzLmdvbGRlblJ1c2hTb2x2ZWR9IGdvbGRlbiBjbGF1c2VzIGluIDM1IHNlY29uZHMhIFRvdGFsIEJsdWVwcmludCBDb2luczogXHVEODNFXHVERTk5ICR7dGhpcy5zYXZlLmNvaW5zfS5gLFxuICAgICAgICAnUmV0dXJuIHRvIENvdXJzZScsXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICB0aGlzLnB1enpsZUluZGV4ID0gMDtcbiAgICAgICAgICB0aGlzLmxvYWRDdXJyZW50UHV6emxlKHRydWUpO1xuICAgICAgICB9LFxuICAgICAgKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jVWkoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVIb2lzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLndhaXRpbmdGb3JOZXh0KSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuaXNIb2lzdGVkID0gIXRoaXMuaXNIb2lzdGVkO1xuICAgIHRoaXMuc291bmQucGxheVNmeCh0aGlzLmlzSG9pc3RlZCA/ICdsaWZ0X3VwJyA6ICdsaWZ0X2Rvd24nLCAwLjcyKTtcbiAgICB0aGlzLnB1c2hTY2VuZVN0YXRlKGZhbHNlKTtcbiAgICB0aGlzLnN5bmNVaSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUNvbW1hcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLndhaXRpbmdGb3JOZXh0KSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuY29tbWFzT24gPSAhdGhpcy5jb21tYXNPbjtcbiAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ2NvbW1hX3NuYXAnLCAwLjc1KTtcbiAgICB0aGlzLnB1c2hTY2VuZVN0YXRlKGZhbHNlKTtcbiAgICB0aGlzLnN5bmNVaSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVByb25vdW4oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53YWl0aW5nRm9yTmV4dCkgcmV0dXJuO1xuICAgIGNvbnN0IHAgPSB0aGlzLmdldEN1cnJlbnRQdXp6bGUoKTtcbiAgICBpZiAoIXAuaGFzVGhhdFdoaWNoKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc2VsZWN0ZWRQcm9ub3VuID0gdGhpcy5zZWxlY3RlZFByb25vdW4gPT09ICd0aGF0JyA/ICd3aGljaCcgOiAndGhhdCc7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCd0b2dnbGVfY2xpY2snLCAwLjcpO1xuICAgIHRoaXMucHVzaFNjZW5lU3RhdGUoZmFsc2UpO1xuICAgIHRoaXMuc3luY1VpKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlYWR5Q3JhbmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuaXNIb2lzdGVkKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgnY29tbWFfc25hcCcsIDAuNTUpO1xuICAgIHRoaXMuc2NlbmUuZGFtcFdpbmRTd2F5KCk7XG4gICAgdGhpcy5zeW5jVWkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdWJtaXRBbnN3ZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy53YWl0aW5nRm9yTmV4dCkgcmV0dXJuO1xuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIC8vIElmIG91dGRvb3JzIGFuZCBob2lzdGVkIHdpdGggaGVhdnkgd2luZCBzd2F5LCB3YXJuIHBsYXllciB0byBzdGVhZHkgb3IgbG93ZXIgZmlyc3QhXG4gICAgY29uc3Qgd2luZCA9IHRoaXMuc2NlbmUuZ2V0V2luZFRlbGVtZXRyeSgpO1xuICAgIGlmICh0aGlzLmlzSG9pc3RlZCAmJiB3aW5kLnN3YXlNYWduaXR1ZGUgPiAwLjIyKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ3N0YW1wX2Vycm9yJywgMC42NSk7XG4gICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soXG4gICAgICAgICdlcnJvcicsXG4gICAgICAgICdXSU5EIFNXQVkhJyxcbiAgICAgICAgJ1RoZSBob2lzdGVkIGJsb2NrIGlzIHN3YXlpbmcgaW4gdGhlIGd1c3QhIFRhcCBTVEVBRFkgb3IgTE9XRVIgaXQgaW50byB0aGUgdHJhY2sgYmVmb3JlIHN0YW1waW5nLicsXG4gICAgICAgIGZhbHNlLFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTZWF0IGJsb2NrIHNtb290aGx5IG9uIHRyYWNrIGZvciBzdGFtcGluZ1xuICAgIGlmICh0aGlzLmlzSG9pc3RlZCkge1xuICAgICAgdGhpcy5pc0hvaXN0ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMucHVzaFNjZW5lU3RhdGUoZmFsc2UpO1xuICAgIH1cblxuICAgIGNvbnN0IHAgPSB0aGlzLmdldEN1cnJlbnRQdXp6bGUoKTtcbiAgICBjb25zdCBleHBlY3RlZENvbW1hcyA9ICFwLmlzRXNzZW50aWFsO1xuICAgIGNvbnN0IGV4cGVjdGVkUHJvbm91biA9IHAuaXNFc3NlbnRpYWwgPyAndGhhdCcgOiAnd2hpY2gnO1xuXG4gICAgY29uc3QgY29tbWFzQ29ycmVjdCA9IHRoaXMuY29tbWFzT24gPT09IGV4cGVjdGVkQ29tbWFzO1xuICAgIGNvbnN0IHByb25vdW5Db3JyZWN0ID0gIXAuaGFzVGhhdFdoaWNoIHx8IHRoaXMuc2VsZWN0ZWRQcm9ub3VuID09PSBleHBlY3RlZFByb25vdW47XG4gICAgY29uc3QgaXNDb3JyZWN0ID0gY29tbWFzQ29ycmVjdCAmJiBwcm9ub3VuQ29ycmVjdDtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICBjb25zdCBtdWx0ID0gdGhpcy5nb2xkZW5SdXNoQWN0aXZlID8gMiA6IDE7XG4gICAgICBjb25zdCBwdHMgPSAoMTAwICsgTWF0aC5taW4oNSwgdGhpcy5zdHJlYWspICogMjApICogbXVsdDtcbiAgICAgIGNvbnN0IGNvaW5HYWluID0gKDEwICsgKHRoaXMuc3RyZWFrID49IDMgPyA1IDogMCkpICogbXVsdDtcblxuICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgICB0aGlzLnNhdmUuY29pbnMgKz0gY29pbkdhaW47XG4gICAgICB0aGlzLnNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICB0aGlzLnNhdmUuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuc2F2ZS5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICBpZiAoIXRoaXMuZ29sZGVuUnVzaEFjdGl2ZSkge1xuICAgICAgICB0aGlzLnJ1c2hDaGFyZ2UgPSBNYXRoLm1pbigzLCB0aGlzLnJ1c2hDaGFyZ2UgKyAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZ29sZGVuUnVzaFNvbHZlZCArPSAxO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ3N0YW1wX3N1Y2Nlc3MnLCAwLjgpO1xuICAgICAgdGhpcy5zY2VuZS5wbGF5U3RhbXBFZmZlY3QodHJ1ZSk7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG5cbiAgICAgIGlmICh0aGlzLmdvbGRlblJ1c2hBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKCdzdWNjZXNzJywgYCske3B0c30gXHUwMEI3ICske2NvaW5HYWlufVx1RDgzRVx1REU5OWAsIHAuZXhwbGFuYXRpb24sIGZhbHNlKTtcbiAgICAgICAgdGhpcy53YWl0aW5nRm9yTmV4dCA9IHRydWU7XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy53YWl0aW5nRm9yTmV4dCAmJiB0aGlzLmdvbGRlblJ1c2hBY3RpdmUpIHtcbiAgICAgICAgICAgIHRoaXMuYWR2YW5jZVB1enpsZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSwgNjUwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2FpdGluZ0Zvck5leHQgPSB0cnVlO1xuICAgICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soXG4gICAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgICAgIGBCTFVFUFJJTlQgU1RBTVBFRCEgKyR7cHRzfWAsXG4gICAgICAgICAgcC5leHBsYW5hdGlvbixcbiAgICAgICAgICB0cnVlLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ3N0YW1wX2Vycm9yJywgMC43OCk7XG4gICAgICB0aGlzLnNjZW5lLnBsYXlTdGFtcEVmZmVjdChmYWxzZSk7XG5cbiAgICAgIGxldCB0aXAgPSBwLmV4cGxhbmF0aW9uO1xuICAgICAgaWYgKCFjb21tYXNDb3JyZWN0ICYmICFwcm9ub3VuQ29ycmVjdCkge1xuICAgICAgICB0aXAgPSBgQ2hlY2sgYm90aCBDb21tYXMgYW5kIHRoYXQvd2hpY2ghICR7cC5leHBsYW5hdGlvbn1gO1xuICAgICAgfSBlbHNlIGlmICghcHJvbm91bkNvcnJlY3QpIHtcbiAgICAgICAgdGlwID0gYEFsbW9zdCEgQ2hlY2sgXCJ0aGF0XCIgdnMuIFwid2hpY2hcIiBcdTIwMTQgJHtwLmV4cGxhbmF0aW9ufWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aXAgPSBgSG9pc3QgdGhlIGNsYXVzZSB0byB0ZXN0IHRoZSBjb3JlIG1lYW5pbmchICR7cC5leHBsYW5hdGlvbn1gO1xuICAgICAgfVxuICAgICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKCdlcnJvcicsICdSRUNIRUNLIENMQVVTRScsIHRpcCwgZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1VpKCk7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVB1enpsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMud2FpdGluZ0Zvck5leHQpIHJldHVybjtcbiAgICB0aGlzLndhaXRpbmdGb3JOZXh0ID0gZmFsc2U7XG4gICAgdGhpcy5odWQuaGlkZUZlZWRiYWNrKCk7XG5cbiAgICBpZiAodGhpcy5nb2xkZW5SdXNoQWN0aXZlKSB7XG4gICAgICB0aGlzLnB1enpsZUluZGV4ICs9IDE7XG4gICAgICB0aGlzLmxvYWRDdXJyZW50UHV6emxlKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsQ29uZmlnKCk7XG4gICAgaWYgKHRoaXMucHV6emxlSW5kZXggKyAxIDwgbHZsLnB1enpsZXMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnB1enpsZUluZGV4ICs9IDE7XG4gICAgICB0aGlzLmxvYWRDdXJyZW50UHV6emxlKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBMZXZlbCBjb21wbGV0ZSFcbiAgICAgIGlmICghdGhpcy5zYXZlLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyh0aGlzLmN1cnJlbnRMZXZlbCkpIHtcbiAgICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZExldmVscy5wdXNoKHRoaXMuY3VycmVudExldmVsKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IG5leHRMdmwgPSBNYXRoLm1pbihMRVZFTFMubGVuZ3RoLCB0aGlzLmN1cnJlbnRMZXZlbCArIDEpO1xuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heCh0aGlzLnNhdmUudW5sb2NrZWRMZXZlbCwgbmV4dEx2bCk7XG4gICAgICB0aGlzLnNhdmUuY29pbnMgKz0gMjA7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ3J1c2hfZmFuZmFyZScsIDAuNzUpO1xuXG4gICAgICBjb25zdCBpc0dyYWR1YXRpbmcgPSB0aGlzLmN1cnJlbnRMZXZlbCA9PT0gNDtcbiAgICAgIGNvbnN0IGlzRmluYWxlID0gdGhpcy5jdXJyZW50TGV2ZWwgPT09IExFVkVMUy5sZW5ndGg7XG4gICAgICBjb25zdCB0aXRsZSA9IGlzRmluYWxlXG4gICAgICAgID8gJ01hc3RlciBTeW50YXggQ3JhbmUgT3BlcmF0b3IhJ1xuICAgICAgICA6IGlzR3JhZHVhdGluZ1xuICAgICAgICAgID8gJ1dvcmtzaG9wIENlcnRpZmllZCEgT3V0ZG9vciBZYXJkIFVubG9ja2VkISdcbiAgICAgICAgICA6IGBMZXZlbCAke3RoaXMuY3VycmVudExldmVsfSBDb21wbGV0ZSFgO1xuICAgICAgY29uc3Qgc3VidGl0bGUgPSBpc0ZpbmFsZVxuICAgICAgICA/IGBZb3UgY29tcGxldGVkIGFsbCAxMCBjb3Vyc2VzIHdpdGggYSBzY29yZSBvZiAke3RoaXMuc2NvcmV9IGFuZCBcdUQ4M0VcdURFOTkgJHt0aGlzLnNhdmUuY29pbnN9IEJsdWVwcmludCBDb2lucyEgVHJ5IEdvbGRlbiBDbGF1c2UgUnVzaCBvciByZXBsYXkgYW55IGNvdXJzZS5gXG4gICAgICAgIDogaXNHcmFkdWF0aW5nXG4gICAgICAgICAgPyBgR3JlYXQgd29yayEgWW91IGVhcm5lZCArMjAgYm9udXMgY29pbnMuIE5leHQgdXA6IE91dGRvb3IgQ291cnNlcyB3aXRoIGd1c3R5IGNyb3Nzd2luZHMgXHUyMDE0IGNvbnNpZGVyIGJ1eWluZyB0aGUgU3RhYmlsaXplciBHeXJvLUhvb2sgaW4gVXBncmFkZXMhYFxuICAgICAgICAgIDogYFlvdSBlYXJuZWQgKzIwIGJvbnVzIEJsdWVwcmludCBDb2lucyEgUmVhZHkgZm9yIExldmVsICR7bmV4dEx2bH06ICR7TEVWRUxTW25leHRMdmwgLSAxXS50aXRsZX0/YDtcblxuICAgICAgdGhpcy5odWQub3BlblN1bW1hcnlNb2RhbChcbiAgICAgICAgdGl0bGUsXG4gICAgICAgIHN1YnRpdGxlLFxuICAgICAgICBpc0ZpbmFsZSA/ICdQbGF5IEdvbGRlbiBSdXNoJyA6IGBTdGFydCBMZXZlbCAke25leHRMdmx9YCxcbiAgICAgICAgKCkgPT4ge1xuICAgICAgICAgIGlmIChpc0ZpbmFsZSkge1xuICAgICAgICAgICAgdGhpcy5zdGFydEdvbGRlblJ1c2goKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RMZXZlbChuZXh0THZsKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICAgICAgdGhpcy5zeW5jVWkoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYnV5VXBncmFkZShpZDogVXBncmFkZUlkKTogdm9pZCB7XG4gICAgY29uc3QgZGVmID0gVVBHUkFERVMuZmluZCgodSkgPT4gdS5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmIHx8IHRoaXMuc2F2ZS51cGdyYWRlc1tpZF0gfHwgdGhpcy5zYXZlLmNvaW5zIDwgZGVmLmNvc3QpIHJldHVybjtcbiAgICB0aGlzLnNhdmUuY29pbnMgLT0gZGVmLmNvc3Q7XG4gICAgdGhpcy5zYXZlLnVwZ3JhZGVzW2lkXSA9IHRydWU7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCd1cGdyYWRlX2J1eScsIDAuOCk7XG4gICAgdm9pZCBwZXJzaXN0U2F2ZSh0aGlzLnNhdmUpO1xuICAgIHRoaXMucHVzaFNjZW5lU3RhdGUoZmFsc2UpO1xuICAgIHRoaXMuc3luY1VpKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5odWQuaXNNb2RhbE9wZW4oKSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB0aGlzLmh1ZC5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy53YWl0aW5nRm9yTmV4dCkge1xuICAgICAgICAgIHRoaXMuYWR2YW5jZVB1enpsZSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudG9nZ2xlSG9pc3QoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2MnIHx8IGUua2V5ID09PSAnQycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRvZ2dsZUNvbW1hcygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3QnIHx8IGUua2V5ID09PSAnVCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRvZ2dsZVByb25vdW4oKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdzJyB8fCBlLmtleSA9PT0gJ1MnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGVhZHlDcmFuZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy53YWl0aW5nRm9yTmV4dCkge1xuICAgICAgICAgIHRoaXMuYWR2YW5jZVB1enpsZSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc3VibWl0QW5zd2VyKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRSdW50aW1lU3RhdGUoKTogR2FtZVJ1bnRpbWVTdGF0ZSB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWxDb25maWcoKTtcbiAgICBjb25zdCBwID0gdGhpcy5nZXRDdXJyZW50UHV6emxlKCk7XG4gICAgY29uc3Qgd2luZCA9IHRoaXMuc2NlbmVSZWFkeVxuICAgICAgPyB0aGlzLnNjZW5lLmdldFdpbmRUZWxlbWV0cnkoKVxuICAgICAgOiB7IHdpbmRBY3RpdmU6IGZhbHNlLCBzd2F5TWFnbml0dWRlOiAwIH07XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBsZXZlbDogdGhpcy5jdXJyZW50TGV2ZWwsXG4gICAgICBwdXp6bGVJbmRleDogdGhpcy5wdXp6bGVJbmRleCxcbiAgICAgIHRvdGFsUHV6emxlc0luTGV2ZWw6IGx2bC5wdXp6bGVzLmxlbmd0aCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBjb2luczogdGhpcy5zYXZlLmNvaW5zLFxuICAgICAgaXNIb2lzdGVkOiB0aGlzLmlzSG9pc3RlZCxcbiAgICAgIGNvbW1hc09uOiB0aGlzLmNvbW1hc09uLFxuICAgICAgc2VsZWN0ZWRQcm9ub3VuOiB0aGlzLnNlbGVjdGVkUHJvbm91bixcbiAgICAgIGhhc1RoYXRXaGljaDogcC5oYXNUaGF0V2hpY2gsXG4gICAgICBlbnZpcm9ubWVudDogdGhpcy5nb2xkZW5SdXNoQWN0aXZlID8gJ291dGRvb3InIDogbHZsLmVudmlyb25tZW50LFxuICAgICAgd2luZEFjdGl2ZTogd2luZC53aW5kQWN0aXZlLFxuICAgICAgc3dheU1hZ25pdHVkZTogd2luZC5zd2F5TWFnbml0dWRlLFxuICAgICAgZ29sZGVuUnVzaEFjdGl2ZTogdGhpcy5nb2xkZW5SdXNoQWN0aXZlLFxuICAgICAgZ29sZGVuUnVzaFRpbWVyOiB0aGlzLmdvbGRlblJ1c2hUaW1lcixcbiAgICAgIHJ1c2hDaGFyZ2U6IHRoaXMucnVzaENoYXJnZSxcbiAgICAgIGNhblN1Ym1pdDogIXRoaXMud2FpdGluZ0Zvck5leHQsXG4gICAgICBwbGF5ZXI6IHsgeDogMC41LCB5OiB0aGlzLmlzSG9pc3RlZCA/IDAuMzUgOiAwLjYgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVWkoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhdGUgPSB0aGlzLmJ1aWxkUnVudGltZVN0YXRlKCk7XG4gICAgdGhpcy5odWQuc3luYyhzdGF0ZSwgdGhpcy5zYXZlKTtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gc3RhdGU7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0dhbWUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZFJ1bnRpbWVTdGF0ZSgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGlmICh0aGlzLnNjZW5lUmVhZHkpIHtcbiAgICAgICAgICAgIHRoaXMuc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAodGhpcy5nb2xkZW5SdXNoQWN0aXZlICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICAgIHRoaXMudGlja0dvbGRlblJ1c2goZHQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN5bmNVaSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5waGFzZXJHYW1lPy5zY2VuZS5wYXVzZSgnV29ya3Nob3BTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLnBoYXNlckdhbWU/LnNjZW5lLnJlc3VtZSgnV29ya3Nob3BTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIHRvZ2dsZUhvaXN0OiAoKSA9PiB0aGlzLnRvZ2dsZUhvaXN0KCksXG4gICAgICB0b2dnbGVDb21tYXM6ICgpID0+IHRoaXMudG9nZ2xlQ29tbWFzKCksXG4gICAgICB0b2dnbGVQcm9ub3VuOiAoKSA9PiB0aGlzLnRvZ2dsZVByb25vdW4oKSxcbiAgICAgIHN0ZWFkeUNyYW5lOiAoKSA9PiB0aGlzLnN0ZWFkeUNyYW5lKCksXG4gICAgICBzdWJtaXRBbnN3ZXI6ICgpID0+IHRoaXMuc3VibWl0QW5zd2VyKCksXG4gICAgICBzZWxlY3RMZXZlbDogKGx2bDogbnVtYmVyKSA9PiB0aGlzLnNlbGVjdExldmVsKGx2bCksXG4gICAgICBzdGFydEdvbGRlblJ1c2g6ICgpID0+IHRoaXMuc3RhcnRHb2xkZW5SdXNoKCksXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgQ2xhdXNlQ3JhbmVBcHAoKTtcbnZvaWQgYXBwLmluaXQoKTtcbiIsICJpbXBvcnQgdHlwZSB7IENsYXVzZVB1enpsZSwgTGV2ZWxDb25maWcsIFVwZ3JhZGVEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBVUEdSQURFUzogVXBncmFkZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdzdGFiaWxpemVySG9vaycsXG4gICAgbmFtZTogJ1N0YWJpbGl6ZXIgR3lyby1Ib29rJyxcbiAgICBjb3N0OiA0MCxcbiAgICBkZXNjcmlwdGlvbjogJ1R3aW4gYnJhc3MgZ3lyb3Njb3BlcyBkYW1wZW4gb3V0ZG9vciB3aW5kIHN3YXkgYnkgNzAlIHdoaWxlIGhvaXN0aW5nIGNsYXVzZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncXVpY2tXaW5jaCcsXG4gICAgbmFtZTogJ1F1aWNrLUxpZnQgV2luY2gnLFxuICAgIGNvc3Q6IDM1LFxuICAgIGRlc2NyaXB0aW9uOiAnRG91YmxlcyBjcmFuZSBob2lzdCAmIGxvd2VyIHNwZWVkIGZvciBmYXN0ZXIgdGVzdGluZyBkdXJpbmcgR29sZGVuIENsYXVzZSBSdXNoZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmx1ZXByaW50TWFnbmlmaWVyJyxcbiAgICBuYW1lOiAnQmx1ZXByaW50IE1hZ25pZmllcicsXG4gICAgY29zdDogNTAsXG4gICAgZGVzY3JpcHRpb246ICdIaWdobGlnaHRzIHRoZSBleGFjdCBzdWJqZWN0IG5vdW4gb24gdGhlIHRyYWNrIHdoaWxlIGhvaXN0ZWQgdG8gcmV2ZWFsIGlmIGl0IGlzIGdlbmVyYWwgb3IgdW5pcXVlLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbENvbmZpZ1tdID0gW1xuICAvLyA9PT0gSU5ET09SIFdPUktTSE9QIChMZXZlbHMgMVx1MjAxMzQpID09PVxuICB7XG4gICAgbGV2ZWw6IDEsXG4gICAgdGl0bGU6ICdXb3Jrc2hvcCBCYXNpY3MnLFxuICAgIGVudmlyb25tZW50OiAnd29ya3Nob3AnLFxuICAgIHdpbmRTdHJlbmd0aDogMCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDAsXG4gICAgcHV6emxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3cxLTEnLFxuICAgICAgICBwcmVmaXg6ICdUaGUgc3R1ZGVudCcsXG4gICAgICAgIGNsYXVzZUJvZHk6ICd3aG8gd29yZSBhIHJlZCBoYXQnLFxuICAgICAgICBoYXNUaGF0V2hpY2g6IGZhbHNlLFxuICAgICAgICBzdWZmaXg6ICd3b24gdGhlIG1lZGFsLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgICAgICB0YXJnZXROb3VuOiAnVGhlIHN0dWRlbnQnLFxuICAgICAgICBjb3JlSGludDogJ1doaWNoIHN0dWRlbnQ/IFdpdGhvdXQgdGhlIGNsYXVzZSwgd2UgY2Fubm90IHRlbGwhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIndobyB3b3JlIGEgcmVkIGhhdFwiIGlkZW50aWZpZXMgd2hpY2ggc3R1ZGVudCB3b24gXHUyMDE0IEVzc2VudGlhbCwgc28gTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3cxLTInLFxuICAgICAgICBwcmVmaXg6ICdNYXlhJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dobyB3b3JlIGEgcmVkIGhhdCcsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ3dvbiB0aGUgbWVkYWwuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IGZhbHNlLFxuICAgICAgICB0YXJnZXROb3VuOiAnTWF5YScsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIFwiTWF5YVwiIGFscmVhZHkgbmFtZXMgdGhlIGV4YWN0IHBlcnNvbi4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiTWF5YVwiIGlzIGFscmVhZHkgYSBzcGVjaWZpYyBwZXJzb24sIHNvIFwid2hvIHdvcmUgYSByZWQgaGF0XCIgaXMgZXh0cmEgaW5mbyBcdTIwMTQgd3JhcCBpbiBjb21tYXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzEtMycsXG4gICAgICAgIHByZWZpeDogJ1RoZSBiYWtlcicsXG4gICAgICAgIGNsYXVzZUJvZHk6ICd3aG8gbGl2ZXMgbmV4dCBkb29yJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICAgICAgc3VmZml4OiAnbWFrZXMgc291cmRvdWdoLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgICAgICB0YXJnZXROb3VuOiAnVGhlIGJha2VyJyxcbiAgICAgICAgY29yZUhpbnQ6ICdXaGljaCBiYWtlcj8gV2UgbmVlZCB0aGUgY2xhdXNlIHRvIGlkZW50aWZ5IHRoZW0hJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIndobyBsaXZlcyBuZXh0IGRvb3JcIiBzcGVjaWZpZXMgd2hpY2ggYmFrZXIgXHUyMDE0IEVzc2VudGlhbCwgc28gTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBsZXZlbDogMixcbiAgICB0aXRsZTogJ05hbWVkIHZzLiBHZW5lcmFsJyxcbiAgICBlbnZpcm9ubWVudDogJ3dvcmtzaG9wJyxcbiAgICB3aW5kU3RyZW5ndGg6IDAsXG4gICAgZ3VzdEludGVydmFsU2VjOiAwLFxuICAgIHB1enpsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3Mi0xJyxcbiAgICAgICAgcHJlZml4OiAnRHIuIFBhdGVsJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dobyB0ZWFjaGVzIHJvYm90aWNzJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICAgICAgc3VmZml4OiAnYnVpbHQgdGhlIGNyYW5lLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ0RyLiBQYXRlbCcsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIFwiRHIuIFBhdGVsXCIgYWxyZWFkeSBpZGVudGlmaWVzIHRoZSBleGFjdCBwZXJzb24uJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdCZWNhdXNlIFwiRHIuIFBhdGVsXCIgaXMgYSBwcm9wZXIgbmFtZSwgXCJ3aG8gdGVhY2hlcyByb2JvdGljc1wiIGlzIE5vbmVzc2VudGlhbCBcdTIwMTQgd3JhcCBpbiBjb21tYXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzItMicsXG4gICAgICAgIHByZWZpeDogJ0F0aGxldGVzJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dobyBwcmFjdGljZSBkYWlseScsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ2ltcHJvdmUgcXVpY2tseS4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogdHJ1ZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ0F0aGxldGVzJyxcbiAgICAgICAgY29yZUhpbnQ6ICdBbGwgYXRobGV0ZXMsIG9yIG9ubHkgY2VydGFpbiBvbmVzPyBNZWFuaW5nIGNoYW5nZXMhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIndobyBwcmFjdGljZSBkYWlseVwiIG5hcnJvd3MgZG93biB3aGljaCBhdGhsZXRlcyBcdTIwMTQgRXNzZW50aWFsLCBzbyBOTyBjb21tYXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzItMycsXG4gICAgICAgIHByZWZpeDogJ1VuY2xlIExlbycsXG4gICAgICAgIGNsYXVzZUJvZHk6ICd3aG8gbG92ZXMgc2FpbGluZycsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ3JlcGFpcmVkIHRoZSBtYXN0LicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ1VuY2xlIExlbycsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIFwiVW5jbGUgTGVvXCIgYWxyZWFkeSBuYW1lcyB0aGUgZXhhY3QgcGVyc29uLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJ3aG8gbG92ZXMgc2FpbGluZ1wiIGFkZHMgYm9udXMgZGV0YWlsIGFib3V0IFVuY2xlIExlbyBcdTIwMTQgTm9uZXNzZW50aWFsLCB3cmFwIGluIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbGV2ZWw6IDMsXG4gICAgdGl0bGU6ICdUaGF0IHZzLiBXaGljaCBTd2l0Y2gnLFxuICAgIGVudmlyb25tZW50OiAnd29ya3Nob3AnLFxuICAgIHdpbmRTdHJlbmd0aDogMCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDAsXG4gICAgcHV6emxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3czLTEnLFxuICAgICAgICBwcmVmaXg6ICdUaGUgd2Fnb24nLFxuICAgICAgICBjbGF1c2VCb2R5OiAnaGFzIGEgYnJva2VuIHdoZWVsJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3doaWNoJyxcbiAgICAgICAgc3VmZml4OiAnaXMgaW4gdGhlIHNoZWQuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IHRydWUsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgd2Fnb24nLFxuICAgICAgICBjb3JlSGludDogJ1doaWNoIHdhZ29uPyBFc3NlbnRpYWwgY2xhdXNlcyB1c2UgXCJ0aGF0XCIgd2l0aCBOTyBjb21tYXMuJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdFc3NlbnRpYWwgb2JqZWN0IGNsYXVzZTogdXNlIFwidGhhdFwiIGFuZCBOTyBjb21tYXMgdG8gaWRlbnRpZnkgd2hpY2ggd2Fnb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzMtMicsXG4gICAgICAgIHByZWZpeDogJ1RoZSBFaWZmZWwgVG93ZXInLFxuICAgICAgICBjbGF1c2VCb2R5OiAnc3RhbmRzIGluIFBhcmlzJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3RoYXQnLFxuICAgICAgICBzdWZmaXg6ICdnbG93cyBhdCBuaWdodC4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogZmFsc2UsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgRWlmZmVsIFRvd2VyJyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgRXh0cmEgZGV0YWlsIHVzZXMgY29tbWFzICsgXCJ3aGljaFwiLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJUaGUgRWlmZmVsIFRvd2VyXCIgaXMgdW5pcXVlIFx1MjAxNCBOb25lc3NlbnRpYWwgY2xhdXNlcyB1c2UgXCJ3aGljaFwiIHdyYXBwZWQgaW4gY29tbWFzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3czLTMnLFxuICAgICAgICBwcmVmaXg6ICdUaGUga2V5JyxcbiAgICAgICAgY2xhdXNlQm9keTogJ29wZW5zIHRoZSB2YXVsdCcsXG4gICAgICAgIGhhc1RoYXRXaGljaDogdHJ1ZSxcbiAgICAgICAgZGVmYXVsdFByb25vdW46ICd3aGljaCcsXG4gICAgICAgIHN1ZmZpeDogJ2hhbmdzIGJ5IHRoZSBkb29yLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgICAgICB0YXJnZXROb3VuOiAnVGhlIGtleScsXG4gICAgICAgIGNvcmVIaW50OiAnV2hpY2gga2V5PyBXaXRob3V0IHRoZSBjbGF1c2UsIHlvdSBjb3VsZCBncmFiIHRoZSB3cm9uZyBvbmUhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcInRoYXQgb3BlbnMgdGhlIHZhdWx0XCIgaWRlbnRpZmllcyB0aGUgZXhhY3Qga2V5IFx1MjAxNCBFc3NlbnRpYWw6IHVzZSBcInRoYXRcIiwgTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBsZXZlbDogNCxcbiAgICB0aXRsZTogJ1dvcmtzaG9wIENlcnRpZmljYXRpb24nLFxuICAgIGVudmlyb25tZW50OiAnd29ya3Nob3AnLFxuICAgIHdpbmRTdHJlbmd0aDogMCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDAsXG4gICAgcHV6emxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3c0LTEnLFxuICAgICAgICBwcmVmaXg6ICdNYXJzJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ29yYml0cyBuZWFyIEVhcnRoJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3RoYXQnLFxuICAgICAgICBzdWZmaXg6ICdoYXMgcmVkIGR1c3QuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IGZhbHNlLFxuICAgICAgICB0YXJnZXROb3VuOiAnTWFycycsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIFwiTWFyc1wiIGlzIGFscmVhZHkgb25lIHNwZWNpZmljIHBsYW5ldC4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1Byb3BlciBub3VuIFwiTWFyc1wiIG5lZWRzIG5vIG5hcnJvd2luZyBcdTIwMTQgTm9uZXNzZW50aWFsOiBjb21tYXMgKyBcIndoaWNoXCIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzQtMicsXG4gICAgICAgIHByZWZpeDogJ0Jvb2tzJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ2hhdmUgbWlzc2luZyBwYWdlcycsXG4gICAgICAgIGhhc1RoYXRXaGljaDogdHJ1ZSxcbiAgICAgICAgZGVmYXVsdFByb25vdW46ICd3aGljaCcsXG4gICAgICAgIHN1ZmZpeDogJ2dvIHRvIHJlcGFpci4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogdHJ1ZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ0Jvb2tzJyxcbiAgICAgICAgY29yZUhpbnQ6ICdBbGwgYm9va3MsIG9yIG9ubHkgZGFtYWdlZCBvbmVzPyBDb3JlIG1lYW5pbmcgYnJlYWtzIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnV2l0aG91dCB0aGUgY2xhdXNlLCBpdCBzYXlzIEFMTCBib29rcyBnbyB0byByZXBhaXIhIEVzc2VudGlhbDogXCJ0aGF0XCIsIE5PIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3NC0zJyxcbiAgICAgICAgcHJlZml4OiAnTXkgb2xkZXN0IGJyb3RoZXInLFxuICAgICAgICBjbGF1c2VCb2R5OiAnd2hvIHBsYXlzIGNlbGxvJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICAgICAgc3VmZml4OiAndG91cmVkIEphcGFuLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ015IG9sZGVzdCBicm90aGVyJyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgWW91IGNhbiBvbmx5IGhhdmUgb25lIG9sZGVzdCBicm90aGVyLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJNeSBvbGRlc3QgYnJvdGhlclwiIGFscmVhZHkgaWRlbnRpZmllcyBvbmUgdW5pcXVlIHBlcnNvbiBcdTIwMTQgTm9uZXNzZW50aWFsOiB3cmFwIGluIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PSBPVVRET09SIENPVVJTRVMgKExldmVscyA1XHUyMDEzMTAsIHdpdGggV2luZCBHdXN0cyEpID09PVxuICB7XG4gICAgbGV2ZWw6IDUsXG4gICAgdGl0bGU6ICdCcmVlenkgUmFpbCBZYXJkJyxcbiAgICBlbnZpcm9ubWVudDogJ291dGRvb3InLFxuICAgIHdpbmRTdHJlbmd0aDogMC40MixcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDQuNSxcbiAgICBwdXp6bGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbzUtMScsXG4gICAgICAgIHByZWZpeDogJ1RoZSBicmlkZ2UnLFxuICAgICAgICBjbGF1c2VCb2R5OiAnc3BhbnMgdGhlIGdvcmdlJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3doaWNoJyxcbiAgICAgICAgc3VmZml4OiAnbmVlZHMgZnJlc2ggcGFpbnQuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IHRydWUsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgYnJpZGdlJyxcbiAgICAgICAgY29yZUhpbnQ6ICdXaGljaCBicmlkZ2U/IFRoZSBjbGF1c2Ugc3BlY2lmaWVzIHdoaWNoIHN0cnVjdHVyZSEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1widGhhdCBzcGFucyB0aGUgZ29yZ2VcIiB0ZWxscyB1cyB3aGljaCBicmlkZ2UgXHUyMDE0IEVzc2VudGlhbDogXCJ0aGF0XCIsIE5PIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvNS0yJyxcbiAgICAgICAgcHJlZml4OiAnTW91bnQgUmFpbmllcicsXG4gICAgICAgIGNsYXVzZUJvZHk6ICdyaXNlcyBpbiBXYXNoaW5ndG9uJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3RoYXQnLFxuICAgICAgICBzdWZmaXg6ICd3ZWFycyBzbm93LicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ01vdW50IFJhaW5pZXInLFxuICAgICAgICBjb3JlSGludDogJ1N0aWxsIGNsZWFyISBcIk1vdW50IFJhaW5pZXJcIiBpcyBhbHJlYWR5IGEgdW5pcXVlIHBlYWsuJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIk1vdW50IFJhaW5pZXJcIiBpcyBhIHByb3BlciBuYW1lIFx1MjAxNCBOb25lc3NlbnRpYWw6IGNvbW1hcyArIFwid2hpY2hcIi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvNS0zJyxcbiAgICAgICAgcHJlZml4OiAnUGFzc2VuZ2VycycsXG4gICAgICAgIGNsYXVzZUJvZHk6ICd3aG8gaG9sZCBleHByZXNzIHBhc3NlcycsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ2JvYXJkIGZpcnN0LicsXG4gICAgICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgICAgICB0YXJnZXROb3VuOiAnUGFzc2VuZ2VycycsXG4gICAgICAgIGNvcmVIaW50OiAnTm90IGFsbCBwYXNzZW5nZXJzISBPbmx5IHRoZSBvbmVzIHdpdGggZXhwcmVzcyBwYXNzZXMuJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIndobyBob2xkIGV4cHJlc3MgcGFzc2VzXCIgcmVzdHJpY3RzIHdoaWNoIHBhc3NlbmdlcnMgYm9hcmQgZmlyc3QgXHUyMDE0IEVzc2VudGlhbCwgTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBsZXZlbDogNixcbiAgICB0aXRsZTogJ0Nyb3Nzd2luZCBTcGFuJyxcbiAgICBlbnZpcm9ubWVudDogJ291dGRvb3InLFxuICAgIHdpbmRTdHJlbmd0aDogMC41OCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDQuMCxcbiAgICBwdXp6bGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbzYtMScsXG4gICAgICAgIHByZWZpeDogJ091ciBzY2hvb2wgbGlicmFyeScsXG4gICAgICAgIGNsYXVzZUJvZHk6ICd3YXMgYnVpbHQgaW4gMTkyMCcsXG4gICAgICAgIGhhc1RoYXRXaGljaDogdHJ1ZSxcbiAgICAgICAgZGVmYXVsdFByb25vdW46ICd0aGF0JyxcbiAgICAgICAgc3VmZml4OiAnaGFzIG9hayBzaGVsdmVzLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ091ciBzY2hvb2wgbGlicmFyeScsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIFwiT3VyIHNjaG9vbCBsaWJyYXJ5XCIgaXMgb25lIHNwZWNpZmljIHBsYWNlLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlcmUgaXMgb25seSBvbmUgc2Nob29sIGxpYnJhcnksIHNvIHRoZSB5ZWFyIGlzIGV4dHJhIGluZm8gXHUyMDE0IGNvbW1hcyArIFwid2hpY2hcIi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvNi0yJyxcbiAgICAgICAgcHJlZml4OiAnVGhlIGJsdWVwcmludCcsXG4gICAgICAgIGNsYXVzZUJvZHk6ICdzaG93cyB0aGUgd2lyaW5nJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3doaWNoJyxcbiAgICAgICAgc3VmZml4OiAnaXMgb24gdGhlIGRlc2suJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IHRydWUsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgYmx1ZXByaW50JyxcbiAgICAgICAgY29yZUhpbnQ6ICdXaGljaCBibHVlcHJpbnQ/IFRoZXJlIGFyZSBtYW55IHJvbGxlZCB1cCBpbiB0aGUgeWFyZCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1widGhhdCBzaG93cyB0aGUgd2lyaW5nXCIgaWRlbnRpZmllcyB0aGUgbmVlZGVkIGJsdWVwcmludCBcdTIwMTQgRXNzZW50aWFsOiBcInRoYXRcIiwgTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ282LTMnLFxuICAgICAgICBwcmVmaXg6ICdDYXB0YWluIE9ydGl6JyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dobyBjaGFydGVkIHRoZSBjb3ZlJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICAgICAgc3VmZml4OiAncmFuZyB0aGUgYmVsbC4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogZmFsc2UsXG4gICAgICAgIHRhcmdldE5vdW46ICdDYXB0YWluIE9ydGl6JyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgXCJDYXB0YWluIE9ydGl6XCIgYWxyZWFkeSBuYW1lcyB0aGUgcGVyc29uLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnUHJvcGVyIG5hbWUgXCJDYXB0YWluIE9ydGl6XCIgbWFrZXMgdGhlIGNsYXVzZSBleHRyYSBcdTIwMTQgd3JhcCBpbiBjb21tYXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGxldmVsOiA3LFxuICAgIHRpdGxlOiAnVGltYmVyIFRyZXN0bGUnLFxuICAgIGVudmlyb25tZW50OiAnb3V0ZG9vcicsXG4gICAgd2luZFN0cmVuZ3RoOiAwLjcsXG4gICAgZ3VzdEludGVydmFsU2VjOiAzLjYsXG4gICAgcHV6emxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ283LTEnLFxuICAgICAgICBwcmVmaXg6ICdEb2dzJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ2JhcmsgYWxsIG5pZ2h0JyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3doaWNoJyxcbiAgICAgICAgc3VmZml4OiAnd2FrZSB0aGUgc3RyZWV0LicsXG4gICAgICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgICAgICB0YXJnZXROb3VuOiAnRG9ncycsXG4gICAgICAgIGNvcmVIaW50OiAnTm90IGFsbCBkb2dzISBPbmx5IHRoZSBvbmVzIHRoYXQgYmFyayBhbGwgbmlnaHQuJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdSZXN0cmljdHMgXCJEb2dzXCIgdG8gYSBzcGVjaWZpYyBncm91cCBcdTIwMTQgRXNzZW50aWFsOiBcInRoYXRcIiwgTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ283LTInLFxuICAgICAgICBwcmVmaXg6ICdNeSBiZWFnbGUgUGlwJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dobyBsb3ZlcyBjaGFzaW5nIGxlYXZlcycsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ25hcHMgYXQgbm9vbi4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogZmFsc2UsXG4gICAgICAgIHRhcmdldE5vdW46ICdNeSBiZWFnbGUgUGlwJyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgXCJNeSBiZWFnbGUgUGlwXCIgYWxyZWFkeSBuYW1lcyB0aGUgZXhhY3QgZG9nLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJQaXBcIiB1bmlxdWVseSBpZGVudGlmaWVzIHRoZSBkb2cgXHUyMDE0IE5vbmVzc2VudGlhbDogd3JhcCBpbiBjb21tYXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbzctMycsXG4gICAgICAgIHByZWZpeDogJ1RoZSB0cmFpbicsXG4gICAgICAgIGNsYXVzZUJvZHk6ICdsZWF2ZXMgYXQgc2V2ZW4nLFxuICAgICAgICBoYXNUaGF0V2hpY2g6IHRydWUsXG4gICAgICAgIGRlZmF1bHRQcm9ub3VuOiAnd2hpY2gnLFxuICAgICAgICBzdWZmaXg6ICdzdG9wcyBpbiBEb3Zlci4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogdHJ1ZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ1RoZSB0cmFpbicsXG4gICAgICAgIGNvcmVIaW50OiAnV2hpY2ggdHJhaW4/IEVzc2VudGlhbCB0byBrbm93IHdoaWNoIGRlcGFydHVyZSEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1widGhhdCBsZWF2ZXMgYXQgc2V2ZW5cIiBuYXJyb3dzIGRvd24gd2hpY2ggdHJhaW4gXHUyMDE0IEVzc2VudGlhbDogXCJ0aGF0XCIsIE5PIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbGV2ZWw6IDgsXG4gICAgdGl0bGU6ICdHYWxlLUZvcmNlIEdhbnRyeScsXG4gICAgZW52aXJvbm1lbnQ6ICdvdXRkb29yJyxcbiAgICB3aW5kU3RyZW5ndGg6IDAuODQsXG4gICAgZ3VzdEludGVydmFsU2VjOiAzLjIsXG4gICAgcHV6emxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ284LTEnLFxuICAgICAgICBwcmVmaXg6ICdUaGUgTmlsZSBSaXZlcicsXG4gICAgICAgIGNsYXVzZUJvZHk6ICdmbG93cyBub3J0aHdhcmQnLFxuICAgICAgICBoYXNUaGF0V2hpY2g6IHRydWUsXG4gICAgICAgIGRlZmF1bHRQcm9ub3VuOiAndGhhdCcsXG4gICAgICAgIHN1ZmZpeDogJ2ZlZWRzIEVneXB0LicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ1RoZSBOaWxlIFJpdmVyJyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgXCJUaGUgTmlsZSBSaXZlclwiIGlzIGFscmVhZHkgb25lIHVuaXF1ZSByaXZlci4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1Byb3BlciBnZW9ncmFwaGljIG5hbWUgXHUyMDE0IE5vbmVzc2VudGlhbDogY29tbWFzICsgXCJ3aGljaFwiLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ284LTInLFxuICAgICAgICBwcmVmaXg6ICdBbnkgY3JhbmUnLFxuICAgICAgICBjbGF1c2VCb2R5OiAnbGlmdHMgc3RlZWwgYmVhbXMnLFxuICAgICAgICBoYXNUaGF0V2hpY2g6IHRydWUsXG4gICAgICAgIGRlZmF1bHRQcm9ub3VuOiAnd2hpY2gnLFxuICAgICAgICBzdWZmaXg6ICduZWVkcyBpbnNwZWN0aW9ucy4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogdHJ1ZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ0FueSBjcmFuZScsXG4gICAgICAgIGNvcmVIaW50OiAnV2hpY2ggY3JhbmVzPyBUaGUgY2xhdXNlIGRlZmluZXMgdGhlIGV4YWN0IGNhdGVnb3J5IScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJ0aGF0IGxpZnRzIHN0ZWVsIGJlYW1zXCIgZGVmaW5lcyB3aGljaCBjcmFuZXMgXHUyMDE0IEVzc2VudGlhbDogXCJ0aGF0XCIsIE5PIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvOC0zJyxcbiAgICAgICAgcHJlZml4OiAnTXMuIFZhbmNlJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dob3NlIHNrZXRjaGVzIHdvbiBnb2xkJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICAgICAgc3VmZml4OiAnbGVhZHMgdGhlIHRvdXIuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IGZhbHNlLFxuICAgICAgICB0YXJnZXROb3VuOiAnTXMuIFZhbmNlJyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgXCJNcy4gVmFuY2VcIiBhbHJlYWR5IGlkZW50aWZpZXMgdGhlIHBlcnNvbi4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wid2hvc2Ugc2tldGNoZXMgd29uIGdvbGRcIiBhZGRzIGV4dHJhIGluZm8gYWJvdXQgTXMuIFZhbmNlIFx1MjAxNCB3cmFwIGluIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbGV2ZWw6IDksXG4gICAgdGl0bGU6ICdCbHVlcHJpbnQgTWFzdGVyeScsXG4gICAgZW52aXJvbm1lbnQ6ICdvdXRkb29yJyxcbiAgICB3aW5kU3RyZW5ndGg6IDAuOTIsXG4gICAgZ3VzdEludGVydmFsU2VjOiAyLjksXG4gICAgcHV6emxlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ285LTEnLFxuICAgICAgICBwcmVmaXg6ICdTdHVkZW50cycsXG4gICAgICAgIGNsYXVzZUJvZHk6ICd3aG9zZSBmb3JtcyBhcmUgc2lnbmVkJyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICAgICAgc3VmZml4OiAnbWF5IGJvYXJkLicsXG4gICAgICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgICAgICB0YXJnZXROb3VuOiAnU3R1ZGVudHMnLFxuICAgICAgICBjb3JlSGludDogJ09ubHkgdGhvc2Ugd2l0aCBzaWduZWQgZm9ybXMhIENvcmUgcnVsZSBicmVha3Mgd2l0aG91dCBpdC4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1NwZWNpZmllcyB3aGljaCBzdHVkZW50cyBtYXkgYm9hcmQgXHUyMDE0IEVzc2VudGlhbDogTk8gY29tbWFzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ285LTInLFxuICAgICAgICBwcmVmaXg6ICdNeSBtb3RoZXInLFxuICAgICAgICBjbGF1c2VCb2R5OiAnd2hvIGRlc2lnbmVkIHRoaXMgYXJjaCcsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ3Nwb2tlIHRvZGF5LicsXG4gICAgICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICAgICAgdGFyZ2V0Tm91bjogJ015IG1vdGhlcicsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIFwiTXkgbW90aGVyXCIgdW5pcXVlbHkgaWRlbnRpZmllcyB0aGUgcGVyc29uLicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJNeSBtb3RoZXJcIiBpcyBhbHJlYWR5IHNwZWNpZmljIFx1MjAxNCBOb25lc3NlbnRpYWw6IHdyYXAgaW4gY29tbWFzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ285LTMnLFxuICAgICAgICBwcmVmaXg6ICdUaGUgY29tcGFzcycsXG4gICAgICAgIGNsYXVzZUJvZHk6ICdwb2ludHMgdG8gdHJ1ZSBub3J0aCcsXG4gICAgICAgIGhhc1RoYXRXaGljaDogdHJ1ZSxcbiAgICAgICAgZGVmYXVsdFByb25vdW46ICd3aGljaCcsXG4gICAgICAgIHN1ZmZpeDogJ2Nvc3RzIG1vcmUuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IHRydWUsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgY29tcGFzcycsXG4gICAgICAgIGNvcmVIaW50OiAnV2hpY2ggY29tcGFzcz8gRGlzdGluZ3Vpc2hlcyBpdCBmcm9tIG1hZ25ldGljIG9uZXMhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdFc3NlbnRpYWwgZGlzdGluY3Rpb24gYW1vbmcgY29tcGFzc2VzIFx1MjAxNCB1c2UgXCJ0aGF0XCIgYW5kIE5PIGNvbW1hcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbGV2ZWw6IDEwLFxuICAgIHRpdGxlOiAnR3JhbmQgQnJpZGdlIEZpbmFsZScsXG4gICAgZW52aXJvbm1lbnQ6ICdvdXRkb29yJyxcbiAgICB3aW5kU3RyZW5ndGg6IDEuMCxcbiAgICBndXN0SW50ZXJ2YWxTZWM6IDIuNixcbiAgICBwdXp6bGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbzEwLTEnLFxuICAgICAgICBwcmVmaXg6ICdUaGUgR29sZGVuIEdhdGUgQnJpZGdlJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ29wZW5lZCBpbiAxOTM3JyxcbiAgICAgICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgICAgICBkZWZhdWx0UHJvbm91bjogJ3RoYXQnLFxuICAgICAgICBzdWZmaXg6ICdpcyBwYWludGVkIG9yYW5nZS4nLFxuICAgICAgICBpc0Vzc2VudGlhbDogZmFsc2UsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgR29sZGVuIEdhdGUgQnJpZGdlJyxcbiAgICAgICAgY29yZUhpbnQ6ICdTdGlsbCBjbGVhciEgRmFtb3VzIHVuaXF1ZSBsYW5kbWFyay4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1VuaXF1ZSBwcm9wZXIgbGFuZG1hcmsgXHUyMDE0IE5vbmVzc2VudGlhbDogY29tbWFzICsgXCJ3aGljaFwiLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ28xMC0yJyxcbiAgICAgICAgcHJlZml4OiAnVGhlIGNhYmxlJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ2hvbGRzIHRoZSBjZW50ZXIgc3BhbicsXG4gICAgICAgIGhhc1RoYXRXaGljaDogdHJ1ZSxcbiAgICAgICAgZGVmYXVsdFByb25vdW46ICd3aGljaCcsXG4gICAgICAgIHN1ZmZpeDogJ2lzIGJyYWlkZWQgc3RlZWwuJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IHRydWUsXG4gICAgICAgIHRhcmdldE5vdW46ICdUaGUgY2FibGUnLFxuICAgICAgICBjb3JlSGludDogJ1doaWNoIGNhYmxlPyBFc3NlbnRpYWwgdG8gaWRlbnRpZnkgdGhlIG1haW4gY2FibGUhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdJZGVudGlmaWVzIHdoaWNoIGNhYmxlIFx1MjAxNCBFc3NlbnRpYWw6IFwidGhhdFwiLCBOTyBjb21tYXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbzEwLTMnLFxuICAgICAgICBwcmVmaXg6ICdDaGllZiBFbmdpbmVlciBTYXRvJyxcbiAgICAgICAgY2xhdXNlQm9keTogJ3dobyBpbnNwZWN0ZWQgZXZlcnkgYm9sdCcsXG4gICAgICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgICAgIHN1ZmZpeDogJ3N0YW1wZWQgdGhlIHBsYW4uJyxcbiAgICAgICAgaXNFc3NlbnRpYWw6IGZhbHNlLFxuICAgICAgICB0YXJnZXROb3VuOiAnQ2hpZWYgRW5naW5lZXIgU2F0bycsXG4gICAgICAgIGNvcmVIaW50OiAnU3RpbGwgY2xlYXIhIE5hbWVkIHBlcnNvbiBuZWVkcyBubyByZXN0cmljdGlvbi4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1Byb3BlciBuYW1lICsgdGl0bGUgbWFrZXMgdGhlIGNsYXVzZSBleHRyYSBkZXRhaWwgXHUyMDE0IHdyYXAgaW4gY29tbWFzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR09MREVOX1JVU0hfUE9PTDogQ2xhdXNlUHV6emxlW10gPSBbXG4gIHtcbiAgICBpZDogJ2dyLTEnLFxuICAgIHByZWZpeDogJ1RoZSBjbG9jaycsXG4gICAgY2xhdXNlQm9keTogJ2NoaW1lcyBldmVyeSBob3VyJyxcbiAgICBoYXNUaGF0V2hpY2g6IHRydWUsXG4gICAgZGVmYXVsdFByb25vdW46ICd3aGljaCcsXG4gICAgc3VmZml4OiAnaXMgYW50aXF1ZS4nLFxuICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgIHRhcmdldE5vdW46ICdUaGUgY2xvY2snLFxuICAgIGNvcmVIaW50OiAnV2hpY2ggY2xvY2s/IEVzc2VudGlhbCEnLFxuICAgIGV4cGxhbmF0aW9uOiAnRXNzZW50aWFsOiBcInRoYXRcIiwgTk8gY29tbWFzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dyLTInLFxuICAgIHByZWZpeDogJ0p1cGl0ZXInLFxuICAgIGNsYXVzZUJvZHk6ICdpcyB0aGUgbGFyZ2VzdCBwbGFuZXQnLFxuICAgIGhhc1RoYXRXaGljaDogdHJ1ZSxcbiAgICBkZWZhdWx0UHJvbm91bjogJ3RoYXQnLFxuICAgIHN1ZmZpeDogJ3NwaW5zIGZhc3QuJyxcbiAgICBpc0Vzc2VudGlhbDogZmFsc2UsXG4gICAgdGFyZ2V0Tm91bjogJ0p1cGl0ZXInLFxuICAgIGNvcmVIaW50OiAnVW5pcXVlIHBsYW5ldCEgU3RpbGwgY2xlYXIuJyxcbiAgICBleHBsYW5hdGlvbjogJ05vbmVzc2VudGlhbDogY29tbWFzICsgXCJ3aGljaFwiLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dyLTMnLFxuICAgIHByZWZpeDogJ1RoZSBwaWxvdCcsXG4gICAgY2xhdXNlQm9keTogJ3dobyBsYW5kZWQgdGhlIGdsaWRlcicsXG4gICAgaGFzVGhhdFdoaWNoOiBmYWxzZSxcbiAgICBzdWZmaXg6ICd3YXZlZCB0byB1cy4nLFxuICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgIHRhcmdldE5vdW46ICdUaGUgcGlsb3QnLFxuICAgIGNvcmVIaW50OiAnV2hpY2ggcGlsb3Q/IEVzc2VudGlhbCEnLFxuICAgIGV4cGxhbmF0aW9uOiAnRXNzZW50aWFsOiBOTyBjb21tYXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ3ItNCcsXG4gICAgcHJlZml4OiAnRWxlbmEnLFxuICAgIGNsYXVzZUJvZHk6ICd3aG8gd29uIHRoZSBjaGVzcyBjdXAnLFxuICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgc3VmZml4OiAnc21pbGVkIHByb3VkbHkuJyxcbiAgICBpc0Vzc2VudGlhbDogZmFsc2UsXG4gICAgdGFyZ2V0Tm91bjogJ0VsZW5hJyxcbiAgICBjb3JlSGludDogJ05hbWVkIHBlcnNvbiEgU3RpbGwgY2xlYXIuJyxcbiAgICBleHBsYW5hdGlvbjogJ05vbmVzc2VudGlhbDogd3JhcCBpbiBjb21tYXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ3ItNScsXG4gICAgcHJlZml4OiAnQ2FycycsXG4gICAgY2xhdXNlQm9keTogJ3J1biBvbiBzb2xhciBwb3dlcicsXG4gICAgaGFzVGhhdFdoaWNoOiB0cnVlLFxuICAgIGRlZmF1bHRQcm9ub3VuOiAnd2hpY2gnLFxuICAgIHN1ZmZpeDogJ2VtaXQgbm8gc21va2UuJyxcbiAgICBpc0Vzc2VudGlhbDogdHJ1ZSxcbiAgICB0YXJnZXROb3VuOiAnQ2FycycsXG4gICAgY29yZUhpbnQ6ICdPbmx5IHNvbGFyIGNhcnMhIEVzc2VudGlhbC4nLFxuICAgIGV4cGxhbmF0aW9uOiAnRXNzZW50aWFsOiBcInRoYXRcIiwgTk8gY29tbWFzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dyLTYnLFxuICAgIHByZWZpeDogJ1RoZSBTYWhhcmEnLFxuICAgIGNsYXVzZUJvZHk6ICdjb3ZlcnMgTm9ydGggQWZyaWNhJyxcbiAgICBoYXNUaGF0V2hpY2g6IHRydWUsXG4gICAgZGVmYXVsdFByb25vdW46ICd0aGF0JyxcbiAgICBzdWZmaXg6ICdpcyB2YXN0LicsXG4gICAgaXNFc3NlbnRpYWw6IGZhbHNlLFxuICAgIHRhcmdldE5vdW46ICdUaGUgU2FoYXJhJyxcbiAgICBjb3JlSGludDogJ1VuaXF1ZSBkZXNlcnQhIFN0aWxsIGNsZWFyLicsXG4gICAgZXhwbGFuYXRpb246ICdOb25lc3NlbnRpYWw6IGNvbW1hcyArIFwid2hpY2hcIi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnci03JyxcbiAgICBwcmVmaXg6ICdUaGUgY29hdCcsXG4gICAgY2xhdXNlQm9keTogJ2hhbmdzIG9uIHRoZSBicmFzcyBob29rJyxcbiAgICBoYXNUaGF0V2hpY2g6IHRydWUsXG4gICAgZGVmYXVsdFByb25vdW46ICd3aGljaCcsXG4gICAgc3VmZml4OiAnaXMgbWluZS4nLFxuICAgIGlzRXNzZW50aWFsOiB0cnVlLFxuICAgIHRhcmdldE5vdW46ICdUaGUgY29hdCcsXG4gICAgY29yZUhpbnQ6ICdXaGljaCBjb2F0PyBFc3NlbnRpYWwhJyxcbiAgICBleHBsYW5hdGlvbjogJ0Vzc2VudGlhbDogXCJ0aGF0XCIsIE5PIGNvbW1hcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnci04JyxcbiAgICBwcmVmaXg6ICdPdXIgcHJpbmNpcGFsJyxcbiAgICBjbGF1c2VCb2R5OiAnd2hvIGxvdmVzIGphenonLFxuICAgIGhhc1RoYXRXaGljaDogZmFsc2UsXG4gICAgc3VmZml4OiAncGxheXMgdHJ1bXBldC4nLFxuICAgIGlzRXNzZW50aWFsOiBmYWxzZSxcbiAgICB0YXJnZXROb3VuOiAnT3VyIHByaW5jaXBhbCcsXG4gICAgY29yZUhpbnQ6ICdPbmUgcHJpbmNpcGFsISBTdGlsbCBjbGVhci4nLFxuICAgIGV4cGxhbmF0aW9uOiAnTm9uZXNzZW50aWFsOiB3cmFwIGluIGNvbW1hcy4nLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL3dvcmtzaG9wX2JnbS5tcDMnLFxuICBsaWZ0X3VwOiAnYXNzZXRzL2F1ZGlvL2xpZnRfdXAud2F2JyxcbiAgbGlmdF9kb3duOiAnYXNzZXRzL2F1ZGlvL2xpZnRfZG93bi53YXYnLFxuICBjb21tYV9zbmFwOiAnYXNzZXRzL2F1ZGlvL2NvbW1hX3NuYXAud2F2JyxcbiAgdG9nZ2xlX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3RvZ2dsZV9jbGljay53YXYnLFxuICBzdGFtcF9zdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3N0YW1wX3N1Y2Nlc3Mud2F2JyxcbiAgc3RhbXBfZXJyb3I6ICdhc3NldHMvYXVkaW8vc3RhbXBfZXJyb3Iud2F2JyxcbiAgd2luZF9ndXN0OiAnYXNzZXRzL2F1ZGlvL3dpbmRfZ3VzdC53YXYnLFxuICBydXNoX2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vcnVzaF9mYW5mYXJlLndhdicsXG4gIHVwZ3JhZGVfYnV5OiAnYXNzZXRzL2F1ZGlvL3VwZ3JhZGVfYnV5LndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjbGF1c2VfY3JhbmVfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgbG9hZCBlcnJvcnMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleToga2V5b2YgdHlwZW9mIFRSQUNLUywgdm9sdW1lID0gMC43Miwgaml0dGVyID0gMC4wNCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgdm9sdW1lLCBqaXR0ZXIgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSwgVXBncmFkZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2NsYXVzZV9jcmFuZV9zYXZlX3YxJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkTGV2ZWw6IDEsXG4gIGNvbXBsZXRlZExldmVsczogW10sXG4gIGhpZ2hTY29yZTogMCxcbiAgY29pbnM6IDAsXG4gIGJlc3RTdHJlYWs6IDAsXG4gIHVwZ3JhZGVzOiB7XG4gICAgc3RhYmlsaXplckhvb2s6IGZhbHNlLFxuICAgIHF1aWNrV2luY2g6IGZhbHNlLFxuICAgIGJsdWVwcmludE1hZ25pZmllcjogZmFsc2UsXG4gIH0sXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG4gIGNvbnN0IHJhd1VwZ3JhZGVzID0gcmF3LnVwZ3JhZGVzICYmIHR5cGVvZiByYXcudXBncmFkZXMgPT09ICdvYmplY3QnID8gcmF3LnVwZ3JhZGVzIDogKHt9IGFzIFBhcnRpYWw8UmVjb3JkPFVwZ3JhZGVJZCwgYm9vbGVhbj4+KTtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHVubG9ja2VkTGV2ZWw6IE51bWJlci5pc0Zpbml0ZShyYXcudW5sb2NrZWRMZXZlbCkgPyBNYXRoLm1heCgxLCBNYXRoLm1pbigxMCwgTnVtYmVyKHJhdy51bmxvY2tlZExldmVsKSkpIDogMSxcbiAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZExldmVscylcbiAgICAgID8gcmF3LmNvbXBsZXRlZExldmVscy5maWx0ZXIoKG4pOiBuIGlzIG51bWJlciA9PiBOdW1iZXIuaXNGaW5pdGUobikpXG4gICAgICA6IFtdLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgY29pbnM6IE51bWJlci5pc0Zpbml0ZShyYXcuY29pbnMpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5jb2lucykpIDogMCxcbiAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTdHJlYWspID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5iZXN0U3RyZWFrKSkgOiAwLFxuICAgIHVwZ3JhZGVzOiB7XG4gICAgICBzdGFiaWxpemVySG9vazogQm9vbGVhbihyYXdVcGdyYWRlcy5zdGFiaWxpemVySG9vayksXG4gICAgICBxdWlja1dpbmNoOiBCb29sZWFuKHJhd1VwZ3JhZGVzLnF1aWNrV2luY2gpLFxuICAgICAgYmx1ZXByaW50TWFnbmlmaWVyOiBCb29sZWFuKHJhd1VwZ3JhZGVzLmJsdWVwcmludE1hZ25pZmllciksXG4gICAgfSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IGdldFNuYXBzaG90KCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBDbGF1c2VQdXp6bGUsIEVudmlyb25tZW50VHlwZSwgVXBncmFkZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lVmlzdWFsU3RhdGUge1xuICBlbnZpcm9ubWVudDogRW52aXJvbm1lbnRUeXBlO1xuICBwdXp6bGU6IENsYXVzZVB1enpsZTtcbiAgaXNIb2lzdGVkOiBib29sZWFuO1xuICBjb21tYXNPbjogYm9vbGVhbjtcbiAgc2VsZWN0ZWRQcm9ub3VuOiAndGhhdCcgfCAnd2hpY2gnO1xuICB3aW5kU3RyZW5ndGg6IG51bWJlcjtcbiAgZ3VzdEludGVydmFsU2VjOiBudW1iZXI7XG4gIGdvbGRlblJ1c2hBY3RpdmU6IGJvb2xlYW47XG4gIHVwZ3JhZGVzOiBSZWNvcmQ8VXBncmFkZUlkLCBib29sZWFuPjtcbiAgb25XaW5kR3VzdD86ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBXaW5kU3RyZWFrIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGxlbjogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgV29ya3Nob3BTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdXb3Jrc2hvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZ091dGRvb3IhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcnVzaFRpbnRPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcblxuICBwcml2YXRlIGdhbnRyeUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjYWJsZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0cmFja0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3aW5kR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdhdWdlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZsYXNoR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgdHJvbGxleVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBob29rU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG9wZXJhdG9yU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0YW1wU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIC8vIFNlbnRlbmNlIGJsb2NrIGNvbnRhaW5lcnNcbiAgcHJpdmF0ZSBwcmVmaXhDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHByZWZpeEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHByZWZpeFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHN1ZmZpeENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc3VmZml4QmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3VmZml4VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgY2xhdXNlQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBjbGF1c2VCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjbGF1c2VUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBsZWZ0Q29tbWFDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGxlZnRDb21tYUJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxlZnRDb21tYVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHJpZ2h0Q29tbWFDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHJpZ2h0Q29tbWFCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByaWdodENvbW1hVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIEZ1bGNydW0gTWVhbmluZyBJbnRlZ3JpdHkgR2F1Z2UgbGFiZWxzXG4gIHByaXZhdGUgZ2F1Z2VUaXRsZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBnYXVnZUhpbnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgd2luZEJhZGdlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGdhbnRyeVkgPSAxMjA7XG4gIHByaXZhdGUgdHJhY2tZID0gNDIwO1xuICBwcml2YXRlIGhvaXN0ZWRPZmZzZXRZID0gMTU1O1xuXG4gIC8vIEJsb2NrIGRpbWVuc2lvbnNcbiAgcHJpdmF0ZSBwcmVmaXhXID0gMTgwO1xuICBwcml2YXRlIGNsYXVzZVcgPSAyODA7XG4gIHByaXZhdGUgc3VmZml4VyA9IDE4MDtcbiAgcHJpdmF0ZSBibG9ja0ggPSA2ODtcblxuICAvLyBEeW5hbWljIGFuaW1hdGlvbiB2YWx1ZXNcbiAgcHJpdmF0ZSBsaWZ0UHJvZ3Jlc3MgPSAwOyAvLyAwID0gc2VhdGVkIG9uIHRyYWNrLCAxID0gaG9pc3RlZCB1cFxuICBwcml2YXRlIHRhcmdldExpZnQgPSAwO1xuICBwcml2YXRlIGNvbW1hUHJvZ3Jlc3MgPSAwOyAvLyAwID0gcmV0cmFjdGVkLCAxID0gc25hcHBlZCB0aWdodFxuICBwcml2YXRlIHRhcmdldENvbW1hID0gMDtcbiAgcHJpdmF0ZSBnYXVnZVRpbHQgPSAwOyAvLyAwID0gbGV2ZWwsIC0xID0gYnJva2VuIHRpbHRcbiAgcHJpdmF0ZSB0YXJnZXRHYXVnZVRpbHQgPSAwO1xuICBwcml2YXRlIGZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGZsYXNoQ29sb3IgPSAweGYyYzk2YjtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBXaW5kIHBoeXNpY3NcbiAgcHJpdmF0ZSB3aW5kVGltZXIgPSAwO1xuICBwcml2YXRlIHdpbmRBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aW5kQWN0aXZlUmVtYWluaW5nID0gMDtcbiAgcHJpdmF0ZSB3aW5kRGlyID0gMTtcbiAgcHJpdmF0ZSBzd2F5QW5nbGUgPSAwO1xuICBwcml2YXRlIHN3YXlWZWwgPSAwO1xuICBwcml2YXRlIHdpbmRTdHJlYWtzOiBXaW5kU3RyZWFrW10gPSBbXTtcblxuICAvLyBDdXJyZW50IHZpc3VhbCBzdGF0ZVxuICBwcml2YXRlIHZpc1N0YXRlOiBTY2VuZVZpc3VhbFN0YXRlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dvcmtzaG9wU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldE9uUmVhZHkoY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGNiO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ193b3Jrc2hvcCcsICdhc3NldHMvYmFja2dyb3VuZHMvd29ya3Nob3BfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19vdXRkb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9vdXRkb29yX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3JhbmVfdHJvbGxleScsICdhc3NldHMvc3ByaXRlcy9jcmFuZV90cm9sbGV5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3JhbmVfaG9vaycsICdhc3NldHMvc3ByaXRlcy9jcmFuZV9ob29rLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3JhbmVfaG9va19zdGFiaWxpemVyJywgJ2Fzc2V0cy9zcHJpdGVzL2NyYW5lX2hvb2tfc3RhYmlsaXplci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ29wZXJhdG9yJywgJ2Fzc2V0cy9zcHJpdGVzL29wZXJhdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmx1ZXByaW50X3N0YW1wJywgJ2Fzc2V0cy9zcHJpdGVzL2JsdWVwcmludF9zdGFtcC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBhbmltYXRpb24gc3RhdGVcbiAgICB0aGlzLmxpZnRQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy50YXJnZXRMaWZ0ID0gMDtcbiAgICB0aGlzLmNvbW1hUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMudGFyZ2V0Q29tbWEgPSAwO1xuICAgIHRoaXMuZ2F1Z2VUaWx0ID0gMDtcbiAgICB0aGlzLnRhcmdldEdhdWdlVGlsdCA9IDA7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLnN3YXlBbmdsZSA9IDA7XG4gICAgdGhpcy5zd2F5VmVsID0gMDtcbiAgICB0aGlzLndpbmRUaW1lciA9IDA7XG4gICAgdGhpcy53aW5kQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy53aW5kQWN0aXZlUmVtYWluaW5nID0gMDtcbiAgICB0aGlzLndpbmRTdHJlYWtzID0gW107XG5cbiAgICAvLyBCYWNrZ3JvdW5kc1xuICAgIHRoaXMuYmdXb3Jrc2hvcCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdiZ193b3Jrc2hvcCcpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYmdPdXRkb29yID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX291dGRvb3InKS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCgwKS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMucnVzaFRpbnRPdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTI4MCwgNzIwLCAweGY1Yzg0YywgMClcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gR3JhcGhpY3MgbGF5ZXJzXG4gICAgdGhpcy5nYW50cnlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMudHJhY2tHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgIHRoaXMuY2FibGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDgpO1xuICAgIHRoaXMuZ2F1Z2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMud2luZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTgpO1xuICAgIHRoaXMuZmxhc2hHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIyKTtcblxuICAgIC8vIFNwcml0ZXNcbiAgICB0aGlzLnRyb2xsZXlTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSg2NDAsIDEyMCwgJ2NyYW5lX3Ryb2xsZXknKS5zZXRPcmlnaW4oMC41LCAwLjQ4KS5zZXREZXB0aCg5KTtcbiAgICB0aGlzLmhvb2tTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSg2NDAsIDI2MCwgJ2NyYW5lX2hvb2snKS5zZXRPcmlnaW4oMC41LCAwLjE1KS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5vcGVyYXRvclNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDExMCwgNjIwLCAnb3BlcmF0b3InKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg3KTtcbiAgICB0aGlzLnN0YW1wU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSg2NDAsIDM2MCwgJ2JsdWVwcmludF9zdGFtcCcpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyNSlcbiAgICAgIC5zZXRBbHBoYSgwKVxuICAgICAgLnNldFNjYWxlKDEuOCk7XG5cbiAgICAvLyBTZW50ZW5jZSBibG9ja3NcbiAgICB0aGlzLnByZWZpeEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnByZWZpeFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjZweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMyNDMwM2UnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLnByZWZpeENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwLCBbdGhpcy5wcmVmaXhCZywgdGhpcy5wcmVmaXhUZXh0XSkuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy5zdWZmaXhCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5zdWZmaXhUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzI2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMjQzMDNlJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5zdWZmaXhDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCwgW3RoaXMuc3VmZml4QmcsIHRoaXMuc3VmZml4VGV4dF0pLnNldERlcHRoKDEwKTtcblxuICAgIHRoaXMuY2xhdXNlQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuY2xhdXNlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzEwMzQ1YycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuY2xhdXNlQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDAsIFt0aGlzLmNsYXVzZUJnLCB0aGlzLmNsYXVzZVRleHRdKS5zZXREZXB0aCgxMyk7XG5cbiAgICAvLyBDb21tYSBicmFja2V0c1xuICAgIHRoaXMubGVmdENvbW1hQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubGVmdENvbW1hVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtNCwgJywnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzQycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmNmQ2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5sZWZ0Q29tbWFDb250YWluZXIgPSB0aGlzLmFkZFxuICAgICAgLmNvbnRhaW5lcigwLCAwLCBbdGhpcy5sZWZ0Q29tbWFCZywgdGhpcy5sZWZ0Q29tbWFUZXh0XSlcbiAgICAgIC5zZXREZXB0aCgxNCk7XG5cbiAgICB0aGlzLnJpZ2h0Q29tbWFCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5yaWdodENvbW1hVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtNCwgJywnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzQycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmNmQ2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5yaWdodENvbW1hQ29udGFpbmVyID0gdGhpcy5hZGRcbiAgICAgIC5jb250YWluZXIoMCwgMCwgW3RoaXMucmlnaHRDb21tYUJnLCB0aGlzLnJpZ2h0Q29tbWFUZXh0XSlcbiAgICAgIC5zZXREZXB0aCgxNCk7XG5cbiAgICAvLyBGdWxjcnVtIE1lYW5pbmcgSW50ZWdyaXR5IEdhdWdlIHRleHRcbiAgICB0aGlzLmdhdWdlVGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdNRUFOSU5HIElOVEVHUklUWSBcdTAwQjcgSE9JU1QgVE8gVEVTVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZjdlZWRiJyxcbiAgICAgICAgc3Ryb2tlOiAnIzE2MzI1MycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNik7XG5cbiAgICB0aGlzLmdhdWdlSGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTdweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMyNDMwM2UnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuXG4gICAgdGhpcy53aW5kQmFkZ2VUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdUQ4M0RcdURDQTggR1VTVFkgQ1JPU1NXSU5EIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzFmNWM3YScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogMTAsIHk6IDQgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxOSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIEluaXQgd2luZCBzdHJlYWtzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICB0aGlzLndpbmRTdHJlYWtzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogMTI4MCxcbiAgICAgICAgeTogMTIwICsgTWF0aC5yYW5kb20oKSAqIDQ0MCxcbiAgICAgICAgbGVuOiA3MCArIE1hdGgucmFuZG9tKCkgKiAxMTAsXG4gICAgICAgIHNwZWVkOiA0ODAgKyBNYXRoLnJhbmRvbSgpICogMzQwLFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjQsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgb25SZXNpemUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5U3RhdGUoc3RhdGU6IFNjZW5lVmlzdWFsU3RhdGUsIGlzTmV3UHV6emxlID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnZpc1N0YXRlID0gc3RhdGU7XG4gICAgdGhpcy5iZ1dvcmtzaG9wLnNldFZpc2libGUoc3RhdGUuZW52aXJvbm1lbnQgPT09ICd3b3Jrc2hvcCcpO1xuICAgIHRoaXMuYmdPdXRkb29yLnNldFZpc2libGUoc3RhdGUuZW52aXJvbm1lbnQgPT09ICdvdXRkb29yJyk7XG5cbiAgICBjb25zdCBob29rS2V5ID0gc3RhdGUudXBncmFkZXMuc3RhYmlsaXplckhvb2sgPyAnY3JhbmVfaG9va19zdGFiaWxpemVyJyA6ICdjcmFuZV9ob29rJztcbiAgICBpZiAodGhpcy5ob29rU3ByaXRlICYmIHRoaXMuaG9va1Nwcml0ZS50ZXh0dXJlLmtleSAhPT0gaG9va0tleSkge1xuICAgICAgdGhpcy5ob29rU3ByaXRlLnNldFRleHR1cmUoaG9va0tleSk7XG4gICAgfVxuXG4gICAgdGhpcy50YXJnZXRMaWZ0ID0gc3RhdGUuaXNIb2lzdGVkID8gMSA6IDA7XG4gICAgdGhpcy50YXJnZXRDb21tYSA9IHN0YXRlLmNvbW1hc09uID8gMSA6IDA7XG5cbiAgICBpZiAoaXNOZXdQdXp6bGUpIHtcbiAgICAgIHRoaXMubGlmdFByb2dyZXNzID0gMDtcbiAgICAgIHRoaXMudGFyZ2V0TGlmdCA9IDA7XG4gICAgICB0aGlzLnN3YXlBbmdsZSA9IDA7XG4gICAgICB0aGlzLnN3YXlWZWwgPSAwO1xuICAgICAgdGhpcy53aW5kQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLndpbmRBY3RpdmVSZW1haW5pbmcgPSAwO1xuICAgICAgdGhpcy53aW5kVGltZXIgPSBzdGF0ZS5ndXN0SW50ZXJ2YWxTZWMgPiAwID8gc3RhdGUuZ3VzdEludGVydmFsU2VjICogMC41NSA6IDA7XG4gICAgICB0aGlzLnN0YW1wU3ByaXRlLnNldEFscGhhKDApO1xuICAgIH1cblxuICAgIHRoaXMucmVidWlsZFNlbnRlbmNlQmxvY2tzKCk7XG4gICAgdGhpcy51cGRhdGVHYXVnZVRhcmdldCgpO1xuICB9XG5cbiAgcHVibGljIGRhbXBXaW5kU3dheSgpOiB2b2lkIHtcbiAgICB0aGlzLnN3YXlWZWwgKj0gMC4xNTtcbiAgICB0aGlzLnN3YXlBbmdsZSAqPSAwLjIyO1xuICB9XG5cbiAgcHVibGljIGdldFdpbmRUZWxlbWV0cnkoKTogeyB3aW5kQWN0aXZlOiBib29sZWFuOyBzd2F5TWFnbml0dWRlOiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHdpbmRBY3RpdmU6IHRoaXMud2luZEFjdGl2ZSxcbiAgICAgIHN3YXlNYWduaXR1ZGU6IE1hdGguYWJzKHRoaXMuc3dheUFuZ2xlKSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGFtcEVmZmVjdChzdWNjZXNzOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5mbGFzaENvbG9yID0gc3VjY2VzcyA/IDB4ZjVjYjVjIDogMHhjOTQyMzg7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMS4wO1xuXG4gICAgaWYgKHN1Y2Nlc3MpIHtcbiAgICAgIHRoaXMuc3RhbXBTcHJpdGVcbiAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMudmlld1cgKiAwLjUsIHRoaXMudHJhY2tZIC0gMTIpXG4gICAgICAgIC5zZXRBbHBoYSgxKVxuICAgICAgICAuc2V0U2NhbGUoMS42NSlcbiAgICAgICAgLnNldEFuZ2xlKC0xOCk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wU3ByaXRlLFxuICAgICAgICBzY2FsZTogdGhpcy52aWV3SCA8IDQ2MCA/IDAuNDIgOiAwLjYyLFxuICAgICAgICBhbmdsZTogLTYsXG4gICAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgIHRhcmdldHM6IHRoaXMuc3RhbXBTcHJpdGUsXG4gICAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICAgIGR1cmF0aW9uOiA1MDAsXG4gICAgICAgICAgICBkZWxheTogNTIwLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgICAvLyBPcGVyYXRvciBjZWxlYnJhdG9yeSBob3BcbiAgICAgIGNvbnN0IGJhc2VPcFkgPSB0aGlzLm9wZXJhdG9yU3ByaXRlLnk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLm9wZXJhdG9yU3ByaXRlLFxuICAgICAgICB5OiBiYXNlT3BZIC0gMjIsXG4gICAgICAgIGR1cmF0aW9uOiAxNjAsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0U2VjO1xuICAgIGlmICghdGhpcy52aXNTdGF0ZSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgd2luY2hTcGVlZCA9IHRoaXMudmlzU3RhdGUudXBncmFkZXMucXVpY2tXaW5jaCA/IDYuMiA6IDMuNDtcbiAgICB0aGlzLmxpZnRQcm9ncmVzcyArPSAodGhpcy50YXJnZXRMaWZ0IC0gdGhpcy5saWZ0UHJvZ3Jlc3MpICogTWF0aC5taW4oMSwgZHRTZWMgKiB3aW5jaFNwZWVkKTtcbiAgICBpZiAoTWF0aC5hYnModGhpcy50YXJnZXRMaWZ0IC0gdGhpcy5saWZ0UHJvZ3Jlc3MpIDwgMC4wMDQpIHtcbiAgICAgIHRoaXMubGlmdFByb2dyZXNzID0gdGhpcy50YXJnZXRMaWZ0O1xuICAgIH1cblxuICAgIHRoaXMuY29tbWFQcm9ncmVzcyArPSAodGhpcy50YXJnZXRDb21tYSAtIHRoaXMuY29tbWFQcm9ncmVzcykgKiBNYXRoLm1pbigxLCBkdFNlYyAqIDEyKTtcbiAgICB0aGlzLmdhdWdlVGlsdCArPSAodGhpcy50YXJnZXRHYXVnZVRpbHQgLSB0aGlzLmdhdWdlVGlsdCkgKiBNYXRoLm1pbigxLCBkdFNlYyAqIDYuNSk7XG5cbiAgICBpZiAodGhpcy5mbGFzaEFscGhhID4gMCkge1xuICAgICAgdGhpcy5mbGFzaEFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5mbGFzaEFscGhhIC0gZHRTZWMgKiAxLjM1KTtcbiAgICB9XG5cbiAgICAvLyBHb2xkZW4gUnVzaCB3YXJtIHNoaW1tZXJcbiAgICBjb25zdCB0YXJnZXRSdXNoQWxwaGEgPSB0aGlzLnZpc1N0YXRlLmdvbGRlblJ1c2hBY3RpdmVcbiAgICAgID8gMC4xNCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuNSkgKiAwLjA0XG4gICAgICA6IDA7XG4gICAgdGhpcy5ydXNoVGludE92ZXJsYXkuc2V0QWxwaGEodGFyZ2V0UnVzaEFscGhhKTtcblxuICAgIC8vIE91dGRvb3Igd2luZCBndXN0IHNpbXVsYXRpb25cbiAgICBpZiAodGhpcy52aXNTdGF0ZS5lbnZpcm9ubWVudCA9PT0gJ291dGRvb3InICYmIHRoaXMudmlzU3RhdGUud2luZFN0cmVuZ3RoID4gMCkge1xuICAgICAgaWYgKHRoaXMud2luZEFjdGl2ZSkge1xuICAgICAgICB0aGlzLndpbmRBY3RpdmVSZW1haW5pbmcgLT0gZHRTZWM7XG4gICAgICAgIGlmICh0aGlzLndpbmRBY3RpdmVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMud2luZEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMud2luZFRpbWVyID0gdGhpcy52aXNTdGF0ZS5ndXN0SW50ZXJ2YWxTZWM7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2luZFRpbWVyIC09IGR0U2VjO1xuICAgICAgICBpZiAodGhpcy53aW5kVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMud2luZEFjdGl2ZSA9IHRydWU7XG4gICAgICAgICAgdGhpcy53aW5kQWN0aXZlUmVtYWluaW5nID0gMi40O1xuICAgICAgICAgIHRoaXMud2luZERpciA9IE1hdGgucmFuZG9tKCkgPCAwLjUgPyAtMSA6IDE7XG4gICAgICAgICAgdGhpcy52aXNTdGF0ZS5vbldpbmRHdXN0Py4oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQZW5kdWx1bSBzd2F5IHdoZW4gaG9pc3RlZFxuICAgICAgY29uc3QgZGFtcE11bHQgPSB0aGlzLnZpc1N0YXRlLnVwZ3JhZGVzLnN0YWJpbGl6ZXJIb29rID8gMC4zIDogMS4wO1xuICAgICAgaWYgKHRoaXMubGlmdFByb2dyZXNzID4gMC4xOCkge1xuICAgICAgICBjb25zdCB3aW5kRm9yY2UgPSB0aGlzLndpbmRBY3RpdmVcbiAgICAgICAgICA/IHRoaXMud2luZERpciAqIHRoaXMudmlzU3RhdGUud2luZFN0cmVuZ3RoICogMi40ICogZGFtcE11bHRcbiAgICAgICAgICA6IDA7XG4gICAgICAgIGNvbnN0IHNwcmluZyA9IC05LjUgKiB0aGlzLnN3YXlBbmdsZTtcbiAgICAgICAgY29uc3QgZGFtcGluZyA9IC0yLjIgKiB0aGlzLnN3YXlWZWw7XG4gICAgICAgIHRoaXMuc3dheVZlbCArPSAod2luZEZvcmNlICsgc3ByaW5nICsgZGFtcGluZykgKiBkdFNlYztcbiAgICAgICAgdGhpcy5zd2F5QW5nbGUgKz0gdGhpcy5zd2F5VmVsICogZHRTZWM7XG4gICAgICAgIHRoaXMuc3dheUFuZ2xlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5zd2F5QW5nbGUsIC0wLjQ1LCAwLjQ1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3dheUFuZ2xlICo9IE1hdGgubWF4KDAsIDEgLSBkdFNlYyAqIDEwKTtcbiAgICAgICAgdGhpcy5zd2F5VmVsICo9IE1hdGgubWF4KDAsIDEgLSBkdFNlYyAqIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gVXBkYXRlIHdpbmQgc3RyZWFrc1xuICAgICAgZm9yIChjb25zdCBzIG9mIHRoaXMud2luZFN0cmVha3MpIHtcbiAgICAgICAgcy54ICs9IHRoaXMud2luZERpciAqIHMuc3BlZWQgKiAodGhpcy53aW5kQWN0aXZlID8gMS4zNSA6IDAuMzUpICogZHRTZWM7XG4gICAgICAgIGlmIChzLnggPiB0aGlzLnZpZXdXICsgMTQwKSBzLnggPSAtMTQwO1xuICAgICAgICBpZiAocy54IDwgLTE0MCkgcy54ID0gdGhpcy52aWV3VyArIDE0MDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53aW5kQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnN3YXlBbmdsZSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNCkgKiAwLjAxNSAqIHRoaXMubGlmdFByb2dyZXNzO1xuICAgICAgdGhpcy5zd2F5VmVsID0gMDtcbiAgICB9XG5cbiAgICB0aGlzLndpbmRCYWRnZVRleHQuc2V0VmlzaWJsZSh0aGlzLndpbmRBY3RpdmUgJiYgdGhpcy52aXNTdGF0ZS5lbnZpcm9ubWVudCA9PT0gJ291dGRvb3InKTtcbiAgICBpZiAodGhpcy53aW5kQmFkZ2VUZXh0LnZpc2libGUpIHtcbiAgICAgIHRoaXMud2luZEJhZGdlVGV4dC5zZXRUZXh0KFxuICAgICAgICB0aGlzLndpbmREaXIgPiAwID8gJ1x1RDgzRFx1RENBOCBDUk9TU1dJTkQgR1VTVCBcdTIxOTInIDogJ1x1MjE5MCBDUk9TU1dJTkQgR1VTVCBcdUQ4M0RcdURDQTgnLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUdhdWdlVGFyZ2V0KCk7XG4gICAgdGhpcy5yZW5kZXJEeW5hbWljRnJhbWUoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0U2VjID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0U2VjKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlR2F1Z2VUYXJnZXQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnZpc1N0YXRlKSByZXR1cm47XG4gICAgY29uc3QgaXNUZXN0aW5nID0gdGhpcy5saWZ0UHJvZ3Jlc3MgPiAwLjQ1O1xuICAgIGlmICghaXNUZXN0aW5nKSB7XG4gICAgICB0aGlzLnRhcmdldEdhdWdlVGlsdCA9IDA7XG4gICAgICB0aGlzLmdhdWdlVGl0bGVUZXh0LnNldFRleHQoJ01FQU5JTkcgRlVMQ1JVTSBcdTAwQjcgUFJFU1MgSE9JU1QgVE8gVEVTVCcpO1xuICAgICAgdGhpcy5nYXVnZVRpdGxlVGV4dC5zZXRDb2xvcignI2Y3ZWVkYicpO1xuICAgICAgdGhpcy5nYXVnZUhpbnRUZXh0LnNldFRleHQoJycpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnZpc1N0YXRlLnB1enpsZS5pc0Vzc2VudGlhbCkge1xuICAgICAgdGhpcy50YXJnZXRHYXVnZVRpbHQgPSAtMTtcbiAgICAgIHRoaXMuZ2F1Z2VUaXRsZVRleHQuc2V0VGV4dCgnXHUyNkEwIE1FQU5JTkcgQlJFQUtTIFx1MjAxNCBFU1NFTlRJQUwgQ0xBVVNFIChOTyBDT01NQVMpJyk7XG4gICAgICB0aGlzLmdhdWdlVGl0bGVUZXh0LnNldENvbG9yKCcjZmZjZGM3Jyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGFyZ2V0R2F1Z2VUaWx0ID0gMC4wMjtcbiAgICAgIHRoaXMuZ2F1Z2VUaXRsZVRleHQuc2V0VGV4dCgnXHUyNzEzIE1FQU5JTkcgSU5UQUNUIFx1MjAxNCBOT05FU1NFTlRJQUwgRVhUUkEgSU5GTyAoQ09NTUFTKScpO1xuICAgICAgdGhpcy5nYXVnZVRpdGxlVGV4dC5zZXRDb2xvcignI2I4ZjVlOCcpO1xuICAgIH1cblxuICAgIGNvbnN0IG1hZ0JvbnVzID0gdGhpcy52aXNTdGF0ZS51cGdyYWRlcy5ibHVlcHJpbnRNYWduaWZpZXJcbiAgICAgID8gYCBbU3ViamVjdDogXCIke3RoaXMudmlzU3RhdGUucHV6emxlLnRhcmdldE5vdW59XCJdYFxuICAgICAgOiAnJztcbiAgICB0aGlzLmdhdWdlSGludFRleHQuc2V0VGV4dChgJHt0aGlzLnZpc1N0YXRlLnB1enpsZS5jb3JlSGludH0ke21hZ0JvbnVzfWApO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkU2VudGVuY2VCbG9ja3MoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnZpc1N0YXRlKSByZXR1cm47XG4gICAgY29uc3QgcCA9IHRoaXMudmlzU3RhdGUucHV6emxlO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdXIDwgOTIwIHx8IHRoaXMudmlld0ggPCA0NjA7XG4gICAgY29uc3QgZm9udFNpemUgPSBjb21wYWN0ID8gMTggOiAyNTtcbiAgICBjb25zdCBwYWRYID0gY29tcGFjdCA/IDE2IDogMjQ7XG4gICAgdGhpcy5ibG9ja0ggPSBjb21wYWN0ID8gNTIgOiA2NjtcblxuICAgIGNvbnN0IGNsYXVzZUZ1bGwgPSBwLmhhc1RoYXRXaGljaFxuICAgICAgPyBgJHt0aGlzLnZpc1N0YXRlLnNlbGVjdGVkUHJvbm91bn0gJHtwLmNsYXVzZUJvZHl9YFxuICAgICAgOiBwLmNsYXVzZUJvZHk7XG5cbiAgICB0aGlzLnByZWZpeFRleHQuc2V0Rm9udFNpemUoZm9udFNpemUpLnNldFRleHQocC5wcmVmaXgpO1xuICAgIHRoaXMuY2xhdXNlVGV4dC5zZXRGb250U2l6ZShmb250U2l6ZSkuc2V0VGV4dChjbGF1c2VGdWxsKTtcbiAgICB0aGlzLnN1ZmZpeFRleHQuc2V0Rm9udFNpemUoZm9udFNpemUpLnNldFRleHQocC5zdWZmaXgpO1xuXG4gICAgLy8gRW5zdXJlIHRvdGFsIHdpZHRoIGZpdHMgY29tZm9ydGFibHkgd2l0aGluIHZpZXdwb3J0XG4gICAgY29uc3QgbWF4VG90YWwgPSB0aGlzLnZpZXdXIC0gKGNvbXBhY3QgPyA2NCA6IDE1MCk7XG4gICAgbGV0IHJhd1ByZSA9IE1hdGgubWF4KDk2LCB0aGlzLnByZWZpeFRleHQud2lkdGggKyBwYWRYICogMik7XG4gICAgbGV0IHJhd0NsYSA9IE1hdGgubWF4KDE0MCwgdGhpcy5jbGF1c2VUZXh0LndpZHRoICsgcGFkWCAqIDIgKyAxMCk7XG4gICAgbGV0IHJhd1N1ZiA9IE1hdGgubWF4KDk2LCB0aGlzLnN1ZmZpeFRleHQud2lkdGggKyBwYWRYICogMik7XG4gICAgY29uc3QgdG90YWwgPSByYXdQcmUgKyByYXdDbGEgKyByYXdTdWYgKyAzMjtcbiAgICBpZiAodG90YWwgPiBtYXhUb3RhbCkge1xuICAgICAgY29uc3Qgc2hyaW5rID0gbWF4VG90YWwgLyB0b3RhbDtcbiAgICAgIGNvbnN0IG5ld1NpemUgPSBNYXRoLm1heCgxNCwgTWF0aC5mbG9vcihmb250U2l6ZSAqIHNocmluaykpO1xuICAgICAgdGhpcy5wcmVmaXhUZXh0LnNldEZvbnRTaXplKG5ld1NpemUpO1xuICAgICAgdGhpcy5jbGF1c2VUZXh0LnNldEZvbnRTaXplKG5ld1NpemUpO1xuICAgICAgdGhpcy5zdWZmaXhUZXh0LnNldEZvbnRTaXplKG5ld1NpemUpO1xuICAgICAgcmF3UHJlID0gTWF0aC5tYXgoNzYsIHRoaXMucHJlZml4VGV4dC53aWR0aCArIHBhZFggKiAxLjQpO1xuICAgICAgcmF3Q2xhID0gTWF0aC5tYXgoMTEwLCB0aGlzLmNsYXVzZVRleHQud2lkdGggKyBwYWRYICogMS41KTtcbiAgICAgIHJhd1N1ZiA9IE1hdGgubWF4KDc2LCB0aGlzLnN1ZmZpeFRleHQud2lkdGggKyBwYWRYICogMS40KTtcbiAgICB9XG5cbiAgICB0aGlzLnByZWZpeFcgPSByYXdQcmU7XG4gICAgdGhpcy5jbGF1c2VXID0gcmF3Q2xhO1xuICAgIHRoaXMuc3VmZml4VyA9IHJhd1N1ZjtcblxuICAgIC8vIERyYXcgc29saWQgcGFyY2htZW50LW9hayBQcmVmaXggYmxvY2tcbiAgICB0aGlzLmRyYXdTb2xpZEJsb2NrKFxuICAgICAgdGhpcy5wcmVmaXhCZyxcbiAgICAgIHRoaXMucHJlZml4VyxcbiAgICAgIHRoaXMuYmxvY2tILFxuICAgICAgdGhpcy52aXNTdGF0ZS51cGdyYWRlcy5ibHVlcHJpbnRNYWduaWZpZXIgJiYgdGhpcy52aXNTdGF0ZS5pc0hvaXN0ZWQsXG4gICAgKTtcbiAgICAvLyBEcmF3IHNvbGlkIHBhcmNobWVudC1vYWsgU3VmZml4IGJsb2NrXG4gICAgdGhpcy5kcmF3U29saWRCbG9jayh0aGlzLnN1ZmZpeEJnLCB0aGlzLnN1ZmZpeFcsIHRoaXMuYmxvY2tILCBmYWxzZSk7XG4gICAgLy8gRHJhdyB0cmFuc2x1Y2VudCBmcm9zdGVkIGJsdWVwcmludC1nbGFzcyBDbGF1c2UgYmxvY2tcbiAgICB0aGlzLmRyYXdDbGF1c2VCbG9jayh0aGlzLmNsYXVzZUJnLCB0aGlzLmNsYXVzZVcsIHRoaXMuYmxvY2tILCB0aGlzLnZpc1N0YXRlLmdvbGRlblJ1c2hBY3RpdmUpO1xuXG4gICAgLy8gRHJhdyBjb21tYSBicmFja2V0IGNsYXNwc1xuICAgIHRoaXMuZHJhd0NvbW1hQnJhY2tldCh0aGlzLmxlZnRDb21tYUJnLCBjb21wYWN0KTtcbiAgICB0aGlzLmRyYXdDb21tYUJyYWNrZXQodGhpcy5yaWdodENvbW1hQmcsIGNvbXBhY3QpO1xuICAgIHRoaXMubGVmdENvbW1hVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gMzAgOiA0MCk7XG4gICAgdGhpcy5yaWdodENvbW1hVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gMzAgOiA0MCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTb2xpZEJsb2NrKFxuICAgIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgaGlnaGxpZ2h0Tm91bjogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgZ2Z4LmNsZWFyKCk7XG4gICAgLy8gRHJvcCBzaGFkb3dcbiAgICBnZnguZmlsbFN0eWxlKDB4MTMyMjM0LCAwLjI1KTtcbiAgICBnZnguZmlsbFJvdW5kZWRSZWN0KC13IC8gMiArIDMsIC1oIC8gMiArIDUsIHcsIGgsIDEwKTtcbiAgICAvLyBXYXJtIHBhcmNobWVudCBmaWxsXG4gICAgZ2Z4LmZpbGxTdHlsZShoaWdobGlnaHROb3VuID8gMHhmZmYzYzQgOiAweGY3ZWVkYiwgMC45Nyk7XG4gICAgZ2Z4LmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTApO1xuICAgIC8vIEJyYXNzL2luayBib3JkZXJcbiAgICBnZngubGluZVN0eWxlKDMsIGhpZ2hsaWdodE5vdW4gPyAweGQ5OWIyNiA6IDB4MmE0NTYzLCAxKTtcbiAgICBnZnguc3Ryb2tlUm91bmRlZFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDEwKTtcbiAgICAvLyBTdWJ0bGUgY29ybmVyIHJpdmV0c1xuICAgIGdmeC5maWxsU3R5bGUoMHhjOTk0MzgsIDAuOSk7XG4gICAgY29uc3QgcnggPSB3IC8gMiAtIDk7XG4gICAgY29uc3QgcnkgPSBoIC8gMiAtIDk7XG4gICAgZ2Z4LmZpbGxDaXJjbGUoLXJ4LCAtcnksIDIuNSk7XG4gICAgZ2Z4LmZpbGxDaXJjbGUocngsIC1yeSwgMi41KTtcbiAgICBnZnguZmlsbENpcmNsZSgtcngsIHJ5LCAyLjUpO1xuICAgIGdmeC5maWxsQ2lyY2xlKHJ4LCByeSwgMi41KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NsYXVzZUJsb2NrKFxuICAgIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgZ29sZGVuOiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBnZnguY2xlYXIoKTtcbiAgICAvLyBTaGFkb3dcbiAgICBnZnguZmlsbFN0eWxlKDB4MTEyNTNjLCAwLjIyKTtcbiAgICBnZnguZmlsbFJvdW5kZWRSZWN0KC13IC8gMiArIDQsIC1oIC8gMiArIDYsIHcsIGgsIDEyKTtcbiAgICAvLyBUcmFuc2x1Y2VudCBmcm9zdGVkIGJsdWVwcmludCBnbGFzc1xuICAgIGdmeC5maWxsU3R5bGUoZ29sZGVuID8gMHhmY2YwYzIgOiAweGQ2ZWNmZiwgMC43OCk7XG4gICAgZ2Z4LmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTIpO1xuICAgIC8vIElubmVyIGJsdWVwcmludCBncmlkIHNoZWVuXG4gICAgZ2Z4LmxpbmVTdHlsZSgxLCBnb2xkZW4gPyAweGM5OTQzOCA6IDB4MmM2Y2E4LCAwLjIyKTtcbiAgICBmb3IgKGxldCBneCA9IC13IC8gMiArIDE2OyBneCA8IHcgLyAyOyBneCArPSAyMCkge1xuICAgICAgZ2Z4LmxpbmVCZXR3ZWVuKGd4LCAtaCAvIDIgKyA0LCBneCwgaCAvIDIgLSA0KTtcbiAgICB9XG4gICAgLy8gR2xvc3MgaGlnaGxpZ2h0IGJhciBhdCB0b3BcbiAgICBnZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjQyKTtcbiAgICBnZnguZmlsbFJvdW5kZWRSZWN0KC13IC8gMiArIDYsIC1oIC8gMiArIDQsIHcgLSAxMiwgMTEsIDUpO1xuICAgIC8vIENyaXNwIGRhc2hlZCBibHVlcHJpbnQgZnJhbWUgKyBvdXRlciBib3JkZXJcbiAgICBnZngubGluZVN0eWxlKDMsIGdvbGRlbiA/IDB4Yzk5NDM4IDogMHgyMjVhOTQsIDAuOTUpO1xuICAgIGdmeC5zdHJva2VSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTIpO1xuICAgIC8vIFRvcCBicmFzcyBsaWZ0aW5nIGx1ZyB3aGVyZSB0aGUgY3JhbmUgaG9vayBncmFic1xuICAgIGdmeC5maWxsU3R5bGUoMHhjOTk0MzgsIDEpO1xuICAgIGdmeC5maWxsUm91bmRlZFJlY3QoLTIyLCAtaCAvIDIgLSAxMSwgNDQsIDEyLCA0KTtcbiAgICBnZngubGluZVN0eWxlKDIsIDB4NmI0NzEwLCAxKTtcbiAgICBnZnguc3Ryb2tlUm91bmRlZFJlY3QoLTIyLCAtaCAvIDIgLSAxMSwgNDQsIDEyLCA0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbW1hQnJhY2tldChnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgY29tcGFjdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGJ3ID0gY29tcGFjdCA/IDI0IDogMzA7XG4gICAgY29uc3QgYmggPSB0aGlzLmJsb2NrSCArIDg7XG4gICAgZ2Z4LmNsZWFyKCk7XG4gICAgZ2Z4LmZpbGxTdHlsZSgweDFhNDc3MCwgMC45Nik7XG4gICAgZ2Z4LmZpbGxSb3VuZGVkUmVjdCgtYncgLyAyLCAtYmggLyAyLCBidywgYmgsIDcpO1xuICAgIGdmeC5saW5lU3R5bGUoMi41LCAweGYwYzk2ZSwgMSk7XG4gICAgZ2Z4LnN0cm9rZVJvdW5kZWRSZWN0KC1idyAvIDIsIC1iaCAvIDIsIGJ3LCBiaCwgNyk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNjAsIGgpO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdIIDwgNDYwIHx8IHRoaXMudmlld1cgPCA5MDA7XG5cbiAgICAvLyBDb3Zlci1zY2FsZSBiYWNrZ3JvdW5kc1xuICAgIGZvciAoY29uc3QgYmcgb2YgW3RoaXMuYmdXb3Jrc2hvcCwgdGhpcy5iZ091dGRvb3JdKSB7XG4gICAgICBpZiAoIWJnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy52aWV3VyAvIDIwNDgsIHRoaXMudmlld0ggLyAxMDI0KTtcbiAgICAgIGJnLnNldFBvc2l0aW9uKHRoaXMudmlld1cgKiAwLjUsIHRoaXMudmlld0ggKiAwLjUpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG4gICAgdGhpcy5ydXNoVGludE92ZXJsYXlcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLnZpZXdXICogMC41LCB0aGlzLnZpZXdIICogMC41KVxuICAgICAgLnNldFNpemUodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG5cbiAgICAvLyBWZXJ0aWNhbCBwcm9wb3J0aW9uc1xuICAgIHRoaXMuZ2FudHJ5WSA9IGNvbXBhY3QgPyBNYXRoLm1heCg2NiwgdGhpcy52aWV3SCAqIDAuMTkpIDogTWF0aC5tYXgoOTIsIHRoaXMudmlld0ggKiAwLjE2KTtcbiAgICB0aGlzLnRyYWNrWSA9IGNvbXBhY3QgPyB0aGlzLnZpZXdIICogMC42NCA6IHRoaXMudmlld0ggKiAwLjYxO1xuICAgIHRoaXMuaG9pc3RlZE9mZnNldFkgPSBjb21wYWN0ID8gTWF0aC5taW4oMTAyLCB0aGlzLnZpZXdIICogMC4yNikgOiBNYXRoLm1pbigxNzAsIHRoaXMudmlld0ggKiAwLjI0KTtcblxuICAgIC8vIFNjYWxlIGNyYW5lICYgb3BlcmF0b3Igc3ByaXRlcyBjbGVhbmx5XG4gICAgY29uc3QgdHJvbGxleVNjYWxlID0gY29tcGFjdCA/IDAuMjggOiAwLjQyO1xuICAgIHRoaXMudHJvbGxleVNwcml0ZS5zZXRTY2FsZSh0cm9sbGV5U2NhbGUpO1xuXG4gICAgY29uc3QgaG9va1NjYWxlID0gY29tcGFjdCA/IDAuMjYgOiAwLjM4O1xuICAgIHRoaXMuaG9va1Nwcml0ZS5zZXRTY2FsZShob29rU2NhbGUpO1xuXG4gICAgY29uc3Qgb3BTY2FsZSA9IGNvbXBhY3QgPyAwLjMgOiAwLjQ4O1xuICAgIHRoaXMub3BlcmF0b3JTcHJpdGVcbiAgICAgIC5zZXRTY2FsZShvcFNjYWxlKVxuICAgICAgLnNldFBvc2l0aW9uKGNvbXBhY3QgPyA2MiA6IDEwNCwgdGhpcy52aWV3SCArIDE0KTtcblxuICAgIC8vIERyYXcgc3RhdGljIG92ZXJoZWFkIGdhbnRyeSBiZWFtXG4gICAgdGhpcy5nYW50cnlHZnguY2xlYXIoKTtcbiAgICB0aGlzLmdhbnRyeUdmeC5maWxsU3R5bGUoMHgxZjM2NGQsIDAuOTUpO1xuICAgIHRoaXMuZ2FudHJ5R2Z4LmZpbGxSZWN0KDAsIHRoaXMuZ2FudHJ5WSAtIDE0LCB0aGlzLnZpZXdXLCAyNCk7XG4gICAgdGhpcy5nYW50cnlHZnguZmlsbFN0eWxlKDB4Yzk5NDM4LCAxKTtcbiAgICB0aGlzLmdhbnRyeUdmeC5maWxsUmVjdCgwLCB0aGlzLmdhbnRyeVkgLSAxNCwgdGhpcy52aWV3VywgNCk7XG4gICAgdGhpcy5nYW50cnlHZnguZmlsbFJlY3QoMCwgdGhpcy5nYW50cnlZICsgNywgdGhpcy52aWV3VywgNCk7XG4gICAgLy8gUml2ZXRzIGFsb25nIGdhbnRyeSBiZWFtXG4gICAgdGhpcy5nYW50cnlHZnguZmlsbFN0eWxlKDB4OWFiM2NjLCAwLjcpO1xuICAgIGZvciAobGV0IHggPSAyNDsgeCA8IHRoaXMudmlld1c7IHggKz0gNDgpIHtcbiAgICAgIHRoaXMuZ2FudHJ5R2Z4LmZpbGxDaXJjbGUoeCwgdGhpcy5nYW50cnlZIC0gMiwgMi41KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGhvcml6b250YWwgc2VudGVuY2UgcmFpbCBiZWFtXG4gICAgdGhpcy50cmFja0dmeC5jbGVhcigpO1xuICAgIGNvbnN0IGJlYW1ZID0gdGhpcy50cmFja1kgKyAoY29tcGFjdCA/IDI5IDogMzYpO1xuICAgIHRoaXMudHJhY2tHZnguZmlsbFN0eWxlKDB4NTIzOTI0LCAwLjk1KTtcbiAgICB0aGlzLnRyYWNrR2Z4LmZpbGxSZWN0KDAsIGJlYW1ZLCB0aGlzLnZpZXdXLCBjb21wYWN0ID8gMTYgOiAyMik7XG4gICAgdGhpcy50cmFja0dmeC5maWxsU3R5bGUoMHhjOTk0MzgsIDEpO1xuICAgIHRoaXMudHJhY2tHZnguZmlsbFJlY3QoMCwgYmVhbVksIHRoaXMudmlld1csIDQpO1xuICAgIHRoaXMudHJhY2tHZnguZmlsbFN0eWxlKDB4MmMxZDExLCAwLjgpO1xuICAgIHRoaXMudHJhY2tHZnguZmlsbFJlY3QoMCwgYmVhbVkgKyAoY29tcGFjdCA/IDEyIDogMTgpLCB0aGlzLnZpZXdXLCA0KTtcblxuICAgIC8vIFdpbmQgYmFkZ2UgcG9zaXRpb25cbiAgICB0aGlzLndpbmRCYWRnZVRleHQuc2V0UG9zaXRpb24odGhpcy52aWV3VyAqIDAuNSwgdGhpcy5nYW50cnlZICsgKGNvbXBhY3QgPyAyNiA6IDM2KSk7XG5cbiAgICAvLyBHYXVnZSB0ZXh0IGZvbnQgc2l6ZVxuICAgIHRoaXMuZ2F1Z2VUaXRsZVRleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/IDExIDogMTMpO1xuICAgIHRoaXMuZ2F1Z2VIaW50VGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTQgOiAxNyk7XG5cbiAgICBpZiAodGhpcy52aXNTdGF0ZSkge1xuICAgICAgdGhpcy5yZWJ1aWxkU2VudGVuY2VCbG9ja3MoKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJEeW5hbWljRnJhbWUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRHluYW1pY0ZyYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0gdGhpcy52aWV3VyAqIDAuNTtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy52aWV3SCA8IDQ2MCB8fCB0aGlzLnZpZXdXIDwgOTAwO1xuICAgIGNvbnN0IGdhcEJhc2UgPSAxMCArIHRoaXMuY29tbWFQcm9ncmVzcyAqIChjb21wYWN0ID8gMjQgOiAzMCk7XG5cbiAgICAvLyBTZWF0ZWQgcG9zaXRpb25zOiBbUHJlZml4XSBbZ2FwXSBbQ2xhdXNlXSBbZ2FwXSBbU3VmZml4XVxuICAgIGNvbnN0IHRvdGFsU2VhdGVkVyA9IHRoaXMucHJlZml4VyArIHRoaXMuY2xhdXNlVyArIHRoaXMuc3VmZml4VyArIGdhcEJhc2UgKiAyO1xuICAgIGNvbnN0IGxlZnRFZGdlID0gY3ggLSB0b3RhbFNlYXRlZFcgLyAyO1xuICAgIGNvbnN0IHNlYXRlZFByZWZpeFggPSBsZWZ0RWRnZSArIHRoaXMucHJlZml4VyAvIDI7XG4gICAgY29uc3Qgc2VhdGVkQ2xhdXNlWCA9IGxlZnRFZGdlICsgdGhpcy5wcmVmaXhXICsgZ2FwQmFzZSArIHRoaXMuY2xhdXNlVyAvIDI7XG4gICAgY29uc3Qgc2VhdGVkU3VmZml4WCA9IGxlZnRFZGdlICsgdGhpcy5wcmVmaXhXICsgZ2FwQmFzZSAqIDIgKyB0aGlzLmNsYXVzZVcgKyB0aGlzLnN1ZmZpeFcgLyAyO1xuXG4gICAgLy8gQ2xvc2VkLWdhcCBjb3JlIHBvc2l0aW9ucyB3aGVuIGhvaXN0ZWQgc28gcGxheWVyIHJlYWRzIFByZWZpeCArIFN1ZmZpeCB0b2dldGhlciFcbiAgICBjb25zdCBjbG9zZWRUb3RhbFcgPSB0aGlzLnByZWZpeFcgKyB0aGlzLnN1ZmZpeFcgKyAxNDtcbiAgICBjb25zdCBjbG9zZWRQcmVmaXhYID0gY3ggLSBjbG9zZWRUb3RhbFcgLyAyICsgdGhpcy5wcmVmaXhXIC8gMjtcbiAgICBjb25zdCBjbG9zZWRTdWZmaXhYID0gY3ggKyBjbG9zZWRUb3RhbFcgLyAyIC0gdGhpcy5zdWZmaXhXIC8gMjtcblxuICAgIGNvbnN0IHNsaWRlVCA9IFBoYXNlci5NYXRoLkVhc2luZy5DdWJpYy5Jbk91dCh0aGlzLmxpZnRQcm9ncmVzcyk7XG4gICAgY29uc3QgcHJlZml4WCA9IFBoYXNlci5NYXRoLkxpbmVhcihzZWF0ZWRQcmVmaXhYLCBjbG9zZWRQcmVmaXhYLCBzbGlkZVQpO1xuICAgIGNvbnN0IHN1ZmZpeFggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2VhdGVkU3VmZml4WCwgY2xvc2VkU3VmZml4WCwgc2xpZGVUKTtcblxuICAgIHRoaXMucHJlZml4Q29udGFpbmVyLnNldFBvc2l0aW9uKHByZWZpeFgsIHRoaXMudHJhY2tZKTtcbiAgICB0aGlzLnN1ZmZpeENvbnRhaW5lci5zZXRQb3NpdGlvbihzdWZmaXhYLCB0aGlzLnRyYWNrWSk7XG5cbiAgICAvLyBDcmFuZSB0cm9sbGV5IGFsaWducyBkaXJlY3RseSBvdmVyIHNlYXRlZENsYXVzZVhcbiAgICB0aGlzLnRyb2xsZXlTcHJpdGUuc2V0UG9zaXRpb24oc2VhdGVkQ2xhdXNlWCwgdGhpcy5nYW50cnlZICsgKGNvbXBhY3QgPyA0IDogOCkpO1xuXG4gICAgLy8gQ2xhdXNlIGJsb2NrIGhvaXN0ZWQgcG9zaXRpb24gd2l0aCBwZW5kdWx1bSBzd2F5XG4gICAgY29uc3QgbGlmdFkgPSB0aGlzLnRyYWNrWSAtIHRoaXMuaG9pc3RlZE9mZnNldFkgKiBzbGlkZVQ7XG4gICAgY29uc3QgY2FibGVMZW4gPSBNYXRoLm1heCgzMCwgbGlmdFkgLSB0aGlzLmJsb2NrSCAvIDIgLSB0aGlzLmdhbnRyeVkpO1xuICAgIGNvbnN0IHN3YXlPZmZzZXRYID0gTWF0aC5zaW4odGhpcy5zd2F5QW5nbGUpICogY2FibGVMZW4gKiAwLjY1O1xuICAgIGNvbnN0IGNsYXVzZVggPSBzZWF0ZWRDbGF1c2VYICsgc3dheU9mZnNldFg7XG4gICAgY29uc3QgY2xhdXNlWSA9IGxpZnRZO1xuXG4gICAgdGhpcy5jbGF1c2VDb250YWluZXIuc2V0UG9zaXRpb24oY2xhdXNlWCwgY2xhdXNlWSkuc2V0Um90YXRpb24odGhpcy5zd2F5QW5nbGUgKiAwLjQyKTtcblxuICAgIC8vIEhvb2sgc2l0cyByaWdodCBhYm92ZSB0aGUgY2xhdXNlIGxpZnRpbmcgbHVnXG4gICAgY29uc3QgaG9va1RvcE9mZnNldCA9IHRoaXMuYmxvY2tIIC8gMiArIChjb21wYWN0ID8gMzQgOiA1Mik7XG4gICAgY29uc3QgaG9va1ggPSBjbGF1c2VYIC0gTWF0aC5zaW4odGhpcy5zd2F5QW5nbGUgKiAwLjQyKSAqIDE0O1xuICAgIGNvbnN0IGhvb2tZID0gY2xhdXNlWSAtIGhvb2tUb3BPZmZzZXQ7XG4gICAgdGhpcy5ob29rU3ByaXRlLnNldFBvc2l0aW9uKGhvb2tYLCBob29rWSkuc2V0Um90YXRpb24odGhpcy5zd2F5QW5nbGUgKiAwLjU1KTtcblxuICAgIC8vIFR3aW4gc3RlZWwgY2FibGVzIGZyb20gdHJvbGxleSBwdWxsZXlzIHRvIGhvb2sgcmluZ1xuICAgIHRoaXMuY2FibGVHZnguY2xlYXIoKTtcbiAgICBjb25zdCB0cm9sbGV5Qm90dG9tWSA9IHRoaXMudHJvbGxleVNwcml0ZS55ICsgKGNvbXBhY3QgPyAyMiA6IDM0KTtcbiAgICBjb25zdCBob29rUmluZ1kgPSBob29rWSArIChjb21wYWN0ID8gNCA6IDgpO1xuICAgIHRoaXMuY2FibGVHZngubGluZVN0eWxlKDMsIDB4MjYzODRkLCAwLjk1KTtcbiAgICB0aGlzLmNhYmxlR2Z4LmxpbmVCZXR3ZWVuKHNlYXRlZENsYXVzZVggLSAxMCwgdHJvbGxleUJvdHRvbVksIGhvb2tYIC0gNCwgaG9va1JpbmdZKTtcbiAgICB0aGlzLmNhYmxlR2Z4LmxpbmVCZXR3ZWVuKHNlYXRlZENsYXVzZVggKyAxMCwgdHJvbGxleUJvdHRvbVksIGhvb2tYICsgNCwgaG9va1JpbmdZKTtcbiAgICB0aGlzLmNhYmxlR2Z4LmxpbmVTdHlsZSgxLCAweGE4YzNkYywgMC42NSk7XG4gICAgdGhpcy5jYWJsZUdmeC5saW5lQmV0d2VlbihzZWF0ZWRDbGF1c2VYIC0gOSwgdHJvbGxleUJvdHRvbVksIGhvb2tYIC0gMywgaG9va1JpbmdZKTtcbiAgICB0aGlzLmNhYmxlR2Z4LmxpbmVCZXR3ZWVuKHNlYXRlZENsYXVzZVggKyAxMSwgdHJvbGxleUJvdHRvbVksIGhvb2tYICsgNSwgaG9va1JpbmdZKTtcblxuICAgIC8vIE1lY2hhbmljYWwgQ29tbWEgQnJhY2tldHMgZmxhbmtpbmcgdGhlIGNsYXVzZSBibG9ja1xuICAgIGNvbnN0IGJyYWNrZXRTcHJlYWQgPSB0aGlzLmNsYXVzZVcgLyAyICsgKGNvbXBhY3QgPyAxNCA6IDE4KSArICgxIC0gdGhpcy5jb21tYVByb2dyZXNzKSAqIDI4O1xuICAgIGNvbnN0IGNvc1IgPSBNYXRoLmNvcyh0aGlzLmNsYXVzZUNvbnRhaW5lci5yb3RhdGlvbik7XG4gICAgY29uc3Qgc2luUiA9IE1hdGguc2luKHRoaXMuY2xhdXNlQ29udGFpbmVyLnJvdGF0aW9uKTtcblxuICAgIHRoaXMubGVmdENvbW1hQ29udGFpbmVyXG4gICAgICAuc2V0UG9zaXRpb24oY2xhdXNlWCAtIGJyYWNrZXRTcHJlYWQgKiBjb3NSLCBjbGF1c2VZIC0gYnJhY2tldFNwcmVhZCAqIHNpblIpXG4gICAgICAuc2V0Um90YXRpb24odGhpcy5jbGF1c2VDb250YWluZXIucm90YXRpb24pXG4gICAgICAuc2V0QWxwaGEodGhpcy5jb21tYVByb2dyZXNzKVxuICAgICAgLnNldFNjYWxlKDAuNyArIDAuMyAqIHRoaXMuY29tbWFQcm9ncmVzcyk7XG5cbiAgICB0aGlzLnJpZ2h0Q29tbWFDb250YWluZXJcbiAgICAgIC5zZXRQb3NpdGlvbihjbGF1c2VYICsgYnJhY2tldFNwcmVhZCAqIGNvc1IsIGNsYXVzZVkgKyBicmFja2V0U3ByZWFkICogc2luUilcbiAgICAgIC5zZXRSb3RhdGlvbih0aGlzLmNsYXVzZUNvbnRhaW5lci5yb3RhdGlvbilcbiAgICAgIC5zZXRBbHBoYSh0aGlzLmNvbW1hUHJvZ3Jlc3MpXG4gICAgICAuc2V0U2NhbGUoMC43ICsgMC4zICogdGhpcy5jb21tYVByb2dyZXNzKTtcblxuICAgIC8vIERyYXcgTWVhbmluZyBJbnRlZ3JpdHkgRnVsY3J1bSBHYXVnZSBiZWxvdyB0aGUgc2VudGVuY2UgdHJhY2tcbiAgICB0aGlzLmRyYXdGdWxjcnVtR2F1Z2UoY3gsIHRoaXMudHJhY2tZICsgKGNvbXBhY3QgPyA1NiA6IDg2KSwgY29tcGFjdCk7XG5cbiAgICAvLyBEcmF3IFdpbmQgU3RyZWFrcyBvdXRkb29yc1xuICAgIHRoaXMud2luZEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLnZpc1N0YXRlICYmIHRoaXMudmlzU3RhdGUuZW52aXJvbm1lbnQgPT09ICdvdXRkb29yJykge1xuICAgICAgY29uc3QgYWxwaGFNdWx0ID0gdGhpcy53aW5kQWN0aXZlID8gMC44NSA6IDAuMTY7XG4gICAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy53aW5kU3RyZWFrcykge1xuICAgICAgICB0aGlzLndpbmRHZngubGluZVN0eWxlKHRoaXMud2luZEFjdGl2ZSA/IDMgOiAxLjUsIDB4ZmZmZmZmLCBzLmFscGhhICogYWxwaGFNdWx0KTtcbiAgICAgICAgdGhpcy53aW5kR2Z4LmxpbmVCZXR3ZWVuKHMueCwgcy55LCBzLnggKyBzLmxlbiAqIHRoaXMud2luZERpciwgcy55IC0gNik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBHb2xkZW4gQmx1ZXByaW50IEZsYXNoIG91dGxpbmUgYXJvdW5kIHNlbnRlbmNlIG9uIHN0YW1wXG4gICAgdGhpcy5mbGFzaEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmZsYXNoQWxwaGEgPiAwLjAxKSB7XG4gICAgICBjb25zdCBib3hXID0gdG90YWxTZWF0ZWRXICsgMzQ7XG4gICAgICBjb25zdCBib3hIID0gdGhpcy5ibG9ja0ggKyAyNjtcbiAgICAgIHRoaXMuZmxhc2hHZngubGluZVN0eWxlKDUsIHRoaXMuZmxhc2hDb2xvciwgdGhpcy5mbGFzaEFscGhhKTtcbiAgICAgIHRoaXMuZmxhc2hHZnguc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBib3hXIC8gMiwgdGhpcy50cmFja1kgLSBib3hIIC8gMiwgYm94VywgYm94SCwgMTQpO1xuICAgICAgdGhpcy5mbGFzaEdmeC5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIHRoaXMuZmxhc2hBbHBoYSAqIDAuOCk7XG4gICAgICB0aGlzLmZsYXNoR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICBjeCAtIGJveFcgLyAyIC0gNixcbiAgICAgICAgdGhpcy50cmFja1kgLSBib3hIIC8gMiAtIDYsXG4gICAgICAgIGJveFcgKyAxMixcbiAgICAgICAgYm94SCArIDEyLFxuICAgICAgICAxNyxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RnVsY3J1bUdhdWdlKGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIGNvbXBhY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBwbGF0ZVcgPSBNYXRoLm1pbih0aGlzLnZpZXdXIC0gNDAsIGNvbXBhY3QgPyA1MjAgOiA2NTApO1xuICAgIGNvbnN0IHBsYXRlSCA9IGNvbXBhY3QgPyA1MiA6IDY2O1xuICAgIGNvbnN0IGlzVGVzdGluZyA9IHRoaXMubGlmdFByb2dyZXNzID4gMC40NTtcbiAgICBjb25zdCBpc0Jyb2tlbiA9IGlzVGVzdGluZyAmJiBCb29sZWFuKHRoaXMudmlzU3RhdGU/LnB1enpsZS5pc0Vzc2VudGlhbCk7XG4gICAgY29uc3QgaXNJbnRhY3QgPSBpc1Rlc3RpbmcgJiYgIWlzQnJva2VuO1xuXG4gICAgdGhpcy5nYXVnZUdmeC5jbGVhcigpO1xuICAgIC8vIEJhY2tpbmcgcGxhdGVcbiAgICBjb25zdCBiZ0NvbCA9IGlzQnJva2VuID8gMHg2YjIwMWMgOiBpc0ludGFjdCA/IDB4MTU1NDRkIDogMHgxODM0NTQ7XG4gICAgY29uc3QgYm9yZGVyQ29sID0gaXNCcm9rZW4gPyAweGZmOGE3ZCA6IGlzSW50YWN0ID8gMHg2NmUzY2YgOiAweGM5OTQzODtcbiAgICB0aGlzLmdhdWdlR2Z4LmZpbGxTdHlsZShiZ0NvbCwgMC45KTtcbiAgICB0aGlzLmdhdWdlR2Z4LmZpbGxSb3VuZGVkUmVjdChjeCAtIHBsYXRlVyAvIDIsIGN5IC0gcGxhdGVIIC8gMiwgcGxhdGVXLCBwbGF0ZUgsIDEyKTtcbiAgICB0aGlzLmdhdWdlR2Z4LmxpbmVTdHlsZSgyLjUsIGJvcmRlckNvbCwgMSk7XG4gICAgdGhpcy5nYXVnZUdmeC5zdHJva2VSb3VuZGVkUmVjdChjeCAtIHBsYXRlVyAvIDIsIGN5IC0gcGxhdGVIIC8gMiwgcGxhdGVXLCBwbGF0ZUgsIDEyKTtcblxuICAgIC8vIFNtYWxsIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBpY29uIG9uIHRoZSBsZWZ0IHNpZGUgb2YgdGhlIHBsYXRlXG4gICAgY29uc3QgZnggPSBjeCAtIHBsYXRlVyAvIDIgKyAoY29tcGFjdCA/IDI2IDogMzQpO1xuICAgIGNvbnN0IGZ5ID0gY3kgKyA2O1xuICAgIGNvbnN0IGFuZ2xlID0gdGhpcy5nYXVnZVRpbHQgKiAwLjM2O1xuICAgIGNvbnN0IGFybUxlbiA9IGNvbXBhY3QgPyAxNCA6IDE4O1xuICAgIGNvbnN0IGx4ID0gZnggLSBNYXRoLmNvcyhhbmdsZSkgKiBhcm1MZW47XG4gICAgY29uc3QgbHkgPSBmeSAtIE1hdGguc2luKGFuZ2xlKSAqIGFybUxlbiAtIDg7XG4gICAgY29uc3QgcnggPSBmeCArIE1hdGguY29zKGFuZ2xlKSAqIGFybUxlbjtcbiAgICBjb25zdCByeSA9IGZ5ICsgTWF0aC5zaW4oYW5nbGUpICogYXJtTGVuIC0gODtcblxuICAgIC8vIEZ1bGNydW0gdHJpYW5nbGVcbiAgICB0aGlzLmdhdWdlR2Z4LmZpbGxTdHlsZSgweGYwYzk2ZSwgMSk7XG4gICAgdGhpcy5nYXVnZUdmeC5maWxsVHJpYW5nbGUoZngsIGZ5IC0gOCwgZnggLSA3LCBmeSArIDYsIGZ4ICsgNywgZnkgKyA2KTtcbiAgICAvLyBCZWFtXG4gICAgdGhpcy5nYXVnZUdmeC5saW5lU3R5bGUoMywgMHhmN2VlZGIsIDEpO1xuICAgIHRoaXMuZ2F1Z2VHZngubGluZUJldHdlZW4obHgsIGx5LCByeCwgcnkpO1xuICAgIC8vIFBhbnNcbiAgICB0aGlzLmdhdWdlR2Z4LmZpbGxTdHlsZShib3JkZXJDb2wsIDEpO1xuICAgIHRoaXMuZ2F1Z2VHZnguZmlsbENpcmNsZShseCwgbHkgKyA0LCA0KTtcbiAgICB0aGlzLmdhdWdlR2Z4LmZpbGxDaXJjbGUocngsIHJ5ICsgNCwgNCk7XG5cbiAgICAvLyBQb3NpdGlvbiBnYXVnZSB0ZXh0c1xuICAgIGNvbnN0IHRleHRDZW50ZXJYID0gY3ggKyAxNjtcbiAgICBpZiAoaXNUZXN0aW5nKSB7XG4gICAgICB0aGlzLmdhdWdlVGl0bGVUZXh0LnNldFBvc2l0aW9uKHRleHRDZW50ZXJYLCBjeSAtIChjb21wYWN0ID8gMTEgOiAxNCkpO1xuICAgICAgdGhpcy5nYXVnZUhpbnRUZXh0XG4gICAgICAgIC5zZXRQb3NpdGlvbih0ZXh0Q2VudGVyWCwgY3kgKyAoY29tcGFjdCA/IDExIDogMTQpKVxuICAgICAgICAuc2V0Q29sb3IoJyNmZmY4ZTYnKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nYXVnZVRpdGxlVGV4dC5zZXRQb3NpdGlvbih0ZXh0Q2VudGVyWCwgY3kpO1xuICAgICAgdGhpcy5nYXVnZUhpbnRUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgR2FtZVJ1bnRpbWVTdGF0ZSwgU2F2ZURhdGEsIFVwZ3JhZGVJZCB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IExFVkVMUywgVVBHUkFERVMgfSBmcm9tICcuLi9kYXRhL3B1enpsZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZUhvaXN0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZUNvbW1hczogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVQcm9ub3VuOiAoKSA9PiB2b2lkO1xuICBvblN0ZWFkeTogKCkgPT4gdm9pZDtcbiAgb25TdGFtcDogKCkgPT4gdm9pZDtcbiAgb25OZXh0QWZ0ZXJGZWVkYmFjazogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RMZXZlbDogKGxldmVsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQnV5VXBncmFkZTogKGlkOiBVcGdyYWRlSWQpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25TdGFydEdvbGRlblJ1c2g6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRPdmVybGF5IHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYjogSHVkQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgaHVkVG9wITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGV2ZWxQaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdHJlYWtWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb2luc1ZhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJ1c2hQaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcnVzaFRpbWVyVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcnVzaEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tCYWRnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrVGV4dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrTmV4dEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZGVza1dyYXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBob2lzdEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNvbW1hc0J0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNvbW1hc0NoaXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9ub3VuQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvbm91bkNoaXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGVhZHlCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFtcEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEJvZHkhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiAnbm9uZScgfCAnbGV2ZWxzJyB8ICd1cGdyYWRlcycgfCAnc3VtbWFyeScgPSAnbm9uZSc7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYnVpbGREb20oKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGREb20oKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtdG9wIGhpZGRlblwiIGlkPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCIgaWQ9XCJodWQtbGV2ZWwtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPldvcmtzaG9wPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2YWxcIiBpZD1cImh1ZC1sZXZlbC12YWxcIj5MMSBcdTAwQjcgMS8zPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPlNjb3JlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2YWxcIiBpZD1cImh1ZC1zY29yZS12YWxcIj4wPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPlN0cmVhazwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidmFsXCIgaWQ9XCJodWQtc3RyZWFrLXZhbFwiPjA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxhYmVsXCI+Q29pbnM8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInZhbFwiIGlkPVwiaHVkLWNvaW5zLXZhbFwiPjA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsIHJ1c2gtYWN0aXZlXCIgaWQ9XCJodWQtcnVzaC1waWxsXCIgc3R5bGU9XCJkaXNwbGF5Om5vbmU7XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxhYmVsXCI+R09MREVOIFJVU0g8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInZhbFwiIGlkPVwiaHVkLXJ1c2gtdGltZXJcIj4zNXM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG4gcnVzaC1yZWFkeVwiIGlkPVwiYnRuLXJ1c2hcIiBzdHlsZT1cImRpc3BsYXk6bm9uZTtcIiB0eXBlPVwiYnV0dG9uXCI+XHUyNjA1IEdPTERFTiBSVVNIPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi11cGdyYWRlc1wiIHR5cGU9XCJidXR0b25cIj5cdTI2OTkgSE9PS1M8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0blwiIGlkPVwiYnRuLWxldmVsc1wiIHR5cGU9XCJidXR0b25cIj5cdTI2MzAgTEVWRUxTPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1tdXRlXCIgdHlwZT1cImJ1dHRvblwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgU291bmRcIj5cdUQ4M0RcdUREMEE8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lclwiIGlkPVwiZmVlZGJhY2stYmFubmVyXCIgcm9sZT1cInN0YXR1c1wiIGFyaWEtbGl2ZT1cInBvbGl0ZVwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImZlZWRiYWNrLWJhZGdlXCIgaWQ9XCJmZWVkYmFjay1iYWRnZVwiPlNUQU1QRUQ8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiZmVlZGJhY2stdGV4dFwiIGlkPVwiZmVlZGJhY2stdGV4dFwiPjwvc3Bhbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImZlZWRiYWNrLW5leHQtYnRuXCIgaWQ9XCJmZWVkYmFjay1uZXh0LWJ0blwiIHR5cGU9XCJidXR0b25cIj5ORVhUIFx1MjE5MjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWRlc2std3JhcCBoaWRkZW5cIiBpZD1cImNvbnRyb2wtZGVzay13cmFwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWRlc2tcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZGVzay1idG4gaG9pc3QtYnRuXCIgaWQ9XCJidG4taG9pc3RcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgICA8c3BhbiBpZD1cImhvaXN0LWxhYmVsXCI+XHUyNUIyIEhPSVNUIFRFU1Q8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImtleS1oaW50XCI+U1BBQ0U8L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImRlc2stYnRuXCIgaWQ9XCJidG4tY29tbWFzXCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICAgPHNwYW4+Q09NTUFTPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0ZS1jaGlwXCIgaWQ9XCJjb21tYXMtY2hpcFwiPk9GRjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj5DPC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJkZXNrLWJ0biBoaWRkZW4tYnRuXCIgaWQ9XCJidG4tcHJvbm91blwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgIDxzcGFuPldPUkQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXRlLWNoaXBcIiBpZD1cInByb25vdW4tY2hpcFwiPnRoYXQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImtleS1oaW50XCI+VDwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZGVzay1idG4gc3RlYWR5LWJ0biBoaWRkZW4tYnRuXCIgaWQ9XCJidG4tc3RlYWR5XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICAgPHNwYW4+XHUyNjkzIFNURUFEWTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj5TPC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJkZXNrLWJ0biBzdGFtcC1idG5cIiBpZD1cImJ0bi1zdGFtcFwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgIDxzcGFuPlx1MjcxMyBTVEFNUDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj5FTlRFUjwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLW92ZXJsYXlcIiBpZD1cInRpdGxlLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+U3ludGF4IEVuZ2luZWVyaW5nIFdvcmtzaG9wIFx1MDBCNyBHcmFkZXMgNlx1MjAxMzg8L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+Q2xhdXNlIENyYW5lPC9oMT5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICBIb2lzdCByZWxhdGl2ZSBjbGF1c2VzIHN0cmFpZ2h0IG91dCBvZiBlYWNoIHNlbnRlbmNlIHRvIHRlc3Qgd2hldGhlciB0aGUgY29yZSBtZWFuaW5nIGJyZWFrcyBvciBzdGF5cyBpbnRhY3QuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1zdGVwc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXN0ZXBcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4xLiBIT0lTVCBURVNUPC9zdHJvbmc+XG4gICAgICAgICAgICAgIExpZnQgdGhlIGNsYXVzZSBibG9jayB0byBpbnNwZWN0IHRoZSBjb3JlIHNlbnRlbmNlLlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtc3RlcFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPjIuIENPTU1BUyAmYW1wOyBXT1JEPC9zdHJvbmc+XG4gICAgICAgICAgICAgIEVzc2VudGlhbCA9IG5vIGNvbW1hcyAmYW1wOyA8ZW0+dGhhdDwvZW0+LiBFeHRyYSA9IGNvbW1hcyAmYW1wOyA8ZW0+d2hpY2g8L2VtPi5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXN0ZXBcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4zLiBTVEFNUCBQTEFOPC9zdHJvbmc+XG4gICAgICAgICAgICAgIEJyYXZlIG91dGRvb3IgZ3VzdHMsIHVwZ3JhZGUgaG9va3MgJmFtcDsgdHJpZ2dlciBHb2xkZW4gUnVzaGVzIVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktY3RhXCIgaWQ9XCJidG4tcGxheVwiIHR5cGU9XCJidXR0b25cIj5TdGFydCBTaGlmdDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgaGlkZGVuXCIgaWQ9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgaWQ9XCJtb2RhbC10aXRsZVwiPldvcmtzaG9wPC9oMj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJtb2RhbC1jbG9zZVwiIGlkPVwibW9kYWwtY2xvc2VcIiB0eXBlPVwiYnV0dG9uXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBpZD1cIm1vZGFsLWJvZHlcIj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5odWRUb3AgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC10b3AnKSE7XG4gICAgdGhpcy5sZXZlbFBpbGwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1sZXZlbC1waWxsJykhO1xuICAgIHRoaXMuc2NvcmVWYWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1zY29yZS12YWwnKSE7XG4gICAgdGhpcy5zdHJlYWtWYWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1zdHJlYWstdmFsJykhO1xuICAgIHRoaXMuY29pbnNWYWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1jb2lucy12YWwnKSE7XG4gICAgdGhpcy5ydXNoUGlsbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXJ1c2gtcGlsbCcpITtcbiAgICB0aGlzLnJ1c2hUaW1lclZhbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXJ1c2gtdGltZXInKSE7XG4gICAgdGhpcy5ydXNoQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcnVzaCcpITtcbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJykhO1xuXG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lciA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjZmVlZGJhY2stYmFubmVyJykhO1xuICAgIHRoaXMuZmVlZGJhY2tCYWRnZSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjZmVlZGJhY2stYmFkZ2UnKSE7XG4gICAgdGhpcy5mZWVkYmFja1RleHQgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2ZlZWRiYWNrLXRleHQnKSE7XG4gICAgdGhpcy5mZWVkYmFja05leHRCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2ZlZWRiYWNrLW5leHQtYnRuJykhO1xuXG4gICAgdGhpcy5kZXNrV3JhcCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29udHJvbC1kZXNrLXdyYXAnKSE7XG4gICAgdGhpcy5ob2lzdEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWhvaXN0JykhO1xuICAgIHRoaXMuY29tbWFzQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY29tbWFzJykhO1xuICAgIHRoaXMuY29tbWFzQ2hpcCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29tbWFzLWNoaXAnKSE7XG4gICAgdGhpcy5wcm9ub3VuQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcHJvbm91bicpITtcbiAgICB0aGlzLnByb25vdW5DaGlwID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNwcm9ub3VuLWNoaXAnKSE7XG4gICAgdGhpcy5zdGVhZHlCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdGVhZHknKSE7XG4gICAgdGhpcy5zdGFtcEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YW1wJykhO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1iYWNrZHJvcCcpITtcbiAgICB0aGlzLm1vZGFsVGl0bGUgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI21vZGFsLXRpdGxlJykhO1xuICAgIHRoaXMubW9kYWxCb2R5ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1ib2R5JykhO1xuXG4gICAgLy8gRXZlbnQgYmluZGluZ3NcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1wbGF5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuaG9pc3RCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlSG9pc3QoKSk7XG4gICAgdGhpcy5jb21tYXNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlQ29tbWFzKCkpO1xuICAgIHRoaXMucHJvbm91bkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVQcm9ub3VuKCkpO1xuICAgIHRoaXMuc3RlYWR5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN0ZWFkeSgpKTtcbiAgICB0aGlzLnN0YW1wQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN0YW1wKCkpO1xuICAgIHRoaXMuZmVlZGJhY2tOZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk5leHRBZnRlckZlZWRiYWNrKCkpO1xuICAgIHRoaXMucnVzaEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydEdvbGRlblJ1c2goKSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVkVmlzdWFsKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWxldmVscycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3BlbkxldmVsc01vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdXBncmFkZXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9wZW5VcGdyYWRlc01vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMubW9kYWxCYWNrZHJvcCkgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxhc3RTYXZlOiBTYXZlRGF0YSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RTdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSB8IG51bGwgPSBudWxsO1xuXG4gIHB1YmxpYyBzZXRNdXRlZFZpc3VhbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEUnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgc3luYyhzdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSwgc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RTYXZlID0gc2F2ZTtcbiAgICB0aGlzLmxhc3RTdGF0ZSA9IHN0YXRlO1xuXG4gICAgY29uc3QgcGxheWluZyA9IHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXBsYXlpbmcpO1xuICAgIHRoaXMuZGVza1dyYXAuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXBsYXlpbmcpO1xuXG4gICAgY29uc3QgZW52TGFiZWwgPSBzdGF0ZS5nb2xkZW5SdXNoQWN0aXZlXG4gICAgICA/ICdHb2xkZW4gUnVzaCdcbiAgICAgIDogc3RhdGUuZW52aXJvbm1lbnQgPT09ICd3b3Jrc2hvcCdcbiAgICAgICAgPyAnV29ya3Nob3AnXG4gICAgICAgIDogJ091dGRvb3IgWWFyZCc7XG4gICAgY29uc3QgbHZsTGFiZWxFbCA9IHRoaXMubGV2ZWxQaWxsLnF1ZXJ5U2VsZWN0b3IoJy5sYWJlbCcpITtcbiAgICBjb25zdCBsdmxWYWxFbCA9IHRoaXMubGV2ZWxQaWxsLnF1ZXJ5U2VsZWN0b3IoJyNodWQtbGV2ZWwtdmFsJykhO1xuICAgIGx2bExhYmVsRWwudGV4dENvbnRlbnQgPSBlbnZMYWJlbDtcbiAgICBsdmxWYWxFbC50ZXh0Q29udGVudCA9IHN0YXRlLmdvbGRlblJ1c2hBY3RpdmVcbiAgICAgID8gYENsYXVzZSAjJHtzdGF0ZS5wdXp6bGVJbmRleCArIDF9YFxuICAgICAgOiBgTCR7c3RhdGUubGV2ZWx9IFx1MDBCNyAke3N0YXRlLnB1enpsZUluZGV4ICsgMX0vJHtzdGF0ZS50b3RhbFB1enpsZXNJbkxldmVsfWA7XG5cbiAgICB0aGlzLnNjb3JlVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICB0aGlzLnN0cmVha1ZhbC50ZXh0Q29udGVudCA9IHN0YXRlLnN0cmVhayA+IDAgPyBgJHtzdGF0ZS5zdHJlYWt9eGAgOiAnMCc7XG4gICAgdGhpcy5jb2luc1ZhbC50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5jb2lucyk7XG5cbiAgICBpZiAoc3RhdGUuZ29sZGVuUnVzaEFjdGl2ZSkge1xuICAgICAgdGhpcy5ydXNoUGlsbC5zdHlsZS5kaXNwbGF5ID0gJ2lubGluZS1mbGV4JztcbiAgICAgIHRoaXMucnVzaFRpbWVyVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5jZWlsKHN0YXRlLmdvbGRlblJ1c2hUaW1lcil9c2A7XG4gICAgICB0aGlzLnJ1c2hCdG4uc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ydXNoUGlsbC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgdGhpcy5ydXNoQnRuLnN0eWxlLmRpc3BsYXkgPSBzdGF0ZS5ydXNoQ2hhcmdlID49IDMgPyAnaW5saW5lLWZsZXgnIDogJ25vbmUnO1xuICAgIH1cblxuICAgIC8vIEhvaXN0IGJ1dHRvblxuICAgIGNvbnN0IGhvaXN0TGFiZWwgPSB0aGlzLmhvaXN0QnRuLnF1ZXJ5U2VsZWN0b3IoJyNob2lzdC1sYWJlbCcpITtcbiAgICBob2lzdExhYmVsLnRleHRDb250ZW50ID0gc3RhdGUuaXNIb2lzdGVkID8gJ1x1MjVCQyBMT1dFUiBCTE9DSycgOiAnXHUyNUIyIEhPSVNUIFRFU1QnO1xuICAgIHRoaXMuaG9pc3RCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaG9pc3RlZCcsIHN0YXRlLmlzSG9pc3RlZCk7XG5cbiAgICAvLyBDb21tYXMgYnV0dG9uXG4gICAgdGhpcy5jb21tYXNCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLW9uJywgc3RhdGUuY29tbWFzT24pO1xuICAgIHRoaXMuY29tbWFzQ2hpcC50ZXh0Q29udGVudCA9IHN0YXRlLmNvbW1hc09uID8gJywgT04gLCcgOiAnT0ZGJztcblxuICAgIC8vIFRoYXQvV2hpY2ggYnV0dG9uXG4gICAgdGhpcy5wcm9ub3VuQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbi1idG4nLCAhc3RhdGUuaGFzVGhhdFdoaWNoKTtcbiAgICB0aGlzLnByb25vdW5CdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLW9uJywgc3RhdGUuc2VsZWN0ZWRQcm9ub3VuID09PSAnd2hpY2gnKTtcbiAgICB0aGlzLnByb25vdW5DaGlwLnRleHRDb250ZW50ID0gc3RhdGUuc2VsZWN0ZWRQcm9ub3VuO1xuXG4gICAgLy8gU3RlYWR5IGJ1dHRvbiAoc2hvd24gb3V0ZG9vcnMgd2hlbiBob2lzdGVkKVxuICAgIGNvbnN0IHNob3dTdGVhZHkgPSBzdGF0ZS5lbnZpcm9ubWVudCA9PT0gJ291dGRvb3InICYmIHN0YXRlLmlzSG9pc3RlZDtcbiAgICB0aGlzLnN0ZWFkeUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4tYnRuJywgIXNob3dTdGVhZHkpO1xuXG4gICAgdGhpcy5zdGFtcEJ0bi5kaXNhYmxlZCA9ICFzdGF0ZS5jYW5TdWJtaXQ7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ3VwZ3JhZGVzJykge1xuICAgICAgdGhpcy5yZW5kZXJVcGdyYWRlc0JvZHkoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdsZXZlbHMnKSB7XG4gICAgICB0aGlzLnJlbmRlckxldmVsc0JvZHkoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKGtpbmQ6ICdzdWNjZXNzJyB8ICdlcnJvcicgfCAnaW5mbycsIGJhZGdlOiBzdHJpbmcsIHRleHQ6IHN0cmluZywgc2hvd05leHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1iYW5uZXIgdmlzaWJsZSAke2tpbmR9YDtcbiAgICB0aGlzLmZlZWRiYWNrQmFkZ2UudGV4dENvbnRlbnQgPSBiYWRnZTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5mZWVkYmFja05leHRCdG4uc3R5bGUuZGlzcGxheSA9IHNob3dOZXh0ID8gJ2lubGluZS1ibG9jaycgOiAnbm9uZSc7XG4gIH1cblxuICBwdWJsaWMgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICB9XG5cbiAgcHVibGljIG9wZW5MZXZlbHNNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ2xldmVscyc7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gJ1NlbGVjdCBDb3Vyc2UgTGV2ZWwnO1xuICAgIHRoaXMucmVuZGVyTGV2ZWxzQm9keSgpO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGV2ZWxzQm9keSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubGFzdFNhdmUgfHwgIXRoaXMubGFzdFN0YXRlKSByZXR1cm47XG4gICAgY29uc3Qgc2F2ZSA9IHRoaXMubGFzdFNhdmU7XG4gICAgY29uc3QgY3VyID0gdGhpcy5sYXN0U3RhdGUubGV2ZWw7XG4gICAgY29uc3QgY2FyZHMgPSBMRVZFTFMubWFwKChsdmwpID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gbHZsLmxldmVsIDw9IHNhdmUudW5sb2NrZWRMZXZlbDtcbiAgICAgIGNvbnN0IGRvbmUgPSBzYXZlLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwubGV2ZWwpO1xuICAgICAgY29uc3QgZW52VGFnID0gbHZsLmVudmlyb25tZW50ID09PSAnd29ya3Nob3AnID8gJ1dvcmtzaG9wJyA6ICdPdXRkb29yIFx1RDgzRFx1RENBOCc7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibGV2ZWwtY2FyZCAke2x2bC5sZXZlbCA9PT0gY3VyID8gJ2N1cnJlbnQnIDogJyd9ICR7ZG9uZSA/ICdjb21wbGV0ZWQnIDogJyd9XCJcbiAgICAgICAgICAgICAgICBkYXRhLWx2bD1cIiR7bHZsLmxldmVsfVwiICR7dW5sb2NrZWQgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsdmwtdGFnXCI+XG4gICAgICAgICAgICA8c3Bhbj5MVkwgJHtsdmwubGV2ZWx9IFx1MDBCNyAke2VudlRhZ308L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj4ke2RvbmUgPyAnXHUyNzEzJyA6IHVubG9ja2VkID8gJ09QRU4nIDogJ1x1RDgzRFx1REQxMid9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsdmwtbmFtZVwiPiR7bHZsLnRpdGxlfTwvZGl2PlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibGV2ZWwtZ3JpZFwiPiR7Y2FyZHN9PC9kaXY+XG4gICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDoxNHB4OyBkaXNwbGF5OmZsZXg7IGp1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuOyBhbGlnbi1pdGVtczpjZW50ZXI7IGZsZXgtd3JhcDp3cmFwOyBnYXA6MTBweDtcIj5cbiAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTRweDsgY29sb3I6IzNkNGU2MTtcIj5CZXN0IFNjb3JlOiA8c3Ryb25nPiR7c2F2ZS5oaWdoU2NvcmV9PC9zdHJvbmc+IFx1MDBCNyBCZXN0IFN0cmVhazogPHN0cm9uZz4ke3NhdmUuYmVzdFN0cmVha308L3N0cm9uZz48L3NwYW4+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJ1cGdyYWRlLWJ1eS1idG5cIiBpZD1cIm1vZGFsLXJ1c2gtYnRuXCIgdHlwZT1cImJ1dHRvblwiPlx1MjYwNSBQbGF5IEdvbGRlbiBDbGF1c2UgUnVzaCAoMnggQ29pbnMpPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5tb2RhbEJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5sZXZlbC1jYXJkW2RhdGEtbHZsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBsdmwgPSBOdW1iZXIoYnRuLmRhdGFzZXQubHZsKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIHRoaXMuY2Iub25TZWxlY3RMZXZlbChsdmwpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGFsQm9keS5xdWVyeVNlbGVjdG9yKCcjbW9kYWwtcnVzaC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIHRoaXMuY2Iub25TdGFydEdvbGRlblJ1c2goKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuVXBncmFkZXNNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ3VwZ3JhZGVzJztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnTWVjaGFuaWNhbCBIb29rIFVwZ3JhZGVzJztcbiAgICB0aGlzLnJlbmRlclVwZ3JhZGVzQm9keSgpO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVXBncmFkZXNCb2R5KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sYXN0U2F2ZSkgcmV0dXJuO1xuICAgIGNvbnN0IHNhdmUgPSB0aGlzLmxhc3RTYXZlO1xuICAgIGNvbnN0IHJvd3MgPSBVUEdSQURFUy5tYXAoKHVwKSA9PiB7XG4gICAgICBjb25zdCBvd25lZCA9IHNhdmUudXBncmFkZXNbdXAuaWRdO1xuICAgICAgY29uc3QgY2FuQWZmb3JkID0gc2F2ZS5jb2lucyA+PSB1cC5jb3N0O1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtcm93XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtaW5mb1wiPlxuICAgICAgICAgICAgPGg0PiR7dXAubmFtZX08L2g0PlxuICAgICAgICAgICAgPHA+JHt1cC5kZXNjcmlwdGlvbn08L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInVwZ3JhZGUtYnV5LWJ0biAke293bmVkID8gJ293bmVkJyA6ICcnfVwiXG4gICAgICAgICAgICAgICAgICBkYXRhLXVwPVwiJHt1cC5pZH1cIiAke293bmVkIHx8ICFjYW5BZmZvcmQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgJHtvd25lZCA/ICdJTlNUQUxMRUQgXHUyNzEzJyA6IGBcdUQ4M0VcdURFOTkgJHt1cC5jb3N0fWB9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMubW9kYWxCb2R5LmlubmVySFRNTCA9IGBcbiAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjAgMCAxMnB4IDA7IGZvbnQtc2l6ZToxNHB4OyBjb2xvcjojM2Q0ZTYxO1wiPlxuICAgICAgICBBdmFpbGFibGUgQmx1ZXByaW50IENvaW5zOiA8c3Ryb25nPlx1RDgzRVx1REU5OSAke3NhdmUuY29pbnN9PC9zdHJvbmc+XG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1saXN0XCI+JHtyb3dzfTwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsQm9keS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnVwZ3JhZGUtYnV5LWJ0bltkYXRhLXVwXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LnVwIGFzIFVwZ3JhZGVJZDtcbiAgICAgICAgdGhpcy5jYi5vbkJ1eVVwZ3JhZGUoaWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgb3BlblN1bW1hcnlNb2RhbCh0aXRsZTogc3RyaW5nLCBzdWJ0aXRsZTogc3RyaW5nLCBwcmltYXJ5TGFiZWw6IHN0cmluZywgb25QcmltYXJ5OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdzdW1tYXJ5JztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSB0aXRsZTtcbiAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSBgXG4gICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxN3B4OyBsaW5lLWhlaWdodDoxLjQ1OyBtYXJnaW46MCAwIDE4cHggMDsgY29sb3I6IzI0MzAzZTtcIj4ke3N1YnRpdGxlfTwvcD5cbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGp1c3RpZnktY29udGVudDpmbGV4LWVuZDsgZ2FwOjEwcHg7IGZsZXgtd3JhcDp3cmFwO1wiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0blwiIGlkPVwic3VtLXVwZ3JhZGVzXCIgdHlwZT1cImJ1dHRvblwiIHN0eWxlPVwiY29sb3I6I2ZmZjtcIj5cdTI2OTkgVXBncmFkZXM8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktY3RhXCIgaWQ9XCJzdW0tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIiBzdHlsZT1cImZvbnQtc2l6ZToxOHB4OyBwYWRkaW5nOjEwcHggMjZweDsgbWluLWhlaWdodDo0NnB4O1wiPiR7cHJpbWFyeUxhYmVsfTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEJvZHkucXVlcnlTZWxlY3RvcignI3N1bS11cGdyYWRlcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3BlblVwZ3JhZGVzTW9kYWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsQm9keS5xdWVyeVNlbGVjdG9yKCcjc3VtLXByaW1hcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIG9uUHJpbWFyeSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdub25lJztcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaXNNb2RhbE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJztcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNFWixNQUFNLFdBQXlCO0FBQUEsSUFDcEM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLGFBQWE7QUFBQSxJQUNmO0FBQUEsSUFDQTtBQUFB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
