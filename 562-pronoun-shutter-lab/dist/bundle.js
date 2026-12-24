(() => {
  // src/data/contracts.ts
  var BADGE_DEFS = [
    {
      id: "subject_specialist",
      name: "Subject Specialist",
      description: "Cleared Tier 1: Compound Subjects",
      image: "assets/sprites/badge_subject.png"
    },
    {
      id: "object_auditor",
      name: "Object Auditor",
      description: "Cleared Tier 2: Compound Objects",
      image: "assets/sprites/badge_object.png"
    },
    {
      id: "chief_proofreader",
      name: "Chief Proofreader",
      description: "Cleared Tier 3: Reflexive & Intensive Lock",
      image: "assets/sprites/badge_chief.png"
    },
    {
      id: "shutter_pro",
      name: "Shutter Pro",
      description: "Used the isolation shutter on 5+ contracts",
      image: "assets/sprites/badge_object.png"
    },
    {
      id: "flawless_desk",
      name: "Flawless Desk",
      description: "Cleared any tier with 100% accuracy",
      image: "assets/sprites/badge_chief.png"
    }
  ];
  var EDITORIAL_TIERS = [
    {
      id: 0,
      name: "Compound Subjects",
      shortLabel: "TIER 1: SUBJECTS",
      badgeId: "subject_specialist",
      badgeName: "Subject Specialist",
      badgeImage: "assets/sprites/badge_subject.png",
      unlockRequirement: "Open to all technicians",
      contracts: [
        {
          id: "t1-1",
          code: "CONTRACT #101",
          tag: "COMPOUND SUBJECT",
          kind: "pronoun-case",
          prompt: "Slide the privacy shutter over the compound noun to test the bare pronoun.",
          beforeShutter: "",
          shutterPhrase: "Maya and",
          betweenText: " ",
          slotDisplay: "I / me",
          inlineOptions: ["I", "me"],
          afterSlot: " built the solar rover.",
          audioCheckIsolated: '"I built the solar rover." vs. "me built the solar rover."',
          errorHint: 'Slide the shutter over "Maya and" \u2014 you would say "I built", not "me built".',
          successNote: 'Subjective case "I" is the subject performing the action "built".',
          options: [
            { id: "I", label: "I", sublabel: "Subjective", isCorrect: true, resolvedText: "I" },
            { id: "me", label: "me", sublabel: "Objective", isCorrect: false, resolvedText: "me" }
          ]
        },
        {
          id: "t1-2",
          code: "CONTRACT #102",
          tag: "COMPOUND SUBJECT",
          kind: "pronoun-case",
          prompt: "Cover the first subject with the shutter, then pick the bare pronoun that sounds right.",
          beforeShutter: "",
          shutterPhrase: "The lead editor and",
          betweenText: " ",
          slotDisplay: "she / her",
          inlineOptions: ["she", "her"],
          afterSlot: " revised the front page.",
          audioCheckIsolated: '"She revised the front page." vs. "Her revised the front page."',
          errorHint: 'Test the bare pronoun alone: "She revised" works; "Her revised" does not.',
          successNote: 'Correct! "she" is the subjective pronoun paired with "The lead editor".',
          options: [
            { id: "her", label: "her", sublabel: "Objective", isCorrect: false, resolvedText: "her" },
            { id: "she", label: "she", sublabel: "Subjective", isCorrect: true, resolvedText: "she" }
          ]
        },
        {
          id: "t1-3",
          code: "CONTRACT #103",
          tag: "COMPOUND SUBJECT",
          kind: "pronoun-case",
          prompt: 'Isolate the pronoun before the verb "calibrated".',
          beforeShutter: "",
          shutterPhrase: "Devon and",
          betweenText: " ",
          slotDisplay: "he / him",
          inlineOptions: ["he", "him"],
          afterSlot: " calibrated the observatory lens.",
          audioCheckIsolated: '"He calibrated the lens." vs. "Him calibrated the lens."',
          errorHint: 'Hide "Devon and" with the shutter \u2014 "He calibrated" is the right subject case.',
          successNote: 'Approved! "he" acts as part of the compound subject.',
          options: [
            { id: "he", label: "he", sublabel: "Subjective", isCorrect: true, resolvedText: "he" },
            { id: "him", label: "him", sublabel: "Objective", isCorrect: false, resolvedText: "him" }
          ]
        },
        {
          id: "t1-4",
          code: "CONTRACT #104",
          tag: "COMPOUND SUBJECT",
          kind: "pronoun-case",
          prompt: 'Use the shutter on "Either Priya or" to test the subject pronoun.',
          beforeShutter: "",
          shutterPhrase: "Either Priya or",
          betweenText: " ",
          slotDisplay: "they / them",
          inlineOptions: ["they", "them"],
          afterSlot: " will present the lab report.",
          audioCheckIsolated: '"They will present the report." vs. "Them will present the report."',
          errorHint: 'Read it bare: "They will present" uses the subjective case.',
          successNote: 'Clean edit! "they" is the subjective pronoun before "will present".',
          options: [
            { id: "them", label: "them", sublabel: "Objective", isCorrect: false, resolvedText: "them" },
            { id: "they", label: "they", sublabel: "Subjective", isCorrect: true, resolvedText: "they" }
          ]
        },
        {
          id: "t1-5",
          code: "CONTRACT #105",
          tag: "COMPOUND SUBJECT",
          kind: "pronoun-case",
          prompt: "Slide the shutter over the paired noun phrase and select the subject pronoun.",
          beforeShutter: "",
          shutterPhrase: "Both the interns and",
          betweenText: " ",
          slotDisplay: "we / us",
          inlineOptions: ["we", "us"],
          afterSlot: " tested the acoustic chamber.",
          audioCheckIsolated: '"We tested the chamber." vs. "Us tested the chamber."',
          errorHint: 'Cover "Both the interns and" \u2014 you would say "We tested", not "Us tested".',
          successNote: 'Verified! "we" takes the subjective case as the doer of "tested".',
          options: [
            { id: "we", label: "we", sublabel: "Subjective", isCorrect: true, resolvedText: "we" },
            { id: "us", label: "us", sublabel: "Objective", isCorrect: false, resolvedText: "us" }
          ]
        },
        {
          id: "t1-6",
          code: "CONTRACT #106",
          tag: "COMPOUND SUBJECT",
          kind: "pronoun-case",
          prompt: "Final subject audit! Isolate the bare pronoun with the shutter.",
          beforeShutter: "",
          shutterPhrase: "Neither Marcus nor",
          betweenText: " ",
          slotDisplay: "I / me",
          inlineOptions: ["I", "me"],
          afterSlot: " expected the early frost.",
          audioCheckIsolated: '"I expected the early frost." vs. "me expected the early frost."',
          errorHint: 'Check the isolated phrase: "I expected" is grammatical; "me expected" is not.',
          successNote: 'Tier 1 mastery! "I" is the subjective pronoun for "expected".',
          options: [
            { id: "me", label: "me", sublabel: "Objective", isCorrect: false, resolvedText: "me" },
            { id: "I", label: "I", sublabel: "Subjective", isCorrect: true, resolvedText: "I" }
          ]
        }
      ]
    },
    {
      id: 1,
      name: "Compound Objects",
      shortLabel: "TIER 2: OBJECTS",
      badgeId: "object_auditor",
      badgeName: "Object Auditor",
      badgeImage: "assets/sprites/badge_object.png",
      unlockRequirement: "Earn Subject Specialist badge",
      contracts: [
        {
          id: "t2-1",
          code: "CONTRACT #201",
          tag: "DIRECT OBJECT",
          kind: "pronoun-case",
          prompt: 'Slide the shutter over "Jordan and" to hear which object pronoun fits after "praised".',
          beforeShutter: "The coach praised ",
          shutterPhrase: "Jordan and",
          betweenText: " ",
          slotDisplay: "he / him",
          inlineOptions: ["he", "him"],
          afterSlot: " after the match.",
          audioCheckIsolated: '"The coach praised him." vs. "The coach praised he."',
          errorHint: 'With "Jordan and" covered, "The coach praised him" takes the objective case.',
          successNote: 'Approved! "him" is the direct object receiving the verb "praised".',
          options: [
            { id: "he", label: "he", sublabel: "Subjective", isCorrect: false, resolvedText: "he" },
            { id: "him", label: "him", sublabel: "Objective", isCorrect: true, resolvedText: "him" }
          ]
        },
        {
          id: "t2-2",
          code: "CONTRACT #202",
          tag: "OBJECT OF PREPOSITION",
          kind: "pronoun-case",
          prompt: 'Prepositions like "between" always take the objective case. Test it with the shutter!',
          beforeShutter: "Between ",
          shutterPhrase: "you and",
          betweenText: " ",
          slotDisplay: "I / me",
          inlineOptions: ["I", "me"],
          afterSlot: ", the secret draft is brilliant.",
          audioCheckIsolated: '"Between me..." (object of preposition "between")',
          errorHint: '"Between" is a preposition \u2014 its object must be "me", never "I".',
          successNote: 'Sharp ear! "Between you and me" uses the objective pronoun "me".',
          options: [
            { id: "me", label: "me", sublabel: "Objective", isCorrect: true, resolvedText: "me" },
            { id: "I", label: "I", sublabel: "Subjective", isCorrect: false, resolvedText: "I" }
          ]
        },
        {
          id: "t2-3",
          code: "CONTRACT #203",
          tag: "DIRECT OBJECT",
          kind: "pronoun-case",
          prompt: 'Isolate the bare pronoun following "invited".',
          beforeShutter: "The museum invited ",
          shutterPhrase: "Tessa and",
          betweenText: " ",
          slotDisplay: "she / her",
          inlineOptions: ["she", "her"],
          afterSlot: " to the gallery preview.",
          audioCheckIsolated: '"The museum invited her." vs. "The museum invited she."',
          errorHint: 'Slide the shutter over "Tessa and" \u2014 "invited her" is the correct object case.',
          successNote: 'Verified! "her" is the direct object of "invited".',
          options: [
            { id: "she", label: "she", sublabel: "Subjective", isCorrect: false, resolvedText: "she" },
            { id: "her", label: "her", sublabel: "Objective", isCorrect: true, resolvedText: "her" }
          ]
        },
        {
          id: "t2-4",
          code: "CONTRACT #204",
          tag: "OBJECT OF PREPOSITION",
          kind: "pronoun-case",
          prompt: 'Cover "Kai and" to test the pronoun after the preposition "to".',
          beforeShutter: "Please forward the notes to ",
          shutterPhrase: "Kai and",
          betweenText: " ",
          slotDisplay: "I / me",
          inlineOptions: ["I", "me"],
          afterSlot: " by Friday.",
          audioCheckIsolated: '"Forward the notes to me." vs. "Forward the notes to I."',
          errorHint: 'Read it bare: "to me" is objective; "to I" is incorrect.',
          successNote: 'Clean copy! "me" is the object of the preposition "to".',
          options: [
            { id: "me", label: "me", sublabel: "Objective", isCorrect: true, resolvedText: "me" },
            { id: "I", label: "I", sublabel: "Subjective", isCorrect: false, resolvedText: "I" }
          ]
        },
        {
          id: "t2-5",
          code: "CONTRACT #205",
          tag: "DIRECT OBJECT",
          kind: "pronoun-case",
          prompt: 'Lock the shutter over "the seniors and" to isolate the object pronoun.',
          beforeShutter: "The committee congratulated ",
          shutterPhrase: "the seniors and",
          betweenText: " ",
          slotDisplay: "we / us",
          inlineOptions: ["we", "us"],
          afterSlot: " on stage.",
          audioCheckIsolated: '"The committee congratulated us." vs. "...congratulated we."',
          errorHint: 'Cover "the seniors and" \u2014 you would say "congratulated us".',
          successNote: 'Approved! "us" is the direct object of "congratulated".',
          options: [
            { id: "we", label: "we", sublabel: "Subjective", isCorrect: false, resolvedText: "we" },
            { id: "us", label: "us", sublabel: "Objective", isCorrect: true, resolvedText: "us" }
          ]
        },
        {
          id: "t2-6",
          code: "CONTRACT #206",
          tag: "OBJECT OF PREPOSITION",
          kind: "pronoun-case",
          prompt: 'Final object audit! Test the bare pronoun after "for".',
          beforeShutter: "A parcel arrived for ",
          shutterPhrase: "Elena and",
          betweenText: " ",
          slotDisplay: "they / them",
          inlineOptions: ["they", "them"],
          afterSlot: " this morning.",
          audioCheckIsolated: '"A parcel arrived for them." vs. "...arrived for they."',
          errorHint: 'After the preposition "for", use the objective pronoun "them".',
          successNote: 'Tier 2 cleared! "them" is the object of the preposition "for".',
          options: [
            { id: "them", label: "them", sublabel: "Objective", isCorrect: true, resolvedText: "them" },
            { id: "they", label: "they", sublabel: "Subjective", isCorrect: false, resolvedText: "they" }
          ]
        }
      ]
    },
    {
      id: 2,
      name: "Reflexive & Intensive",
      shortLabel: "TIER 3: REFLEXIVE LOCK",
      badgeId: "chief_proofreader",
      badgeName: "Chief Proofreader",
      badgeImage: "assets/sprites/badge_chief.png",
      unlockRequirement: "Earn Object Auditor badge",
      contracts: [
        {
          id: "t3-1",
          code: "CONTRACT #301",
          tag: "REFLEXIVE AUDIT",
          kind: "reflexive-check",
          prompt: 'Slide the shutter over "Sam and". Does "myself" have a matching subject "I", or is it misused?',
          beforeShutter: "Send the revised contract to ",
          shutterPhrase: "Sam and",
          betweenText: " ",
          slotDisplay: "myself",
          afterSlot: ".",
          audioCheckIsolated: '"Send the revised contract to myself." \u2014 No subject "I"! Should be "me".',
          errorHint: 'The subject is implied "you", not "I" \u2014 so "myself" is misused here and should be "me".',
          successNote: 'Misused reflexive caught! Replaced "myself" with objective pronoun "me".',
          options: [
            { id: "fix-me", label: "Flag & Fix \u2192 me", sublabel: "Misused Reflexive", isCorrect: true, resolvedText: "me" },
            { id: "ok-ref", label: "Approve: Reflexive", sublabel: "Valid Object", isCorrect: false, resolvedText: "myself" },
            { id: "ok-int", label: "Approve: Intensive", sublabel: "Valid Emphasis", isCorrect: false, resolvedText: "myself" }
          ]
        },
        {
          id: "t3-2",
          code: "CONTRACT #302",
          tag: "INTENSIVE CHECK",
          kind: "reflexive-check",
          prompt: 'Slide the shutter over "myself" for a Removal Test. If the sentence still works, it is Intensive!',
          beforeShutter: "I ",
          shutterPhrase: "myself",
          betweenText: "",
          slotDisplay: "myself",
          shutterCoversSlot: true,
          afterSlot: " soldered the prototype circuit.",
          audioCheckIsolated: 'Removal Test: "I soldered the prototype circuit." Still complete \u2192 Valid Intensive!',
          errorHint: 'Removing "myself" leaves "I soldered the prototype circuit" intact \u2014 that proves it is Intensive.',
          successNote: 'Approved! "myself" emphasizes "I" and can be removed without breaking the sentence.',
          options: [
            { id: "ok-int", label: "Approve: Intensive", sublabel: "Valid Emphasis", isCorrect: true, resolvedText: "myself" },
            { id: "ok-ref", label: "Approve: Reflexive", sublabel: "Required Object", isCorrect: false, resolvedText: "myself" },
            { id: "fix-me", label: "Flag & Fix \u2192 me", sublabel: "Misused Reflexive", isCorrect: false, resolvedText: "me" }
          ]
        },
        {
          id: "t3-3",
          code: "CONTRACT #303",
          tag: "REFLEXIVE CHECK",
          kind: "reflexive-check",
          prompt: 'Test removing "herself" with the shutter. Is it essential to the verb and matched to "She"?',
          beforeShutter: "She reminded ",
          shutterPhrase: "herself",
          betweenText: "",
          slotDisplay: "herself",
          shutterCoversSlot: true,
          afterSlot: " to verify every citation.",
          audioCheckIsolated: 'Removal Test: "She reminded to verify..." breaks! Subject "She" acts on herself \u2192 Reflexive.',
          errorHint: 'Without "herself", "She reminded to verify..." is incomplete \u2014 it is a required Reflexive object.',
          successNote: 'Approved! "herself" reflects the action back onto the subject "She".',
          options: [
            { id: "ok-ref", label: "Approve: Reflexive", sublabel: "Required Object", isCorrect: true, resolvedText: "herself" },
            { id: "ok-int", label: "Approve: Intensive", sublabel: "Removable Emphasis", isCorrect: false, resolvedText: "herself" },
            { id: "fix-her", label: "Flag & Fix \u2192 her", sublabel: "Misused Reflexive", isCorrect: false, resolvedText: "her" }
          ]
        },
        {
          id: "t3-4",
          code: "CONTRACT #304",
          tag: "REFLEXIVE AUDIT",
          kind: "reflexive-check",
          prompt: 'Cover "Leo and" with the shutter to test if "myself" can act as a subject.',
          beforeShutter: "",
          shutterPhrase: "Leo and",
          betweenText: " ",
          slotDisplay: "myself",
          afterSlot: " presented the quarterly report.",
          audioCheckIsolated: '"myself presented the quarterly report." \u2014 Reflexives cannot be bare subjects!',
          errorHint: 'A -self pronoun can never be a subject alone ("myself presented"). Replace it with "I".',
          successNote: 'Caught! Replaced misused "myself" with subjective pronoun "I".',
          options: [
            { id: "ok-int", label: "Approve: Intensive", sublabel: "Valid Emphasis", isCorrect: false, resolvedText: "myself" },
            { id: "fix-I", label: "Flag & Fix \u2192 I", sublabel: "Misused Reflexive", isCorrect: true, resolvedText: "I" },
            { id: "ok-ref", label: "Approve: Reflexive", sublabel: "Valid Object", isCorrect: false, resolvedText: "myself" }
          ]
        },
        {
          id: "t3-5",
          code: "CONTRACT #305",
          tag: "INTENSIVE CHECK",
          kind: "reflexive-check",
          prompt: 'Slide the shutter over "themselves" to run the Removal Test.',
          beforeShutter: "The astronauts ",
          shutterPhrase: "themselves",
          betweenText: "",
          slotDisplay: "themselves",
          shutterCoversSlot: true,
          afterSlot: " inspected the airlock seal.",
          audioCheckIsolated: 'Removal Test: "The astronauts inspected the airlock seal." Complete \u2192 Valid Intensive!',
          errorHint: 'Since the sentence stays complete without "themselves", it is an Intensive pronoun.',
          successNote: 'Approved! "themselves" intensifies "The astronauts" and is removable.',
          options: [
            { id: "ok-ref", label: "Approve: Reflexive", sublabel: "Required Object", isCorrect: false, resolvedText: "themselves" },
            { id: "ok-int", label: "Approve: Intensive", sublabel: "Valid Emphasis", isCorrect: true, resolvedText: "themselves" },
            { id: "fix-them", label: "Flag & Fix \u2192 them", sublabel: "Misused Reflexive", isCorrect: false, resolvedText: "them" }
          ]
        },
        {
          id: "t3-6",
          code: "CONTRACT #306",
          tag: "REFLEXIVE AUDIT",
          kind: "reflexive-check",
          prompt: 'Final Chief Proofreader check! Cover "Nora and" to audit "yourself".',
          beforeShutter: "The director invited ",
          shutterPhrase: "Nora and",
          betweenText: " ",
          slotDisplay: "yourself",
          afterSlot: " to the symposium.",
          audioCheckIsolated: '"The director invited yourself." \u2014 Subject is "The director", not "you"! Use "you".',
          errorHint: 'Because "The director" is not "you", "yourself" has no matching subject \u2014 replace with "you".',
          successNote: 'Masterful edit! Replaced misused "yourself" with "you".',
          options: [
            { id: "ok-ref", label: "Approve: Reflexive", sublabel: "Valid Object", isCorrect: false, resolvedText: "yourself" },
            { id: "ok-int", label: "Approve: Intensive", sublabel: "Valid Emphasis", isCorrect: false, resolvedText: "yourself" },
            { id: "fix-you", label: "Flag & Fix \u2192 you", sublabel: "Misused Reflexive", isCorrect: true, resolvedText: "you" }
          ]
        }
      ]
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
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_editorial_lab.mp3",
    shutter_slide: "assets/audio/shutter_slide.wav",
    shutter_lock: "assets/audio/shutter_lock.wav",
    typewriter_ding: "assets/audio/typewriter_ding.wav",
    paper_slide: "assets/audio/paper_slide.wav",
    stamp_thud: "assets/audio/stamp_thud.wav",
    error_buzz: "assets/audio/error_buzz.wav",
    badge_chime: "assets/audio/badge_chime.wav",
    ui_click: "assets/audio/ui_click.wav"
  };
  var LabAudio = class {
    audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.78,
      muteStorageKey: "pronoun_shutter_lab_muted",
      defaultSfxMinGapMs: 40
    });
    loaded = false;
    unlocked = false;
    bgmStarted = false;
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load(SFX_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        try {
          this.audio.unlock();
        } catch {
        }
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        try {
          this.audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
        } catch {
        }
      }
    }
    play(key, opts) {
      if (!this.unlocked) return;
      try {
        this.audio.playSfx(key, {
          volume: opts?.volume ?? 0.85,
          rate: opts?.rate ?? 1,
          jitter: opts?.jitter ?? 0.03
        });
      } catch {
      }
    }
    toggleMute() {
      this.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/deskCanvas.ts
  var DeskCanvas = class {
    canvas;
    ctx;
    bgImg;
    bgLoaded = false;
    width = 1280;
    height = 720;
    time = 0;
    particles = [];
    dust = [];
    shakeTime = 0;
    shakeMag = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/editorial_desk.png";
      for (let i = 0; i < 24; i++) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2,
          speedX: 4e-3 + Math.random() * 6e-3,
          speedY: -2e-3 + Math.random() * 4e-3,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    spawnStampBurst(normX = 0.65, normY = 0.64) {
      const cx = this.width * normX;
      const cy = this.height * normY;
      const colors = ["#196b4d", "#2b9970", "#ebd08c", "#f7f1e3"];
      for (let i = 0; i < 22; i++) {
        const angle = Math.PI * 2 * i / 22 + (Math.random() - 0.5) * 0.25;
        const speed = 60 + Math.random() * 140;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          size: 3 + Math.random() * 4,
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 8,
          shape: i % 2 === 0 ? "circle" : "rect"
        });
      }
      this.shakeTime = 0.16;
      this.shakeMag = 3.5;
    }
    spawnErrorSparks() {
      const cx = this.width * 0.5;
      const cy = this.height * 0.55;
      const colors = ["#b8322a", "#e36459", "#f2b7a9"];
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 110;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 120,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 3,
          alpha: 1,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.2,
          color: colors[i % colors.length],
          rot: 0,
          vrot: (Math.random() - 0.5) * 10,
          shape: "rect"
        });
      }
      this.shakeTime = 0.14;
      this.shakeMag = 4;
    }
    spawnCelebration() {
      const colors = ["#ebd08c", "#c99b43", "#2b9970", "#f7f1e3", "#e05d4f"];
      for (let i = 0; i < 48; i++) {
        const fromLeft = i % 2 === 0;
        const x = fromLeft ? this.width * 0.18 : this.width * 0.82;
        const y = this.height * 0.65;
        const vx = (fromLeft ? 1 : -1) * (110 + Math.random() * 200);
        const vy = -(220 + Math.random() * 240);
        this.particles.push({
          x,
          y,
          vx,
          vy,
          size: 5 + Math.random() * 5,
          alpha: 1,
          life: 0,
          maxLife: 1.4 + Math.random() * 0.8,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9,
          shape: "rect"
        });
      }
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.time += clampedDt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
      }
      for (const m of this.dust) {
        m.x = (m.x + m.speedX * clampedDt) % 1;
        m.y = (m.y + m.speedY * clampedDt + 1) % 1;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += 260 * clampedDt;
        p.vx *= 0.985;
        p.rot += p.vrot * clampedDt;
        p.alpha = 1 - p.life / p.maxLife;
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.save();
      if (this.shakeTime > 0) {
        const ratio = this.shakeTime / 0.16;
        const ox = (Math.random() - 0.5) * 2 * this.shakeMag * ratio;
        const oy = (Math.random() - 0.5) * 2 * this.shakeMag * ratio;
        ctx.translate(ox, oy);
      }
      ctx.fillStyle = "#2d2016";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = 0;
        let drawY = 0;
        if (viewAspect > imgAspect) {
          drawW = w;
          drawH = w / imgAspect;
          drawY = (h - drawH) * 0.5;
        } else {
          drawH = h;
          drawW = h * imgAspect;
          drawX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
      }
      const lampPulse = 0.045 + Math.sin(this.time * 1.1) * 0.012;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.44, Math.max(w, h) * 0.65);
      grad.addColorStop(0, `rgba(255, 240, 200, ${lampPulse})`);
      grad.addColorStop(0.65, "rgba(0, 0, 0, 0.04)");
      grad.addColorStop(1, "rgba(12, 8, 4, 0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (const m of this.dust) {
        const a = 0.12 + 0.1 * Math.sin(this.time * 1.6 + m.phase);
        ctx.fillStyle = `rgba(255, 242, 206, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        }
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // src/shutter.ts
  var PrivacyShutter = class {
    stageEl;
    assemblyEl;
    plateEl;
    captionEl;
    callbacks;
    targetEl = null;
    locked = false;
    dragging = false;
    dragMoved = false;
    dragStartClientY = 0;
    dragStartProgress = 0;
    progress = 0;
    // 0 = open (parked neatly above target), 1 = locked covering target
    targetLeft = 12;
    railTopY = 8;
    shutterWidth = 140;
    fullPlateHeight = 44;
    constructor(stageEl, assemblyEl, captionEl, callbacks) {
      this.stageEl = stageEl;
      this.assemblyEl = assemblyEl;
      this.plateEl = assemblyEl.querySelector(".shutter-plate");
      this.captionEl = captionEl;
      this.callbacks = callbacks;
      this.bindEvents();
    }
    bindEvents() {
      this.assemblyEl.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.dragging = true;
        this.dragMoved = false;
        this.dragStartClientY = e.clientY;
        this.dragStartProgress = this.progress;
        this.plateEl.style.transition = "none";
        try {
          this.assemblyEl.setPointerCapture(e.pointerId);
        } catch {
        }
        this.callbacks.onSlideStart?.();
      });
      this.assemblyEl.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dy = e.clientY - this.dragStartClientY;
        if (Math.abs(dy) > 4) {
          this.dragMoved = true;
        }
        const travel = Math.max(32, this.fullPlateHeight);
        const next = Math.max(0, Math.min(1, this.dragStartProgress + dy / travel));
        this.setProgressVisual(next);
      });
      const finishDrag = (e) => {
        if (!this.dragging) return;
        this.dragging = false;
        try {
          if (this.assemblyEl.hasPointerCapture(e.pointerId)) {
            this.assemblyEl.releasePointerCapture(e.pointerId);
          }
        } catch {
        }
        if (!this.dragMoved) {
          this.setLocked(!this.locked, true);
        } else {
          this.setLocked(this.progress >= 0.45, true);
        }
      };
      this.assemblyEl.addEventListener("pointerup", finishDrag);
      this.assemblyEl.addEventListener("pointercancel", finishDrag);
      this.assemblyEl.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          this.setLocked(!this.locked, true);
        } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          this.setLocked(true, true);
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          this.setLocked(false, true);
        }
      });
    }
    attachTarget(targetEl) {
      this.targetEl = targetEl;
      this.locked = false;
      this.progress = 0;
      this.measureAndPlace(false);
    }
    measureAndPlace(animate = false) {
      if (!this.targetEl) return;
      const stageRect = this.stageEl.getBoundingClientRect();
      const targetRect = this.targetEl.getBoundingClientRect();
      if (stageRect.width === 0 || targetRect.width === 0) return;
      const padX = 4;
      this.shutterWidth = Math.max(88, Math.round(targetRect.width + padX * 2));
      this.fullPlateHeight = Math.max(36, Math.round(targetRect.height + 6));
      this.targetLeft = Math.round(targetRect.left - stageRect.left - padX);
      this.railTopY = Math.max(4, Math.round(targetRect.top - stageRect.top - 28));
      this.assemblyEl.style.width = `${this.shutterWidth}px`;
      this.assemblyEl.style.left = `${this.targetLeft}px`;
      this.assemblyEl.style.top = `${this.railTopY}px`;
      this.plateEl.style.transition = animate ? "height 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease" : "none";
      this.setProgressVisual(this.locked ? 1 : 0);
    }
    setLocked(locked, notify = true) {
      const changed = this.locked !== locked;
      this.locked = locked;
      this.progress = locked ? 1 : 0;
      this.plateEl.style.transition = "height 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease";
      this.setProgressVisual(this.progress);
      this.assemblyEl.classList.toggle("locked", locked);
      this.assemblyEl.setAttribute("aria-valuenow", locked ? "100" : "0");
      this.captionEl.textContent = locked ? "\u25B2 LOCKED" : "\u25BC SLIDE SHUTTER";
      if (this.targetEl) {
        this.targetEl.classList.toggle("covered", locked);
      }
      if (notify && changed) {
        this.callbacks.onLockChange(locked);
      }
    }
    isLocked() {
      return this.locked;
    }
    setProgressVisual(p) {
      this.progress = p;
      const plateH = Math.round(this.fullPlateHeight * p);
      this.plateEl.style.height = `${plateH}px`;
      this.plateEl.style.opacity = p > 0.04 ? "1" : "0";
      this.plateEl.style.borderWidth = p > 0.04 ? "2px" : "0px";
      const offsetY = Math.round(22 * p);
      this.assemblyEl.style.transform = `translate3d(0, ${offsetY}px, 0)`;
      const plateLabel = this.plateEl.querySelector(".shutter-plate-label");
      if (plateLabel) {
        plateLabel.style.opacity = p > 0.65 ? "0.94" : "0";
      }
      if (this.targetEl) {
        this.targetEl.classList.toggle("covered", p > 0.55);
      }
    }
  };

  // src/storage.ts
  var SAVE_KEY = "pronoun_shutter_lab_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedTiers: [0],
    earnedBadges: [],
    highScore: 0,
    totalCleared: 0,
    totalShutterChecks: 0
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_SAVE,
        unlockedTiers: [...DEFAULT_SAVE.unlockedTiers],
        earnedBadges: []
      };
    }
    const obj = raw;
    const unlockedRaw = Array.isArray(obj.unlockedTiers) ? obj.unlockedTiers : [0];
    const unlockedSet = /* @__PURE__ */ new Set([0]);
    for (const t of unlockedRaw) {
      if (typeof t === "number" && Number.isInteger(t) && t >= 0 && t <= 2) {
        unlockedSet.add(t);
      }
    }
    const badgesRaw = Array.isArray(obj.earnedBadges) ? obj.earnedBadges : [];
    const badges = badgesRaw.filter((b) => typeof b === "string");
    return {
      schemaVersion: 1,
      unlockedTiers: Array.from(unlockedSet).sort((a, b) => a - b),
      earnedBadges: Array.from(new Set(badges)),
      highScore: Number.isFinite(obj.highScore) ? Math.max(0, Number(obj.highScore)) : 0,
      totalCleared: Number.isFinite(obj.totalCleared) ? Math.max(0, Number(obj.totalCleared)) : 0,
      totalShutterChecks: Number.isFinite(obj.totalShutterChecks) ? Math.max(0, Number(obj.totalShutterChecks)) : 0
    };
  }
  async function loadLabSave() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      return sanitizeSave(raw);
    } catch {
      return sanitizeSave(null);
    }
  }
  async function persistLabSave(data) {
    try {
      await saveState(SAVE_KEY, sanitizeSave(data));
    } catch {
    }
  }
  function bindLabAutoSave(getSnapshot) {
    try {
      return registerAutoSave(() => ({ [SAVE_KEY]: sanitizeSave(getSnapshot()) }), {
        intervalMs: 12e3
      });
    } catch {
      return () => {
      };
    }
  }

  // src/main.ts
  var PronounShutterLabGame = class {
    audio = new LabAudio();
    deskCanvas;
    shutter;
    save = {
      ...DEFAULT_SAVE,
      unlockedTiers: [...DEFAULT_SAVE.unlockedTiers],
      earnedBadges: []
    };
    screen = "title";
    selectedTierIndex = 0;
    contractIndex = 0;
    lives = 3;
    score = 0;
    streak = 0;
    bestStreakInTier = 0;
    attemptsInTier = 0;
    correctInTier = 0;
    solvedCurrent = false;
    usedShutterOnCurrent = false;
    paused = false;
    advanceTimer = null;
    newlyEarnedBadges = [];
    // DOM refs
    hudBar = document.getElementById("hud-bar");
    hudTierLabel = document.getElementById("hud-tier-label");
    hudContractCount = document.getElementById("hud-contract-count");
    hudSeals = document.getElementById("hud-seals");
    hudStreak = document.getElementById("hud-streak");
    hudScore = document.getElementById("hud-score");
    hudBadgeCount = document.getElementById("hud-badge-count");
    muteIcon = document.getElementById("mute-icon");
    titleScreen = document.getElementById("title-screen");
    titleTierCards = document.getElementById("title-tier-cards");
    titleControlsHint = document.getElementById("title-controls-hint");
    btnStart = document.getElementById("btn-start");
    contractArea = document.getElementById("contract-area");
    contractCard = document.getElementById("contract-card");
    contractIdEl = document.getElementById("contract-id");
    contractTagEl = document.getElementById("contract-tag");
    contractPromptEl = document.getElementById("contract-prompt");
    sentenceStage = document.getElementById("sentence-stage");
    sentenceLine = document.getElementById("sentence-line");
    shutterAssembly = document.getElementById("shutter-assembly");
    shutterHandleCaption = document.getElementById("shutter-handle-caption");
    shutterStatusPill = document.getElementById("shutter-status-pill");
    shutterStatusText = document.getElementById("shutter-status-text");
    audioCheckBar = document.getElementById("audio-check-bar");
    audioCheckLabel = document.getElementById("audio-check-label");
    audioCheckText = document.getElementById("audio-check-text");
    btnToggleShutter = document.getElementById("btn-toggle-shutter");
    choiceTray = document.getElementById("choice-tray");
    feedbackBar = document.getElementById("feedback-bar");
    approvedStamp = document.getElementById("approved-stamp");
    summaryModal = document.getElementById("summary-modal");
    summaryKicker = document.getElementById("summary-kicker");
    summaryTitle = document.getElementById("summary-title");
    summaryBadgeShowcase = document.getElementById("summary-badge-showcase");
    summaryBadgeImg = document.getElementById("summary-badge-img");
    summaryBadgeName = document.getElementById("summary-badge-name");
    summaryBadgeDesc = document.getElementById("summary-badge-desc");
    summaryScore = document.getElementById("summary-score");
    summaryAccuracy = document.getElementById("summary-accuracy");
    summaryStreak = document.getElementById("summary-streak");
    summaryExtraBadges = document.getElementById("summary-extra-badges");
    btnSummaryPrimary = document.getElementById("btn-summary-primary");
    btnSummaryReplay = document.getElementById("btn-summary-replay");
    btnSummaryMenu = document.getElementById("btn-summary-menu");
    drawerModal = document.getElementById("drawer-modal");
    drawerTitle = document.getElementById("drawer-title");
    drawerContent = document.getElementById("drawer-content");
    // Gamepad edge-trigger state
    prevGpButtons = [];
    lastRafTime = 0;
    constructor() {
      const canvas = document.getElementById("desk-canvas");
      this.deskCanvas = new DeskCanvas(canvas);
      this.shutter = new PrivacyShutter(
        this.sentenceStage,
        this.shutterAssembly,
        this.shutterHandleCaption,
        {
          onSlideStart: () => {
            this.audio.unlockAndStartBgm();
            this.audio.play("shutter_slide", { volume: 0.55 });
          },
          onLockChange: (locked) => this.handleShutterLockChange(locked)
        }
      );
      this.bindUI();
      this.updateDeviceCopy();
      this.exposeWindowHandle();
      void this.initAsync();
      this.startLoop();
    }
    async initAsync() {
      await Promise.all([
        this.audio.preload(),
        loadLabSave().then((s) => {
          this.save = s;
        }),
        document.fonts?.ready?.catch(() => void 0) ?? Promise.resolve()
      ]);
      bindLabAutoSave(() => this.save);
      this.renderTitleTiers();
      this.updateHud();
      this.updateMuteLabel();
    }
    updateDeviceCopy() {
      const coarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      if (coarse) {
        this.titleControlsHint.textContent = "Drag or tap the brass shutter \u2022 Tap your editorial decision \u2022 Audio unlocks on start";
      }
    }
    bindUI() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.startTier(this.selectedTierIndex);
      });
      this.btnToggleShutter.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("shutter_slide", { volume: 0.5 });
        this.shutter.setLocked(!this.shutter.isLocked(), true);
      });
      document.getElementById("btn-mute")?.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      document.getElementById("btn-tier-menu")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.openDrawer("tiers");
      });
      document.getElementById("btn-badges")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.openDrawer("badges");
      });
      document.getElementById("btn-drawer-close")?.addEventListener("click", () => {
        this.audio.play("ui_click");
        this.drawerModal.classList.add("hidden");
      });
      this.btnSummaryPrimary.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        if (this.screen === "gameover") {
          this.startTier(this.selectedTierIndex);
        } else {
          const nextTier = Math.min(EDITORIAL_TIERS.length - 1, this.selectedTierIndex + 1);
          this.startTier(nextTier);
        }
      });
      this.btnSummaryReplay.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.startTier(this.selectedTierIndex);
      });
      this.btnSummaryMenu.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.showTitle();
      });
      window.addEventListener("resize", () => {
        this.deskCanvas.resize();
        if (this.screen === "playing") {
          this.shutter.measureAndPlace(false);
        }
      });
      window.addEventListener("keydown", (e) => {
        if (!this.drawerModal.classList.contains("hidden")) {
          if (e.key === "Escape") {
            this.drawerModal.classList.add("hidden");
          }
          return;
        }
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.audio.play("ui_click");
            this.startTier(this.selectedTierIndex);
          }
          return;
        }
        if (this.screen === "summary" || this.screen === "gameover") {
          if (e.key === "Enter") {
            e.preventDefault();
            this.btnSummaryPrimary.click();
          }
          return;
        }
        if (this.screen === "playing") {
          if (e.key === " " || e.key.toLowerCase() === "s") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.audio.play("shutter_slide", { volume: 0.5 });
            this.shutter.setLocked(!this.shutter.isLocked(), true);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.shutter.setLocked(true, true);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.shutter.setLocked(false, true);
          } else if (e.key === "1" || e.key === "2" || e.key === "3") {
            const idx = Number(e.key) - 1;
            this.audio.unlockAndStartBgm();
            this.selectOption(idx);
          } else if (e.key.toLowerCase() === "m") {
            this.audio.toggleMute();
            this.updateMuteLabel();
          }
        }
      });
    }
    renderTitleTiers() {
      this.titleTierCards.innerHTML = "";
      EDITORIAL_TIERS.forEach((tier, idx) => {
        const unlocked = this.save.unlockedTiers.includes(idx);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tier-chip${unlocked ? "" : " locked"}${idx === this.selectedTierIndex ? " selected" : ""}`;
        btn.disabled = !unlocked;
        btn.innerHTML = `
        <img class="tier-chip-img" src="${tier.badgeImage}" alt="${tier.badgeName}" />
        <div class="tier-chip-meta">
          <div class="tier-chip-num">${unlocked ? `TIER ${idx + 1}` : "LOCKED"}</div>
          <div class="tier-chip-name">${tier.name}</div>
        </div>
      `;
        btn.addEventListener("click", () => {
          if (!unlocked) return;
          this.audio.unlockAndStartBgm();
          this.audio.play("ui_click");
          this.selectedTierIndex = idx;
          this.renderTitleTiers();
        });
        this.titleTierCards.appendChild(btn);
      });
    }
    showTitle() {
      this.clearAdvanceTimer();
      this.screen = "title";
      this.hudBar.classList.add("hidden");
      this.contractArea.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.drawerModal.classList.add("hidden");
      this.titleScreen.classList.remove("hidden");
      this.renderTitleTiers();
      this.syncWindowState();
    }
    startTier(tierIndex = 0) {
      this.clearAdvanceTimer();
      const clamped = Math.max(0, Math.min(EDITORIAL_TIERS.length - 1, tierIndex));
      this.selectedTierIndex = clamped;
      this.contractIndex = 0;
      this.lives = 3;
      this.score = 0;
      this.streak = 0;
      this.bestStreakInTier = 0;
      this.attemptsInTier = 0;
      this.correctInTier = 0;
      this.newlyEarnedBadges = [];
      this.screen = "playing";
      this.titleScreen.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.drawerModal.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.contractArea.classList.remove("hidden");
      this.loadCurrentContract(false);
      this.updateHud();
      this.syncWindowState();
    }
    getCurrentTier() {
      return EDITORIAL_TIERS[this.selectedTierIndex] ?? EDITORIAL_TIERS[0];
    }
    getCurrentContract() {
      const tier = this.getCurrentTier();
      return tier.contracts[this.contractIndex] ?? tier.contracts[0];
    }
    loadCurrentContract(animatePaper) {
      this.clearAdvanceTimer();
      this.solvedCurrent = false;
      this.usedShutterOnCurrent = false;
      const contract = this.getCurrentContract();
      this.contractIdEl.textContent = contract.code;
      this.contractTagEl.textContent = contract.tag;
      this.contractPromptEl.textContent = contract.prompt;
      this.approvedStamp.classList.add("hidden");
      this.approvedStamp.classList.remove("stamp-slam");
      this.feedbackBar.textContent = "";
      this.feedbackBar.className = "feedback-bar";
      this.renderSentence(contract);
      this.renderChoices(contract);
      this.updateAudioCheckBar(false);
      if (animatePaper) {
        this.contractCard.classList.add("slide-in-prep");
        void this.contractCard.offsetWidth;
        this.contractCard.classList.remove("slide-in-prep");
        this.audio.play("paper_slide", { volume: 0.72 });
      }
      requestAnimationFrame(() => {
        const target = this.sentenceLine.querySelector("[data-shutter-target]");
        this.shutter.attachTarget(target);
        this.shutter.setLocked(false, false);
        this.updateShutterVisualState(false);
      });
      this.updateHud();
      this.syncWindowState();
    }
    renderSentence(contract) {
      this.sentenceLine.innerHTML = "";
      if (contract.beforeShutter) {
        this.sentenceLine.appendChild(document.createTextNode(contract.beforeShutter));
      }
      if (contract.shutterCoversSlot) {
        const slot = document.createElement("span");
        slot.className = "pronoun-slot reflexive-target shutter-target";
        slot.setAttribute("data-shutter-target", "true");
        slot.setAttribute("data-pronoun-slot", "true");
        slot.textContent = contract.slotDisplay;
        this.sentenceLine.appendChild(slot);
      } else {
        const targetSpan = document.createElement("span");
        targetSpan.className = "shutter-target";
        targetSpan.setAttribute("data-shutter-target", "true");
        targetSpan.textContent = contract.shutterPhrase;
        this.sentenceLine.appendChild(targetSpan);
        if (contract.betweenText) {
          this.sentenceLine.appendChild(document.createTextNode(contract.betweenText));
        }
        const slot = document.createElement("span");
        slot.className = `pronoun-slot${contract.kind === "reflexive-check" ? " reflexive-target" : ""}`;
        slot.setAttribute("data-pronoun-slot", "true");
        if (contract.inlineOptions) {
          const [optA, optB] = contract.inlineOptions;
          slot.innerHTML = `<span class="inline-opt" data-opt="${optA}">${optA}</span><span class="inline-slash">/</span><span class="inline-opt" data-opt="${optB}">${optB}</span>`;
        } else {
          slot.innerHTML = `<span class="inline-opt" data-opt="${contract.slotDisplay}">${contract.slotDisplay}</span>`;
        }
        this.sentenceLine.appendChild(slot);
      }
      if (contract.afterSlot) {
        this.sentenceLine.appendChild(document.createTextNode(contract.afterSlot));
      }
    }
    renderChoices(contract) {
      this.choiceTray.innerHTML = "";
      contract.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.dataset.optionIndex = String(idx);
        btn.innerHTML = `
        <span class="choice-key">${idx + 1}</span>
        <span>
          ${opt.label}
          ${opt.sublabel ? `<span class="choice-sub">${opt.sublabel}</span>` : ""}
        </span>
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.selectOption(idx);
        });
        this.choiceTray.appendChild(btn);
      });
    }
    handleShutterLockChange(locked) {
      if (locked) {
        this.audio.play("shutter_lock", { volume: 0.85 });
        if (!this.usedShutterOnCurrent) {
          this.usedShutterOnCurrent = true;
          this.save.totalShutterChecks += 1;
          if (this.save.totalShutterChecks >= 5) {
            this.awardBadge("shutter_pro");
          }
        }
      } else {
        this.audio.play("shutter_slide", { volume: 0.45 });
      }
      this.updateShutterVisualState(locked);
      this.updateAudioCheckBar(locked);
      this.syncWindowState();
    }
    updateShutterVisualState(locked) {
      this.shutterStatusPill.classList.toggle("locked", locked);
      this.shutterStatusText.textContent = locked ? "SHUTTER LOCKED" : "SHUTTER OPEN";
      this.btnToggleShutter.textContent = locked ? "Open Shutter" : "Lock Shutter";
      const slot = this.sentenceLine.querySelector("[data-pronoun-slot]");
      if (slot) {
        slot.classList.toggle("isolated", locked);
      }
    }
    updateAudioCheckBar(locked) {
      const contract = this.getCurrentContract();
      this.audioCheckBar.classList.toggle("active", locked);
      if (locked) {
        this.audioCheckLabel.textContent = "ISOLATED AUDIO-CHECK ACTIVE";
        this.audioCheckText.textContent = contract.audioCheckIsolated;
      } else {
        this.audioCheckLabel.textContent = "AUDIO-CHECK STANDBY";
        this.audioCheckText.textContent = "Slide the brass shutter over the highlighted phrase to hear the isolated pronoun.";
      }
    }
    selectOption(optionIndex) {
      if (this.screen !== "playing" || this.solvedCurrent) return;
      const contract = this.getCurrentContract();
      const opt = contract.options[optionIndex];
      if (!opt) return;
      const btn = this.choiceTray.querySelector(
        `button[data-option-index="${optionIndex}"]`
      );
      if (!btn || btn.disabled) return;
      this.attemptsInTier += 1;
      if (opt.isCorrect) {
        this.solvedCurrent = true;
        this.correctInTier += 1;
        this.streak += 1;
        this.bestStreakInTier = Math.max(this.bestStreakInTier, this.streak);
        const shutterBonus = this.usedShutterOnCurrent ? 50 : 0;
        const streakBonus = Math.min(this.streak, 6) * 25;
        this.score += 100 + shutterBonus + streakBonus;
        this.save.totalCleared += 1;
        this.save.highScore = Math.max(this.save.highScore, this.score);
        btn.classList.add("correct");
        this.disableAllChoices();
        this.resolveSentenceSlot(contract, opt);
        this.feedbackBar.textContent = contract.successNote;
        this.feedbackBar.className = "feedback-bar success";
        this.audio.play("typewriter_ding", { volume: 0.88 });
        window.setTimeout(() => {
          this.audio.play("stamp_thud", { volume: 0.82 });
          this.approvedStamp.classList.remove("hidden");
          this.approvedStamp.classList.add("stamp-slam");
          this.deskCanvas.spawnStampBurst(0.68, 0.62);
        }, 160);
        this.updateHud();
        this.syncWindowState();
        this.advanceTimer = window.setTimeout(() => {
          this.advanceToNextContract();
        }, 1450);
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        btn.disabled = true;
        btn.classList.add("wrong-slide");
        const inlineToken = this.sentenceLine.querySelector(
          `.inline-opt[data-opt="${opt.id}"]`
        );
        if (inlineToken) {
          inlineToken.classList.add("rejected");
        }
        this.audio.play("error_buzz", { volume: 0.72 });
        this.deskCanvas.spawnErrorSparks();
        navigator.vibrate?.(25);
        this.feedbackBar.textContent = contract.errorHint;
        this.feedbackBar.className = "feedback-bar error";
        this.updateHud();
        this.syncWindowState();
        if (this.lives <= 0) {
          this.disableAllChoices();
          this.advanceTimer = window.setTimeout(() => {
            this.showGameOver();
          }, 950);
        }
      }
    }
    resolveSentenceSlot(contract, chosen) {
      const slot = this.sentenceLine.querySelector("[data-pronoun-slot]");
      if (!slot) return;
      if (contract.kind === "pronoun-case") {
        const wrongTokens = slot.querySelectorAll(".inline-opt");
        wrongTokens.forEach((el) => {
          if (el.getAttribute("data-opt") !== chosen.resolvedText) {
            el.classList.add("rejected");
          }
        });
        window.setTimeout(() => {
          slot.textContent = chosen.resolvedText;
          slot.classList.add("resolved");
          this.shutter.setLocked(false, false);
          this.shutter.measureAndPlace(false);
        }, 360);
      } else {
        if (chosen.resolvedText !== contract.slotDisplay) {
          const oldToken = slot.querySelector(".inline-opt");
          if (oldToken) oldToken.classList.add("rejected");
          window.setTimeout(() => {
            slot.textContent = chosen.resolvedText;
            slot.classList.remove("reflexive-target");
            slot.classList.add("resolved");
            this.shutter.setLocked(false, false);
            this.shutter.measureAndPlace(false);
          }, 380);
        } else {
          slot.classList.remove("reflexive-target");
          slot.classList.add("resolved");
          this.shutter.setLocked(false, false);
          this.shutter.measureAndPlace(false);
        }
      }
    }
    disableAllChoices() {
      this.choiceTray.querySelectorAll("button").forEach((b) => {
        b.disabled = true;
      });
    }
    advanceToNextContract() {
      const tier = this.getCurrentTier();
      if (this.contractIndex + 1 < tier.contracts.length) {
        this.contractCard.classList.add("slide-out");
        this.audio.play("paper_slide", { volume: 0.65 });
        this.advanceTimer = window.setTimeout(() => {
          this.contractIndex += 1;
          this.contractCard.classList.remove("slide-out");
          this.loadCurrentContract(true);
        }, 300);
      } else {
        this.completeTier();
      }
    }
    completeTier() {
      const tier = this.getCurrentTier();
      const accuracy = this.getAccuracyPct();
      this.awardBadge(tier.badgeId);
      if (accuracy === 100) {
        this.awardBadge("flawless_desk");
      }
      const nextTierIdx = this.selectedTierIndex + 1;
      let unlockedNextLabel = "All editorial tiers mastered!";
      if (nextTierIdx < EDITORIAL_TIERS.length) {
        if (!this.save.unlockedTiers.includes(nextTierIdx)) {
          this.save.unlockedTiers.push(nextTierIdx);
          this.save.unlockedTiers.sort((a, b) => a - b);
        }
        unlockedNextLabel = `Unlocked Tier ${nextTierIdx + 1}: ${EDITORIAL_TIERS[nextTierIdx].name}`;
      }
      this.save.highScore = Math.max(this.save.highScore, this.score);
      void persistLabSave(this.save);
      this.screen = "summary";
      this.contractArea.classList.add("hidden");
      this.summaryModal.classList.remove("hidden");
      this.summaryKicker.textContent = `TIER ${this.selectedTierIndex + 1} CLEARED`;
      this.summaryTitle.textContent = `${tier.name} Approved!`;
      this.summaryBadgeShowcase.classList.remove("hidden");
      this.summaryBadgeImg.src = tier.badgeImage;
      this.summaryBadgeName.textContent = `${tier.badgeName} Badge Earned`;
      this.summaryBadgeDesc.textContent = unlockedNextLabel;
      this.summaryScore.textContent = String(this.score);
      this.summaryAccuracy.textContent = `${accuracy}%`;
      this.summaryStreak.textContent = String(this.bestStreakInTier);
      this.summaryExtraBadges.innerHTML = "";
      for (const badgeId of this.newlyEarnedBadges) {
        const def = BADGE_DEFS.find((b) => b.id === badgeId);
        if (def && def.id !== tier.badgeId) {
          const pill = document.createElement("span");
          pill.className = "extra-badge-pill";
          pill.textContent = `\u2605 Bonus Badge: ${def.name}`;
          this.summaryExtraBadges.appendChild(pill);
        }
      }
      if (nextTierIdx < EDITORIAL_TIERS.length) {
        this.btnSummaryPrimary.textContent = `Start Tier ${nextTierIdx + 1}`;
        this.btnSummaryPrimary.classList.remove("hidden");
      } else {
        this.btnSummaryPrimary.textContent = "Play Tier 1 Again";
      }
      this.audio.play("badge_chime", { volume: 0.9 });
      this.deskCanvas.spawnCelebration();
      this.updateHud();
      this.syncWindowState();
    }
    showGameOver() {
      this.screen = "gameover";
      this.contractArea.classList.add("hidden");
      this.summaryModal.classList.remove("hidden");
      const tier = this.getCurrentTier();
      this.summaryKicker.textContent = "INTEGRITY SEALS BROKEN";
      this.summaryTitle.textContent = "Editorial Shift Paused";
      this.summaryBadgeShowcase.classList.add("hidden");
      this.summaryScore.textContent = String(this.score);
      this.summaryAccuracy.textContent = `${this.getAccuracyPct()}%`;
      this.summaryStreak.textContent = String(this.bestStreakInTier);
      this.summaryExtraBadges.innerHTML = `<span class="extra-badge-pill">Tip: Lock the brass shutter before choosing!</span>`;
      this.btnSummaryPrimary.textContent = `Retry ${tier.name}`;
      void persistLabSave(this.save);
      this.syncWindowState();
    }
    awardBadge(badgeId) {
      if (!this.save.earnedBadges.includes(badgeId)) {
        this.save.earnedBadges.push(badgeId);
        this.newlyEarnedBadges.push(badgeId);
      }
    }
    openDrawer(tab) {
      this.drawerTitle.textContent = tab === "tiers" ? "Editorial Contracts" : "Productivity Badges";
      this.drawerContent.innerHTML = "";
      const tierSectionTitle = document.createElement("div");
      tierSectionTitle.className = "drawer-section-title";
      tierSectionTitle.textContent = "SELECT CONTRACT TIER";
      this.drawerContent.appendChild(tierSectionTitle);
      const tierGrid = document.createElement("div");
      tierGrid.className = "drawer-grid";
      EDITORIAL_TIERS.forEach((tier, idx) => {
        const unlocked = this.save.unlockedTiers.includes(idx);
        const card = document.createElement("button");
        card.type = "button";
        card.className = `tier-chip${unlocked ? "" : " locked"}${idx === this.selectedTierIndex ? " selected" : ""}`;
        card.disabled = !unlocked;
        card.innerHTML = `
        <img class="tier-chip-img" src="${tier.badgeImage}" alt="${tier.badgeName}" />
        <div class="tier-chip-meta">
          <div class="tier-chip-num">${unlocked ? `TIER ${idx + 1}` : "LOCKED"}</div>
          <div class="tier-chip-name">${tier.name}</div>
        </div>
      `;
        card.addEventListener("click", () => {
          this.audio.play("ui_click");
          this.drawerModal.classList.add("hidden");
          this.startTier(idx);
        });
        tierGrid.appendChild(card);
      });
      this.drawerContent.appendChild(tierGrid);
      const badgeSectionTitle = document.createElement("div");
      badgeSectionTitle.className = "drawer-section-title";
      badgeSectionTitle.textContent = `PRODUCTIVITY BADGES (${this.save.earnedBadges.length}/${BADGE_DEFS.length})`;
      this.drawerContent.appendChild(badgeSectionTitle);
      const badgeGrid = document.createElement("div");
      badgeGrid.className = "drawer-grid";
      for (const b of BADGE_DEFS) {
        const earned = this.save.earnedBadges.includes(b.id);
        const item = document.createElement("div");
        item.className = `badge-card${earned ? "" : " locked"}`;
        item.innerHTML = `
        <img src="${b.image}" alt="${b.name}" />
        <div>
          <div class="badge-card-title">${b.name}</div>
          <div class="badge-card-desc">${earned ? b.description : "Locked \u2014 keep clearing contracts"}</div>
        </div>
      `;
        badgeGrid.appendChild(item);
      }
      this.drawerContent.appendChild(badgeGrid);
      this.drawerModal.classList.remove("hidden");
    }
    getAccuracyPct() {
      if (this.attemptsInTier <= 0) return 100;
      return Math.round(this.correctInTier / this.attemptsInTier * 100);
    }
    updateHud() {
      const tier = this.getCurrentTier();
      this.hudTierLabel.textContent = tier.shortLabel;
      this.hudContractCount.textContent = `${this.contractIndex + 1} / ${tier.contracts.length}`;
      this.hudStreak.textContent = String(this.streak);
      this.hudScore.textContent = String(this.score);
      this.hudBadgeCount.textContent = `${this.save.earnedBadges.length}/${BADGE_DEFS.length}`;
      this.hudSeals.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const pip = document.createElement("span");
        pip.className = `seal-pip${i >= this.lives ? " broken" : ""}`;
        pip.title = i < this.lives ? "Editorial Integrity Seal Intact" : "Seal Broken";
        this.hudSeals.appendChild(pip);
      }
    }
    updateMuteLabel() {
      this.muteIcon.textContent = this.audio.isMuted() ? "MUTED" : "SFX ON";
    }
    clearAdvanceTimer() {
      if (this.advanceTimer !== null) {
        window.clearTimeout(this.advanceTimer);
        this.advanceTimer = null;
      }
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGpButtons[idx]);
        return now && !prev;
      };
      if (this.screen === "title" && (pressed(0) || pressed(9))) {
        this.audio.unlockAndStartBgm();
        this.startTier(this.selectedTierIndex);
      } else if (this.screen === "playing") {
        if (pressed(4) || pressed(5) || pressed(14) || pressed(15)) {
          this.audio.unlockAndStartBgm();
          this.shutter.setLocked(!this.shutter.isLocked(), true);
        } else if (pressed(0)) {
          this.selectOption(0);
        } else if (pressed(1)) {
          this.selectOption(1);
        } else if (pressed(2)) {
          this.selectOption(2);
        }
      } else if ((this.screen === "summary" || this.screen === "gameover") && (pressed(0) || pressed(9))) {
        this.btnSummaryPrimary.click();
      }
      this.prevGpButtons = pad.buttons.map((b) => Boolean(b.pressed));
    }
    startLoop() {
      const tick = (now) => {
        const dt = this.lastRafTime === 0 ? 1 / 60 : (now - this.lastRafTime) / 1e3;
        this.lastRafTime = now;
        if (!this.paused) {
          this.pollGamepad();
          this.deskCanvas.step(dt);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    buildStateSnapshot() {
      const mappedScreen = this.screen === "title" ? "title" : this.screen === "gameover" ? "gameover" : "playing";
      return {
        screen: mappedScreen,
        score: this.score,
        lives: this.lives,
        player: {
          tierIndex: this.selectedTierIndex,
          contractIndex: this.contractIndex,
          shutterLocked: this.shutter.isLocked(),
          streak: this.streak,
          accuracy: this.getAccuracyPct()
        },
        unlockedTiers: [...this.save.unlockedTiers],
        earnedBadges: [...this.save.earnedBadges]
      };
    }
    syncWindowState() {
      if (window.game) {
        window.game.state = this.buildStateSnapshot();
      }
    }
    exposeWindowHandle() {
      window.game = {
        state: this.buildStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.deskCanvas.step(dt);
          }
          this.syncWindowState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startTier: (tierIndex = 0) => {
          this.startTier(tierIndex);
        },
        toggleShutter: (force) => {
          const next = typeof force === "boolean" ? force : !this.shutter.isLocked();
          this.shutter.setLocked(next, true);
        },
        selectOption: (optionIndex) => {
          this.selectOption(optionIndex);
        }
      };
    }
  };
  new PronounShutterLabGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL2RhdGEvY29udHJhY3RzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2Rlc2tDYW52YXMudHMiLCAiLi4vc3JjL3NodXR0ZXIudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCB7IEJhZGdlRGVmLCBFZGl0b3JpYWxUaWVyIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQkFER0VfREVGUzogQmFkZ2VEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnc3ViamVjdF9zcGVjaWFsaXN0JyxcbiAgICBuYW1lOiAnU3ViamVjdCBTcGVjaWFsaXN0JyxcbiAgICBkZXNjcmlwdGlvbjogJ0NsZWFyZWQgVGllciAxOiBDb21wb3VuZCBTdWJqZWN0cycsXG4gICAgaW1hZ2U6ICdhc3NldHMvc3ByaXRlcy9iYWRnZV9zdWJqZWN0LnBuZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29iamVjdF9hdWRpdG9yJyxcbiAgICBuYW1lOiAnT2JqZWN0IEF1ZGl0b3InLFxuICAgIGRlc2NyaXB0aW9uOiAnQ2xlYXJlZCBUaWVyIDI6IENvbXBvdW5kIE9iamVjdHMnLFxuICAgIGltYWdlOiAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfb2JqZWN0LnBuZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NoaWVmX3Byb29mcmVhZGVyJyxcbiAgICBuYW1lOiAnQ2hpZWYgUHJvb2ZyZWFkZXInLFxuICAgIGRlc2NyaXB0aW9uOiAnQ2xlYXJlZCBUaWVyIDM6IFJlZmxleGl2ZSAmIEludGVuc2l2ZSBMb2NrJyxcbiAgICBpbWFnZTogJ2Fzc2V0cy9zcHJpdGVzL2JhZGdlX2NoaWVmLnBuZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NodXR0ZXJfcHJvJyxcbiAgICBuYW1lOiAnU2h1dHRlciBQcm8nLFxuICAgIGRlc2NyaXB0aW9uOiAnVXNlZCB0aGUgaXNvbGF0aW9uIHNodXR0ZXIgb24gNSsgY29udHJhY3RzJyxcbiAgICBpbWFnZTogJ2Fzc2V0cy9zcHJpdGVzL2JhZGdlX29iamVjdC5wbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmbGF3bGVzc19kZXNrJyxcbiAgICBuYW1lOiAnRmxhd2xlc3MgRGVzaycsXG4gICAgZGVzY3JpcHRpb246ICdDbGVhcmVkIGFueSB0aWVyIHdpdGggMTAwJSBhY2N1cmFjeScsXG4gICAgaW1hZ2U6ICdhc3NldHMvc3ByaXRlcy9iYWRnZV9jaGllZi5wbmcnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEVESVRPUklBTF9USUVSUzogRWRpdG9yaWFsVGllcltdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgbmFtZTogJ0NvbXBvdW5kIFN1YmplY3RzJyxcbiAgICBzaG9ydExhYmVsOiAnVElFUiAxOiBTVUJKRUNUUycsXG4gICAgYmFkZ2VJZDogJ3N1YmplY3Rfc3BlY2lhbGlzdCcsXG4gICAgYmFkZ2VOYW1lOiAnU3ViamVjdCBTcGVjaWFsaXN0JyxcbiAgICBiYWRnZUltYWdlOiAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2Vfc3ViamVjdC5wbmcnLFxuICAgIHVubG9ja1JlcXVpcmVtZW50OiAnT3BlbiB0byBhbGwgdGVjaG5pY2lhbnMnLFxuICAgIGNvbnRyYWN0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3QxLTEnLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzEwMScsXG4gICAgICAgIHRhZzogJ0NPTVBPVU5EIFNVQkpFQ1QnLFxuICAgICAgICBraW5kOiAncHJvbm91bi1jYXNlJyxcbiAgICAgICAgcHJvbXB0OiAnU2xpZGUgdGhlIHByaXZhY3kgc2h1dHRlciBvdmVyIHRoZSBjb21wb3VuZCBub3VuIHRvIHRlc3QgdGhlIGJhcmUgcHJvbm91bi4nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ01heWEgYW5kJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcgJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICdJIC8gbWUnLFxuICAgICAgICBpbmxpbmVPcHRpb25zOiBbJ0knLCAnbWUnXSxcbiAgICAgICAgYWZ0ZXJTbG90OiAnIGJ1aWx0IHRoZSBzb2xhciByb3Zlci4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdcIkkgYnVpbHQgdGhlIHNvbGFyIHJvdmVyLlwiIHZzLiBcIm1lIGJ1aWx0IHRoZSBzb2xhciByb3Zlci5cIicsXG4gICAgICAgIGVycm9ySGludDogJ1NsaWRlIHRoZSBzaHV0dGVyIG92ZXIgXCJNYXlhIGFuZFwiIFx1MjAxNCB5b3Ugd291bGQgc2F5IFwiSSBidWlsdFwiLCBub3QgXCJtZSBidWlsdFwiLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnU3ViamVjdGl2ZSBjYXNlIFwiSVwiIGlzIHRoZSBzdWJqZWN0IHBlcmZvcm1pbmcgdGhlIGFjdGlvbiBcImJ1aWx0XCIuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdJJywgbGFiZWw6ICdJJywgc3VibGFiZWw6ICdTdWJqZWN0aXZlJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICdJJyB9LFxuICAgICAgICAgIHsgaWQ6ICdtZScsIGxhYmVsOiAnbWUnLCBzdWJsYWJlbDogJ09iamVjdGl2ZScsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ21lJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS0yJyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMxMDInLFxuICAgICAgICB0YWc6ICdDT01QT1VORCBTVUJKRUNUJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ0NvdmVyIHRoZSBmaXJzdCBzdWJqZWN0IHdpdGggdGhlIHNodXR0ZXIsIHRoZW4gcGljayB0aGUgYmFyZSBwcm9ub3VuIHRoYXQgc291bmRzIHJpZ2h0LicsXG4gICAgICAgIGJlZm9yZVNodXR0ZXI6ICcnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAnVGhlIGxlYWQgZWRpdG9yIGFuZCcsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAnc2hlIC8gaGVyJyxcbiAgICAgICAgaW5saW5lT3B0aW9uczogWydzaGUnLCAnaGVyJ10sXG4gICAgICAgIGFmdGVyU2xvdDogJyByZXZpc2VkIHRoZSBmcm9udCBwYWdlLicsXG4gICAgICAgIGF1ZGlvQ2hlY2tJc29sYXRlZDogJ1wiU2hlIHJldmlzZWQgdGhlIGZyb250IHBhZ2UuXCIgdnMuIFwiSGVyIHJldmlzZWQgdGhlIGZyb250IHBhZ2UuXCInLFxuICAgICAgICBlcnJvckhpbnQ6ICdUZXN0IHRoZSBiYXJlIHByb25vdW4gYWxvbmU6IFwiU2hlIHJldmlzZWRcIiB3b3JrczsgXCJIZXIgcmV2aXNlZFwiIGRvZXMgbm90LicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQ29ycmVjdCEgXCJzaGVcIiBpcyB0aGUgc3ViamVjdGl2ZSBwcm9ub3VuIHBhaXJlZCB3aXRoIFwiVGhlIGxlYWQgZWRpdG9yXCIuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdoZXInLCBsYWJlbDogJ2hlcicsIHN1YmxhYmVsOiAnT2JqZWN0aXZlJywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAnaGVyJyB9LFxuICAgICAgICAgIHsgaWQ6ICdzaGUnLCBsYWJlbDogJ3NoZScsIHN1YmxhYmVsOiAnU3ViamVjdGl2ZScsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAnc2hlJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS0zJyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMxMDMnLFxuICAgICAgICB0YWc6ICdDT01QT1VORCBTVUJKRUNUJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ0lzb2xhdGUgdGhlIHByb25vdW4gYmVmb3JlIHRoZSB2ZXJiIFwiY2FsaWJyYXRlZFwiLicsXG4gICAgICAgIGJlZm9yZVNodXR0ZXI6ICcnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAnRGV2b24gYW5kJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcgJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICdoZSAvIGhpbScsXG4gICAgICAgIGlubGluZU9wdGlvbnM6IFsnaGUnLCAnaGltJ10sXG4gICAgICAgIGFmdGVyU2xvdDogJyBjYWxpYnJhdGVkIHRoZSBvYnNlcnZhdG9yeSBsZW5zLicsXG4gICAgICAgIGF1ZGlvQ2hlY2tJc29sYXRlZDogJ1wiSGUgY2FsaWJyYXRlZCB0aGUgbGVucy5cIiB2cy4gXCJIaW0gY2FsaWJyYXRlZCB0aGUgbGVucy5cIicsXG4gICAgICAgIGVycm9ySGludDogJ0hpZGUgXCJEZXZvbiBhbmRcIiB3aXRoIHRoZSBzaHV0dGVyIFx1MjAxNCBcIkhlIGNhbGlicmF0ZWRcIiBpcyB0aGUgcmlnaHQgc3ViamVjdCBjYXNlLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQXBwcm92ZWQhIFwiaGVcIiBhY3RzIGFzIHBhcnQgb2YgdGhlIGNvbXBvdW5kIHN1YmplY3QuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdoZScsIGxhYmVsOiAnaGUnLCBzdWJsYWJlbDogJ1N1YmplY3RpdmUnLCBpc0NvcnJlY3Q6IHRydWUsIHJlc29sdmVkVGV4dDogJ2hlJyB9LFxuICAgICAgICAgIHsgaWQ6ICdoaW0nLCBsYWJlbDogJ2hpbScsIHN1YmxhYmVsOiAnT2JqZWN0aXZlJywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAnaGltJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS00JyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMxMDQnLFxuICAgICAgICB0YWc6ICdDT01QT1VORCBTVUJKRUNUJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ1VzZSB0aGUgc2h1dHRlciBvbiBcIkVpdGhlciBQcml5YSBvclwiIHRvIHRlc3QgdGhlIHN1YmplY3QgcHJvbm91bi4nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ0VpdGhlciBQcml5YSBvcicsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAndGhleSAvIHRoZW0nLFxuICAgICAgICBpbmxpbmVPcHRpb25zOiBbJ3RoZXknLCAndGhlbSddLFxuICAgICAgICBhZnRlclNsb3Q6ICcgd2lsbCBwcmVzZW50IHRoZSBsYWIgcmVwb3J0LicsXG4gICAgICAgIGF1ZGlvQ2hlY2tJc29sYXRlZDogJ1wiVGhleSB3aWxsIHByZXNlbnQgdGhlIHJlcG9ydC5cIiB2cy4gXCJUaGVtIHdpbGwgcHJlc2VudCB0aGUgcmVwb3J0LlwiJyxcbiAgICAgICAgZXJyb3JIaW50OiAnUmVhZCBpdCBiYXJlOiBcIlRoZXkgd2lsbCBwcmVzZW50XCIgdXNlcyB0aGUgc3ViamVjdGl2ZSBjYXNlLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQ2xlYW4gZWRpdCEgXCJ0aGV5XCIgaXMgdGhlIHN1YmplY3RpdmUgcHJvbm91biBiZWZvcmUgXCJ3aWxsIHByZXNlbnRcIi4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ3RoZW0nLCBsYWJlbDogJ3RoZW0nLCBzdWJsYWJlbDogJ09iamVjdGl2ZScsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ3RoZW0nIH0sXG4gICAgICAgICAgeyBpZDogJ3RoZXknLCBsYWJlbDogJ3RoZXknLCBzdWJsYWJlbDogJ1N1YmplY3RpdmUnLCBpc0NvcnJlY3Q6IHRydWUsIHJlc29sdmVkVGV4dDogJ3RoZXknIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QxLTUnLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzEwNScsXG4gICAgICAgIHRhZzogJ0NPTVBPVU5EIFNVQkpFQ1QnLFxuICAgICAgICBraW5kOiAncHJvbm91bi1jYXNlJyxcbiAgICAgICAgcHJvbXB0OiAnU2xpZGUgdGhlIHNodXR0ZXIgb3ZlciB0aGUgcGFpcmVkIG5vdW4gcGhyYXNlIGFuZCBzZWxlY3QgdGhlIHN1YmplY3QgcHJvbm91bi4nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ0JvdGggdGhlIGludGVybnMgYW5kJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcgJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICd3ZSAvIHVzJyxcbiAgICAgICAgaW5saW5lT3B0aW9uczogWyd3ZScsICd1cyddLFxuICAgICAgICBhZnRlclNsb3Q6ICcgdGVzdGVkIHRoZSBhY291c3RpYyBjaGFtYmVyLicsXG4gICAgICAgIGF1ZGlvQ2hlY2tJc29sYXRlZDogJ1wiV2UgdGVzdGVkIHRoZSBjaGFtYmVyLlwiIHZzLiBcIlVzIHRlc3RlZCB0aGUgY2hhbWJlci5cIicsXG4gICAgICAgIGVycm9ySGludDogJ0NvdmVyIFwiQm90aCB0aGUgaW50ZXJucyBhbmRcIiBcdTIwMTQgeW91IHdvdWxkIHNheSBcIldlIHRlc3RlZFwiLCBub3QgXCJVcyB0ZXN0ZWRcIi4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1ZlcmlmaWVkISBcIndlXCIgdGFrZXMgdGhlIHN1YmplY3RpdmUgY2FzZSBhcyB0aGUgZG9lciBvZiBcInRlc3RlZFwiLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnd2UnLCBsYWJlbDogJ3dlJywgc3VibGFiZWw6ICdTdWJqZWN0aXZlJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICd3ZScgfSxcbiAgICAgICAgICB7IGlkOiAndXMnLCBsYWJlbDogJ3VzJywgc3VibGFiZWw6ICdPYmplY3RpdmUnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICd1cycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtNicsXG4gICAgICAgIGNvZGU6ICdDT05UUkFDVCAjMTA2JyxcbiAgICAgICAgdGFnOiAnQ09NUE9VTkQgU1VCSkVDVCcsXG4gICAgICAgIGtpbmQ6ICdwcm9ub3VuLWNhc2UnLFxuICAgICAgICBwcm9tcHQ6ICdGaW5hbCBzdWJqZWN0IGF1ZGl0ISBJc29sYXRlIHRoZSBiYXJlIHByb25vdW4gd2l0aCB0aGUgc2h1dHRlci4nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ05laXRoZXIgTWFyY3VzIG5vcicsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAnSSAvIG1lJyxcbiAgICAgICAgaW5saW5lT3B0aW9uczogWydJJywgJ21lJ10sXG4gICAgICAgIGFmdGVyU2xvdDogJyBleHBlY3RlZCB0aGUgZWFybHkgZnJvc3QuJyxcbiAgICAgICAgYXVkaW9DaGVja0lzb2xhdGVkOiAnXCJJIGV4cGVjdGVkIHRoZSBlYXJseSBmcm9zdC5cIiB2cy4gXCJtZSBleHBlY3RlZCB0aGUgZWFybHkgZnJvc3QuXCInLFxuICAgICAgICBlcnJvckhpbnQ6ICdDaGVjayB0aGUgaXNvbGF0ZWQgcGhyYXNlOiBcIkkgZXhwZWN0ZWRcIiBpcyBncmFtbWF0aWNhbDsgXCJtZSBleHBlY3RlZFwiIGlzIG5vdC4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1RpZXIgMSBtYXN0ZXJ5ISBcIklcIiBpcyB0aGUgc3ViamVjdGl2ZSBwcm9ub3VuIGZvciBcImV4cGVjdGVkXCIuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdtZScsIGxhYmVsOiAnbWUnLCBzdWJsYWJlbDogJ09iamVjdGl2ZScsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ21lJyB9LFxuICAgICAgICAgIHsgaWQ6ICdJJywgbGFiZWw6ICdJJywgc3VibGFiZWw6ICdTdWJqZWN0aXZlJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICdJJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDEsXG4gICAgbmFtZTogJ0NvbXBvdW5kIE9iamVjdHMnLFxuICAgIHNob3J0TGFiZWw6ICdUSUVSIDI6IE9CSkVDVFMnLFxuICAgIGJhZGdlSWQ6ICdvYmplY3RfYXVkaXRvcicsXG4gICAgYmFkZ2VOYW1lOiAnT2JqZWN0IEF1ZGl0b3InLFxuICAgIGJhZGdlSW1hZ2U6ICdhc3NldHMvc3ByaXRlcy9iYWRnZV9vYmplY3QucG5nJyxcbiAgICB1bmxvY2tSZXF1aXJlbWVudDogJ0Vhcm4gU3ViamVjdCBTcGVjaWFsaXN0IGJhZGdlJyxcbiAgICBjb250cmFjdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi0xJyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMyMDEnLFxuICAgICAgICB0YWc6ICdESVJFQ1QgT0JKRUNUJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ1NsaWRlIHRoZSBzaHV0dGVyIG92ZXIgXCJKb3JkYW4gYW5kXCIgdG8gaGVhciB3aGljaCBvYmplY3QgcHJvbm91biBmaXRzIGFmdGVyIFwicHJhaXNlZFwiLicsXG4gICAgICAgIGJlZm9yZVNodXR0ZXI6ICdUaGUgY29hY2ggcHJhaXNlZCAnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAnSm9yZGFuIGFuZCcsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAnaGUgLyBoaW0nLFxuICAgICAgICBpbmxpbmVPcHRpb25zOiBbJ2hlJywgJ2hpbSddLFxuICAgICAgICBhZnRlclNsb3Q6ICcgYWZ0ZXIgdGhlIG1hdGNoLicsXG4gICAgICAgIGF1ZGlvQ2hlY2tJc29sYXRlZDogJ1wiVGhlIGNvYWNoIHByYWlzZWQgaGltLlwiIHZzLiBcIlRoZSBjb2FjaCBwcmFpc2VkIGhlLlwiJyxcbiAgICAgICAgZXJyb3JIaW50OiAnV2l0aCBcIkpvcmRhbiBhbmRcIiBjb3ZlcmVkLCBcIlRoZSBjb2FjaCBwcmFpc2VkIGhpbVwiIHRha2VzIHRoZSBvYmplY3RpdmUgY2FzZS4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0FwcHJvdmVkISBcImhpbVwiIGlzIHRoZSBkaXJlY3Qgb2JqZWN0IHJlY2VpdmluZyB0aGUgdmVyYiBcInByYWlzZWRcIi4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2hlJywgbGFiZWw6ICdoZScsIHN1YmxhYmVsOiAnU3ViamVjdGl2ZScsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ2hlJyB9LFxuICAgICAgICAgIHsgaWQ6ICdoaW0nLCBsYWJlbDogJ2hpbScsIHN1YmxhYmVsOiAnT2JqZWN0aXZlJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICdoaW0nIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QyLTInLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzIwMicsXG4gICAgICAgIHRhZzogJ09CSkVDVCBPRiBQUkVQT1NJVElPTicsXG4gICAgICAgIGtpbmQ6ICdwcm9ub3VuLWNhc2UnLFxuICAgICAgICBwcm9tcHQ6ICdQcmVwb3NpdGlvbnMgbGlrZSBcImJldHdlZW5cIiBhbHdheXMgdGFrZSB0aGUgb2JqZWN0aXZlIGNhc2UuIFRlc3QgaXQgd2l0aCB0aGUgc2h1dHRlciEnLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnQmV0d2VlbiAnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAneW91IGFuZCcsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAnSSAvIG1lJyxcbiAgICAgICAgaW5saW5lT3B0aW9uczogWydJJywgJ21lJ10sXG4gICAgICAgIGFmdGVyU2xvdDogJywgdGhlIHNlY3JldCBkcmFmdCBpcyBicmlsbGlhbnQuJyxcbiAgICAgICAgYXVkaW9DaGVja0lzb2xhdGVkOiAnXCJCZXR3ZWVuIG1lLi4uXCIgKG9iamVjdCBvZiBwcmVwb3NpdGlvbiBcImJldHdlZW5cIiknLFxuICAgICAgICBlcnJvckhpbnQ6ICdcIkJldHdlZW5cIiBpcyBhIHByZXBvc2l0aW9uIFx1MjAxNCBpdHMgb2JqZWN0IG11c3QgYmUgXCJtZVwiLCBuZXZlciBcIklcIi4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1NoYXJwIGVhciEgXCJCZXR3ZWVuIHlvdSBhbmQgbWVcIiB1c2VzIHRoZSBvYmplY3RpdmUgcHJvbm91biBcIm1lXCIuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdtZScsIGxhYmVsOiAnbWUnLCBzdWJsYWJlbDogJ09iamVjdGl2ZScsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAnbWUnIH0sXG4gICAgICAgICAgeyBpZDogJ0knLCBsYWJlbDogJ0knLCBzdWJsYWJlbDogJ1N1YmplY3RpdmUnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICdJJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi0zJyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMyMDMnLFxuICAgICAgICB0YWc6ICdESVJFQ1QgT0JKRUNUJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ0lzb2xhdGUgdGhlIGJhcmUgcHJvbm91biBmb2xsb3dpbmcgXCJpbnZpdGVkXCIuJyxcbiAgICAgICAgYmVmb3JlU2h1dHRlcjogJ1RoZSBtdXNldW0gaW52aXRlZCAnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAnVGVzc2EgYW5kJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcgJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICdzaGUgLyBoZXInLFxuICAgICAgICBpbmxpbmVPcHRpb25zOiBbJ3NoZScsICdoZXInXSxcbiAgICAgICAgYWZ0ZXJTbG90OiAnIHRvIHRoZSBnYWxsZXJ5IHByZXZpZXcuJyxcbiAgICAgICAgYXVkaW9DaGVja0lzb2xhdGVkOiAnXCJUaGUgbXVzZXVtIGludml0ZWQgaGVyLlwiIHZzLiBcIlRoZSBtdXNldW0gaW52aXRlZCBzaGUuXCInLFxuICAgICAgICBlcnJvckhpbnQ6ICdTbGlkZSB0aGUgc2h1dHRlciBvdmVyIFwiVGVzc2EgYW5kXCIgXHUyMDE0IFwiaW52aXRlZCBoZXJcIiBpcyB0aGUgY29ycmVjdCBvYmplY3QgY2FzZS4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1ZlcmlmaWVkISBcImhlclwiIGlzIHRoZSBkaXJlY3Qgb2JqZWN0IG9mIFwiaW52aXRlZFwiLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnc2hlJywgbGFiZWw6ICdzaGUnLCBzdWJsYWJlbDogJ1N1YmplY3RpdmUnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICdzaGUnIH0sXG4gICAgICAgICAgeyBpZDogJ2hlcicsIGxhYmVsOiAnaGVyJywgc3VibGFiZWw6ICdPYmplY3RpdmUnLCBpc0NvcnJlY3Q6IHRydWUsIHJlc29sdmVkVGV4dDogJ2hlcicgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItNCcsXG4gICAgICAgIGNvZGU6ICdDT05UUkFDVCAjMjA0JyxcbiAgICAgICAgdGFnOiAnT0JKRUNUIE9GIFBSRVBPU0lUSU9OJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ0NvdmVyIFwiS2FpIGFuZFwiIHRvIHRlc3QgdGhlIHByb25vdW4gYWZ0ZXIgdGhlIHByZXBvc2l0aW9uIFwidG9cIi4nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnUGxlYXNlIGZvcndhcmQgdGhlIG5vdGVzIHRvICcsXG4gICAgICAgIHNodXR0ZXJQaHJhc2U6ICdLYWkgYW5kJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcgJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICdJIC8gbWUnLFxuICAgICAgICBpbmxpbmVPcHRpb25zOiBbJ0knLCAnbWUnXSxcbiAgICAgICAgYWZ0ZXJTbG90OiAnIGJ5IEZyaWRheS4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdcIkZvcndhcmQgdGhlIG5vdGVzIHRvIG1lLlwiIHZzLiBcIkZvcndhcmQgdGhlIG5vdGVzIHRvIEkuXCInLFxuICAgICAgICBlcnJvckhpbnQ6ICdSZWFkIGl0IGJhcmU6IFwidG8gbWVcIiBpcyBvYmplY3RpdmU7IFwidG8gSVwiIGlzIGluY29ycmVjdC4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0NsZWFuIGNvcHkhIFwibWVcIiBpcyB0aGUgb2JqZWN0IG9mIHRoZSBwcmVwb3NpdGlvbiBcInRvXCIuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdtZScsIGxhYmVsOiAnbWUnLCBzdWJsYWJlbDogJ09iamVjdGl2ZScsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAnbWUnIH0sXG4gICAgICAgICAgeyBpZDogJ0knLCBsYWJlbDogJ0knLCBzdWJsYWJlbDogJ1N1YmplY3RpdmUnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICdJJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi01JyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMyMDUnLFxuICAgICAgICB0YWc6ICdESVJFQ1QgT0JKRUNUJyxcbiAgICAgICAga2luZDogJ3Byb25vdW4tY2FzZScsXG4gICAgICAgIHByb21wdDogJ0xvY2sgdGhlIHNodXR0ZXIgb3ZlciBcInRoZSBzZW5pb3JzIGFuZFwiIHRvIGlzb2xhdGUgdGhlIG9iamVjdCBwcm9ub3VuLicsXG4gICAgICAgIGJlZm9yZVNodXR0ZXI6ICdUaGUgY29tbWl0dGVlIGNvbmdyYXR1bGF0ZWQgJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ3RoZSBzZW5pb3JzIGFuZCcsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAnd2UgLyB1cycsXG4gICAgICAgIGlubGluZU9wdGlvbnM6IFsnd2UnLCAndXMnXSxcbiAgICAgICAgYWZ0ZXJTbG90OiAnIG9uIHN0YWdlLicsXG4gICAgICAgIGF1ZGlvQ2hlY2tJc29sYXRlZDogJ1wiVGhlIGNvbW1pdHRlZSBjb25ncmF0dWxhdGVkIHVzLlwiIHZzLiBcIi4uLmNvbmdyYXR1bGF0ZWQgd2UuXCInLFxuICAgICAgICBlcnJvckhpbnQ6ICdDb3ZlciBcInRoZSBzZW5pb3JzIGFuZFwiIFx1MjAxNCB5b3Ugd291bGQgc2F5IFwiY29uZ3JhdHVsYXRlZCB1c1wiLicsXG4gICAgICAgIHN1Y2Nlc3NOb3RlOiAnQXBwcm92ZWQhIFwidXNcIiBpcyB0aGUgZGlyZWN0IG9iamVjdCBvZiBcImNvbmdyYXR1bGF0ZWRcIi4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ3dlJywgbGFiZWw6ICd3ZScsIHN1YmxhYmVsOiAnU3ViamVjdGl2ZScsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ3dlJyB9LFxuICAgICAgICAgIHsgaWQ6ICd1cycsIGxhYmVsOiAndXMnLCBzdWJsYWJlbDogJ09iamVjdGl2ZScsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAndXMnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QyLTYnLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzIwNicsXG4gICAgICAgIHRhZzogJ09CSkVDVCBPRiBQUkVQT1NJVElPTicsXG4gICAgICAgIGtpbmQ6ICdwcm9ub3VuLWNhc2UnLFxuICAgICAgICBwcm9tcHQ6ICdGaW5hbCBvYmplY3QgYXVkaXQhIFRlc3QgdGhlIGJhcmUgcHJvbm91biBhZnRlciBcImZvclwiLicsXG4gICAgICAgIGJlZm9yZVNodXR0ZXI6ICdBIHBhcmNlbCBhcnJpdmVkIGZvciAnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAnRWxlbmEgYW5kJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcgJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICd0aGV5IC8gdGhlbScsXG4gICAgICAgIGlubGluZU9wdGlvbnM6IFsndGhleScsICd0aGVtJ10sXG4gICAgICAgIGFmdGVyU2xvdDogJyB0aGlzIG1vcm5pbmcuJyxcbiAgICAgICAgYXVkaW9DaGVja0lzb2xhdGVkOiAnXCJBIHBhcmNlbCBhcnJpdmVkIGZvciB0aGVtLlwiIHZzLiBcIi4uLmFycml2ZWQgZm9yIHRoZXkuXCInLFxuICAgICAgICBlcnJvckhpbnQ6ICdBZnRlciB0aGUgcHJlcG9zaXRpb24gXCJmb3JcIiwgdXNlIHRoZSBvYmplY3RpdmUgcHJvbm91biBcInRoZW1cIi4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ1RpZXIgMiBjbGVhcmVkISBcInRoZW1cIiBpcyB0aGUgb2JqZWN0IG9mIHRoZSBwcmVwb3NpdGlvbiBcImZvclwiLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAndGhlbScsIGxhYmVsOiAndGhlbScsIHN1YmxhYmVsOiAnT2JqZWN0aXZlJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICd0aGVtJyB9LFxuICAgICAgICAgIHsgaWQ6ICd0aGV5JywgbGFiZWw6ICd0aGV5Jywgc3VibGFiZWw6ICdTdWJqZWN0aXZlJywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAndGhleScgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIG5hbWU6ICdSZWZsZXhpdmUgJiBJbnRlbnNpdmUnLFxuICAgIHNob3J0TGFiZWw6ICdUSUVSIDM6IFJFRkxFWElWRSBMT0NLJyxcbiAgICBiYWRnZUlkOiAnY2hpZWZfcHJvb2ZyZWFkZXInLFxuICAgIGJhZGdlTmFtZTogJ0NoaWVmIFByb29mcmVhZGVyJyxcbiAgICBiYWRnZUltYWdlOiAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfY2hpZWYucG5nJyxcbiAgICB1bmxvY2tSZXF1aXJlbWVudDogJ0Vhcm4gT2JqZWN0IEF1ZGl0b3IgYmFkZ2UnLFxuICAgIGNvbnRyYWN0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3QzLTEnLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzMwMScsXG4gICAgICAgIHRhZzogJ1JFRkxFWElWRSBBVURJVCcsXG4gICAgICAgIGtpbmQ6ICdyZWZsZXhpdmUtY2hlY2snLFxuICAgICAgICBwcm9tcHQ6ICdTbGlkZSB0aGUgc2h1dHRlciBvdmVyIFwiU2FtIGFuZFwiLiBEb2VzIFwibXlzZWxmXCIgaGF2ZSBhIG1hdGNoaW5nIHN1YmplY3QgXCJJXCIsIG9yIGlzIGl0IG1pc3VzZWQ/JyxcbiAgICAgICAgYmVmb3JlU2h1dHRlcjogJ1NlbmQgdGhlIHJldmlzZWQgY29udHJhY3QgdG8gJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ1NhbSBhbmQnLFxuICAgICAgICBiZXR3ZWVuVGV4dDogJyAnLFxuICAgICAgICBzbG90RGlzcGxheTogJ215c2VsZicsXG4gICAgICAgIGFmdGVyU2xvdDogJy4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdcIlNlbmQgdGhlIHJldmlzZWQgY29udHJhY3QgdG8gbXlzZWxmLlwiIFx1MjAxNCBObyBzdWJqZWN0IFwiSVwiISBTaG91bGQgYmUgXCJtZVwiLicsXG4gICAgICAgIGVycm9ySGludDogJ1RoZSBzdWJqZWN0IGlzIGltcGxpZWQgXCJ5b3VcIiwgbm90IFwiSVwiIFx1MjAxNCBzbyBcIm15c2VsZlwiIGlzIG1pc3VzZWQgaGVyZSBhbmQgc2hvdWxkIGJlIFwibWVcIi4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ01pc3VzZWQgcmVmbGV4aXZlIGNhdWdodCEgUmVwbGFjZWQgXCJteXNlbGZcIiB3aXRoIG9iamVjdGl2ZSBwcm9ub3VuIFwibWVcIi4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2ZpeC1tZScsIGxhYmVsOiAnRmxhZyAmIEZpeCBcdTIxOTIgbWUnLCBzdWJsYWJlbDogJ01pc3VzZWQgUmVmbGV4aXZlJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICdtZScgfSxcbiAgICAgICAgICB7IGlkOiAnb2stcmVmJywgbGFiZWw6ICdBcHByb3ZlOiBSZWZsZXhpdmUnLCBzdWJsYWJlbDogJ1ZhbGlkIE9iamVjdCcsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ215c2VsZicgfSxcbiAgICAgICAgICB7IGlkOiAnb2staW50JywgbGFiZWw6ICdBcHByb3ZlOiBJbnRlbnNpdmUnLCBzdWJsYWJlbDogJ1ZhbGlkIEVtcGhhc2lzJywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAnbXlzZWxmJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My0yJyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMzMDInLFxuICAgICAgICB0YWc6ICdJTlRFTlNJVkUgQ0hFQ0snLFxuICAgICAgICBraW5kOiAncmVmbGV4aXZlLWNoZWNrJyxcbiAgICAgICAgcHJvbXB0OiAnU2xpZGUgdGhlIHNodXR0ZXIgb3ZlciBcIm15c2VsZlwiIGZvciBhIFJlbW92YWwgVGVzdC4gSWYgdGhlIHNlbnRlbmNlIHN0aWxsIHdvcmtzLCBpdCBpcyBJbnRlbnNpdmUhJyxcbiAgICAgICAgYmVmb3JlU2h1dHRlcjogJ0kgJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ215c2VsZicsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICdteXNlbGYnLFxuICAgICAgICBzaHV0dGVyQ292ZXJzU2xvdDogdHJ1ZSxcbiAgICAgICAgYWZ0ZXJTbG90OiAnIHNvbGRlcmVkIHRoZSBwcm90b3R5cGUgY2lyY3VpdC4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdSZW1vdmFsIFRlc3Q6IFwiSSBzb2xkZXJlZCB0aGUgcHJvdG90eXBlIGNpcmN1aXQuXCIgU3RpbGwgY29tcGxldGUgXHUyMTkyIFZhbGlkIEludGVuc2l2ZSEnLFxuICAgICAgICBlcnJvckhpbnQ6ICdSZW1vdmluZyBcIm15c2VsZlwiIGxlYXZlcyBcIkkgc29sZGVyZWQgdGhlIHByb3RvdHlwZSBjaXJjdWl0XCIgaW50YWN0IFx1MjAxNCB0aGF0IHByb3ZlcyBpdCBpcyBJbnRlbnNpdmUuJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdBcHByb3ZlZCEgXCJteXNlbGZcIiBlbXBoYXNpemVzIFwiSVwiIGFuZCBjYW4gYmUgcmVtb3ZlZCB3aXRob3V0IGJyZWFraW5nIHRoZSBzZW50ZW5jZS4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ29rLWludCcsIGxhYmVsOiAnQXBwcm92ZTogSW50ZW5zaXZlJywgc3VibGFiZWw6ICdWYWxpZCBFbXBoYXNpcycsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAnbXlzZWxmJyB9LFxuICAgICAgICAgIHsgaWQ6ICdvay1yZWYnLCBsYWJlbDogJ0FwcHJvdmU6IFJlZmxleGl2ZScsIHN1YmxhYmVsOiAnUmVxdWlyZWQgT2JqZWN0JywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAnbXlzZWxmJyB9LFxuICAgICAgICAgIHsgaWQ6ICdmaXgtbWUnLCBsYWJlbDogJ0ZsYWcgJiBGaXggXHUyMTkyIG1lJywgc3VibGFiZWw6ICdNaXN1c2VkIFJlZmxleGl2ZScsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ21lJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My0zJyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMzMDMnLFxuICAgICAgICB0YWc6ICdSRUZMRVhJVkUgQ0hFQ0snLFxuICAgICAgICBraW5kOiAncmVmbGV4aXZlLWNoZWNrJyxcbiAgICAgICAgcHJvbXB0OiAnVGVzdCByZW1vdmluZyBcImhlcnNlbGZcIiB3aXRoIHRoZSBzaHV0dGVyLiBJcyBpdCBlc3NlbnRpYWwgdG8gdGhlIHZlcmIgYW5kIG1hdGNoZWQgdG8gXCJTaGVcIj8nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnU2hlIHJlbWluZGVkICcsXG4gICAgICAgIHNodXR0ZXJQaHJhc2U6ICdoZXJzZWxmJyxcbiAgICAgICAgYmV0d2VlblRleHQ6ICcnLFxuICAgICAgICBzbG90RGlzcGxheTogJ2hlcnNlbGYnLFxuICAgICAgICBzaHV0dGVyQ292ZXJzU2xvdDogdHJ1ZSxcbiAgICAgICAgYWZ0ZXJTbG90OiAnIHRvIHZlcmlmeSBldmVyeSBjaXRhdGlvbi4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdSZW1vdmFsIFRlc3Q6IFwiU2hlIHJlbWluZGVkIHRvIHZlcmlmeS4uLlwiIGJyZWFrcyEgU3ViamVjdCBcIlNoZVwiIGFjdHMgb24gaGVyc2VsZiBcdTIxOTIgUmVmbGV4aXZlLicsXG4gICAgICAgIGVycm9ySGludDogJ1dpdGhvdXQgXCJoZXJzZWxmXCIsIFwiU2hlIHJlbWluZGVkIHRvIHZlcmlmeS4uLlwiIGlzIGluY29tcGxldGUgXHUyMDE0IGl0IGlzIGEgcmVxdWlyZWQgUmVmbGV4aXZlIG9iamVjdC4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0FwcHJvdmVkISBcImhlcnNlbGZcIiByZWZsZWN0cyB0aGUgYWN0aW9uIGJhY2sgb250byB0aGUgc3ViamVjdCBcIlNoZVwiLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnb2stcmVmJywgbGFiZWw6ICdBcHByb3ZlOiBSZWZsZXhpdmUnLCBzdWJsYWJlbDogJ1JlcXVpcmVkIE9iamVjdCcsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAnaGVyc2VsZicgfSxcbiAgICAgICAgICB7IGlkOiAnb2staW50JywgbGFiZWw6ICdBcHByb3ZlOiBJbnRlbnNpdmUnLCBzdWJsYWJlbDogJ1JlbW92YWJsZSBFbXBoYXNpcycsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ2hlcnNlbGYnIH0sXG4gICAgICAgICAgeyBpZDogJ2ZpeC1oZXInLCBsYWJlbDogJ0ZsYWcgJiBGaXggXHUyMTkyIGhlcicsIHN1YmxhYmVsOiAnTWlzdXNlZCBSZWZsZXhpdmUnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICdoZXInIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLTQnLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzMwNCcsXG4gICAgICAgIHRhZzogJ1JFRkxFWElWRSBBVURJVCcsXG4gICAgICAgIGtpbmQ6ICdyZWZsZXhpdmUtY2hlY2snLFxuICAgICAgICBwcm9tcHQ6ICdDb3ZlciBcIkxlbyBhbmRcIiB3aXRoIHRoZSBzaHV0dGVyIHRvIHRlc3QgaWYgXCJteXNlbGZcIiBjYW4gYWN0IGFzIGEgc3ViamVjdC4nLFxuICAgICAgICBiZWZvcmVTaHV0dGVyOiAnJyxcbiAgICAgICAgc2h1dHRlclBocmFzZTogJ0xlbyBhbmQnLFxuICAgICAgICBiZXR3ZWVuVGV4dDogJyAnLFxuICAgICAgICBzbG90RGlzcGxheTogJ215c2VsZicsXG4gICAgICAgIGFmdGVyU2xvdDogJyBwcmVzZW50ZWQgdGhlIHF1YXJ0ZXJseSByZXBvcnQuJyxcbiAgICAgICAgYXVkaW9DaGVja0lzb2xhdGVkOiAnXCJteXNlbGYgcHJlc2VudGVkIHRoZSBxdWFydGVybHkgcmVwb3J0LlwiIFx1MjAxNCBSZWZsZXhpdmVzIGNhbm5vdCBiZSBiYXJlIHN1YmplY3RzIScsXG4gICAgICAgIGVycm9ySGludDogJ0EgLXNlbGYgcHJvbm91biBjYW4gbmV2ZXIgYmUgYSBzdWJqZWN0IGFsb25lIChcIm15c2VsZiBwcmVzZW50ZWRcIikuIFJlcGxhY2UgaXQgd2l0aCBcIklcIi4nLFxuICAgICAgICBzdWNjZXNzTm90ZTogJ0NhdWdodCEgUmVwbGFjZWQgbWlzdXNlZCBcIm15c2VsZlwiIHdpdGggc3ViamVjdGl2ZSBwcm9ub3VuIFwiSVwiLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnb2staW50JywgbGFiZWw6ICdBcHByb3ZlOiBJbnRlbnNpdmUnLCBzdWJsYWJlbDogJ1ZhbGlkIEVtcGhhc2lzJywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAnbXlzZWxmJyB9LFxuICAgICAgICAgIHsgaWQ6ICdmaXgtSScsIGxhYmVsOiAnRmxhZyAmIEZpeCBcdTIxOTIgSScsIHN1YmxhYmVsOiAnTWlzdXNlZCBSZWZsZXhpdmUnLCBpc0NvcnJlY3Q6IHRydWUsIHJlc29sdmVkVGV4dDogJ0knIH0sXG4gICAgICAgICAgeyBpZDogJ29rLXJlZicsIGxhYmVsOiAnQXBwcm92ZTogUmVmbGV4aXZlJywgc3VibGFiZWw6ICdWYWxpZCBPYmplY3QnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICdteXNlbGYnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLTUnLFxuICAgICAgICBjb2RlOiAnQ09OVFJBQ1QgIzMwNScsXG4gICAgICAgIHRhZzogJ0lOVEVOU0lWRSBDSEVDSycsXG4gICAgICAgIGtpbmQ6ICdyZWZsZXhpdmUtY2hlY2snLFxuICAgICAgICBwcm9tcHQ6ICdTbGlkZSB0aGUgc2h1dHRlciBvdmVyIFwidGhlbXNlbHZlc1wiIHRvIHJ1biB0aGUgUmVtb3ZhbCBUZXN0LicsXG4gICAgICAgIGJlZm9yZVNodXR0ZXI6ICdUaGUgYXN0cm9uYXV0cyAnLFxuICAgICAgICBzaHV0dGVyUGhyYXNlOiAndGhlbXNlbHZlcycsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnJyxcbiAgICAgICAgc2xvdERpc3BsYXk6ICd0aGVtc2VsdmVzJyxcbiAgICAgICAgc2h1dHRlckNvdmVyc1Nsb3Q6IHRydWUsXG4gICAgICAgIGFmdGVyU2xvdDogJyBpbnNwZWN0ZWQgdGhlIGFpcmxvY2sgc2VhbC4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdSZW1vdmFsIFRlc3Q6IFwiVGhlIGFzdHJvbmF1dHMgaW5zcGVjdGVkIHRoZSBhaXJsb2NrIHNlYWwuXCIgQ29tcGxldGUgXHUyMTkyIFZhbGlkIEludGVuc2l2ZSEnLFxuICAgICAgICBlcnJvckhpbnQ6ICdTaW5jZSB0aGUgc2VudGVuY2Ugc3RheXMgY29tcGxldGUgd2l0aG91dCBcInRoZW1zZWx2ZXNcIiwgaXQgaXMgYW4gSW50ZW5zaXZlIHByb25vdW4uJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdBcHByb3ZlZCEgXCJ0aGVtc2VsdmVzXCIgaW50ZW5zaWZpZXMgXCJUaGUgYXN0cm9uYXV0c1wiIGFuZCBpcyByZW1vdmFibGUuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdvay1yZWYnLCBsYWJlbDogJ0FwcHJvdmU6IFJlZmxleGl2ZScsIHN1YmxhYmVsOiAnUmVxdWlyZWQgT2JqZWN0JywgaXNDb3JyZWN0OiBmYWxzZSwgcmVzb2x2ZWRUZXh0OiAndGhlbXNlbHZlcycgfSxcbiAgICAgICAgICB7IGlkOiAnb2staW50JywgbGFiZWw6ICdBcHByb3ZlOiBJbnRlbnNpdmUnLCBzdWJsYWJlbDogJ1ZhbGlkIEVtcGhhc2lzJywgaXNDb3JyZWN0OiB0cnVlLCByZXNvbHZlZFRleHQ6ICd0aGVtc2VsdmVzJyB9LFxuICAgICAgICAgIHsgaWQ6ICdmaXgtdGhlbScsIGxhYmVsOiAnRmxhZyAmIEZpeCBcdTIxOTIgdGhlbScsIHN1YmxhYmVsOiAnTWlzdXNlZCBSZWZsZXhpdmUnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICd0aGVtJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My02JyxcbiAgICAgICAgY29kZTogJ0NPTlRSQUNUICMzMDYnLFxuICAgICAgICB0YWc6ICdSRUZMRVhJVkUgQVVESVQnLFxuICAgICAgICBraW5kOiAncmVmbGV4aXZlLWNoZWNrJyxcbiAgICAgICAgcHJvbXB0OiAnRmluYWwgQ2hpZWYgUHJvb2ZyZWFkZXIgY2hlY2shIENvdmVyIFwiTm9yYSBhbmRcIiB0byBhdWRpdCBcInlvdXJzZWxmXCIuJyxcbiAgICAgICAgYmVmb3JlU2h1dHRlcjogJ1RoZSBkaXJlY3RvciBpbnZpdGVkICcsXG4gICAgICAgIHNodXR0ZXJQaHJhc2U6ICdOb3JhIGFuZCcsXG4gICAgICAgIGJldHdlZW5UZXh0OiAnICcsXG4gICAgICAgIHNsb3REaXNwbGF5OiAneW91cnNlbGYnLFxuICAgICAgICBhZnRlclNsb3Q6ICcgdG8gdGhlIHN5bXBvc2l1bS4nLFxuICAgICAgICBhdWRpb0NoZWNrSXNvbGF0ZWQ6ICdcIlRoZSBkaXJlY3RvciBpbnZpdGVkIHlvdXJzZWxmLlwiIFx1MjAxNCBTdWJqZWN0IGlzIFwiVGhlIGRpcmVjdG9yXCIsIG5vdCBcInlvdVwiISBVc2UgXCJ5b3VcIi4nLFxuICAgICAgICBlcnJvckhpbnQ6ICdCZWNhdXNlIFwiVGhlIGRpcmVjdG9yXCIgaXMgbm90IFwieW91XCIsIFwieW91cnNlbGZcIiBoYXMgbm8gbWF0Y2hpbmcgc3ViamVjdCBcdTIwMTQgcmVwbGFjZSB3aXRoIFwieW91XCIuJyxcbiAgICAgICAgc3VjY2Vzc05vdGU6ICdNYXN0ZXJmdWwgZWRpdCEgUmVwbGFjZWQgbWlzdXNlZCBcInlvdXJzZWxmXCIgd2l0aCBcInlvdVwiLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnb2stcmVmJywgbGFiZWw6ICdBcHByb3ZlOiBSZWZsZXhpdmUnLCBzdWJsYWJlbDogJ1ZhbGlkIE9iamVjdCcsIGlzQ29ycmVjdDogZmFsc2UsIHJlc29sdmVkVGV4dDogJ3lvdXJzZWxmJyB9LFxuICAgICAgICAgIHsgaWQ6ICdvay1pbnQnLCBsYWJlbDogJ0FwcHJvdmU6IEludGVuc2l2ZScsIHN1YmxhYmVsOiAnVmFsaWQgRW1waGFzaXMnLCBpc0NvcnJlY3Q6IGZhbHNlLCByZXNvbHZlZFRleHQ6ICd5b3Vyc2VsZicgfSxcbiAgICAgICAgICB7IGlkOiAnZml4LXlvdScsIGxhYmVsOiAnRmxhZyAmIEZpeCBcdTIxOTIgeW91Jywgc3VibGFiZWw6ICdNaXN1c2VkIFJlZmxleGl2ZScsIGlzQ29ycmVjdDogdHJ1ZSwgcmVzb2x2ZWRUZXh0OiAneW91JyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9lZGl0b3JpYWxfbGFiLm1wMycsXG4gIHNodXR0ZXJfc2xpZGU6ICdhc3NldHMvYXVkaW8vc2h1dHRlcl9zbGlkZS53YXYnLFxuICBzaHV0dGVyX2xvY2s6ICdhc3NldHMvYXVkaW8vc2h1dHRlcl9sb2NrLndhdicsXG4gIHR5cGV3cml0ZXJfZGluZzogJ2Fzc2V0cy9hdWRpby90eXBld3JpdGVyX2Rpbmcud2F2JyxcbiAgcGFwZXJfc2xpZGU6ICdhc3NldHMvYXVkaW8vcGFwZXJfc2xpZGUud2F2JyxcbiAgc3RhbXBfdGh1ZDogJ2Fzc2V0cy9hdWRpby9zdGFtcF90aHVkLndhdicsXG4gIGVycm9yX2J1eno6ICdhc3NldHMvYXVkaW8vZXJyb3JfYnV6ei53YXYnLFxuICBiYWRnZV9jaGltZTogJ2Fzc2V0cy9hdWRpby9iYWRnZV9jaGltZS53YXYnLFxuICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gRXhjbHVkZTxrZXlvZiB0eXBlb2YgU0ZYX1RSQUNLUywgJ2JnbSc+O1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdwcm9ub3VuX3NodXR0ZXJfbGFiX211dGVkJyxcbiAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICB9KTtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFNGWF9UUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzIG9yIGF1ZGlvLXJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlXG4gICAgICB9XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlXG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7XG4gICAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wMyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xuICBzaGFwZTogJ2NpcmNsZScgfCAncmVjdCc7XG59XG5cbmludGVyZmFjZSBEdXN0TW90ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHNwZWVkWDogbnVtYmVyO1xuICBzcGVlZFk6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGR1c3Q6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBzaGFrZVRpbWUgPSAwO1xuICBwcml2YXRlIHNoYWtlTWFnID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1nID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9lZGl0b3JpYWxfZGVzay5wbmcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLmR1c3QucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHI6IDEgKyBNYXRoLnJhbmRvbSgpICogMixcbiAgICAgICAgc3BlZWRYOiAwLjAwNCArIE1hdGgucmFuZG9tKCkgKiAwLjAwNixcbiAgICAgICAgc3BlZWRZOiAtMC4wMDIgKyBNYXRoLnJhbmRvbSgpICogMC4wMDQsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgc3Bhd25TdGFtcEJ1cnN0KG5vcm1YID0gMC42NSwgbm9ybVkgPSAwLjY0KTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogbm9ybVg7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIG5vcm1ZO1xuICAgIGNvbnN0IGNvbG9ycyA9IFsnIzE5NmI0ZCcsICcjMmI5OTcwJywgJyNlYmQwOGMnLCAnI2Y3ZjFlMyddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDIyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNjAgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAyMCxcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgcm90OiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSxcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOCxcbiAgICAgICAgc2hhcGU6IGkgJSAyID09PSAwID8gJ2NpcmNsZScgOiAncmVjdCcsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5zaGFrZVRpbWUgPSAwLjE2O1xuICAgIHRoaXMuc2hha2VNYWcgPSAzLjU7XG4gIH1cblxuICBzcGF3bkVycm9yU3BhcmtzKCk6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC41NTtcbiAgICBjb25zdCBjb2xvcnMgPSBbJyNiODMyMmEnLCAnI2UzNjQ1OScsICcjZjJiN2E5J107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTAgKyBNYXRoLnJhbmRvbSgpICogMTEwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTIwLFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogMyxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDIgKyBNYXRoLnJhbmRvbSgpICogMC4yLFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgcm90OiAwLFxuICAgICAgICB2cm90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgc2hhcGU6ICdyZWN0JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnNoYWtlVGltZSA9IDAuMTQ7XG4gICAgdGhpcy5zaGFrZU1hZyA9IDQ7XG4gIH1cblxuICBzcGF3bkNlbGVicmF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFsnI2ViZDA4YycsICcjYzk5YjQzJywgJyMyYjk5NzAnLCAnI2Y3ZjFlMycsICcjZTA1ZDRmJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0ODsgaSsrKSB7XG4gICAgICBjb25zdCBmcm9tTGVmdCA9IGkgJSAyID09PSAwO1xuICAgICAgY29uc3QgeCA9IGZyb21MZWZ0ID8gdGhpcy53aWR0aCAqIDAuMTggOiB0aGlzLndpZHRoICogMC44MjtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmhlaWdodCAqIDAuNjU7XG4gICAgICBjb25zdCB2eCA9IChmcm9tTGVmdCA/IDEgOiAtMSkgKiAoMTEwICsgTWF0aC5yYW5kb20oKSAqIDIwMCk7XG4gICAgICBjb25zdCB2eSA9IC0oMjIwICsgTWF0aC5yYW5kb20oKSAqIDI0MCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdngsXG4gICAgICAgIHZ5LFxuICAgICAgICBzaXplOiA1ICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjQgKyBNYXRoLnJhbmRvbSgpICogMC44LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgICAgcm90OiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZyb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDksXG4gICAgICAgIHNoYXBlOiAncmVjdCcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWUgLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIG0ueCA9IChtLnggKyBtLnNwZWVkWCAqIGNsYW1wZWREdCkgJSAxO1xuICAgICAgbS55ID0gKG0ueSArIG0uc3BlZWRZICogY2xhbXBlZER0ICsgMSkgJSAxO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eSArPSAyNjAgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnZ4ICo9IDAuOTg1O1xuICAgICAgcC5yb3QgKz0gcC52cm90ICogY2xhbXBlZER0O1xuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lID4gMCkge1xuICAgICAgY29uc3QgcmF0aW8gPSB0aGlzLnNoYWtlVGltZSAvIDAuMTY7XG4gICAgICBjb25zdCBveCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlTWFnICogcmF0aW87XG4gICAgICBjb25zdCBveSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlTWFnICogcmF0aW87XG4gICAgICBjdHgudHJhbnNsYXRlKG94LCBveSk7XG4gICAgfVxuXG4gICAgLy8gRmFsbGJhY2sgd2FybSB3YWxudXQgYmFja2dyb3VuZFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzJkMjAxNic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gRHJhdyByYXN0ZXIgZWRpdG9yaWFsIGRyYWZ0aW5nIGRlc2sgYmFja2dyb3VuZCAoY292ZXIgZml0KVxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggLyB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3QXNwZWN0ID0gdyAvIGg7XG4gICAgICBsZXQgZHJhd1cgPSB3O1xuICAgICAgbGV0IGRyYXdIID0gaDtcbiAgICAgIGxldCBkcmF3WCA9IDA7XG4gICAgICBsZXQgZHJhd1kgPSAwO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd1cgPSB3O1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdZID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3SCA9IGg7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ0FzcGVjdDtcbiAgICAgICAgZHJhd1ggPSAodyAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHJhd1gsIGRyYXdZLCBkcmF3VywgZHJhd0gpO1xuICAgIH1cblxuICAgIC8vIFdhcm0gYW5pbWF0ZWQgb3ZlcmhlYWQgZGVzayBsYW1wIGdsb3dcbiAgICBjb25zdCBsYW1wUHVsc2UgPSAwLjA0NSArIE1hdGguc2luKHRoaXMudGltZSAqIDEuMSkgKiAwLjAxMjtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUsIGggKiAwLjQ0LCA0MCwgdyAqIDAuNSwgaCAqIDAuNDQsIE1hdGgubWF4KHcsIGgpICogMC42NSk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyNDAsIDIwMCwgJHtsYW1wUHVsc2V9KWApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsICdyZ2JhKDAsIDAsIDAsIDAuMDQpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTIsIDgsIDQsIDAuNDIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gR2VudGxlIGZsb2F0aW5nIGFyY2hpdmFsIGR1c3QgbW90ZXMgaW4gdGhlIGxhbXAgY29uZVxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIGNvbnN0IGEgPSAwLjEyICsgMC4xICogTWF0aC5zaW4odGhpcy50aW1lICogMS42ICsgbS5waGFzZSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAyNDIsIDIwNiwgJHthLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCAqIHcsIG0ueSAqIGgsIG0uciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgcGFydGljbGVzIChzdGFtcCBpbmsgYnVyc3RzLCBjZWxlYnJhdGlvbiBjb25mZXR0aSwgZXJyb3Igc3BhcmtzKVxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIHAuYWxwaGEpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICBjdHgucm90YXRlKHAucm90KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgaWYgKHAuc2hhcGUgPT09ICdjaXJjbGUnKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBwLnNpemUgKiAwLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsUmVjdCgtcC5zaXplICogMC42LCAtcC5zaXplICogMC4zNSwgcC5zaXplICogMS4yLCBwLnNpemUgKiAwLjcpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiZXhwb3J0IGludGVyZmFjZSBTaHV0dGVyQ2FsbGJhY2tzIHtcbiAgb25TbGlkZVN0YXJ0PzogKCkgPT4gdm9pZDtcbiAgb25Mb2NrQ2hhbmdlOiAobG9ja2VkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgUHJpdmFjeVNodXR0ZXIge1xuICBwcml2YXRlIHN0YWdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFzc2VtYmx5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBsYXRlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhcHRpb25FbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaHV0dGVyQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgdGFyZ2V0RWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnTW92ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRDbGllbnRZID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgcHJvZ3Jlc3MgPSAwOyAvLyAwID0gb3BlbiAocGFya2VkIG5lYXRseSBhYm92ZSB0YXJnZXQpLCAxID0gbG9ja2VkIGNvdmVyaW5nIHRhcmdldFxuXG4gIHByaXZhdGUgdGFyZ2V0TGVmdCA9IDEyO1xuICBwcml2YXRlIHJhaWxUb3BZID0gODtcbiAgcHJpdmF0ZSBzaHV0dGVyV2lkdGggPSAxNDA7XG4gIHByaXZhdGUgZnVsbFBsYXRlSGVpZ2h0ID0gNDQ7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc3RhZ2VFbDogSFRNTEVsZW1lbnQsXG4gICAgYXNzZW1ibHlFbDogSFRNTEVsZW1lbnQsXG4gICAgY2FwdGlvbkVsOiBIVE1MRWxlbWVudCxcbiAgICBjYWxsYmFja3M6IFNodXR0ZXJDYWxsYmFja3MsXG4gICkge1xuICAgIHRoaXMuc3RhZ2VFbCA9IHN0YWdlRWw7XG4gICAgdGhpcy5hc3NlbWJseUVsID0gYXNzZW1ibHlFbDtcbiAgICB0aGlzLnBsYXRlRWwgPSBhc3NlbWJseUVsLnF1ZXJ5U2VsZWN0b3IoJy5zaHV0dGVyLXBsYXRlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5jYXB0aW9uRWwgPSBjYXB0aW9uRWw7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmFzc2VtYmx5RWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYWdTdGFydENsaWVudFkgPSBlLmNsaWVudFk7XG4gICAgICB0aGlzLmRyYWdTdGFydFByb2dyZXNzID0gdGhpcy5wcm9ncmVzcztcbiAgICAgIHRoaXMucGxhdGVFbC5zdHlsZS50cmFuc2l0aW9uID0gJ25vbmUnO1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5hc3NlbWJseUVsLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBTeW50aGV0aWMgZXZlbnRzIG1heSBub3Qgc3VwcG9ydCBwb2ludGVyIGNhcHR1cmVcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2xpZGVTdGFydD8uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFzc2VtYmx5RWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5kcmFnU3RhcnRDbGllbnRZO1xuICAgICAgaWYgKE1hdGguYWJzKGR5KSA+IDQpIHtcbiAgICAgICAgdGhpcy5kcmFnTW92ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgdHJhdmVsID0gTWF0aC5tYXgoMzIsIHRoaXMuZnVsbFBsYXRlSGVpZ2h0KTtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0aGlzLmRyYWdTdGFydFByb2dyZXNzICsgZHkgLyB0cmF2ZWwpKTtcbiAgICAgIHRoaXMuc2V0UHJvZ3Jlc3NWaXN1YWwobmV4dCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaW5pc2hEcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgICB0cnkge1xuICAgICAgICBpZiAodGhpcy5hc3NlbWJseUVsLmhhc1BvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKSkge1xuICAgICAgICAgIHRoaXMuYXNzZW1ibHlFbC5yZWxlYXNlUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlXG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuZHJhZ01vdmVkKSB7XG4gICAgICAgIHRoaXMuc2V0TG9ja2VkKCF0aGlzLmxvY2tlZCwgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNldExvY2tlZCh0aGlzLnByb2dyZXNzID49IDAuNDUsIHRydWUpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLmFzc2VtYmx5RWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZmluaXNoRHJhZyk7XG4gICAgdGhpcy5hc3NlbWJseUVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBmaW5pc2hEcmFnKTtcblxuICAgIHRoaXMuYXNzZW1ibHlFbC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zZXRMb2NrZWQoIXRoaXMubG9ja2VkLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8IGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldExvY2tlZCh0cnVlLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldExvY2tlZChmYWxzZSwgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBhdHRhY2hUYXJnZXQodGFyZ2V0RWw6IEhUTUxFbGVtZW50IHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0RWwgPSB0YXJnZXRFbDtcbiAgICB0aGlzLmxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMucHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMubWVhc3VyZUFuZFBsYWNlKGZhbHNlKTtcbiAgfVxuXG4gIG1lYXN1cmVBbmRQbGFjZShhbmltYXRlID0gZmFsc2UpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGFyZ2V0RWwpIHJldHVybjtcbiAgICBjb25zdCBzdGFnZVJlY3QgPSB0aGlzLnN0YWdlRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdGFyZ2V0UmVjdCA9IHRoaXMudGFyZ2V0RWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHN0YWdlUmVjdC53aWR0aCA9PT0gMCB8fCB0YXJnZXRSZWN0LndpZHRoID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBwYWRYID0gNDtcbiAgICB0aGlzLnNodXR0ZXJXaWR0aCA9IE1hdGgubWF4KDg4LCBNYXRoLnJvdW5kKHRhcmdldFJlY3Qud2lkdGggKyBwYWRYICogMikpO1xuICAgIHRoaXMuZnVsbFBsYXRlSGVpZ2h0ID0gTWF0aC5tYXgoMzYsIE1hdGgucm91bmQodGFyZ2V0UmVjdC5oZWlnaHQgKyA2KSk7XG4gICAgdGhpcy50YXJnZXRMZWZ0ID0gTWF0aC5yb3VuZCh0YXJnZXRSZWN0LmxlZnQgLSBzdGFnZVJlY3QubGVmdCAtIHBhZFgpO1xuICAgIC8vIFBhcmsgdGhlIGJyYXNzIGhhbmRsZSBuZWF0bHkgYWJvdmUgdGhlIHRhcmdldCB3b3JkIHNvIHplcm8gY2hhcmFjdGVycyBhcmUgb2JzY3VyZWQgd2hlbiBvcGVuXG4gICAgdGhpcy5yYWlsVG9wWSA9IE1hdGgubWF4KDQsIE1hdGgucm91bmQodGFyZ2V0UmVjdC50b3AgLSBzdGFnZVJlY3QudG9wIC0gMjgpKTtcblxuICAgIHRoaXMuYXNzZW1ibHlFbC5zdHlsZS53aWR0aCA9IGAke3RoaXMuc2h1dHRlcldpZHRofXB4YDtcbiAgICB0aGlzLmFzc2VtYmx5RWwuc3R5bGUubGVmdCA9IGAke3RoaXMudGFyZ2V0TGVmdH1weGA7XG4gICAgdGhpcy5hc3NlbWJseUVsLnN0eWxlLnRvcCA9IGAke3RoaXMucmFpbFRvcFl9cHhgO1xuICAgIHRoaXMucGxhdGVFbC5zdHlsZS50cmFuc2l0aW9uID0gYW5pbWF0ZVxuICAgICAgPyAnaGVpZ2h0IDAuMjJzIGN1YmljLWJlemllcigwLjIyLCAxLCAwLjM2LCAxKSwgb3BhY2l0eSAwLjE4cyBlYXNlJ1xuICAgICAgOiAnbm9uZSc7XG5cbiAgICB0aGlzLnNldFByb2dyZXNzVmlzdWFsKHRoaXMubG9ja2VkID8gMSA6IDApO1xuICB9XG5cbiAgc2V0TG9ja2VkKGxvY2tlZDogYm9vbGVhbiwgbm90aWZ5ID0gdHJ1ZSk6IHZvaWQge1xuICAgIGNvbnN0IGNoYW5nZWQgPSB0aGlzLmxvY2tlZCAhPT0gbG9ja2VkO1xuICAgIHRoaXMubG9ja2VkID0gbG9ja2VkO1xuICAgIHRoaXMucHJvZ3Jlc3MgPSBsb2NrZWQgPyAxIDogMDtcbiAgICB0aGlzLnBsYXRlRWwuc3R5bGUudHJhbnNpdGlvbiA9ICdoZWlnaHQgMC4yMnMgY3ViaWMtYmV6aWVyKDAuMjIsIDEsIDAuMzYsIDEpLCBvcGFjaXR5IDAuMThzIGVhc2UnO1xuICAgIHRoaXMuc2V0UHJvZ3Jlc3NWaXN1YWwodGhpcy5wcm9ncmVzcyk7XG4gICAgdGhpcy5hc3NlbWJseUVsLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIGxvY2tlZCk7XG4gICAgdGhpcy5hc3NlbWJseUVsLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW5vdycsIGxvY2tlZCA/ICcxMDAnIDogJzAnKTtcbiAgICB0aGlzLmNhcHRpb25FbC50ZXh0Q29udGVudCA9IGxvY2tlZCA/ICdcdTI1QjIgTE9DS0VEJyA6ICdcdTI1QkMgU0xJREUgU0hVVFRFUic7XG5cbiAgICBpZiAodGhpcy50YXJnZXRFbCkge1xuICAgICAgdGhpcy50YXJnZXRFbC5jbGFzc0xpc3QudG9nZ2xlKCdjb3ZlcmVkJywgbG9ja2VkKTtcbiAgICB9XG4gICAgaWYgKG5vdGlmeSAmJiBjaGFuZ2VkKSB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkxvY2tDaGFuZ2UobG9ja2VkKTtcbiAgICB9XG4gIH1cblxuICBpc0xvY2tlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5sb2NrZWQ7XG4gIH1cblxuICBwcml2YXRlIHNldFByb2dyZXNzVmlzdWFsKHA6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHJvZ3Jlc3MgPSBwO1xuICAgIC8vIFNsaWRlIHBsYXRlIGNsZWFubHkgZG93biBvdmVyIHRoZSBleGFjdCB0YXJnZXQgYm91bmRpbmcgYm94OyBrZWVwIGhhbmRsZSBjbGVhbmx5IGJlbG93L2Fib3ZlXG4gICAgY29uc3QgcGxhdGVIID0gTWF0aC5yb3VuZCh0aGlzLmZ1bGxQbGF0ZUhlaWdodCAqIHApO1xuICAgIHRoaXMucGxhdGVFbC5zdHlsZS5oZWlnaHQgPSBgJHtwbGF0ZUh9cHhgO1xuICAgIHRoaXMucGxhdGVFbC5zdHlsZS5vcGFjaXR5ID0gcCA+IDAuMDQgPyAnMScgOiAnMCc7XG4gICAgdGhpcy5wbGF0ZUVsLnN0eWxlLmJvcmRlcldpZHRoID0gcCA+IDAuMDQgPyAnMnB4JyA6ICcwcHgnO1xuXG4gICAgLy8gV2hlbiBsb2NrZWQsIG9mZnNldCB0b3BZIGRvd24gYnkgMjJweCBzbyB0aGUgZGFyayBwbGF0ZSBzaXRzIGRpcmVjdGx5IG9uIHRoZSB0YXJnZXQgcGhyYXNlXG4gICAgLy8gYW5kIHRoZSBicmFzcyBoYW5kbGUgYmFyIHNpdHMgY2xlYW5seSByaWdodCBiZW5lYXRoIGl0IHdpdGhvdXQgY292ZXJpbmcgYW55IG5laWdoYm9yIHdvcmRzIVxuICAgIGNvbnN0IG9mZnNldFkgPSBNYXRoLnJvdW5kKDIyICogcCk7XG4gICAgdGhpcy5hc3NlbWJseUVsLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGUzZCgwLCAke29mZnNldFl9cHgsIDApYDtcblxuICAgIGNvbnN0IHBsYXRlTGFiZWwgPSB0aGlzLnBsYXRlRWwucXVlcnlTZWxlY3RvcignLnNodXR0ZXItcGxhdGUtbGFiZWwnKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgaWYgKHBsYXRlTGFiZWwpIHtcbiAgICAgIHBsYXRlTGFiZWwuc3R5bGUub3BhY2l0eSA9IHAgPiAwLjY1ID8gJzAuOTQnIDogJzAnO1xuICAgIH1cbiAgICBpZiAodGhpcy50YXJnZXRFbCkge1xuICAgICAgdGhpcy50YXJnZXRFbC5jbGFzc0xpc3QudG9nZ2xlKCdjb3ZlcmVkJywgcCA+IDAuNTUpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdwcm9ub3VuX3NodXR0ZXJfbGFiX3NhdmVfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRUaWVyczogWzBdLFxuICBlYXJuZWRCYWRnZXM6IFtdLFxuICBoaWdoU2NvcmU6IDAsXG4gIHRvdGFsQ2xlYXJlZDogMCxcbiAgdG90YWxTaHV0dGVyQ2hlY2tzOiAwLFxufTtcblxuZnVuY3Rpb24gc2FuaXRpemVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgdW5sb2NrZWRUaWVyczogWy4uLkRFRkFVTFRfU0FWRS51bmxvY2tlZFRpZXJzXSxcbiAgICAgIGVhcm5lZEJhZGdlczogW10sXG4gICAgfTtcbiAgfVxuICBjb25zdCBvYmogPSByYXcgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IHVubG9ja2VkUmF3ID0gQXJyYXkuaXNBcnJheShvYmoudW5sb2NrZWRUaWVycykgPyBvYmoudW5sb2NrZWRUaWVycyA6IFswXTtcbiAgY29uc3QgdW5sb2NrZWRTZXQgPSBuZXcgU2V0PG51bWJlcj4oWzBdKTtcbiAgZm9yIChjb25zdCB0IG9mIHVubG9ja2VkUmF3KSB7XG4gICAgaWYgKHR5cGVvZiB0ID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNJbnRlZ2VyKHQpICYmIHQgPj0gMCAmJiB0IDw9IDIpIHtcbiAgICAgIHVubG9ja2VkU2V0LmFkZCh0KTtcbiAgICB9XG4gIH1cbiAgY29uc3QgYmFkZ2VzUmF3ID0gQXJyYXkuaXNBcnJheShvYmouZWFybmVkQmFkZ2VzKSA/IG9iai5lYXJuZWRCYWRnZXMgOiBbXTtcbiAgY29uc3QgYmFkZ2VzID0gYmFkZ2VzUmF3LmZpbHRlcigoYik6IGIgaXMgc3RyaW5nID0+IHR5cGVvZiBiID09PSAnc3RyaW5nJyk7XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHVubG9ja2VkVGllcnM6IEFycmF5LmZyb20odW5sb2NrZWRTZXQpLnNvcnQoKGEsIGIpID0+IGEgLSBiKSxcbiAgICBlYXJuZWRCYWRnZXM6IEFycmF5LmZyb20obmV3IFNldChiYWRnZXMpKSxcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShvYmouaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihvYmouaGlnaFNjb3JlKSkgOiAwLFxuICAgIHRvdGFsQ2xlYXJlZDogTnVtYmVyLmlzRmluaXRlKG9iai50b3RhbENsZWFyZWQpID8gTWF0aC5tYXgoMCwgTnVtYmVyKG9iai50b3RhbENsZWFyZWQpKSA6IDAsXG4gICAgdG90YWxTaHV0dGVyQ2hlY2tzOiBOdW1iZXIuaXNGaW5pdGUob2JqLnRvdGFsU2h1dHRlckNoZWNrcylcbiAgICAgID8gTWF0aC5tYXgoMCwgTnVtYmVyKG9iai50b3RhbFNodXR0ZXJDaGVja3MpKVxuICAgICAgOiAwLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZExhYlNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgcmV0dXJuIHNhbml0aXplU2F2ZShyYXcpO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gc2FuaXRpemVTYXZlKG51bGwpO1xuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwZXJzaXN0TGFiU2F2ZShkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgc2FuaXRpemVTYXZlKGRhdGEpKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIHN0b3JhZ2UgZmFpbHVyZXNcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZExhYkF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICB0cnkge1xuICAgIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHNhbml0aXplU2F2ZShnZXRTbmFwc2hvdCgpKSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiAoKSA9PiB7fTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEJBREdFX0RFRlMsIEVESVRPUklBTF9USUVSUyB9IGZyb20gJy4vZGF0YS9jb250cmFjdHMnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERlc2tDYW52YXMgfSBmcm9tICcuL2Rlc2tDYW52YXMnO1xuaW1wb3J0IHsgUHJpdmFjeVNodXR0ZXIgfSBmcm9tICcuL3NodXR0ZXInO1xuaW1wb3J0IHsgYmluZExhYkF1dG9TYXZlLCBERUZBVUxUX1NBVkUsIGxvYWRMYWJTYXZlLCBwZXJzaXN0TGFiU2F2ZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBDaG9pY2VPcHRpb24sIEVkaXRvcmlhbENvbnRyYWN0LCBFZGl0b3JpYWxUaWVyLCBTYXZlRGF0YSwgU2NyZWVuU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuY2xhc3MgUHJvbm91blNodXR0ZXJMYWJHYW1lIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICBwcml2YXRlIGRlc2tDYW52YXM6IERlc2tDYW52YXM7XG4gIHByaXZhdGUgc2h1dHRlcjogUHJpdmFjeVNodXR0ZXI7XG5cbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHtcbiAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgdW5sb2NrZWRUaWVyczogWy4uLkRFRkFVTFRfU0FWRS51bmxvY2tlZFRpZXJzXSxcbiAgICBlYXJuZWRCYWRnZXM6IFtdLFxuICB9O1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2VsZWN0ZWRUaWVySW5kZXggPSAwO1xuICBwcml2YXRlIGNvbnRyYWN0SW5kZXggPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrSW5UaWVyID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0c0luVGllciA9IDA7XG4gIHByaXZhdGUgY29ycmVjdEluVGllciA9IDA7XG4gIHByaXZhdGUgc29sdmVkQ3VycmVudCA9IGZhbHNlO1xuICBwcml2YXRlIHVzZWRTaHV0dGVyT25DdXJyZW50ID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYWR2YW5jZVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuZXdseUVhcm5lZEJhZGdlczogc3RyaW5nW10gPSBbXTtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIGh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGllckxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aWVyLWxhYmVsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ29udHJhY3RDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29udHJhY3QtY291bnQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTZWFscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2VhbHMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJhZGdlQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhZGdlLWNvdW50JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUljb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1pY29uJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZVRpZXJDYXJkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS10aWVyLWNhcmRzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVDb250cm9sc0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtaGludCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29udHJhY3RBcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnRyYWN0LWFyZWEnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb250cmFjdENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJhY3QtY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyYWN0SWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cmFjdC1pZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyYWN0VGFnRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJhY3QtdGFnJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29udHJhY3RQcm9tcHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cmFjdC1wcm9tcHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzZW50ZW5jZVN0YWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbnRlbmNlLXN0YWdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2VudGVuY2VMaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbnRlbmNlLWxpbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzaHV0dGVyQXNzZW1ibHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2h1dHRlci1hc3NlbWJseScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNodXR0ZXJIYW5kbGVDYXB0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NodXR0ZXItaGFuZGxlLWNhcHRpb24nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzaHV0dGVyU3RhdHVzUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaHV0dGVyLXN0YXR1cy1waWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2h1dHRlclN0YXR1c1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2h1dHRlci1zdGF0dXMtdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGF1ZGlvQ2hlY2tCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXVkaW8tY2hlY2stYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXVkaW9DaGVja0xhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ZGlvLWNoZWNrLWxhYmVsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXVkaW9DaGVja1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXVkaW8tY2hlY2stdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blRvZ2dsZVNodXR0ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRvZ2dsZS1zaHV0dGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY2hvaWNlVHJheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaG9pY2UtdHJheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFwcHJvdmVkU3RhbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwcm92ZWQtc3RhbXAnKSBhcyBIVE1MSW1hZ2VFbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtbWFyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnkta2lja2VyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5QmFkZ2VTaG93Y2FzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWJhZGdlLXNob3djYXNlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUJhZGdlSW1nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYmFkZ2UtaW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5QmFkZ2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYmFkZ2UtbmFtZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlCYWRnZURlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1iYWRnZS1kZXNjJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5QWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1hY2N1cmFjeScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5RXh0cmFCYWRnZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1leHRyYS1iYWRnZXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdW1tYXJ5UHJpbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VtbWFyeS1wcmltYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VtbWFyeVJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VtbWFyeS1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdW1tYXJ5TWVudSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VtbWFyeS1tZW51JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBkcmF3ZXJNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmF3ZXItbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmF3ZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmF3ZXItdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmF3ZXJDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYXdlci1jb250ZW50JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgLy8gR2FtZXBhZCBlZGdlLXRyaWdnZXIgc3RhdGVcbiAgcHJpdmF0ZSBwcmV2R3BCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgcHJpdmF0ZSBsYXN0UmFmVGltZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2stY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5kZXNrQ2FudmFzID0gbmV3IERlc2tDYW52YXMoY2FudmFzKTtcbiAgICB0aGlzLnNodXR0ZXIgPSBuZXcgUHJpdmFjeVNodXR0ZXIoXG4gICAgICB0aGlzLnNlbnRlbmNlU3RhZ2UsXG4gICAgICB0aGlzLnNodXR0ZXJBc3NlbWJseSxcbiAgICAgIHRoaXMuc2h1dHRlckhhbmRsZUNhcHRpb24sXG4gICAgICB7XG4gICAgICAgIG9uU2xpZGVTdGFydDogKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NodXR0ZXJfc2xpZGUnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgICAgfSxcbiAgICAgICAgb25Mb2NrQ2hhbmdlOiAobG9ja2VkKSA9PiB0aGlzLmhhbmRsZVNodXR0ZXJMb2NrQ2hhbmdlKGxvY2tlZCksXG4gICAgICB9LFxuICAgICk7XG5cbiAgICB0aGlzLmJpbmRVSSgpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlQ29weSgpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmluaXRBc3luYygpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXRBc3luYygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICB0aGlzLmF1ZGlvLnByZWxvYWQoKSxcbiAgICAgIGxvYWRMYWJTYXZlKCkudGhlbigocykgPT4ge1xuICAgICAgICB0aGlzLnNhdmUgPSBzO1xuICAgICAgfSksXG4gICAgICBkb2N1bWVudC5mb250cz8ucmVhZHk/LmNhdGNoKCgpID0+IHVuZGVmaW5lZCkgPz8gUHJvbWlzZS5yZXNvbHZlKCksXG4gICAgXSk7XG5cbiAgICBiaW5kTGFiQXV0b1NhdmUoKCkgPT4gdGhpcy5zYXZlKTtcbiAgICB0aGlzLnJlbmRlclRpdGxlVGllcnMoKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURldmljZUNvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgY29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICBpZiAoY29hcnNlKSB7XG4gICAgICB0aGlzLnRpdGxlQ29udHJvbHNIaW50LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0RyYWcgb3IgdGFwIHRoZSBicmFzcyBzaHV0dGVyIFx1MjAyMiBUYXAgeW91ciBlZGl0b3JpYWwgZGVjaXNpb24gXHUyMDIyIEF1ZGlvIHVubG9ja3Mgb24gc3RhcnQnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0VGllcih0aGlzLnNlbGVjdGVkVGllckluZGV4KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVG9nZ2xlU2h1dHRlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2h1dHRlcl9zbGlkZScsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICB0aGlzLnNodXR0ZXIuc2V0TG9ja2VkKCF0aGlzLnNodXR0ZXIuaXNMb2NrZWQoKSwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRpZXItbWVudScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMub3BlbkRyYXdlcigndGllcnMnKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmFkZ2VzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5vcGVuRHJhd2VyKCdiYWRnZXMnKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZHJhd2VyLWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5kcmF3ZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VtbWFyeVByaW1hcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5zdGFydFRpZXIodGhpcy5zZWxlY3RlZFRpZXJJbmRleCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBuZXh0VGllciA9IE1hdGgubWluKEVESVRPUklBTF9USUVSUy5sZW5ndGggLSAxLCB0aGlzLnNlbGVjdGVkVGllckluZGV4ICsgMSk7XG4gICAgICAgIHRoaXMuc3RhcnRUaWVyKG5leHRUaWVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VtbWFyeVJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRUaWVyKHRoaXMuc2VsZWN0ZWRUaWVySW5kZXgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdW1tYXJ5TWVudS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1RpdGxlKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy5kZXNrQ2FudmFzLnJlc2l6ZSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5zaHV0dGVyLm1lYXN1cmVBbmRQbGFjZShmYWxzZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlOiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhd2VyTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgICAgdGhpcy5kcmF3ZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgICAgIHRoaXMuc3RhcnRUaWVyKHRoaXMuc2VsZWN0ZWRUaWVySW5kZXgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuYnRuU3VtbWFyeVByaW1hcnkuY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJyAnIHx8IGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdzJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzaHV0dGVyX3NsaWRlJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICAgICAgICB0aGlzLnNodXR0ZXIuc2V0TG9ja2VkKCF0aGlzLnNodXR0ZXIuaXNMb2NrZWQoKSwgdHJ1ZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5zaHV0dGVyLnNldExvY2tlZCh0cnVlLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2h1dHRlci5zZXRMb2NrZWQoZmFsc2UsIHRydWUpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMScgfHwgZS5rZXkgPT09ICcyJyB8fCBlLmtleSA9PT0gJzMnKSB7XG4gICAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGUua2V5KSAtIDE7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKGlkeCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZVRpZXJzKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVUaWVyQ2FyZHMuaW5uZXJIVE1MID0gJyc7XG4gICAgRURJVE9SSUFMX1RJRVJTLmZvckVhY2goKHRpZXIsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNhdmUudW5sb2NrZWRUaWVycy5pbmNsdWRlcyhpZHgpO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGB0aWVyLWNoaXAke3VubG9ja2VkID8gJycgOiAnIGxvY2tlZCd9JHtpZHggPT09IHRoaXMuc2VsZWN0ZWRUaWVySW5kZXggPyAnIHNlbGVjdGVkJyA6ICcnfWA7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdW5sb2NrZWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIGNsYXNzPVwidGllci1jaGlwLWltZ1wiIHNyYz1cIiR7dGllci5iYWRnZUltYWdlfVwiIGFsdD1cIiR7dGllci5iYWRnZU5hbWV9XCIgLz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpZXItY2hpcC1tZXRhXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpZXItY2hpcC1udW1cIj4ke3VubG9ja2VkID8gYFRJRVIgJHtpZHggKyAxfWAgOiAnTE9DS0VEJ308L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGllci1jaGlwLW5hbWVcIj4ke3RpZXIubmFtZX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXVubG9ja2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGllckluZGV4ID0gaWR4O1xuICAgICAgICB0aGlzLnJlbmRlclRpdGxlVGllcnMoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy50aXRsZVRpZXJDYXJkcy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFkdmFuY2VUaW1lcigpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbnRyYWN0QXJlYS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRyYXdlck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZW5kZXJUaXRsZVRpZXJzKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHN0YXJ0VGllcih0aWVySW5kZXggPSAwKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFkdmFuY2VUaW1lcigpO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihFRElUT1JJQUxfVElFUlMubGVuZ3RoIC0gMSwgdGllckluZGV4KSk7XG4gICAgdGhpcy5zZWxlY3RlZFRpZXJJbmRleCA9IGNsYW1wZWQ7XG4gICAgdGhpcy5jb250cmFjdEluZGV4ID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrSW5UaWVyID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzSW5UaWVyID0gMDtcbiAgICB0aGlzLmNvcnJlY3RJblRpZXIgPSAwO1xuICAgIHRoaXMubmV3bHlFYXJuZWRCYWRnZXMgPSBbXTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kcmF3ZXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbnRyYWN0QXJlYS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMubG9hZEN1cnJlbnRDb250cmFjdChmYWxzZSk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50VGllcigpOiBFZGl0b3JpYWxUaWVyIHtcbiAgICByZXR1cm4gRURJVE9SSUFMX1RJRVJTW3RoaXMuc2VsZWN0ZWRUaWVySW5kZXhdID8/IEVESVRPUklBTF9USUVSU1swXTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudENvbnRyYWN0KCk6IEVkaXRvcmlhbENvbnRyYWN0IHtcbiAgICBjb25zdCB0aWVyID0gdGhpcy5nZXRDdXJyZW50VGllcigpO1xuICAgIHJldHVybiB0aWVyLmNvbnRyYWN0c1t0aGlzLmNvbnRyYWN0SW5kZXhdID8/IHRpZXIuY29udHJhY3RzWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ3VycmVudENvbnRyYWN0KGFuaW1hdGVQYXBlcjogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJBZHZhbmNlVGltZXIoKTtcbiAgICB0aGlzLnNvbHZlZEN1cnJlbnQgPSBmYWxzZTtcbiAgICB0aGlzLnVzZWRTaHV0dGVyT25DdXJyZW50ID0gZmFsc2U7XG5cbiAgICBjb25zdCBjb250cmFjdCA9IHRoaXMuZ2V0Q3VycmVudENvbnRyYWN0KCk7XG4gICAgdGhpcy5jb250cmFjdElkRWwudGV4dENvbnRlbnQgPSBjb250cmFjdC5jb2RlO1xuICAgIHRoaXMuY29udHJhY3RUYWdFbC50ZXh0Q29udGVudCA9IGNvbnRyYWN0LnRhZztcbiAgICB0aGlzLmNvbnRyYWN0UHJvbXB0RWwudGV4dENvbnRlbnQgPSBjb250cmFjdC5wcm9tcHQ7XG5cbiAgICB0aGlzLmFwcHJvdmVkU3RhbXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5hcHByb3ZlZFN0YW1wLmNsYXNzTGlzdC5yZW1vdmUoJ3N0YW1wLXNsYW0nKTtcblxuICAgIHRoaXMuZmVlZGJhY2tCYXIudGV4dENvbnRlbnQgPSAnJztcbiAgICB0aGlzLmZlZWRiYWNrQmFyLmNsYXNzTmFtZSA9ICdmZWVkYmFjay1iYXInO1xuXG4gICAgdGhpcy5yZW5kZXJTZW50ZW5jZShjb250cmFjdCk7XG4gICAgdGhpcy5yZW5kZXJDaG9pY2VzKGNvbnRyYWN0KTtcbiAgICB0aGlzLnVwZGF0ZUF1ZGlvQ2hlY2tCYXIoZmFsc2UpO1xuXG4gICAgaWYgKGFuaW1hdGVQYXBlcikge1xuICAgICAgdGhpcy5jb250cmFjdENhcmQuY2xhc3NMaXN0LmFkZCgnc2xpZGUtaW4tcHJlcCcpO1xuICAgICAgdm9pZCB0aGlzLmNvbnRyYWN0Q2FyZC5vZmZzZXRXaWR0aDtcbiAgICAgIHRoaXMuY29udHJhY3RDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3NsaWRlLWluLXByZXAnKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGFwZXJfc2xpZGUnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICB9XG5cbiAgICAvLyBNZWFzdXJlIHNodXR0ZXIgYWxpZ25tZW50IGFmdGVyIGxheW91dCBzZXR0bGVzXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuc2VudGVuY2VMaW5lLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXNodXR0ZXItdGFyZ2V0XScpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIHRoaXMuc2h1dHRlci5hdHRhY2hUYXJnZXQodGFyZ2V0KTtcbiAgICAgIHRoaXMuc2h1dHRlci5zZXRMb2NrZWQoZmFsc2UsIGZhbHNlKTtcbiAgICAgIHRoaXMudXBkYXRlU2h1dHRlclZpc3VhbFN0YXRlKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2VudGVuY2UoY29udHJhY3Q6IEVkaXRvcmlhbENvbnRyYWN0KTogdm9pZCB7XG4gICAgdGhpcy5zZW50ZW5jZUxpbmUuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBpZiAoY29udHJhY3QuYmVmb3JlU2h1dHRlcikge1xuICAgICAgdGhpcy5zZW50ZW5jZUxpbmUuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoY29udHJhY3QuYmVmb3JlU2h1dHRlcikpO1xuICAgIH1cblxuICAgIGlmIChjb250cmFjdC5zaHV0dGVyQ292ZXJzU2xvdCkge1xuICAgICAgLy8gVGllciAzIFJlbW92YWwgVGVzdDogc2h1dHRlciBjb3ZlcnMgdGhlIC1zZWxmIHByb25vdW4gc2xvdCBpdHNlbGZcbiAgICAgIGNvbnN0IHNsb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBzbG90LmNsYXNzTmFtZSA9ICdwcm9ub3VuLXNsb3QgcmVmbGV4aXZlLXRhcmdldCBzaHV0dGVyLXRhcmdldCc7XG4gICAgICBzbG90LnNldEF0dHJpYnV0ZSgnZGF0YS1zaHV0dGVyLXRhcmdldCcsICd0cnVlJyk7XG4gICAgICBzbG90LnNldEF0dHJpYnV0ZSgnZGF0YS1wcm9ub3VuLXNsb3QnLCAndHJ1ZScpO1xuICAgICAgc2xvdC50ZXh0Q29udGVudCA9IGNvbnRyYWN0LnNsb3REaXNwbGF5O1xuICAgICAgdGhpcy5zZW50ZW5jZUxpbmUuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHRhcmdldFNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB0YXJnZXRTcGFuLmNsYXNzTmFtZSA9ICdzaHV0dGVyLXRhcmdldCc7XG4gICAgICB0YXJnZXRTcGFuLnNldEF0dHJpYnV0ZSgnZGF0YS1zaHV0dGVyLXRhcmdldCcsICd0cnVlJyk7XG4gICAgICB0YXJnZXRTcGFuLnRleHRDb250ZW50ID0gY29udHJhY3Quc2h1dHRlclBocmFzZTtcbiAgICAgIHRoaXMuc2VudGVuY2VMaW5lLmFwcGVuZENoaWxkKHRhcmdldFNwYW4pO1xuXG4gICAgICBpZiAoY29udHJhY3QuYmV0d2VlblRleHQpIHtcbiAgICAgICAgdGhpcy5zZW50ZW5jZUxpbmUuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoY29udHJhY3QuYmV0d2VlblRleHQpKTtcbiAgICAgIH1cblxuICAgICAgY29uc3Qgc2xvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHNsb3QuY2xhc3NOYW1lID0gYHByb25vdW4tc2xvdCR7Y29udHJhY3Qua2luZCA9PT0gJ3JlZmxleGl2ZS1jaGVjaycgPyAnIHJlZmxleGl2ZS10YXJnZXQnIDogJyd9YDtcbiAgICAgIHNsb3Quc2V0QXR0cmlidXRlKCdkYXRhLXByb25vdW4tc2xvdCcsICd0cnVlJyk7XG5cbiAgICAgIGlmIChjb250cmFjdC5pbmxpbmVPcHRpb25zKSB7XG4gICAgICAgIGNvbnN0IFtvcHRBLCBvcHRCXSA9IGNvbnRyYWN0LmlubGluZU9wdGlvbnM7XG4gICAgICAgIHNsb3QuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiaW5saW5lLW9wdFwiIGRhdGEtb3B0PVwiJHtvcHRBfVwiPiR7b3B0QX08L3NwYW4+PHNwYW4gY2xhc3M9XCJpbmxpbmUtc2xhc2hcIj4vPC9zcGFuPjxzcGFuIGNsYXNzPVwiaW5saW5lLW9wdFwiIGRhdGEtb3B0PVwiJHtvcHRCfVwiPiR7b3B0Qn08L3NwYW4+YDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNsb3QuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiaW5saW5lLW9wdFwiIGRhdGEtb3B0PVwiJHtjb250cmFjdC5zbG90RGlzcGxheX1cIj4ke2NvbnRyYWN0LnNsb3REaXNwbGF5fTwvc3Bhbj5gO1xuICAgICAgfVxuICAgICAgdGhpcy5zZW50ZW5jZUxpbmUuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfVxuXG4gICAgaWYgKGNvbnRyYWN0LmFmdGVyU2xvdCkge1xuICAgICAgdGhpcy5zZW50ZW5jZUxpbmUuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoY29udHJhY3QuYWZ0ZXJTbG90KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDaG9pY2VzKGNvbnRyYWN0OiBFZGl0b3JpYWxDb250cmFjdCk6IHZvaWQge1xuICAgIHRoaXMuY2hvaWNlVHJheS5pbm5lckhUTUwgPSAnJztcbiAgICBjb250cmFjdC5vcHRpb25zLmZvckVhY2goKG9wdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgYnRuLmRhdGFzZXQub3B0aW9uSW5kZXggPSBTdHJpbmcoaWR4KTtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWtleVwiPiR7aWR4ICsgMX08L3NwYW4+XG4gICAgICAgIDxzcGFuPlxuICAgICAgICAgICR7b3B0LmxhYmVsfVxuICAgICAgICAgICR7b3B0LnN1YmxhYmVsID8gYDxzcGFuIGNsYXNzPVwiY2hvaWNlLXN1YlwiPiR7b3B0LnN1YmxhYmVsfTwvc3Bhbj5gIDogJyd9XG4gICAgICAgIDwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RPcHRpb24oaWR4KTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jaG9pY2VUcmF5LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNodXR0ZXJMb2NrQ2hhbmdlKGxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChsb2NrZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2h1dHRlcl9sb2NrJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICBpZiAoIXRoaXMudXNlZFNodXR0ZXJPbkN1cnJlbnQpIHtcbiAgICAgICAgdGhpcy51c2VkU2h1dHRlck9uQ3VycmVudCA9IHRydWU7XG4gICAgICAgIHRoaXMuc2F2ZS50b3RhbFNodXR0ZXJDaGVja3MgKz0gMTtcbiAgICAgICAgaWYgKHRoaXMuc2F2ZS50b3RhbFNodXR0ZXJDaGVja3MgPj0gNSkge1xuICAgICAgICAgIHRoaXMuYXdhcmRCYWRnZSgnc2h1dHRlcl9wcm8nKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NodXR0ZXJfc2xpZGUnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVNodXR0ZXJWaXN1YWxTdGF0ZShsb2NrZWQpO1xuICAgIHRoaXMudXBkYXRlQXVkaW9DaGVja0Jhcihsb2NrZWQpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNodXR0ZXJWaXN1YWxTdGF0ZShsb2NrZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNodXR0ZXJTdGF0dXNQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIGxvY2tlZCk7XG4gICAgdGhpcy5zaHV0dGVyU3RhdHVzVGV4dC50ZXh0Q29udGVudCA9IGxvY2tlZCA/ICdTSFVUVEVSIExPQ0tFRCcgOiAnU0hVVFRFUiBPUEVOJztcbiAgICB0aGlzLmJ0blRvZ2dsZVNodXR0ZXIudGV4dENvbnRlbnQgPSBsb2NrZWQgPyAnT3BlbiBTaHV0dGVyJyA6ICdMb2NrIFNodXR0ZXInO1xuXG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuc2VudGVuY2VMaW5lLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXByb25vdW4tc2xvdF0nKTtcbiAgICBpZiAoc2xvdCkge1xuICAgICAgc2xvdC5jbGFzc0xpc3QudG9nZ2xlKCdpc29sYXRlZCcsIGxvY2tlZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVBdWRpb0NoZWNrQmFyKGxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRyYWN0ID0gdGhpcy5nZXRDdXJyZW50Q29udHJhY3QoKTtcbiAgICB0aGlzLmF1ZGlvQ2hlY2tCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgbG9ja2VkKTtcbiAgICBpZiAobG9ja2VkKSB7XG4gICAgICB0aGlzLmF1ZGlvQ2hlY2tMYWJlbC50ZXh0Q29udGVudCA9ICdJU09MQVRFRCBBVURJTy1DSEVDSyBBQ1RJVkUnO1xuICAgICAgdGhpcy5hdWRpb0NoZWNrVGV4dC50ZXh0Q29udGVudCA9IGNvbnRyYWN0LmF1ZGlvQ2hlY2tJc29sYXRlZDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpb0NoZWNrTGFiZWwudGV4dENvbnRlbnQgPSAnQVVESU8tQ0hFQ0sgU1RBTkRCWSc7XG4gICAgICB0aGlzLmF1ZGlvQ2hlY2tUZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ1NsaWRlIHRoZSBicmFzcyBzaHV0dGVyIG92ZXIgdGhlIGhpZ2hsaWdodGVkIHBocmFzZSB0byBoZWFyIHRoZSBpc29sYXRlZCBwcm9ub3VuLic7XG4gICAgfVxuICB9XG5cbiAgc2VsZWN0T3B0aW9uKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNvbHZlZEN1cnJlbnQpIHJldHVybjtcbiAgICBjb25zdCBjb250cmFjdCA9IHRoaXMuZ2V0Q3VycmVudENvbnRyYWN0KCk7XG4gICAgY29uc3Qgb3B0OiBDaG9pY2VPcHRpb24gfCB1bmRlZmluZWQgPSBjb250cmFjdC5vcHRpb25zW29wdGlvbkluZGV4XTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYnRuID0gdGhpcy5jaG9pY2VUcmF5LnF1ZXJ5U2VsZWN0b3IoXG4gICAgICBgYnV0dG9uW2RhdGEtb3B0aW9uLWluZGV4PVwiJHtvcHRpb25JbmRleH1cIl1gLFxuICAgICkgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgIGlmICghYnRuIHx8IGJ0bi5kaXNhYmxlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdHRlbXB0c0luVGllciArPSAxO1xuXG4gICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuc29sdmVkQ3VycmVudCA9IHRydWU7XG4gICAgICB0aGlzLmNvcnJlY3RJblRpZXIgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWtJblRpZXIgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWtJblRpZXIsIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3Qgc2h1dHRlckJvbnVzID0gdGhpcy51c2VkU2h1dHRlck9uQ3VycmVudCA/IDUwIDogMDtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4odGhpcy5zdHJlYWssIDYpICogMjU7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMCArIHNodXR0ZXJCb251cyArIHN0cmVha0JvbnVzO1xuICAgICAgdGhpcy5zYXZlLnRvdGFsQ2xlYXJlZCArPSAxO1xuICAgICAgdGhpcy5zYXZlLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuXG4gICAgICBidG4uY2xhc3NMaXN0LmFkZCgnY29ycmVjdCcpO1xuICAgICAgdGhpcy5kaXNhYmxlQWxsQ2hvaWNlcygpO1xuXG4gICAgICAvLyBBbmltYXRlIHdyb25nIGlubGluZSBwcm9ub3VuIHNsaWRpbmcgb3V0IGlmIHByb25vdW4tY2FzZSBvciBtaXN1c2VkIHJlZmxleGl2ZSBmaXhcbiAgICAgIHRoaXMucmVzb2x2ZVNlbnRlbmNlU2xvdChjb250cmFjdCwgb3B0KTtcblxuICAgICAgdGhpcy5mZWVkYmFja0Jhci50ZXh0Q29udGVudCA9IGNvbnRyYWN0LnN1Y2Nlc3NOb3RlO1xuICAgICAgdGhpcy5mZWVkYmFja0Jhci5jbGFzc05hbWUgPSAnZmVlZGJhY2stYmFyIHN1Y2Nlc3MnO1xuXG4gICAgICAvLyBDcmlzcCB0eXBld3JpdGVyIGRpbmcgKyBydWJiZXIgc3RhbXAgdGh1ZCArIGluayBwYXJ0aWNsZSBidXJzdFxuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0eXBld3JpdGVyX2RpbmcnLCB7IHZvbHVtZTogMC44OCB9KTtcbiAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdGFtcF90aHVkJywgeyB2b2x1bWU6IDAuODIgfSk7XG4gICAgICAgIHRoaXMuYXBwcm92ZWRTdGFtcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5hcHByb3ZlZFN0YW1wLmNsYXNzTGlzdC5hZGQoJ3N0YW1wLXNsYW0nKTtcbiAgICAgICAgdGhpcy5kZXNrQ2FudmFzLnNwYXduU3RhbXBCdXJzdCgwLjY4LCAwLjYyKTtcbiAgICAgIH0sIDE2MCk7XG5cbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuXG4gICAgICB0aGlzLmFkdmFuY2VUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0Q29udHJhY3QoKTtcbiAgICAgIH0sIDE0NTApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBJbmNvcnJlY3QgY2hvaWNlOiBmbGFzaCByZWQgYW5kIHNsaWRlIG91dCBvZiB0aGUgY29udHJhY3QgYm94IVxuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICBidG4uY2xhc3NMaXN0LmFkZCgnd3Jvbmctc2xpZGUnKTtcblxuICAgICAgLy8gQWxzbyBmbGFzaCAmIHNsaWRlIG91dCBtYXRjaGluZyBpbmxpbmUgcHJvbm91biB0b2tlbiBpZiBwcmVzZW50XG4gICAgICBjb25zdCBpbmxpbmVUb2tlbiA9IHRoaXMuc2VudGVuY2VMaW5lLnF1ZXJ5U2VsZWN0b3IoXG4gICAgICAgIGAuaW5saW5lLW9wdFtkYXRhLW9wdD1cIiR7b3B0LmlkfVwiXWAsXG4gICAgICApIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChpbmxpbmVUb2tlbikge1xuICAgICAgICBpbmxpbmVUb2tlbi5jbGFzc0xpc3QuYWRkKCdyZWplY3RlZCcpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yX2J1enonLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICAgIHRoaXMuZGVza0NhbnZhcy5zcGF3bkVycm9yU3BhcmtzKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcblxuICAgICAgdGhpcy5mZWVkYmFja0Jhci50ZXh0Q29udGVudCA9IGNvbnRyYWN0LmVycm9ySGludDtcbiAgICAgIHRoaXMuZmVlZGJhY2tCYXIuY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJhciBlcnJvcic7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcblxuICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICB0aGlzLmRpc2FibGVBbGxDaG9pY2VzKCk7XG4gICAgICAgIHRoaXMuYWR2YW5jZVRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc2hvd0dhbWVPdmVyKCk7XG4gICAgICAgIH0sIDk1MCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlU2VudGVuY2VTbG90KGNvbnRyYWN0OiBFZGl0b3JpYWxDb250cmFjdCwgY2hvc2VuOiBDaG9pY2VPcHRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5zZW50ZW5jZUxpbmUucXVlcnlTZWxlY3RvcignW2RhdGEtcHJvbm91bi1zbG90XScpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICBpZiAoIXNsb3QpIHJldHVybjtcblxuICAgIGlmIChjb250cmFjdC5raW5kID09PSAncHJvbm91bi1jYXNlJykge1xuICAgICAgY29uc3Qgd3JvbmdUb2tlbnMgPSBzbG90LnF1ZXJ5U2VsZWN0b3JBbGwoJy5pbmxpbmUtb3B0Jyk7XG4gICAgICB3cm9uZ1Rva2Vucy5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgICBpZiAoZWwuZ2V0QXR0cmlidXRlKCdkYXRhLW9wdCcpICE9PSBjaG9zZW4ucmVzb2x2ZWRUZXh0KSB7XG4gICAgICAgICAgZWwuY2xhc3NMaXN0LmFkZCgncmVqZWN0ZWQnKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHNsb3QudGV4dENvbnRlbnQgPSBjaG9zZW4ucmVzb2x2ZWRUZXh0O1xuICAgICAgICBzbG90LmNsYXNzTGlzdC5hZGQoJ3Jlc29sdmVkJyk7XG4gICAgICAgIHRoaXMuc2h1dHRlci5zZXRMb2NrZWQoZmFsc2UsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5zaHV0dGVyLm1lYXN1cmVBbmRQbGFjZShmYWxzZSk7XG4gICAgICB9LCAzNjApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBSZWZsZXhpdmUgY2hlY2s6IGlmIHdlIGZpeGVkIGEgbWlzdXNlZCByZWZsZXhpdmUsIHNsaWRlIG91dCB0aGUgb2xkIFwiLXNlbGZcIiB0b2tlbiBmaXJzdFxuICAgICAgaWYgKGNob3Nlbi5yZXNvbHZlZFRleHQgIT09IGNvbnRyYWN0LnNsb3REaXNwbGF5KSB7XG4gICAgICAgIGNvbnN0IG9sZFRva2VuID0gc2xvdC5xdWVyeVNlbGVjdG9yKCcuaW5saW5lLW9wdCcpO1xuICAgICAgICBpZiAob2xkVG9rZW4pIG9sZFRva2VuLmNsYXNzTGlzdC5hZGQoJ3JlamVjdGVkJyk7XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICBzbG90LnRleHRDb250ZW50ID0gY2hvc2VuLnJlc29sdmVkVGV4dDtcbiAgICAgICAgICBzbG90LmNsYXNzTGlzdC5yZW1vdmUoJ3JlZmxleGl2ZS10YXJnZXQnKTtcbiAgICAgICAgICBzbG90LmNsYXNzTGlzdC5hZGQoJ3Jlc29sdmVkJyk7XG4gICAgICAgICAgdGhpcy5zaHV0dGVyLnNldExvY2tlZChmYWxzZSwgZmFsc2UpO1xuICAgICAgICAgIHRoaXMuc2h1dHRlci5tZWFzdXJlQW5kUGxhY2UoZmFsc2UpO1xuICAgICAgICB9LCAzODApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2xvdC5jbGFzc0xpc3QucmVtb3ZlKCdyZWZsZXhpdmUtdGFyZ2V0Jyk7XG4gICAgICAgIHNsb3QuY2xhc3NMaXN0LmFkZCgncmVzb2x2ZWQnKTtcbiAgICAgICAgdGhpcy5zaHV0dGVyLnNldExvY2tlZChmYWxzZSwgZmFsc2UpO1xuICAgICAgICB0aGlzLnNodXR0ZXIubWVhc3VyZUFuZFBsYWNlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRpc2FibGVBbGxDaG9pY2VzKCk6IHZvaWQge1xuICAgIHRoaXMuY2hvaWNlVHJheS5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKS5mb3JFYWNoKChiKSA9PiB7XG4gICAgICAoYiBhcyBIVE1MQnV0dG9uRWxlbWVudCkuZGlzYWJsZWQgPSB0cnVlO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVG9OZXh0Q29udHJhY3QoKTogdm9pZCB7XG4gICAgY29uc3QgdGllciA9IHRoaXMuZ2V0Q3VycmVudFRpZXIoKTtcbiAgICBpZiAodGhpcy5jb250cmFjdEluZGV4ICsgMSA8IHRpZXIuY29udHJhY3RzLmxlbmd0aCkge1xuICAgICAgdGhpcy5jb250cmFjdENhcmQuY2xhc3NMaXN0LmFkZCgnc2xpZGUtb3V0Jyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BhcGVyX3NsaWRlJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB0aGlzLmFkdmFuY2VUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5jb250cmFjdEluZGV4ICs9IDE7XG4gICAgICAgIHRoaXMuY29udHJhY3RDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3NsaWRlLW91dCcpO1xuICAgICAgICB0aGlzLmxvYWRDdXJyZW50Q29udHJhY3QodHJ1ZSk7XG4gICAgICB9LCAzMDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbXBsZXRlVGllcigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVUaWVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpZXIgPSB0aGlzLmdldEN1cnJlbnRUaWVyKCk7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0aGlzLmdldEFjY3VyYWN5UGN0KCk7XG5cbiAgICB0aGlzLmF3YXJkQmFkZ2UodGllci5iYWRnZUlkKTtcbiAgICBpZiAoYWNjdXJhY3kgPT09IDEwMCkge1xuICAgICAgdGhpcy5hd2FyZEJhZGdlKCdmbGF3bGVzc19kZXNrJyk7XG4gICAgfVxuXG4gICAgY29uc3QgbmV4dFRpZXJJZHggPSB0aGlzLnNlbGVjdGVkVGllckluZGV4ICsgMTtcbiAgICBsZXQgdW5sb2NrZWROZXh0TGFiZWwgPSAnQWxsIGVkaXRvcmlhbCB0aWVycyBtYXN0ZXJlZCEnO1xuICAgIGlmIChuZXh0VGllcklkeCA8IEVESVRPUklBTF9USUVSUy5sZW5ndGgpIHtcbiAgICAgIGlmICghdGhpcy5zYXZlLnVubG9ja2VkVGllcnMuaW5jbHVkZXMobmV4dFRpZXJJZHgpKSB7XG4gICAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZFRpZXJzLnB1c2gobmV4dFRpZXJJZHgpO1xuICAgICAgICB0aGlzLnNhdmUudW5sb2NrZWRUaWVycy5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgICB9XG4gICAgICB1bmxvY2tlZE5leHRMYWJlbCA9IGBVbmxvY2tlZCBUaWVyICR7bmV4dFRpZXJJZHggKyAxfTogJHtFRElUT1JJQUxfVElFUlNbbmV4dFRpZXJJZHhdLm5hbWV9YDtcbiAgICB9XG5cbiAgICB0aGlzLnNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdm9pZCBwZXJzaXN0TGFiU2F2ZSh0aGlzLnNhdmUpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgdGhpcy5jb250cmFjdEFyZWEuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLnN1bW1hcnlLaWNrZXIudGV4dENvbnRlbnQgPSBgVElFUiAke3RoaXMuc2VsZWN0ZWRUaWVySW5kZXggKyAxfSBDTEVBUkVEYDtcbiAgICB0aGlzLnN1bW1hcnlUaXRsZS50ZXh0Q29udGVudCA9IGAke3RpZXIubmFtZX0gQXBwcm92ZWQhYDtcbiAgICB0aGlzLnN1bW1hcnlCYWRnZVNob3djYXNlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeUJhZGdlSW1nLnNyYyA9IHRpZXIuYmFkZ2VJbWFnZTtcbiAgICB0aGlzLnN1bW1hcnlCYWRnZU5hbWUudGV4dENvbnRlbnQgPSBgJHt0aWVyLmJhZGdlTmFtZX0gQmFkZ2UgRWFybmVkYDtcbiAgICB0aGlzLnN1bW1hcnlCYWRnZURlc2MudGV4dENvbnRlbnQgPSB1bmxvY2tlZE5leHRMYWJlbDtcbiAgICB0aGlzLnN1bW1hcnlTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnN1bW1hcnlBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSVgO1xuICAgIHRoaXMuc3VtbWFyeVN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmJlc3RTdHJlYWtJblRpZXIpO1xuXG4gICAgdGhpcy5zdW1tYXJ5RXh0cmFCYWRnZXMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBiYWRnZUlkIG9mIHRoaXMubmV3bHlFYXJuZWRCYWRnZXMpIHtcbiAgICAgIGNvbnN0IGRlZiA9IEJBREdFX0RFRlMuZmluZCgoYikgPT4gYi5pZCA9PT0gYmFkZ2VJZCk7XG4gICAgICBpZiAoZGVmICYmIGRlZi5pZCAhPT0gdGllci5iYWRnZUlkKSB7XG4gICAgICAgIGNvbnN0IHBpbGwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHBpbGwuY2xhc3NOYW1lID0gJ2V4dHJhLWJhZGdlLXBpbGwnO1xuICAgICAgICBwaWxsLnRleHRDb250ZW50ID0gYFx1MjYwNSBCb251cyBCYWRnZTogJHtkZWYubmFtZX1gO1xuICAgICAgICB0aGlzLnN1bW1hcnlFeHRyYUJhZGdlcy5hcHBlbmRDaGlsZChwaWxsKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobmV4dFRpZXJJZHggPCBFRElUT1JJQUxfVElFUlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmJ0blN1bW1hcnlQcmltYXJ5LnRleHRDb250ZW50ID0gYFN0YXJ0IFRpZXIgJHtuZXh0VGllcklkeCArIDF9YDtcbiAgICAgIHRoaXMuYnRuU3VtbWFyeVByaW1hcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuU3VtbWFyeVByaW1hcnkudGV4dENvbnRlbnQgPSAnUGxheSBUaWVyIDEgQWdhaW4nO1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheSgnYmFkZ2VfY2hpbWUnLCB7IHZvbHVtZTogMC45IH0pO1xuICAgIHRoaXMuZGVza0NhbnZhcy5zcGF3bkNlbGVicmF0aW9uKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93R2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuY29udHJhY3RBcmVhLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgdGllciA9IHRoaXMuZ2V0Q3VycmVudFRpZXIoKTtcbiAgICB0aGlzLnN1bW1hcnlLaWNrZXIudGV4dENvbnRlbnQgPSAnSU5URUdSSVRZIFNFQUxTIEJST0tFTic7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSAnRWRpdG9yaWFsIFNoaWZ0IFBhdXNlZCc7XG4gICAgdGhpcy5zdW1tYXJ5QmFkZ2VTaG93Y2FzZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnN1bW1hcnlBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke3RoaXMuZ2V0QWNjdXJhY3lQY3QoKX0lYDtcbiAgICB0aGlzLnN1bW1hcnlTdHJlYWsudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5iZXN0U3RyZWFrSW5UaWVyKTtcbiAgICB0aGlzLnN1bW1hcnlFeHRyYUJhZGdlcy5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJleHRyYS1iYWRnZS1waWxsXCI+VGlwOiBMb2NrIHRoZSBicmFzcyBzaHV0dGVyIGJlZm9yZSBjaG9vc2luZyE8L3NwYW4+YDtcbiAgICB0aGlzLmJ0blN1bW1hcnlQcmltYXJ5LnRleHRDb250ZW50ID0gYFJldHJ5ICR7dGllci5uYW1lfWA7XG5cbiAgICB2b2lkIHBlcnNpc3RMYWJTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXdhcmRCYWRnZShiYWRnZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2F2ZS5lYXJuZWRCYWRnZXMuaW5jbHVkZXMoYmFkZ2VJZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5lYXJuZWRCYWRnZXMucHVzaChiYWRnZUlkKTtcbiAgICAgIHRoaXMubmV3bHlFYXJuZWRCYWRnZXMucHVzaChiYWRnZUlkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5EcmF3ZXIodGFiOiAndGllcnMnIHwgJ2JhZGdlcycpOiB2b2lkIHtcbiAgICB0aGlzLmRyYXdlclRpdGxlLnRleHRDb250ZW50ID0gdGFiID09PSAndGllcnMnID8gJ0VkaXRvcmlhbCBDb250cmFjdHMnIDogJ1Byb2R1Y3Rpdml0eSBCYWRnZXMnO1xuICAgIHRoaXMuZHJhd2VyQ29udGVudC5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IHRpZXJTZWN0aW9uVGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aWVyU2VjdGlvblRpdGxlLmNsYXNzTmFtZSA9ICdkcmF3ZXItc2VjdGlvbi10aXRsZSc7XG4gICAgdGllclNlY3Rpb25UaXRsZS50ZXh0Q29udGVudCA9ICdTRUxFQ1QgQ09OVFJBQ1QgVElFUic7XG4gICAgdGhpcy5kcmF3ZXJDb250ZW50LmFwcGVuZENoaWxkKHRpZXJTZWN0aW9uVGl0bGUpO1xuXG4gICAgY29uc3QgdGllckdyaWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aWVyR3JpZC5jbGFzc05hbWUgPSAnZHJhd2VyLWdyaWQnO1xuICAgIEVESVRPUklBTF9USUVSUy5mb3JFYWNoKCh0aWVyLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5zYXZlLnVubG9ja2VkVGllcnMuaW5jbHVkZXMoaWR4KTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNhcmQudHlwZSA9ICdidXR0b24nO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgdGllci1jaGlwJHt1bmxvY2tlZCA/ICcnIDogJyBsb2NrZWQnfSR7aWR4ID09PSB0aGlzLnNlbGVjdGVkVGllckluZGV4ID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgY2FyZC5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIGNsYXNzPVwidGllci1jaGlwLWltZ1wiIHNyYz1cIiR7dGllci5iYWRnZUltYWdlfVwiIGFsdD1cIiR7dGllci5iYWRnZU5hbWV9XCIgLz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpZXItY2hpcC1tZXRhXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpZXItY2hpcC1udW1cIj4ke3VubG9ja2VkID8gYFRJRVIgJHtpZHggKyAxfWAgOiAnTE9DS0VEJ308L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGllci1jaGlwLW5hbWVcIj4ke3RpZXIubmFtZX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLmRyYXdlck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnN0YXJ0VGllcihpZHgpO1xuICAgICAgfSk7XG4gICAgICB0aWVyR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9KTtcbiAgICB0aGlzLmRyYXdlckNvbnRlbnQuYXBwZW5kQ2hpbGQodGllckdyaWQpO1xuXG4gICAgY29uc3QgYmFkZ2VTZWN0aW9uVGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBiYWRnZVNlY3Rpb25UaXRsZS5jbGFzc05hbWUgPSAnZHJhd2VyLXNlY3Rpb24tdGl0bGUnO1xuICAgIGJhZGdlU2VjdGlvblRpdGxlLnRleHRDb250ZW50ID0gYFBST0RVQ1RJVklUWSBCQURHRVMgKCR7dGhpcy5zYXZlLmVhcm5lZEJhZGdlcy5sZW5ndGh9LyR7QkFER0VfREVGUy5sZW5ndGh9KWA7XG4gICAgdGhpcy5kcmF3ZXJDb250ZW50LmFwcGVuZENoaWxkKGJhZGdlU2VjdGlvblRpdGxlKTtcblxuICAgIGNvbnN0IGJhZGdlR3JpZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJhZGdlR3JpZC5jbGFzc05hbWUgPSAnZHJhd2VyLWdyaWQnO1xuICAgIGZvciAoY29uc3QgYiBvZiBCQURHRV9ERUZTKSB7XG4gICAgICBjb25zdCBlYXJuZWQgPSB0aGlzLnNhdmUuZWFybmVkQmFkZ2VzLmluY2x1ZGVzKGIuaWQpO1xuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaXRlbS5jbGFzc05hbWUgPSBgYmFkZ2UtY2FyZCR7ZWFybmVkID8gJycgOiAnIGxvY2tlZCd9YDtcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIHNyYz1cIiR7Yi5pbWFnZX1cIiBhbHQ9XCIke2IubmFtZX1cIiAvPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZS1jYXJkLXRpdGxlXCI+JHtiLm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLWNhcmQtZGVzY1wiPiR7ZWFybmVkID8gYi5kZXNjcmlwdGlvbiA6ICdMb2NrZWQgXHUyMDE0IGtlZXAgY2xlYXJpbmcgY29udHJhY3RzJ308L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgYmFkZ2VHcmlkLmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgICB0aGlzLmRyYXdlckNvbnRlbnQuYXBwZW5kQ2hpbGQoYmFkZ2VHcmlkKTtcblxuICAgIHRoaXMuZHJhd2VyTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGdldEFjY3VyYWN5UGN0KCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuYXR0ZW1wdHNJblRpZXIgPD0gMCkgcmV0dXJuIDEwMDtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCgodGhpcy5jb3JyZWN0SW5UaWVyIC8gdGhpcy5hdHRlbXB0c0luVGllcikgKiAxMDApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgdGllciA9IHRoaXMuZ2V0Q3VycmVudFRpZXIoKTtcbiAgICB0aGlzLmh1ZFRpZXJMYWJlbC50ZXh0Q29udGVudCA9IHRpZXIuc2hvcnRMYWJlbDtcbiAgICB0aGlzLmh1ZENvbnRyYWN0Q291bnQudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNvbnRyYWN0SW5kZXggKyAxfSAvICR7dGllci5jb250cmFjdHMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdHJlYWspO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5odWRCYWRnZUNvdW50LnRleHRDb250ZW50ID0gYCR7dGhpcy5zYXZlLmVhcm5lZEJhZGdlcy5sZW5ndGh9LyR7QkFER0VfREVGUy5sZW5ndGh9YDtcblxuICAgIHRoaXMuaHVkU2VhbHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHBpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHBpcC5jbGFzc05hbWUgPSBgc2VhbC1waXAke2kgPj0gdGhpcy5saXZlcyA/ICcgYnJva2VuJyA6ICcnfWA7XG4gICAgICBwaXAudGl0bGUgPSBpIDwgdGhpcy5saXZlcyA/ICdFZGl0b3JpYWwgSW50ZWdyaXR5IFNlYWwgSW50YWN0JyA6ICdTZWFsIEJyb2tlbic7XG4gICAgICB0aGlzLmh1ZFNlYWxzLmFwcGVuZENoaWxkKHBpcCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlSWNvbi50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFkdmFuY2VUaW1lcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hZHZhbmNlVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5hZHZhbmNlVGltZXIpO1xuICAgICAgdGhpcy5hZHZhbmNlVGltZXIgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkcy5maW5kKChwKSA9PiBwICYmIHAuY29ubmVjdGVkKTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT4ge1xuICAgICAgY29uc3Qgbm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICAgIGNvbnN0IHByZXYgPSBCb29sZWFuKHRoaXMucHJldkdwQnV0dG9uc1tpZHhdKTtcbiAgICAgIHJldHVybiBub3cgJiYgIXByZXY7XG4gICAgfTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAocHJlc3NlZCgwKSB8fCBwcmVzc2VkKDkpKSkge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydFRpZXIodGhpcy5zZWxlY3RlZFRpZXJJbmRleCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAocHJlc3NlZCg0KSB8fCBwcmVzc2VkKDUpIHx8IHByZXNzZWQoMTQpIHx8IHByZXNzZWQoMTUpKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaHV0dGVyLnNldExvY2tlZCghdGhpcy5zaHV0dGVyLmlzTG9ja2VkKCksIHRydWUpO1xuICAgICAgfSBlbHNlIGlmIChwcmVzc2VkKDApKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKDApO1xuICAgICAgfSBlbHNlIGlmIChwcmVzc2VkKDEpKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKDEpO1xuICAgICAgfSBlbHNlIGlmIChwcmVzc2VkKDIpKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKDIpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoKHRoaXMuc2NyZWVuID09PSAnc3VtbWFyeScgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpICYmIChwcmVzc2VkKDApIHx8IHByZXNzZWQoOSkpKSB7XG4gICAgICB0aGlzLmJ0blN1bW1hcnlQcmltYXJ5LmNsaWNrKCk7XG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R3BCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBCb29sZWFuKGIucHJlc3NlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSB0aGlzLmxhc3RSYWZUaW1lID09PSAwID8gMSAvIDYwIDogKG5vdyAtIHRoaXMubGFzdFJhZlRpbWUpIC8gMTAwMDtcbiAgICAgIHRoaXMubGFzdFJhZlRpbWUgPSBub3c7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgICAgICAgdGhpcy5kZXNrQ2FudmFzLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YXRlU25hcHNob3QoKSB7XG4gICAgY29uc3QgbWFwcGVkU2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJ1xuICAgICAgICA/ICd0aXRsZSdcbiAgICAgICAgOiB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJ1xuICAgICAgICAgID8gJ2dhbWVvdmVyJ1xuICAgICAgICAgIDogJ3BsYXlpbmcnO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IG1hcHBlZFNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgdGllckluZGV4OiB0aGlzLnNlbGVjdGVkVGllckluZGV4LFxuICAgICAgICBjb250cmFjdEluZGV4OiB0aGlzLmNvbnRyYWN0SW5kZXgsXG4gICAgICAgIHNodXR0ZXJMb2NrZWQ6IHRoaXMuc2h1dHRlci5pc0xvY2tlZCgpLFxuICAgICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgICBhY2N1cmFjeTogdGhpcy5nZXRBY2N1cmFjeVBjdCgpLFxuICAgICAgfSxcbiAgICAgIHVubG9ja2VkVGllcnM6IFsuLi50aGlzLnNhdmUudW5sb2NrZWRUaWVyc10sXG4gICAgICBlYXJuZWRCYWRnZXM6IFsuLi50aGlzLnNhdmUuZWFybmVkQmFkZ2VzXSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHRoaXMuYnVpbGRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZFN0YXRlU25hcHNob3QoKSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLmRlc2tDYW52YXMuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRUaWVyOiAodGllckluZGV4ID0gMCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0VGllcih0aWVySW5kZXgpO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZVNodXR0ZXI6IChmb3JjZT86IGJvb2xlYW4pID0+IHtcbiAgICAgICAgY29uc3QgbmV4dCA9IHR5cGVvZiBmb3JjZSA9PT0gJ2Jvb2xlYW4nID8gZm9yY2UgOiAhdGhpcy5zaHV0dGVyLmlzTG9ja2VkKCk7XG4gICAgICAgIHRoaXMuc2h1dHRlci5zZXRMb2NrZWQobmV4dCwgdHJ1ZSk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0T3B0aW9uOiAob3B0aW9uSW5kZXg6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLnNlbGVjdE9wdGlvbihvcHRpb25JbmRleCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxubmV3IFByb25vdW5TaHV0dGVyTGFiR2FtZSgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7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
