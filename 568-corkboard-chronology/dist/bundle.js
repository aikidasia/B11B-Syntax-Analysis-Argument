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

  // src/cases.ts
  var MYSTERY_CASES = [
    {
      id: "clockwork-conservatory",
      caseNumber: "CASE I",
      title: "The Clockwork Conservatory",
      subtitle: "A locked-room theft among brass orchids",
      briefing: "Link planted foreshadowing clues to their later payoffs on the Top Rail, and anchor the pre-climax flashback to its true place on the Bottom Rail.",
      pinBudget: 4,
      narrativeCards: [
        {
          id: "c1_n1",
          rail: "narrative",
          code: "CH. 01",
          title: "The Stalled Chime",
          summary: "Curator Vance winds the bronze orchid clock at dusk and wipes a faint smear of blue cobalt oil off the glass latch.",
          pacingTag: "PLANTED CLUE",
          pacingHint: "An ordinary sensory detail introduced early\u2014check which later chapter pays off this blue cobalt oil.",
          tension: 26
        },
        {
          id: "c1_n2",
          rail: "narrative",
          code: "CH. 02",
          title: "The Empty Bell Jar",
          summary: "At midnight, the mechanical nightingale vanishes from its sealed dome. No window or lock shows any sign of force.",
          pacingTag: "INCITING MYSTERY",
          pacingHint: "Establishes the locked-room puzzle and raises initial narrative tension.",
          tension: 54
        },
        {
          id: "c1_n3",
          rail: "narrative",
          code: "CH. 03",
          title: "Parlor Alibis",
          summary: "Apprentice Mira insists she never held the keys. Her cuffs are spotless, yet her eyes dart twice toward the iron chimney flue.",
          pacingTag: "SUBTLE FORESHADOW",
          pacingHint: "A behavioral tell during questioning\u2014watch how this unnoticed escape route pays off at the climax.",
          tension: 66
        },
        {
          id: "c1_n4",
          rail: "narrative",
          code: "CH. 04 \xB7 FLASHBACK",
          title: "Three Winters Ago",
          summary: "As the inspector turns the vault handle, the scene cuts back three years: Vance fires Mira\u2019s mentor and locks away his blueprints.",
          pacingTag: "PRE-CLIMAX FLASHBACK",
          pacingHint: "Interrupts the peak cliffhanger! Anchor this scene to its true chronological slot on the Bottom Rail.",
          tension: 84,
          isFlashback: true,
          isClimaxPeak: true
        },
        {
          id: "c1_n5",
          rail: "narrative",
          code: "CH. 05 \xB7 CLIMAX",
          title: "Cobalt on the Gears",
          summary: "Inside the soot-lined vault beneath the flue, the nightingale\u2019s gears gleam with Mira\u2019s signature blue cobalt lubricant.",
          pacingTag: "CLIMAX & PAYOFF",
          pacingHint: "Pays off both the Chapter 1 cobalt oil clue and the Chapter 3 chimney glance at the story\u2019s peak.",
          tension: 96,
          isClimaxPeak: true
        }
      ],
      chronologicalCards: [
        {
          id: "c1_t1",
          rail: "chronological",
          code: "3 YRS AGO",
          title: "The Mentor\u2019s Dismissal",
          summary: "Curator Vance expels Mira\u2019s mentor from the conservatory and seals his original nightingale schematics inside the clock.",
          pacingTag: "EARLIEST BACKSTORY",
          pacingHint: "Happened years before the theft\u2014the author withheld this event until Chapter 4.",
          tension: 30
        },
        {
          id: "c1_t2",
          rail: "chronological",
          code: "18:30",
          title: "Oil on the Latch",
          summary: "While winding the conservatory clock at dusk, Vance notices a trace of blue cobalt oil left on the latch.",
          pacingTag: "DAY OF THEFT",
          pacingHint: "True chronological start of the present-day evening.",
          tension: 40
        },
        {
          id: "c1_t3",
          rail: "chronological",
          code: "23:55",
          title: "The Chimney Extraction",
          summary: "The mechanical nightingale is lifted from the dome and lowered down the iron chimney flue without breaking the glass.",
          pacingTag: "CRIME OCCURS",
          pacingHint: "The theft itself occurs just before midnight.",
          tension: 65
        },
        {
          id: "c1_t4",
          rail: "chronological",
          code: "00:30",
          title: "Questioning in the Parlor",
          summary: "The inspector interviews the household while Mira conceals her involvement and watches the chimney.",
          pacingTag: "INVESTIGATION",
          pacingHint: "Immediate aftermath of the discovery.",
          tension: 75
        },
        {
          id: "c1_t5",
          rail: "chronological",
          code: "01:15",
          title: "The Vault Discovery",
          summary: "The inspector opens the sub-flue vault and identifies Mira\u2019s cobalt oil on the recovered nightingale.",
          pacingTag: "RESOLUTION",
          pacingHint: "The chronological ending aligns with the final narrative chapter.",
          tension: 92
        }
      ],
      requiredLinks: [
        {
          id: "c1_link_cobalt",
          kind: "foreshadowing",
          fromId: "c1_n1",
          toId: "c1_n5",
          correctPurposeId: "payoff_clue",
          purposePrompt: "Why did the author mention the smear of blue cobalt oil back in Chapter 1?",
          purposeOptions: [
            { id: "payoff_clue", label: "Plant a physical clue that pays off at the final reveal" },
            { id: "red_herring", label: "Create a false red herring to blame Curator Vance" },
            { id: "slow_pace", label: "Slow the pacing with unrelated scenery description" }
          ],
          purposeHint: "Notice how the exact same blue cobalt oil returns in Chapter 5 to prove who handled the gears.",
          note: {
            id: "note_c1_cobalt",
            title: "Cobalt Trace (Foreshadowing)",
            body: "By slipping the blue cobalt oil into Chapter 1 as a minor maintenance detail, the author ensures Chapter 5\u2019s proof feels fair and earned."
          }
        },
        {
          id: "c1_link_flue",
          kind: "foreshadowing",
          fromId: "c1_n3",
          toId: "c1_n5",
          correctPurposeId: "hint_method",
          purposePrompt: "Why does Chapter 3 highlight Mira glancing at the iron chimney flue?",
          purposeOptions: [
            { id: "hint_method", label: "Foreshadow the hidden escape route before the climax" },
            { id: "comic_relief", label: "Add lighthearted humor during a tense interrogation" },
            { id: "setting_mood", label: "Show that the parlor fireplace needs more coal" }
          ],
          purposeHint: "Think about how the nightingale left a locked glass room\u2014where is it found in Chapter 5?",
          note: {
            id: "note_c1_flue",
            title: "The Chimney Glance (Method Clue)",
            body: "A subtle physical habit during questioning quietly solves the locked-room impossibility before the inspector explains it."
          }
        },
        {
          id: "c1_link_flashback",
          kind: "flashback",
          fromId: "c1_n4",
          toId: "c1_t1",
          correctPurposeId: "motive_suspense",
          purposePrompt: "Why did the author insert this 3-year flashback right as the vault door opens?",
          purposeOptions: [
            { id: "motive_suspense", label: "Build suspense at a cliffhanger while explaining Mira\u2019s motive" },
            { id: "red_herring", label: "Distract the reader so they forget about the stolen bird" },
            { id: "chronology_fix", label: "Because the author forgot to include it in Chapter 1" }
          ],
          purposeHint: "Look at the exact moment Chapter 4 interrupts\u2014the vault handle is turning! What does it explain about Mira?",
          note: {
            id: "note_c1_flashback",
            title: "Delayed Motive (Pre-Climax Flashback)",
            body: "Pausing right at the vault threshold stretches the cliffhanger while revealing why Mira felt driven to reclaim her mentor\u2019s work."
          }
        }
      ],
      genericForeshadowPurposes: [
        { id: "payoff_clue", label: "Plant a physical clue that pays off at the final reveal" },
        { id: "hint_method", label: "Foreshadow a hidden method or twist later in the story" },
        { id: "red_herring", label: "Plant a red herring to misdirect the reader" }
      ],
      genericFlashbackPurposes: [
        { id: "motive_suspense", label: "Build suspense at a cliffhanger while explaining motive" },
        { id: "backstory_context", label: "Reveal a character\u2019s hidden backstory from earlier years" },
        { id: "red_herring", label: "Misdirect the reader with an unrelated memory" }
      ]
    },
    {
      id: "midnight-express-ledger",
      caseNumber: "CASE II",
      title: "The Midnight Express Ledger",
      subtitle: "A blackout heist aboard a snowbound sleeper train",
      briefing: "Trace two early clues planted in the dining car and anchor both non-linear flashbacks to their true chronological moments.",
      pinBudget: 5,
      narrativeCards: [
        {
          id: "c2_n1",
          rail: "narrative",
          code: "CH. 01",
          title: "The Slow Pocket Watch",
          summary: "At boarding, Conductor Hale taps his cracked pocket watch and grumbles that it always loses four minutes in freezing weather.",
          pacingTag: "PLANTED CLUE",
          pacingHint: "Time discrepancy alert! Watch for a later alibi that depends on exact minutes.",
          tension: 24
        },
        {
          id: "c2_n2",
          rail: "narrative",
          code: "CH. 02",
          title: "The Bent Brass Tag",
          summary: "In the dining car, Banker Sterling locks his cipher ledger in a trunk marked by a distinctive bent brass luggage tag.",
          pacingTag: "PLANTED CLUE",
          pacingHint: "A visual marker introduced early\u2014see where that bent brass tag reappears.",
          tension: 42
        },
        {
          id: "c2_n3",
          rail: "narrative",
          code: "CH. 03 \xB7 FLASHBACK",
          title: "The Platform Exchange",
          summary: "Mid-investigation, the narrative flashes back two hours to the snowy station: a veiled passenger bribes a porter for a duplicate trunk key.",
          pacingTag: "MID-STORY FLASHBACK",
          pacingHint: "Reveals how the crime was prepared before departure\u2014link it to its true chronological slot below.",
          tension: 62,
          isFlashback: true
        },
        {
          id: "c2_n4",
          rail: "narrative",
          code: "CH. 04",
          title: "Blackout in Pine Tunnel",
          summary: "The lamps flicker out at 22:00. When light returns, the cipher ledger is gone\u2014yet Hale swears he was punching tickets in Car 3 at 22:00.",
          pacingTag: "RISING CRISIS",
          pacingHint: "Notice Hale\u2019s exact timestamp alibi during the blackout.",
          tension: 76
        },
        {
          id: "c2_n5",
          rail: "narrative",
          code: "CH. 05 \xB7 FLASHBACK",
          title: "The Foreclosed Station",
          summary: "Right as the emergency brake screeches before the border bridge, the story flashes back one year: Sterling\u2019s bank ruined Hale\u2019s family rail line.",
          pacingTag: "CLIFFHANGER FLASHBACK",
          pacingHint: "Inserted at maximum tension right before the confrontation! Link it to the earliest event below.",
          tension: 90,
          isFlashback: true,
          isClimaxPeak: true
        },
        {
          id: "c2_n6",
          rail: "narrative",
          code: "CH. 06 \xB7 CLIMAX",
          title: "Four Minutes Too Late",
          summary: "Hale\u2019s four-minute-slow watch shatters his alibi, and the bent brass tag is found clipped inside his coat beside the stolen ledger.",
          pacingTag: "CLIMAX & DOUBLE PAYOFF",
          pacingHint: "Both Chapter 1\u2019s slow watch and Chapter 2\u2019s bent brass tag pay off right here.",
          tension: 98,
          isClimaxPeak: true
        }
      ],
      chronologicalCards: [
        {
          id: "c2_t1",
          rail: "chronological",
          code: "1 YR AGO",
          title: "The Bank Foreclosure",
          summary: "Banker Sterling\u2019s syndicate seizes Hale\u2019s family depot, leaving Hale quietly plotting to expose Sterling\u2019s hidden debts.",
          pacingTag: "EARLIEST BACKSTORY",
          pacingHint: "The true origin of the culprit\u2019s grudge\u2014withheld until Chapter 5.",
          tension: 25
        },
        {
          id: "c2_t2",
          rail: "chronological",
          code: "19:40",
          title: "Bribe on the Platform",
          summary: "Before departure, an accomplice acquires a duplicate trunk key on the snowy boarding platform.",
          pacingTag: "PRE-DEPARTURE PREP",
          pacingHint: "Happened two hours before the tunnel blackout.",
          tension: 45
        },
        {
          id: "c2_t3",
          rail: "chronological",
          code: "20:10",
          title: "Boarding & Watch Check",
          summary: "Hale complains about his slow pocket watch while welcoming passengers aboard the Midnight Express.",
          pacingTag: "DEPARTURE",
          pacingHint: "Opening scene in present-day train time.",
          tension: 50
        },
        {
          id: "c2_t4",
          rail: "chronological",
          code: "21:15",
          title: "Locking the Ledger",
          summary: "Sterling secures the cipher ledger inside the trunk with the bent brass luggage tag.",
          pacingTag: "DINING CAR",
          pacingHint: "Sets the target object in place.",
          tension: 60
        },
        {
          id: "c2_t5",
          rail: "chronological",
          code: "22:00",
          title: "The Tunnel Theft",
          summary: "Under cover of the Pine Tunnel blackout, the ledger is swapped while Hale uses his slow watch to stage an alibi.",
          pacingTag: "CRIME OCCURS",
          pacingHint: "The theft takes place in total darkness.",
          tension: 82
        },
        {
          id: "c2_t6",
          rail: "chronological",
          code: "22:45",
          title: "Confrontation at the Bridge",
          summary: "As the train halts at the border bridge, the detective exposes the four-minute gap and recovers the bent tag.",
          pacingTag: "RESOLUTION",
          pacingHint: "Chronological finale.",
          tension: 95
        }
      ],
      requiredLinks: [
        {
          id: "c2_link_watch",
          kind: "foreshadowing",
          fromId: "c2_n1",
          toId: "c2_n6",
          correctPurposeId: "break_alibi",
          purposePrompt: "Why did the author establish Hale\u2019s 4-minute-slow pocket watch in Chapter 1?",
          purposeOptions: [
            { id: "break_alibi", label: "Foreshadow the exact flaw that breaks his alibi in Chapter 6" },
            { id: "weather_detail", label: "Simply emphasize how cold the snowstorm is outside" },
            { id: "red_herring", label: "Mislead readers into suspecting the train engineer" }
          ],
          purposeHint: "A four-minute discrepancy seems trivial in Chapter 1, until an alibi depends on the exact minute in Chapter 6.",
          note: {
            id: "note_c2_watch",
            title: "Clockwork Alibi (Foreshadowing)",
            body: 'Planting the faulty watch during casual boarding dialogue makes the detective\u2019s final math feel like an earned "aha!" moment.'
          }
        },
        {
          id: "c2_link_tag",
          kind: "foreshadowing",
          fromId: "c2_n2",
          toId: "c2_n6",
          correctPurposeId: "track_object",
          purposePrompt: "Why does Chapter 2 zoom in on the bent brass luggage tag?",
          purposeOptions: [
            { id: "track_object", label: "Establish a recognizable visual clue that resurfaces at the climax" },
            { id: "character_quirk", label: "Show that Banker Sterling is careless with his belongings" },
            { id: "pacing_brake", label: "Pause the action to describe dining car decor" }
          ],
          purposeHint: "Look at what physical item links the stolen trunk directly to Hale\u2019s coat in Chapter 6.",
          note: {
            id: "note_c2_tag",
            title: "The Bent Brass Tag (Visual Anchor)",
            body: "Giving a plain object one unforgettable flaw\u2014a bent corner\u2014lets the reader instantly recognize it when it reappears."
          }
        },
        {
          id: "c2_link_platform",
          kind: "flashback",
          fromId: "c2_n3",
          toId: "c2_t2",
          correctPurposeId: "reveal_prep",
          purposePrompt: "Why does the author insert the platform bribe flashback in Chapter 3?",
          purposeOptions: [
            { id: "reveal_prep", label: "Reveal how the culprit prepared the theft without naming them yet" },
            { id: "end_mystery", label: "Immediately solve the entire mystery halfway through the book" },
            { id: "comic_shift", label: "Lighten the mood with a bustling train station scene" }
          ],
          purposeHint: 'Notice the passenger is "veiled"\u2014it shows the method of entry while keeping the culprit\u2019s identity hidden!',
          note: {
            id: "note_c2_platform",
            title: "Veiled Preparation (Mid-Story Flashback)",
            body: "Revealing the duplicate key mid-story escalates the puzzle\u2014readers now know it was premeditated, raising tension for the blackout."
          }
        },
        {
          id: "c2_link_foreclosure",
          kind: "flashback",
          fromId: "c2_n5",
          toId: "c2_t1",
          correctPurposeId: "climax_motive",
          purposePrompt: "Why is the 1-year-ago foreclosure flashback placed right as the emergency brakes screech?",
          purposeOptions: [
            { id: "climax_motive", label: "Heighten cliffhanger suspense while exposing Hale\u2019s hidden motive" },
            { id: "filler_scene", label: "Fill extra pages before the train arrives at the station" },
            { id: "red_herring", label: "Convince the reader that Banker Sterling is innocent" }
          ],
          purposeHint: "Cutting away during screeching brakes stretches the climax and explains *why* Hale targeted Sterling.",
          note: {
            id: "note_c2_foreclosure",
            title: "Brakes & Backstory (Cliffhanger Pacing)",
            body: "Splitting the brake-screech climax with a year-old betrayal transforms a simple theft into a deeply personal confrontation."
          }
        }
      ],
      genericForeshadowPurposes: [
        { id: "break_alibi", label: "Foreshadow a flaw that breaks an alibi later" },
        { id: "track_object", label: "Establish a physical clue that pays off at the climax" },
        { id: "red_herring", label: "Plant a red herring to misdirect the reader" }
      ],
      genericFlashbackPurposes: [
        { id: "climax_motive", label: "Heighten cliffhanger suspense while exposing a motive" },
        { id: "reveal_prep", label: "Reveal how the crime was prepared before the story began" },
        { id: "red_herring", label: "Distract the reader with an unrelated memory" }
      ]
    },
    {
      id: "lighthouse-cipher",
      caseNumber: "CASE III",
      title: "The Lighthouse Keeper\u2019s Cipher",
      subtitle: "A false signal flashed across a stormy strait",
      briefing: "With 7 narrative scenes and only 5 amber pins, separate the true structural clues from storm-night distractions and map both flashbacks.",
      pinBudget: 5,
      narrativeCards: [
        {
          id: "c3_n1",
          rail: "narrative",
          code: "CH. 01",
          title: "The Missing Red Lens",
          summary: "At sunset, Inspector Wren inspects the lantern room and notices the spare crimson storm-warning pane is missing from its rack.",
          pacingTag: "PLANTED CLUE",
          pacingHint: "A missing piece of safety equipment in Chapter 1\u2014track where crimson light turns up later.",
          tension: 28
        },
        {
          id: "c3_n2",
          rail: "narrative",
          code: "CH. 02",
          title: "The Phantom Morse",
          summary: "During the midnight gale, the harbor master logs an unauthorized shutter code flashing toward the reefs\u2014yet the lighthouse logbook is blank.",
          pacingTag: "INCITING CRISIS",
          pacingHint: "The central mystery kicks off in the storm.",
          tension: 52
        },
        {
          id: "c3_n3",
          rail: "narrative",
          code: "CH. 03",
          title: "Salt on the Brass Key",
          summary: "Deputy Keeper Corin claims he slept downstairs all night, but Wren spots fresh sea-salt crust on his dry wool gloves.",
          pacingTag: "PLANTED CLUE",
          pacingHint: "Why would dry indoor gloves carry fresh sea-salt spray? Look for the rooftop payoff.",
          tension: 64
        },
        {
          id: "c3_n4",
          rail: "narrative",
          code: "CH. 04 \xB7 FLASHBACK",
          title: "The Harbor Ledger",
          summary: "The chapter jumps back two days to the coastal tavern: a smuggler captain pays a cloaked signalman to guide his ship past the patrol.",
          pacingTag: "PLOT FLASHBACK",
          pacingHint: "Explains the secret agreement behind the false signal\u2014anchor it to its chronological slot below.",
          tension: 72,
          isFlashback: true
        },
        {
          id: "c3_n5",
          rail: "narrative",
          code: "CH. 05",
          title: "Steps on the Spiral Stair",
          summary: "Wren climbs toward the locked lantern gallery as thunder rattles the iron door. Someone is still moving on the outer catwalk.",
          pacingTag: "CLIFFHANGER SPIKE",
          pacingHint: "Pure rising tension leading directly into the interrupted climax.",
          tension: 86,
          isClimaxPeak: true
        },
        {
          id: "c3_n6",
          rail: "narrative",
          code: "CH. 06 \xB7 FLASHBACK",
          title: "The Wreck of the Halcyon",
          summary: "Just as Wren unbolts the gallery door, the story flashes back ten years: the patrol abandoned Corin\u2019s father\u2019s ship during a storm.",
          pacingTag: "PRE-CLIMAX FLASHBACK",
          pacingHint: "Inserted right at the door-unbolting cliffhanger! Anchor it to the earliest event on the Bottom Rail.",
          tension: 92,
          isFlashback: true,
          isClimaxPeak: true
        },
        {
          id: "c3_n7",
          rail: "narrative",
          code: "CH. 07 \xB7 CLIMAX",
          title: "Crimson in the Gale",
          summary: "On the spray-lashed outer catwalk, Wren catches Corin hiding the stolen red storm lens\u2014proving he braved the sea spray to flash the code.",
          pacingTag: "CLIMAX & RESOLUTION",
          pacingHint: "Pays off both the Chapter 1 missing red lens and the Chapter 3 sea-salt gloves!",
          tension: 99,
          isClimaxPeak: true
        }
      ],
      chronologicalCards: [
        {
          id: "c3_t1",
          rail: "chronological",
          code: "10 YRS AGO",
          title: "The Halcyon Shipwreck",
          summary: "Coastal patrol boats turn back from a gale, leaving Corin\u2019s father\u2019s vessel to sink and fueling Corin\u2019s resentment.",
          pacingTag: "EARLIEST BACKSTORY",
          pacingHint: "The decade-old tragedy held back until Chapter 6.",
          tension: 26
        },
        {
          id: "c3_t2",
          rail: "chronological",
          code: "2 DAYS AGO",
          title: "The Tavern Bargain",
          summary: "A smuggler captain hires a cloaked lighthouse insider to flash a secret crimson signal during the coming storm.",
          pacingTag: "CONSPIRACY BEGINS",
          pacingHint: "Occurred two nights before the storm.",
          tension: 44
        },
        {
          id: "c3_t3",
          rail: "chronological",
          code: "18:00",
          title: "Sunset Inspection",
          summary: "Inspector Wren inspects the lantern room and notes the missing crimson storm-warning pane.",
          pacingTag: "DUSK",
          pacingHint: "First present-day scene.",
          tension: 50
        },
        {
          id: "c3_t4",
          rail: "chronological",
          code: "23:30",
          title: "The Unauthorized Signal",
          summary: "Corin slips onto the spray-soaked catwalk with the red pane and flashes the shutter cipher to the smuggler ship.",
          pacingTag: "CRIME OCCURS",
          pacingHint: "The signal is sent during peak storm winds.",
          tension: 74
        },
        {
          id: "c3_t5",
          rail: "chronological",
          code: "00:20",
          title: "Questioning Below",
          summary: "Wren checks the blank logbook and notices fresh sea-salt drying on Corin\u2019s wool gloves.",
          pacingTag: "INVESTIGATION",
          pacingHint: "Clue gathered right after the signal stops.",
          tension: 80
        },
        {
          id: "c3_t6",
          rail: "chronological",
          code: "00:50",
          title: "Ascent to the Gallery",
          summary: "Hearing movement above, Wren climbs the spiral stair and unbolts the iron gallery door.",
          pacingTag: "PURSUIT",
          pacingHint: "Leads straight into the catwalk confrontation.",
          tension: 88
        },
        {
          id: "c3_t7",
          rail: "chronological",
          code: "01:05",
          title: "Capture on the Catwalk",
          summary: "Wren intercepts Corin on the outer catwalk with the hidden red lens.",
          pacingTag: "RESOLUTION",
          pacingHint: "True chronological end of the case.",
          tension: 96
        }
      ],
      requiredLinks: [
        {
          id: "c3_link_lens",
          kind: "foreshadowing",
          fromId: "c3_n1",
          toId: "c3_n7",
          correctPurposeId: "missing_tool",
          purposePrompt: "Why did Chapter 1 call attention to the missing crimson storm lens?",
          purposeOptions: [
            { id: "missing_tool", label: "Foreshadow the exact tool used to send the secret signal" },
            { id: "red_herring", label: "Misdirect readers into thinking the lighthouse is broken" },
            { id: "mood_only", label: "Add colorful lighting imagery with no plot function" }
          ],
          purposeHint: "Check what physical object Wren catches Corin hiding on the catwalk in Chapter 7.",
          note: {
            id: "note_c3_lens",
            title: "The Crimson Pane (Chekhov\u2019s Lens)",
            body: "Showing the empty lens rack at sunset plants the exact mechanism of the secret code long before the storm breaks."
          }
        },
        {
          id: "c3_link_salt",
          kind: "foreshadowing",
          fromId: "c3_n3",
          toId: "c3_n7",
          correctPurposeId: "disprove_alibi",
          purposePrompt: "Why does Chapter 3 highlight fresh sea-salt crust on Corin\u2019s gloves?",
          purposeOptions: [
            { id: "disprove_alibi", label: "Plant physical proof that he was outside on the spray-lashed catwalk" },
            { id: "character_habit", label: "Show that lighthouse keepers rarely wash their uniforms" },
            { id: "comic_relief", label: "Break the tension with an amusing laundry remark" }
          ],
          purposeHint: "Corin claimed he stayed indoors all night\u2014where does Chapter 7 confirm the culprit had to stand?",
          note: {
            id: "note_c3_salt",
            title: "Sea-Salt Proof (Foreshadowing)",
            body: "Fresh salt spray on dry indoor gloves quietly contradicts Corin\u2019s alibi four chapters before he is caught on the catwalk."
          }
        },
        {
          id: "c3_link_tavern",
          kind: "flashback",
          fromId: "c3_n4",
          toId: "c3_t2",
          correctPurposeId: "reveal_conspiracy",
          purposePrompt: "Why does the author place the 2-days-earlier tavern flashback in Chapter 4?",
          purposeOptions: [
            { id: "reveal_conspiracy", label: "Confirm an insider conspiracy while keeping the signalman masked" },
            { id: "slow_story", label: "Pause the mystery because nothing happens during the storm" },
            { id: "end_suspense", label: "Remove all suspense by revealing the culprit immediately" }
          ],
          purposeHint: "The signalman is cloaked, so the flashback widens the mystery\u2019s stakes without giving away the culprit\u2019s face.",
          note: {
            id: "note_c3_tavern",
            title: "The Masked Bargain (Mid-Plot Flashback)",
            body: "Jumping back two days proves the false signal wasn\u2019t an accident\u2014raising the stakes right before Wren climbs the tower."
          }
        },
        {
          id: "c3_link_halcyon",
          kind: "flashback",
          fromId: "c3_n6",
          toId: "c3_t1",
          correctPurposeId: "cliffhanger_motive",
          purposePrompt: "Why is the 10-year-old Halcyon shipwreck flashback inserted as Wren unbolts the door?",
          purposeOptions: [
            { id: "cliffhanger_motive", label: "Stretch the climax cliffhanger while revealing Corin\u2019s deeper motive" },
            { id: "history_lesson", label: "Provide unrelated maritime trivia about local storms" },
            { id: "red_herring", label: "Blame the harbor master for the missing red lens" }
          ],
          purposeHint: "Notice how Chapter 6 delays the door opening\u2014building unbearable suspense while giving emotional weight to Corin\u2019s betrayal.",
          note: {
            id: "note_c3_halcyon",
            title: "The Halcyon Echo (Pre-Climax Pacing)",
            body: "Holding back a decade-old tragedy until the final threshold gives the climax both peak suspense and genuine emotional resonance."
          }
        }
      ],
      genericForeshadowPurposes: [
        { id: "missing_tool", label: "Foreshadow a crucial physical clue that pays off later" },
        { id: "disprove_alibi", label: "Plant evidence that contradicts a suspect\u2019s alibi later" },
        { id: "red_herring", label: "Plant a red herring to misdirect the reader" }
      ],
      genericFlashbackPurposes: [
        { id: "cliffhanger_motive", label: "Stretch a cliffhanger while explaining a character\u2019s motive" },
        { id: "reveal_conspiracy", label: "Reveal secret backstory that raises the story\u2019s stakes" },
        { id: "red_herring", label: "Distract the reader with an unrelated memory" }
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
  var TRACKS = {
    bgm: "assets/audio/noir_bgm.mp3",
    pin_place: "assets/audio/pin_place.wav",
    pin_remove: "assets/audio/pin_remove.wav",
    yarn_snap: "assets/audio/yarn_snap.wav",
    card_flip: "assets/audio/card_flip.wav",
    lens_chime: "assets/audio/lens_chime.wav",
    note_unlock: "assets/audio/note_unlock.wav",
    audit_pass: "assets/audio/audit_pass.wav",
    audit_warn: "assets/audio/audit_warn.wav"
  };
  var NoirAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "corkboard_chronology_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initOnGesture() {
      this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      this.mgr.unlock();
      const next = this.mgr.toggleMute();
      if (!next && !this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 500 });
      }
      return next;
    }
    playPinPlace() {
      this.mgr.playSfx("pin_place", { volume: 0.72, jitter: 0.06 });
    }
    playPinRemove() {
      this.mgr.playSfx("pin_remove", { volume: 0.58, jitter: 0.05 });
    }
    playYarnSnap() {
      this.mgr.playSfx("yarn_snap", { volume: 0.65, jitter: 0.05 });
    }
    playCardFlip() {
      this.mgr.playSfx("card_flip", { volume: 0.5, jitter: 0.08 });
    }
    playLensChime() {
      this.mgr.playSfx("lens_chime", { volume: 0.6, jitter: 0.04 });
    }
    playNoteUnlock() {
      this.mgr.playSfx("note_unlock", { volume: 0.75 });
    }
    playAuditPass() {
      this.mgr.playSfx("audit_pass", { volume: 0.8 });
    }
    playAuditWarn() {
      this.mgr.playSfx("audit_warn", { volume: 0.65 });
    }
  };

  // src/boardCanvas.ts
  var BoardCanvas = class {
    bgCanvas;
    bgCtx;
    yarnCanvas;
    yarnCtx;
    bgImg;
    bgLoaded = false;
    glassImg;
    glassLoaded = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    motes = [];
    sparks = [];
    constructor(bgCanvas, yarnCanvas) {
      this.bgCanvas = bgCanvas;
      this.yarnCanvas = yarnCanvas;
      const bgCtx = bgCanvas.getContext("2d");
      const yarnCtx = yarnCanvas.getContext("2d");
      if (!bgCtx || !yarnCtx) {
        throw new Error("Could not initialize 2D canvas contexts");
      }
      this.bgCtx = bgCtx;
      this.yarnCtx = yarnCtx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/corkboard.png";
      this.glassImg = new Image();
      this.glassImg.onload = () => {
        this.glassLoaded = true;
      };
      this.glassImg.src = "assets/sprites/magnifying_glass.png";
      this.resize();
      this.initMotes();
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 34; i++) {
        this.motes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 9,
          vy: -3 - Math.random() * 7,
          r: 1 + Math.random() * 2.1,
          alpha: 0.14 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(240, window.innerHeight);
      for (const [canvas, ctx] of [
        [this.bgCanvas, this.bgCtx],
        [this.yarnCanvas, this.yarnCtx]
      ]) {
        canvas.width = Math.floor(this.width * this.dpr);
        canvas.height = Math.floor(this.height * this.dpr);
        canvas.style.width = `${this.width}px`;
        canvas.style.height = `${this.height}px`;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
    }
    spawnBurst(x, y, color = "#f4be55", count = 16) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 35 + Math.random() * 95;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
          size: 1.8 + Math.random() * 2.4
        });
      }
    }
    step(dt) {
      const clamped = Math.min(dt, 0.05);
      this.time += clamped;
      for (const m of this.motes) {
        m.x += (m.vx + Math.sin(this.time * 0.7 + m.phase) * 4) * clamped;
        m.y += m.vy * clamped;
        if (m.y < -12) {
          m.y = this.height + 12;
          m.x = Math.random() * this.width;
        }
        if (m.x < -12) m.x = this.width + 12;
        if (m.x > this.width + 12) m.x = -12;
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += clamped;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * clamped;
        s.y += s.vy * clamped;
        s.vx *= 0.94;
        s.vy = s.vy * 0.94 + 45 * clamped;
      }
    }
    /** Compute midpoint along the quadratic curve of a link (used to position clickable badges) */
    computeLinkCurve(from, to, kind, indexOffset) {
      const mx = (from.x + to.x) * 0.5;
      const my = (from.y + to.y) * 0.5;
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const sway = Math.sin(this.time * 1.9 + indexOffset * 1.3) * 1.8;
      let cpx = mx;
      let cpy = my;
      if (kind === "foreshadowing") {
        const lift = Math.min(54, Math.max(34, dist * 0.055)) + indexOffset % 2 * 16;
        cpy = Math.min(from.y, to.y) - lift + sway;
      } else {
        const sag = Math.min(48, Math.max(20, dist * 0.08));
        cpy = my + sag + sway;
      }
      const mid = {
        x: 0.25 * from.x + 0.5 * cpx + 0.25 * to.x,
        y: 0.25 * from.y + 0.5 * cpy + 0.25 * to.y
      };
      return { cp: { x: cpx, y: cpy }, mid };
    }
    render(rc) {
      this.renderBackdrop(rc);
      this.renderYarnOverlay(rc);
    }
    renderBackdrop(rc) {
      const ctx = this.bgCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.bgLoaded) {
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const viewAspect = this.width / this.height;
        let dw = this.width;
        let dh = this.height;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          dh = this.width / imgAspect;
          dy = (this.height - dh) * 0.5;
        } else {
          dw = this.height * imgAspect;
          dx = (this.width - dw) * 0.5;
        }
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = "#241811";
        ctx.fillRect(0, 0, this.width, this.height);
      }
      const lampPulse = 0.96 + Math.sin(this.time * 0.9) * 0.04;
      const lampGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.14,
        20,
        this.width * 0.5,
        this.height * 0.48,
        Math.max(this.width, this.height) * 0.72
      );
      lampGrad.addColorStop(0, `rgba(255, 204, 118, ${0.12 * lampPulse})`);
      lampGrad.addColorStop(0.45, "rgba(30, 18, 11, 0.22)");
      lampGrad.addColorStop(1, "rgba(9, 5, 3, 0.76)");
      ctx.fillStyle = lampGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const m of this.motes) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.time * 2.1 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 219, 153, ${m.alpha * twinkle})`;
        ctx.fill();
      }
      if (rc.magnifyingGlassActive && rc.narrativeCenters.length > 1) {
        this.drawTensionWaveform(rc);
      }
    }
    renderYarnOverlay(rc) {
      const ctx = this.yarnCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      rc.links.forEach((link, idx) => {
        const from = rc.pinAnchors.get(link.fromId);
        const to = rc.pinAnchors.get(link.toId);
        if (!from || !to) return;
        const { cp } = this.computeLinkCurve(from, to, link.kind, idx);
        const isHovered = rc.hoveredLinkId === link.id;
        this.drawYarn(ctx, from, cp, to, link, isHovered);
      });
      if (rc.activeSourceId) {
        const from = rc.pinAnchors.get(rc.activeSourceId);
        if (from) {
          const to = rc.pointer;
          const cp = {
            x: (from.x + to.x) * 0.5,
            y: (from.y + to.y) * 0.5 + 24
          };
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.quadraticCurveTo(cp.x, cp.y, to.x, to.y);
          ctx.strokeStyle = "rgba(247, 198, 92, 0.92)";
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.time * 28;
          ctx.shadowColor = "rgba(247, 198, 92, 0.6)";
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(to.x, to.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(247, 198, 92, 0.85)";
          ctx.fill();
          ctx.restore();
        }
      }
      for (const s of this.sparks) {
        const alpha = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (rc.magnifyingGlassActive && rc.pointerInside) {
        this.drawMagnifyingLens(ctx, rc.pointer);
      }
    }
    drawYarn(ctx, from, cp, to, link, isHovered) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(from.x, from.y + 4);
      ctx.quadraticCurveTo(cp.x, cp.y + 6, to.x, to.y + 4);
      ctx.strokeStyle = "rgba(0, 0, 0, 0.42)";
      ctx.lineWidth = isHovered ? 5.5 : 4.2;
      ctx.lineCap = "round";
      ctx.stroke();
      let mainColor = link.kind === "foreshadowing" ? "#f0b649" : "#d6453a";
      let glowColor = link.kind === "foreshadowing" ? "rgba(240, 182, 73, 0.48)" : "rgba(214, 69, 58, 0.48)";
      if (link.status === "verified") {
        mainColor = "#6be09a";
        glowColor = "rgba(107, 224, 154, 0.65)";
      } else if (link.status === "wrong_purpose") {
        mainColor = "#f59e42";
        glowColor = "rgba(245, 158, 66, 0.65)";
      } else if (link.status === "wrong_pair") {
        mainColor = "#f25757";
        glowColor = "rgba(242, 87, 87, 0.65)";
      }
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(cp.x, cp.y, to.x, to.y);
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = isHovered ? 4.4 : 3.2;
      ctx.lineCap = "round";
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = isHovered || link.status === "verified" ? 14 : 6;
      if (link.status === "wrong_pair" || link.status === "wrong_purpose") {
        ctx.setLineDash([9, 5]);
      }
      ctx.stroke();
      ctx.setLineDash([3, 7]);
      ctx.strokeStyle = "rgba(255, 244, 218, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.shadowBlur = 0;
      ctx.stroke();
      for (const pt of [from, to]) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = mainColor;
        ctx.fill();
        ctx.strokeStyle = "#1d120c";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }
    drawTensionWaveform(rc) {
      const ctx = this.bgCtx;
      const pts = rc.narrativeCenters;
      if (pts.length < 2) return;
      const topY = rc.midChannelTop + 8;
      const botY = rc.midChannelBottom - 8;
      const bandH = Math.max(26, botY - topY);
      ctx.save();
      const leftX = pts[0].x - 36;
      const rightX = pts[pts.length - 1].x + 36;
      ctx.fillStyle = "rgba(18, 12, 8, 0.7)";
      ctx.strokeStyle = "rgba(240, 182, 73, 0.34)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(leftX, topY - 4, rightX - leftX, bandH + 8, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 10px "SpaceMono", monospace';
      ctx.fillStyle = "rgba(244, 198, 106, 0.85)";
      ctx.fillText("PACING TENSION AUDIT", leftX + 12, topY + 11);
      const wavePts = pts.map((p) => ({
        ...p,
        wy: botY - p.tension / 100 * (bandH - 14)
      }));
      const grad = ctx.createLinearGradient(0, topY, 0, botY);
      grad.addColorStop(0, "rgba(240, 168, 56, 0.34)");
      grad.addColorStop(1, "rgba(240, 168, 56, 0.02)");
      ctx.beginPath();
      ctx.moveTo(wavePts[0].x, botY);
      for (let i = 0; i < wavePts.length; i++) {
        const curr = wavePts[i];
        if (i === 0) {
          ctx.lineTo(curr.x, curr.wy);
        } else {
          const prev = wavePts[i - 1];
          const cx = (prev.x + curr.x) * 0.5;
          ctx.bezierCurveTo(cx, prev.wy, cx, curr.wy, curr.x, curr.wy);
        }
      }
      ctx.lineTo(wavePts[wavePts.length - 1].x, botY);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < wavePts.length; i++) {
        const curr = wavePts[i];
        if (i === 0) {
          ctx.moveTo(curr.x, curr.wy);
        } else {
          const prev = wavePts[i - 1];
          const cx = (prev.x + curr.x) * 0.5;
          ctx.bezierCurveTo(cx, prev.wy, cx, curr.wy, curr.x, curr.wy);
        }
      }
      ctx.strokeStyle = "#f6c358";
      ctx.lineWidth = 2.4;
      ctx.shadowColor = "rgba(246, 195, 88, 0.7)";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;
      for (const p of wavePts) {
        ctx.beginPath();
        ctx.arc(p.x, p.wy, p.isClimaxPeak ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = p.isFlashback ? "#e85a4f" : p.isClimaxPeak ? "#ffe082" : "#f4be55";
        ctx.fill();
        ctx.strokeStyle = "#1b110b";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '700 10px "SpaceMono", monospace';
        ctx.fillStyle = "#fae8c8";
        ctx.textAlign = "center";
        ctx.fillText(`${p.tension}%`, p.x, p.wy - 8);
      }
      ctx.restore();
    }
    drawMagnifyingLens(ctx, pointer) {
      ctx.save();
      const radius = 56;
      const grad = ctx.createRadialGradient(pointer.x, pointer.y, 6, pointer.x, pointer.y, radius);
      grad.addColorStop(0, "rgba(255, 224, 146, 0.14)");
      grad.addColorStop(0.75, "rgba(244, 184, 72, 0.06)");
      grad.addColorStop(1, "rgba(244, 184, 72, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(246, 197, 94, 0.52)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      if (this.glassLoaded) {
        ctx.globalAlpha = 0.25;
        ctx.drawImage(this.glassImg, pointer.x - 30, pointer.y - 30, 74, 74);
      }
      ctx.restore();
    }
  };

  // src/main.ts
  var SAVE_KEY = "corkboard_chronology_progress_v1";
  var DEFAULT_PROGRESS = {
    solvedCaseIds: [],
    unlockedNoteIds: [],
    bestScore: 0,
    currentCaseIndex: 0
  };
  var CorkboardChronologyGame = class {
    canvasEl;
    board;
    audio;
    screen = "title";
    paused = false;
    score = 0;
    lives = 3;
    caseIndex = 0;
    progress = { ...DEFAULT_PROGRESS };
    links = [];
    activeSourceId = null;
    dragStartPoint = null;
    isDraggingYarn = false;
    pointer = { x: 640, y: 360 };
    pointerInside = false;
    magnifyingGlassActive = false;
    hoveredLinkId = null;
    pendingDraft = null;
    pinAnchors = /* @__PURE__ */ new Map();
    badgeElements = /* @__PURE__ */ new Map();
    lastTime = performance.now();
    rafId = 0;
    unsubscribeAutoSave = null;
    // DOM refs
    caseTabsEl = document.getElementById("case-tabs");
    caseTitleEl = document.getElementById("case-title");
    caseSubEl = document.getElementById("case-sub");
    pinCountTextEl = document.getElementById("pin-count-text");
    statusStripEl = document.getElementById("status-strip");
    statusTextEl = document.getElementById("status-text");
    narrativeRailEl = document.getElementById("narrative-rail");
    chronologicalRailEl = document.getElementById("chronological-rail");
    midChannelEl = document.getElementById("mid-channel");
    badgesLayerEl = document.getElementById("link-badges-layer");
    btnLensEl = document.getElementById("btn-lens");
    lensLabelEl = document.getElementById("lens-label");
    btnNotesEl = document.getElementById("btn-notes");
    notesLabelEl = document.getElementById("notes-label");
    btnAuditEl = document.getElementById("btn-audit");
    btnHelpEl = document.getElementById("btn-help");
    btnMuteEl = document.getElementById("btn-mute");
    notesDrawerEl = document.getElementById("notes-drawer");
    notesListEl = document.getElementById("notes-list");
    btnCloseNotesEl = document.getElementById("btn-close-notes");
    purposeModalEl = document.getElementById("purpose-modal");
    purposeEyebrowEl = document.getElementById("purpose-eyebrow");
    purposeTitleEl = document.getElementById("purpose-title");
    purposeDescEl = document.getElementById("purpose-desc");
    purposeOptionsEl = document.getElementById("purpose-options");
    btnCancelPurposeEl = document.getElementById("btn-cancel-purpose");
    helpModalEl = document.getElementById("help-modal");
    btnCloseHelpEl = document.getElementById("btn-close-help");
    completeModalEl = document.getElementById("complete-modal");
    completeEyebrowEl = document.getElementById("complete-eyebrow");
    completeTitleEl = document.getElementById("complete-title");
    completeDescEl = document.getElementById("complete-desc");
    completeNotesPreviewEl = document.getElementById("complete-notes-preview");
    btnReviewBoardEl = document.getElementById("btn-review-board");
    btnNextCaseEl = document.getElementById("btn-next-case");
    titleOverlayEl = document.getElementById("title-overlay");
    btnStartGameEl = document.getElementById("btn-start-game");
    constructor() {
      this.canvasEl = document.getElementById("board-canvas");
      const yarnCanvasEl = document.getElementById("yarn-canvas");
      this.board = new BoardCanvas(this.canvasEl, yarnCanvasEl);
      this.audio = new NoirAudio();
      document.body.classList.add("on-title");
      this.bindEvents();
      this.renderCaseTabs();
      this.loadCase(0, false);
      this.exposeWindowGame();
      this.hydrateSave();
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    get currentCase() {
      return MYSTERY_CASES[this.caseIndex] ?? MYSTERY_CASES[0];
    }
    get pinsRemaining() {
      return Math.max(0, this.currentCase.pinBudget - this.links.length);
    }
    async hydrateSave() {
      try {
        const saved = await loadState(SAVE_KEY, DEFAULT_PROGRESS);
        if (saved && typeof saved === "object") {
          this.progress = {
            solvedCaseIds: Array.isArray(saved.solvedCaseIds) ? saved.solvedCaseIds : [],
            unlockedNoteIds: Array.isArray(saved.unlockedNoteIds) ? saved.unlockedNoteIds : [],
            bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
            currentCaseIndex: Number.isFinite(saved.currentCaseIndex) && saved.currentCaseIndex >= 0 && saved.currentCaseIndex < MYSTERY_CASES.length ? saved.currentCaseIndex : 0
          };
          this.score = this.progress.bestScore;
          this.renderCaseTabs();
          this.updateNotesUI();
        }
      } catch {
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [SAVE_KEY]: {
            ...this.progress,
            bestScore: Math.max(this.progress.bestScore, this.score),
            currentCaseIndex: this.caseIndex
          }
        }),
        { intervalMs: 15e3 }
      );
    }
    persistProgress() {
      this.progress.bestScore = Math.max(this.progress.bestScore, this.score);
      this.progress.currentCaseIndex = this.caseIndex;
      void saveState(SAVE_KEY, this.progress);
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.board.resize();
        this.measureAnchors();
        this.syncLinkBadges();
      });
      this.narrativeRailEl.addEventListener("scroll", () => {
        this.measureAnchors();
        this.syncLinkBadges();
      });
      this.chronologicalRailEl.addEventListener("scroll", () => {
        this.measureAnchors();
        this.syncLinkBadges();
      });
      window.addEventListener("pointermove", (e) => {
        this.pointer = { x: e.clientX, y: e.clientY };
        this.pointerInside = true;
        if (this.activeSourceId && this.dragStartPoint) {
          if (Math.hypot(e.clientX - this.dragStartPoint.x, e.clientY - this.dragStartPoint.y) > 12) {
            this.isDraggingYarn = true;
          }
        }
      });
      window.addEventListener("pointerup", (e) => {
        if (this.activeSourceId && this.isDraggingYarn) {
          const target = document.elementFromPoint(e.clientX, e.clientY);
          const cardEl = target?.closest(".story-card");
          if (cardEl && cardEl.dataset.cardId && cardEl.dataset.cardId !== this.activeSourceId) {
            this.attemptCreateLink(this.activeSourceId, cardEl.dataset.cardId);
          }
          this.activeSourceId = null;
          this.dragStartPoint = null;
          this.isDraggingYarn = false;
          this.refreshCardStates();
        } else {
          this.dragStartPoint = null;
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startFromTitle();
          return;
        }
        if (e.key === "Escape") {
          if (this.purposeModalEl.classList.contains("open")) {
            this.closePurposeModal();
          } else if (this.helpModalEl.classList.contains("open")) {
            this.helpModalEl.classList.remove("open");
          } else if (this.completeModalEl.classList.contains("open")) {
            this.completeModalEl.classList.remove("open");
          } else if (this.activeSourceId) {
            this.activeSourceId = null;
            this.refreshCardStates();
            this.setStatus("Pin selection canceled.", "neutral");
          }
        } else if ((e.key === "m" || e.key === "M") && this.screen === "playing") {
          this.toggleMagnifyingGlass();
        }
      });
      this.btnStartGameEl.addEventListener("click", () => this.startFromTitle());
      this.titleOverlayEl.addEventListener("click", (e) => {
        if (e.target === this.titleOverlayEl) {
          this.startFromTitle();
        }
      });
      this.btnLensEl.addEventListener("click", () => {
        void this.audio.initOnGesture();
        this.toggleMagnifyingGlass();
      });
      this.btnNotesEl.addEventListener("click", () => {
        void this.audio.initOnGesture();
        this.audio.playCardFlip();
        this.notesDrawerEl.classList.toggle("open");
      });
      this.btnCloseNotesEl.addEventListener("click", () => {
        this.audio.playCardFlip();
        this.notesDrawerEl.classList.remove("open");
      });
      this.btnAuditEl.addEventListener("click", () => {
        void this.audio.initOnGesture();
        this.auditCase();
      });
      this.btnHelpEl.addEventListener("click", () => {
        void this.audio.initOnGesture();
        this.audio.playCardFlip();
        this.helpModalEl.classList.add("open");
      });
      this.btnCloseHelpEl.addEventListener("click", () => {
        this.audio.playCardFlip();
        this.helpModalEl.classList.remove("open");
      });
      this.btnMuteEl.addEventListener("click", () => {
        void this.audio.initOnGesture();
        const muted = this.audio.toggleMute();
        this.btnMuteEl.textContent = muted ? "MUTED" : "SFX ON";
      });
      this.btnCancelPurposeEl.addEventListener("click", () => {
        this.audio.playPinRemove();
        this.closePurposeModal();
      });
      this.btnReviewBoardEl.addEventListener("click", () => {
        this.audio.playCardFlip();
        this.completeModalEl.classList.remove("open");
        this.screen = "playing";
        this.syncWindowState();
      });
      this.btnNextCaseEl.addEventListener("click", () => {
        this.audio.playCardFlip();
        this.completeModalEl.classList.remove("open");
        const nextIdx = (this.caseIndex + 1) % MYSTERY_CASES.length;
        this.loadCase(nextIdx, true);
      });
      window.addEventListener("beforeunload", () => {
        this.unsubscribeAutoSave?.();
        cancelAnimationFrame(this.rafId);
      });
    }
    startFromTitle() {
      void this.audio.initOnGesture();
      this.audio.playCardFlip();
      document.body.classList.remove("on-title");
      this.titleOverlayEl.classList.add("hidden");
      this.screen = "playing";
      this.btnMuteEl.textContent = this.audio.isMuted() ? "MUTED" : "SFX ON";
      this.loadCase(this.caseIndex, false);
      this.syncWindowState();
    }
    isCaseUnlocked(index) {
      if (index === 0) return true;
      const prevCase = MYSTERY_CASES[index - 1];
      return this.progress.solvedCaseIds.includes(prevCase.id);
    }
    renderCaseTabs() {
      this.caseTabsEl.innerHTML = "";
      MYSTERY_CASES.forEach((mc, idx) => {
        const btn = document.createElement("button");
        btn.className = "case-tab";
        if (idx === this.caseIndex) btn.classList.add("active");
        if (this.progress.solvedCaseIds.includes(mc.id)) btn.classList.add("solved");
        const unlocked = this.isCaseUnlocked(idx);
        btn.disabled = !unlocked;
        btn.textContent = unlocked ? mc.caseNumber : `\u{1F512} ${mc.caseNumber}`;
        btn.title = unlocked ? mc.title : `Solve ${MYSTERY_CASES[idx - 1].caseNumber} to unlock`;
        btn.addEventListener("click", () => {
          if (!unlocked) return;
          void this.audio.initOnGesture();
          this.audio.playCardFlip();
          this.loadCase(idx, true);
        });
        this.caseTabsEl.appendChild(btn);
      });
    }
    loadCase(index, announce = true) {
      this.caseIndex = Math.max(0, Math.min(MYSTERY_CASES.length - 1, index));
      this.links = [];
      this.activeSourceId = null;
      this.hoveredLinkId = null;
      this.pendingDraft = null;
      this.completeModalEl.classList.remove("open");
      this.purposeModalEl.classList.remove("open");
      if (this.screen === "gameover") {
        this.screen = "playing";
      }
      const mc = this.currentCase;
      this.caseTitleEl.textContent = mc.title;
      this.caseSubEl.textContent = mc.subtitle;
      this.renderCaseTabs();
      this.renderCards();
      this.updatePinCounter();
      this.updateNotesUI();
      this.setStatus(mc.briefing, "neutral");
      requestAnimationFrame(() => {
        this.measureAnchors();
        this.syncLinkBadges();
      });
      if (announce) {
        this.persistProgress();
      }
      this.syncWindowState();
    }
    renderCards() {
      const mc = this.currentCase;
      this.narrativeRailEl.innerHTML = "";
      this.chronologicalRailEl.innerHTML = "";
      for (const card of mc.narrativeCards) {
        this.narrativeRailEl.appendChild(this.createCardElement(card));
      }
      for (const card of mc.chronologicalCards) {
        this.chronologicalRailEl.appendChild(this.createCardElement(card));
      }
      this.refreshCardStates();
    }
    createCardElement(card) {
      const el = document.createElement("article");
      el.className = "story-card";
      if (card.isFlashback) el.classList.add("is-flashback");
      el.dataset.cardId = card.id;
      el.dataset.rail = card.rail;
      el.innerHTML = `
      <div class="card-pin-anchor" data-pin-anchor="${card.id}">
        <div class="card-pin-socket"></div>
      </div>
      <div class="card-code">
        <span>${card.code}</span>
        ${card.isClimaxPeak ? '<span title="High narrative tension">\u2605</span>' : ""}
      </div>
      <div class="card-title">${card.title}</div>
      <p class="card-summary">${card.summary}</p>
      <div class="card-pacing-reveal">
        <strong>${card.pacingTag}</strong> \xB7 ${card.pacingHint}
      </div>
    `;
      el.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        void this.audio.initOnGesture();
        if (card.rail === "narrative" && !this.activeSourceId) {
          this.dragStartPoint = { x: e.clientX, y: e.clientY };
          this.isDraggingYarn = false;
        }
      });
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.screen !== "playing") return;
        void this.audio.initOnGesture();
        this.handleCardClick(card);
      });
      el.addEventListener("pointerenter", () => {
        if (this.magnifyingGlassActive && this.screen === "playing") {
          this.setStatus(`PACING LENS [${card.code} \xB7 ${card.pacingTag}]: ${card.pacingHint}`, "neutral");
        }
      });
      return el;
    }
    handleCardClick(card) {
      if (this.activeSourceId === card.id) {
        this.activeSourceId = null;
        this.audio.playPinRemove();
        this.refreshCardStates();
        this.setStatus("Selection cleared. Choose a Top Rail card to start a new link.", "neutral");
        return;
      }
      if (!this.activeSourceId) {
        if (card.rail === "chronological") {
          this.audio.playAuditWarn();
          this.setStatus(
            "Start from a card on the TOP RAIL (Narrative Order), then link it to a later payoff (Top Rail) or its true chronological slot (Bottom Rail).",
            "warn"
          );
          return;
        }
        if (this.pinsRemaining <= 0) {
          this.audio.playAuditWarn();
          this.setStatus(
            "No amber pins left! Click any yarn badge on the board to unpin and reclaim a pin.",
            "warn"
          );
          return;
        }
        this.activeSourceId = card.id;
        this.audio.playPinPlace();
        const anchor = this.pinAnchors.get(card.id);
        if (anchor) this.board.spawnBurst(anchor.x, anchor.y, "#f4be55", 10);
        this.refreshCardStates();
        const hint = card.isFlashback ? `Pinned "${card.title}" (Flashback). Now click its true Chronological Slot on the BOTTOM RAIL.` : `Pinned "${card.title}". Click a later Top Rail card to link Foreshadowing\u2192Payoff, or a Bottom Rail slot for a Flashback.`;
        this.setStatus(hint, "neutral");
        return;
      }
      this.attemptCreateLink(this.activeSourceId, card.id);
      this.activeSourceId = null;
      this.refreshCardStates();
    }
    findCardById(id) {
      const mc = this.currentCase;
      return mc.narrativeCards.find((c) => c.id === id) ?? mc.chronologicalCards.find((c) => c.id === id);
    }
    attemptCreateLink(fromId, toId) {
      const fromCard = this.findCardById(fromId);
      const toCard = this.findCardById(toId);
      if (!fromCard || !toCard) return;
      if (fromCard.rail !== "narrative") {
        this.audio.playAuditWarn();
        return;
      }
      const duplicate = this.links.find(
        (l) => l.fromId === fromId && l.toId === toId || l.fromId === toId && l.toId === fromId
      );
      if (duplicate) {
        this.audio.playAuditWarn();
        this.setStatus("Those two cards are already linked! Click the yarn badge to remove or edit it.", "warn");
        return;
      }
      if (this.pinsRemaining <= 0) {
        this.audio.playAuditWarn();
        this.setStatus("Out of amber pins! Click an existing yarn badge to reclaim a pin.", "warn");
        return;
      }
      let kind = "foreshadowing";
      let orderedFrom = fromCard;
      let orderedTo = toCard;
      if (toCard.rail === "chronological") {
        kind = "flashback";
      } else {
        const idxA = this.currentCase.narrativeCards.findIndex((c) => c.id === fromId);
        const idxB = this.currentCase.narrativeCards.findIndex((c) => c.id === toId);
        if (idxA > idxB) {
          orderedFrom = toCard;
          orderedTo = fromCard;
        }
      }
      const matchedReq = this.currentCase.requiredLinks.find(
        (r) => r.kind === kind && r.fromId === orderedFrom.id && r.toId === orderedTo.id
      ) ?? null;
      const options = matchedReq ? matchedReq.purposeOptions : kind === "foreshadowing" ? this.currentCase.genericForeshadowPurposes : this.currentCase.genericFlashbackPurposes;
      const prompt = matchedReq ? matchedReq.purposePrompt : kind === "foreshadowing" ? `Why did the author link "${orderedFrom.title}" to "${orderedTo.title}"?` : `Why did the author insert "${orderedFrom.title}" at this point instead of in chronological order at "${orderedTo.title}"?`;
      this.pendingDraft = {
        kind,
        fromCard: orderedFrom,
        toCard: orderedTo,
        matchedReq,
        options,
        prompt
      };
      this.audio.playYarnSnap();
      this.openPurposeModal(this.pendingDraft);
    }
    openPurposeModal(draft) {
      this.purposeEyebrowEl.textContent = draft.kind === "foreshadowing" ? "FORESHADOWING LINK \xB7 AUTHOR\u2019S PURPOSE" : "FLASHBACK LINK \xB7 AUTHOR\u2019S PURPOSE";
      this.purposeTitleEl.textContent = `${draft.fromCard.code} \u2192 ${draft.toCard.code}`;
      this.purposeDescEl.textContent = draft.prompt;
      this.purposeOptionsEl.innerHTML = "";
      const shuffled = [...draft.options].sort(() => Math.random() - 0.5);
      for (const opt of shuffled) {
        const btn = document.createElement("button");
        btn.className = "purpose-option-btn";
        btn.dataset.purposeId = opt.id;
        btn.textContent = opt.label;
        btn.addEventListener("click", () => {
          this.finalizePendingLink(opt);
        });
        this.purposeOptionsEl.appendChild(btn);
      }
      this.purposeModalEl.classList.add("open");
    }
    closePurposeModal() {
      this.pendingDraft = null;
      this.purposeModalEl.classList.remove("open");
    }
    finalizePendingLink(chosen) {
      if (!this.pendingDraft) return;
      const { kind, fromCard, toCard } = this.pendingDraft;
      const newLink = {
        id: `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        fromId: fromCard.id,
        toId: toCard.id,
        purposeId: chosen.id,
        purposeLabel: chosen.label,
        status: "pending"
      };
      this.links.push(newLink);
      this.pendingDraft = null;
      this.purposeModalEl.classList.remove("open");
      this.audio.playPinPlace();
      const toPt = this.pinAnchors.get(toCard.id);
      if (toPt) {
        this.board.spawnBurst(
          toPt.x,
          toPt.y,
          kind === "foreshadowing" ? "#f0b649" : "#d94b3d",
          16
        );
      }
      this.updatePinCounter();
      this.refreshCardStates();
      this.measureAnchors();
      this.syncLinkBadges();
      this.setStatus(
        `Pinned ${kind === "foreshadowing" ? "Foreshadowing" : "Flashback"} link (${fromCard.code} \u2192 ${toCard.code}). Click AUDIT CASE when ready to evaluate!`,
        "neutral"
      );
      this.syncWindowState();
    }
    removeLink(linkId) {
      const idx = this.links.findIndex((l) => l.id === linkId);
      if (idx === -1) return;
      this.links.splice(idx, 1);
      this.hoveredLinkId = null;
      this.audio.playPinRemove();
      this.updatePinCounter();
      this.refreshCardStates();
      this.syncLinkBadges();
      this.setStatus("Amber pin reclaimed. You can re-pin another clue or flashback.", "neutral");
      this.syncWindowState();
    }
    toggleMagnifyingGlass() {
      this.magnifyingGlassActive = !this.magnifyingGlassActive;
      document.body.classList.toggle("lens-active", this.magnifyingGlassActive);
      this.btnLensEl.classList.toggle("active-tool", this.magnifyingGlassActive);
      this.lensLabelEl.textContent = this.magnifyingGlassActive ? "LENS: ON" : "PACING LENS";
      this.audio.playLensChime();
      if (this.magnifyingGlassActive) {
        this.setStatus(
          "Magnifying Glass Pacing Audit active: tension curve revealed across chapters! Inspect cards for structural hints.",
          "neutral"
        );
      } else {
        this.setStatus("Magnifying Glass stowed. Pin clues and click AUDIT CASE to evaluate.", "neutral");
      }
      this.syncWindowState();
    }
    auditCase() {
      const mc = this.currentCase;
      if (this.links.length === 0) {
        this.audio.playAuditWarn();
        this.setStatus(
          "Pin at least one Foreshadowing or Flashback connection before auditing the case!",
          "warn"
        );
        return;
      }
      let verifiedCount = 0;
      let newlyUnlockedNotes = 0;
      const feedbackMessages = [];
      for (const link of this.links) {
        const req = mc.requiredLinks.find(
          (r) => r.kind === link.kind && r.fromId === link.fromId && r.toId === link.toId
        );
        if (!req) {
          link.status = "wrong_pair";
          const fromCard = this.findCardById(link.fromId);
          const toCard = this.findCardById(link.toId);
          link.feedback = `${fromCard?.code ?? ""} \u2192 ${toCard?.code ?? ""} isn't a primary structural link. Unpin to reclaim your pin.`;
          feedbackMessages.push(link.feedback);
          continue;
        }
        if (link.purposeId === req.correctPurposeId) {
          link.status = "verified";
          verifiedCount++;
          const anchor = this.pinAnchors.get(link.toId);
          if (anchor) this.board.spawnBurst(anchor.x, anchor.y, "#67d894", 20);
          if (!this.progress.unlockedNoteIds.includes(req.note.id)) {
            this.progress.unlockedNoteIds.push(req.note.id);
            newlyUnlockedNotes++;
            this.score += 250;
          }
        } else {
          link.status = "wrong_purpose";
          link.feedback = `Right connection (${link.fromId.split("_")[1]?.toUpperCase()}), but rethink the Author's Purpose: ${req.purposeHint}`;
          feedbackMessages.push(link.feedback);
        }
      }
      this.syncLinkBadges();
      this.updateNotesUI();
      this.persistProgress();
      const totalRequired = mc.requiredLinks.length;
      if (verifiedCount === totalRequired) {
        if (!this.progress.solvedCaseIds.includes(mc.id)) {
          this.progress.solvedCaseIds.push(mc.id);
          this.score += 500;
        }
        this.audio.playAuditPass();
        this.renderCaseTabs();
        this.persistProgress();
        this.setStatus(
          `CASE VERIFIED! All ${totalRequired} structural links confirmed and ${totalRequired} Hidden Detective Notes unlocked.`,
          "ok"
        );
        this.openCompleteModal();
      } else {
        if (newlyUnlockedNotes > 0) {
          this.audio.playNoteUnlock();
        } else {
          this.audio.playAuditWarn();
        }
        const remaining = totalRequired - verifiedCount;
        const firstHint = feedbackMessages[0] ? ` Tip: ${feedbackMessages[0]}` : ` Toggle the Pacing Lens to spot the remaining ${remaining} structural link${remaining > 1 ? "s" : ""}.`;
        this.setStatus(
          `Audit Result: ${verifiedCount} / ${totalRequired} core links verified.${newlyUnlockedNotes > 0 ? ` Unlocked ${newlyUnlockedNotes} Hidden Detective Note${newlyUnlockedNotes > 1 ? "s" : ""}!` : ""}${firstHint}`,
          newlyUnlockedNotes > 0 ? "ok" : "warn"
        );
      }
      this.syncWindowState();
    }
    openCompleteModal() {
      const mc = this.currentCase;
      const allSolved = MYSTERY_CASES.every((c) => this.progress.solvedCaseIds.includes(c.id));
      this.screen = "gameover";
      this.completeEyebrowEl.textContent = allSolved ? "ALL MYSTERY DOSSIERS SOLVED" : `${mc.caseNumber} VERIFIED`;
      this.completeTitleEl.textContent = mc.title;
      this.completeDescEl.textContent = allSolved ? `Master Narrative Analyst! You mapped every foreshadowing payoff and pre-climax flashback across all 3 mystery cases. Final Analyst Score: ${this.score}.` : `Clean structural analysis! You uncovered all ${mc.requiredLinks.length} narrative links and unlocked every Hidden Detective Note in this dossier.`;
      this.completeNotesPreviewEl.innerHTML = "";
      for (const req of mc.requiredLinks) {
        const noteEl = document.createElement("div");
        noteEl.className = "sticky-note";
        noteEl.innerHTML = `<h4>${req.note.title}</h4><p>${req.note.body}</p>`;
        this.completeNotesPreviewEl.appendChild(noteEl);
      }
      const hasNext = this.caseIndex < MYSTERY_CASES.length - 1;
      this.btnNextCaseEl.textContent = hasNext ? `NEXT: ${MYSTERY_CASES[this.caseIndex + 1].caseNumber}` : "REPLAY CASE I";
      this.completeModalEl.classList.add("open");
      this.syncWindowState();
    }
    updatePinCounter() {
      const mc = this.currentCase;
      this.pinCountTextEl.textContent = `${this.pinsRemaining} / ${mc.pinBudget} PINS`;
    }
    getUnlockedNotesForCurrentCase() {
      return this.currentCase.requiredLinks.map((r) => r.note).filter((n) => this.progress.unlockedNoteIds.includes(n.id));
    }
    updateNotesUI() {
      const unlocked = this.getUnlockedNotesForCurrentCase();
      const total = this.currentCase.requiredLinks.length;
      this.notesLabelEl.textContent = `NOTES (${unlocked.length}/${total})`;
      this.notesListEl.innerHTML = "";
      if (unlocked.length === 0) {
        const p = document.createElement("p");
        p.className = "empty-notes";
        p.textContent = "No Hidden Detective Notes unlocked for this case yet. Link clues or flashbacks with the right Author\u2019s Purpose and click AUDIT CASE!";
        this.notesListEl.appendChild(p);
        return;
      }
      for (const note of unlocked) {
        const el = document.createElement("div");
        el.className = "sticky-note";
        el.innerHTML = `<h4>${note.title}</h4><p>${note.body}</p>`;
        this.notesListEl.appendChild(el);
      }
    }
    refreshCardStates() {
      const pinnedCardIds = /* @__PURE__ */ new Set();
      for (const l of this.links) {
        pinnedCardIds.add(l.fromId);
        pinnedCardIds.add(l.toId);
      }
      const cards = document.querySelectorAll(".story-card");
      cards.forEach((el) => {
        const id = el.dataset.cardId ?? "";
        const isSelected = this.activeSourceId === id;
        const isPinned = pinnedCardIds.has(id) || isSelected;
        el.classList.toggle("is-selected", isSelected);
        el.classList.toggle(
          "is-valid-target",
          Boolean(this.activeSourceId && this.activeSourceId !== id)
        );
        const anchorEl = el.querySelector(".card-pin-anchor");
        if (anchorEl) {
          if (isPinned) {
            anchorEl.innerHTML = `<img class="card-pin-img" src="assets/sprites/pin_amber.png" alt="Pinned" />`;
          } else {
            anchorEl.innerHTML = `<div class="card-pin-socket"></div>`;
          }
        }
      });
    }
    setStatus(msg, tone) {
      this.statusTextEl.textContent = msg;
      this.statusStripEl.classList.remove("status-ok", "status-warn");
      if (tone === "ok") this.statusStripEl.classList.add("status-ok");
      if (tone === "warn") this.statusStripEl.classList.add("status-warn");
    }
    measureAnchors() {
      this.pinAnchors.clear();
      const anchors = document.querySelectorAll("[data-pin-anchor]");
      anchors.forEach((el) => {
        const id = el.dataset.pinAnchor;
        if (!id) return;
        const rect = el.getBoundingClientRect();
        this.pinAnchors.set(id, {
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5
        });
      });
    }
    syncLinkBadges() {
      const activeIds = new Set(this.links.map((l) => l.id));
      for (const [id, el] of this.badgeElements.entries()) {
        if (!activeIds.has(id)) {
          el.remove();
          this.badgeElements.delete(id);
        }
      }
      this.links.forEach((link, idx) => {
        let badge = this.badgeElements.get(link.id);
        if (!badge) {
          badge = document.createElement("button");
          badge.className = "yarn-badge";
          badge.addEventListener("pointerenter", () => {
            this.hoveredLinkId = link.id;
          });
          badge.addEventListener("pointerleave", () => {
            if (this.hoveredLinkId === link.id) this.hoveredLinkId = null;
          });
          badge.addEventListener("click", (e) => {
            e.stopPropagation();
            void this.audio.initOnGesture();
            this.removeLink(link.id);
          });
          this.badgesLayerEl.appendChild(badge);
          this.badgeElements.set(link.id, badge);
        }
        badge.className = "yarn-badge";
        if (link.kind === "flashback") badge.classList.add("kind-flashback");
        if (link.status === "verified") badge.classList.add("status-verified");
        if (link.status === "wrong_pair" || link.status === "wrong_purpose") {
          badge.classList.add("status-warn");
        }
        const icon = link.status === "verified" ? "\u2713" : link.status === "wrong_pair" || link.status === "wrong_purpose" ? "!" : "\u2022";
        const label = link.kind === "foreshadowing" ? "CLUE" : "FLASHBACK";
        badge.innerHTML = `<span>${icon} ${label}</span><span class="unpin-x" title="Click to unpin">\xD7</span>`;
        badge.title = `${link.purposeLabel} (Click to unpin)`;
        const from = this.pinAnchors.get(link.fromId);
        const to = this.pinAnchors.get(link.toId);
        if (from && to) {
          const { mid } = this.board.computeLinkCurve(from, to, link.kind, idx);
          badge.style.left = `${mid.x}px`;
          badge.style.top = `${mid.y}px`;
        }
      });
    }
    buildNarrativeCenters() {
      return this.currentCase.narrativeCards.map((card) => {
        const pt = this.pinAnchors.get(card.id) ?? { x: 0, y: 0 };
        return {
          id: card.id,
          x: pt.x,
          y: pt.y,
          tension: card.tension,
          code: card.code,
          isClimaxPeak: card.isClimaxPeak,
          isFlashback: card.isFlashback
        };
      });
    }
    renderFrame(dt) {
      if (!this.paused) {
        this.board.step(dt);
      }
      if (this.pinAnchors.size === 0) {
        this.measureAnchors();
      }
      this.links.forEach((link, idx) => {
        const badge = this.badgeElements.get(link.id);
        const from = this.pinAnchors.get(link.fromId);
        const to = this.pinAnchors.get(link.toId);
        if (badge && from && to) {
          const { mid } = this.board.computeLinkCurve(from, to, link.kind, idx);
          badge.style.left = `${mid.x}px`;
          badge.style.top = `${mid.y}px`;
        }
      });
      const midRect = this.midChannelEl.getBoundingClientRect();
      this.board.render({
        currentCase: this.currentCase,
        links: this.links,
        pinAnchors: this.pinAnchors,
        activeSourceId: this.activeSourceId,
        pointer: this.pointer,
        magnifyingGlassActive: this.magnifyingGlassActive,
        pointerInside: this.pointerInside,
        hoveredLinkId: this.hoveredLinkId,
        narrativeCenters: this.buildNarrativeCenters(),
        midChannelTop: midRect.top,
        midChannelBottom: midRect.bottom
      });
    }
    loop = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTime) / 1e3));
      this.lastTime = now;
      this.renderFrame(dt);
      this.rafId = requestAnimationFrame(this.loop);
    };
    getStateSnapshot() {
      const verifiedCount = this.links.filter((l) => l.status === "verified").length;
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        caseIndex: this.caseIndex,
        caseId: this.currentCase.id,
        pinsRemaining: this.pinsRemaining,
        pinBudget: this.currentCase.pinBudget,
        linksCount: this.links.length,
        verifiedCount,
        requiredCount: this.currentCase.requiredLinks.length,
        unlockedNotesCount: this.progress.unlockedNoteIds.length,
        magnifyingGlassActive: this.magnifyingGlassActive,
        player: { x: Math.round(this.pointer.x), y: Math.round(this.pointer.y) }
      };
    }
    syncWindowState() {
      if (window.game) {
        window.game.state = this.getStateSnapshot();
      }
    }
    exposeWindowGame() {
      window.game = {
        state: this.getStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.renderFrame(1 / 60);
          }
          this.syncWindowState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startCase: (index = 0) => {
          document.body.classList.remove("on-title");
          this.titleOverlayEl.classList.add("hidden");
          this.screen = "playing";
          this.loadCase(index, false);
        },
        toggleMagnifyingGlass: () => {
          this.toggleMagnifyingGlass();
        },
        auditCase: () => {
          this.auditCase();
        }
      };
    }
  };
  document.addEventListener("DOMContentLoaded", () => {
    void document.fonts?.ready.finally(() => {
      new CorkboardChronologyGame();
    });
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvY2FzZXMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2JvYXJkQ2FudmFzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IE15c3RlcnlDYXNlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNWVNURVJZX0NBU0VTOiBNeXN0ZXJ5Q2FzZVtdID0gW1xuICB7XG4gICAgaWQ6ICdjbG9ja3dvcmstY29uc2VydmF0b3J5JyxcbiAgICBjYXNlTnVtYmVyOiAnQ0FTRSBJJyxcbiAgICB0aXRsZTogJ1RoZSBDbG9ja3dvcmsgQ29uc2VydmF0b3J5JyxcbiAgICBzdWJ0aXRsZTogJ0EgbG9ja2VkLXJvb20gdGhlZnQgYW1vbmcgYnJhc3Mgb3JjaGlkcycsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnTGluayBwbGFudGVkIGZvcmVzaGFkb3dpbmcgY2x1ZXMgdG8gdGhlaXIgbGF0ZXIgcGF5b2ZmcyBvbiB0aGUgVG9wIFJhaWwsIGFuZCBhbmNob3IgdGhlIHByZS1jbGltYXggZmxhc2hiYWNrIHRvIGl0cyB0cnVlIHBsYWNlIG9uIHRoZSBCb3R0b20gUmFpbC4nLFxuICAgIHBpbkJ1ZGdldDogNCxcbiAgICBuYXJyYXRpdmVDYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX24xJyxcbiAgICAgICAgcmFpbDogJ25hcnJhdGl2ZScsXG4gICAgICAgIGNvZGU6ICdDSC4gMDEnLFxuICAgICAgICB0aXRsZTogJ1RoZSBTdGFsbGVkIENoaW1lJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQ3VyYXRvciBWYW5jZSB3aW5kcyB0aGUgYnJvbnplIG9yY2hpZCBjbG9jayBhdCBkdXNrIGFuZCB3aXBlcyBhIGZhaW50IHNtZWFyIG9mIGJsdWUgY29iYWx0IG9pbCBvZmYgdGhlIGdsYXNzIGxhdGNoLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ1BMQU5URUQgQ0xVRScsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdBbiBvcmRpbmFyeSBzZW5zb3J5IGRldGFpbCBpbnRyb2R1Y2VkIGVhcmx5XHUyMDE0Y2hlY2sgd2hpY2ggbGF0ZXIgY2hhcHRlciBwYXlzIG9mZiB0aGlzIGJsdWUgY29iYWx0IG9pbC4nLFxuICAgICAgICB0ZW5zaW9uOiAyNixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfbjInLFxuICAgICAgICByYWlsOiAnbmFycmF0aXZlJyxcbiAgICAgICAgY29kZTogJ0NILiAwMicsXG4gICAgICAgIHRpdGxlOiAnVGhlIEVtcHR5IEJlbGwgSmFyJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQXQgbWlkbmlnaHQsIHRoZSBtZWNoYW5pY2FsIG5pZ2h0aW5nYWxlIHZhbmlzaGVzIGZyb20gaXRzIHNlYWxlZCBkb21lLiBObyB3aW5kb3cgb3IgbG9jayBzaG93cyBhbnkgc2lnbiBvZiBmb3JjZS4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdJTkNJVElORyBNWVNURVJZJyxcbiAgICAgICAgcGFjaW5nSGludDogJ0VzdGFibGlzaGVzIHRoZSBsb2NrZWQtcm9vbSBwdXp6bGUgYW5kIHJhaXNlcyBpbml0aWFsIG5hcnJhdGl2ZSB0ZW5zaW9uLicsXG4gICAgICAgIHRlbnNpb246IDU0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9uMycsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDAzJyxcbiAgICAgICAgdGl0bGU6ICdQYXJsb3IgQWxpYmlzJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQXBwcmVudGljZSBNaXJhIGluc2lzdHMgc2hlIG5ldmVyIGhlbGQgdGhlIGtleXMuIEhlciBjdWZmcyBhcmUgc3BvdGxlc3MsIHlldCBoZXIgZXllcyBkYXJ0IHR3aWNlIHRvd2FyZCB0aGUgaXJvbiBjaGltbmV5IGZsdWUuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnU1VCVExFIEZPUkVTSEFET1cnLFxuICAgICAgICBwYWNpbmdIaW50OiAnQSBiZWhhdmlvcmFsIHRlbGwgZHVyaW5nIHF1ZXN0aW9uaW5nXHUyMDE0d2F0Y2ggaG93IHRoaXMgdW5ub3RpY2VkIGVzY2FwZSByb3V0ZSBwYXlzIG9mZiBhdCB0aGUgY2xpbWF4LicsXG4gICAgICAgIHRlbnNpb246IDY2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9uNCcsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDA0IFx1MDBCNyBGTEFTSEJBQ0snLFxuICAgICAgICB0aXRsZTogJ1RocmVlIFdpbnRlcnMgQWdvJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQXMgdGhlIGluc3BlY3RvciB0dXJucyB0aGUgdmF1bHQgaGFuZGxlLCB0aGUgc2NlbmUgY3V0cyBiYWNrIHRocmVlIHllYXJzOiBWYW5jZSBmaXJlcyBNaXJhXHUyMDE5cyBtZW50b3IgYW5kIGxvY2tzIGF3YXkgaGlzIGJsdWVwcmludHMuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnUFJFLUNMSU1BWCBGTEFTSEJBQ0snLFxuICAgICAgICBwYWNpbmdIaW50OiAnSW50ZXJydXB0cyB0aGUgcGVhayBjbGlmZmhhbmdlciEgQW5jaG9yIHRoaXMgc2NlbmUgdG8gaXRzIHRydWUgY2hyb25vbG9naWNhbCBzbG90IG9uIHRoZSBCb3R0b20gUmFpbC4nLFxuICAgICAgICB0ZW5zaW9uOiA4NCxcbiAgICAgICAgaXNGbGFzaGJhY2s6IHRydWUsXG4gICAgICAgIGlzQ2xpbWF4UGVhazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfbjUnLFxuICAgICAgICByYWlsOiAnbmFycmF0aXZlJyxcbiAgICAgICAgY29kZTogJ0NILiAwNSBcdTAwQjcgQ0xJTUFYJyxcbiAgICAgICAgdGl0bGU6ICdDb2JhbHQgb24gdGhlIEdlYXJzJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnSW5zaWRlIHRoZSBzb290LWxpbmVkIHZhdWx0IGJlbmVhdGggdGhlIGZsdWUsIHRoZSBuaWdodGluZ2FsZVx1MjAxOXMgZ2VhcnMgZ2xlYW0gd2l0aCBNaXJhXHUyMDE5cyBzaWduYXR1cmUgYmx1ZSBjb2JhbHQgbHVicmljYW50LicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0NMSU1BWCAmIFBBWU9GRicsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdQYXlzIG9mZiBib3RoIHRoZSBDaGFwdGVyIDEgY29iYWx0IG9pbCBjbHVlIGFuZCB0aGUgQ2hhcHRlciAzIGNoaW1uZXkgZ2xhbmNlIGF0IHRoZSBzdG9yeVx1MjAxOXMgcGVhay4nLFxuICAgICAgICB0ZW5zaW9uOiA5NixcbiAgICAgICAgaXNDbGltYXhQZWFrOiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNocm9ub2xvZ2ljYWxDYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX3QxJyxcbiAgICAgICAgcmFpbDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBjb2RlOiAnMyBZUlMgQUdPJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgTWVudG9yXHUyMDE5cyBEaXNtaXNzYWwnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdDdXJhdG9yIFZhbmNlIGV4cGVscyBNaXJhXHUyMDE5cyBtZW50b3IgZnJvbSB0aGUgY29uc2VydmF0b3J5IGFuZCBzZWFscyBoaXMgb3JpZ2luYWwgbmlnaHRpbmdhbGUgc2NoZW1hdGljcyBpbnNpZGUgdGhlIGNsb2NrLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0VBUkxJRVNUIEJBQ0tTVE9SWScsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdIYXBwZW5lZCB5ZWFycyBiZWZvcmUgdGhlIHRoZWZ0XHUyMDE0dGhlIGF1dGhvciB3aXRoaGVsZCB0aGlzIGV2ZW50IHVudGlsIENoYXB0ZXIgNC4nLFxuICAgICAgICB0ZW5zaW9uOiAzMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfdDInLFxuICAgICAgICByYWlsOiAnY2hyb25vbG9naWNhbCcsXG4gICAgICAgIGNvZGU6ICcxODozMCcsXG4gICAgICAgIHRpdGxlOiAnT2lsIG9uIHRoZSBMYXRjaCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1doaWxlIHdpbmRpbmcgdGhlIGNvbnNlcnZhdG9yeSBjbG9jayBhdCBkdXNrLCBWYW5jZSBub3RpY2VzIGEgdHJhY2Ugb2YgYmx1ZSBjb2JhbHQgb2lsIGxlZnQgb24gdGhlIGxhdGNoLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0RBWSBPRiBUSEVGVCcsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdUcnVlIGNocm9ub2xvZ2ljYWwgc3RhcnQgb2YgdGhlIHByZXNlbnQtZGF5IGV2ZW5pbmcuJyxcbiAgICAgICAgdGVuc2lvbjogNDAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX3QzJyxcbiAgICAgICAgcmFpbDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBjb2RlOiAnMjM6NTUnLFxuICAgICAgICB0aXRsZTogJ1RoZSBDaGltbmV5IEV4dHJhY3Rpb24nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdUaGUgbWVjaGFuaWNhbCBuaWdodGluZ2FsZSBpcyBsaWZ0ZWQgZnJvbSB0aGUgZG9tZSBhbmQgbG93ZXJlZCBkb3duIHRoZSBpcm9uIGNoaW1uZXkgZmx1ZSB3aXRob3V0IGJyZWFraW5nIHRoZSBnbGFzcy4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdDUklNRSBPQ0NVUlMnLFxuICAgICAgICBwYWNpbmdIaW50OiAnVGhlIHRoZWZ0IGl0c2VsZiBvY2N1cnMganVzdCBiZWZvcmUgbWlkbmlnaHQuJyxcbiAgICAgICAgdGVuc2lvbjogNjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX3Q0JyxcbiAgICAgICAgcmFpbDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBjb2RlOiAnMDA6MzAnLFxuICAgICAgICB0aXRsZTogJ1F1ZXN0aW9uaW5nIGluIHRoZSBQYXJsb3InLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdUaGUgaW5zcGVjdG9yIGludGVydmlld3MgdGhlIGhvdXNlaG9sZCB3aGlsZSBNaXJhIGNvbmNlYWxzIGhlciBpbnZvbHZlbWVudCBhbmQgd2F0Y2hlcyB0aGUgY2hpbW5leS4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdJTlZFU1RJR0FUSU9OJyxcbiAgICAgICAgcGFjaW5nSGludDogJ0ltbWVkaWF0ZSBhZnRlcm1hdGggb2YgdGhlIGRpc2NvdmVyeS4nLFxuICAgICAgICB0ZW5zaW9uOiA3NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfdDUnLFxuICAgICAgICByYWlsOiAnY2hyb25vbG9naWNhbCcsXG4gICAgICAgIGNvZGU6ICcwMToxNScsXG4gICAgICAgIHRpdGxlOiAnVGhlIFZhdWx0IERpc2NvdmVyeScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1RoZSBpbnNwZWN0b3Igb3BlbnMgdGhlIHN1Yi1mbHVlIHZhdWx0IGFuZCBpZGVudGlmaWVzIE1pcmFcdTIwMTlzIGNvYmFsdCBvaWwgb24gdGhlIHJlY292ZXJlZCBuaWdodGluZ2FsZS4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdSRVNPTFVUSU9OJyxcbiAgICAgICAgcGFjaW5nSGludDogJ1RoZSBjaHJvbm9sb2dpY2FsIGVuZGluZyBhbGlnbnMgd2l0aCB0aGUgZmluYWwgbmFycmF0aXZlIGNoYXB0ZXIuJyxcbiAgICAgICAgdGVuc2lvbjogOTIsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVxdWlyZWRMaW5rczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX2xpbmtfY29iYWx0JyxcbiAgICAgICAga2luZDogJ2ZvcmVzaGFkb3dpbmcnLFxuICAgICAgICBmcm9tSWQ6ICdjMV9uMScsXG4gICAgICAgIHRvSWQ6ICdjMV9uNScsXG4gICAgICAgIGNvcnJlY3RQdXJwb3NlSWQ6ICdwYXlvZmZfY2x1ZScsXG4gICAgICAgIHB1cnBvc2VQcm9tcHQ6ICdXaHkgZGlkIHRoZSBhdXRob3IgbWVudGlvbiB0aGUgc21lYXIgb2YgYmx1ZSBjb2JhbHQgb2lsIGJhY2sgaW4gQ2hhcHRlciAxPycsXG4gICAgICAgIHB1cnBvc2VPcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ3BheW9mZl9jbHVlJywgbGFiZWw6ICdQbGFudCBhIHBoeXNpY2FsIGNsdWUgdGhhdCBwYXlzIG9mZiBhdCB0aGUgZmluYWwgcmV2ZWFsJyB9LFxuICAgICAgICAgIHsgaWQ6ICdyZWRfaGVycmluZycsIGxhYmVsOiAnQ3JlYXRlIGEgZmFsc2UgcmVkIGhlcnJpbmcgdG8gYmxhbWUgQ3VyYXRvciBWYW5jZScgfSxcbiAgICAgICAgICB7IGlkOiAnc2xvd19wYWNlJywgbGFiZWw6ICdTbG93IHRoZSBwYWNpbmcgd2l0aCB1bnJlbGF0ZWQgc2NlbmVyeSBkZXNjcmlwdGlvbicgfSxcbiAgICAgICAgXSxcbiAgICAgICAgcHVycG9zZUhpbnQ6ICdOb3RpY2UgaG93IHRoZSBleGFjdCBzYW1lIGJsdWUgY29iYWx0IG9pbCByZXR1cm5zIGluIENoYXB0ZXIgNSB0byBwcm92ZSB3aG8gaGFuZGxlZCB0aGUgZ2VhcnMuJyxcbiAgICAgICAgbm90ZToge1xuICAgICAgICAgIGlkOiAnbm90ZV9jMV9jb2JhbHQnLFxuICAgICAgICAgIHRpdGxlOiAnQ29iYWx0IFRyYWNlIChGb3Jlc2hhZG93aW5nKScsXG4gICAgICAgICAgYm9keTogJ0J5IHNsaXBwaW5nIHRoZSBibHVlIGNvYmFsdCBvaWwgaW50byBDaGFwdGVyIDEgYXMgYSBtaW5vciBtYWludGVuYW5jZSBkZXRhaWwsIHRoZSBhdXRob3IgZW5zdXJlcyBDaGFwdGVyIDVcdTIwMTlzIHByb29mIGZlZWxzIGZhaXIgYW5kIGVhcm5lZC4nLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9saW5rX2ZsdWUnLFxuICAgICAgICBraW5kOiAnZm9yZXNoYWRvd2luZycsXG4gICAgICAgIGZyb21JZDogJ2MxX24zJyxcbiAgICAgICAgdG9JZDogJ2MxX241JyxcbiAgICAgICAgY29ycmVjdFB1cnBvc2VJZDogJ2hpbnRfbWV0aG9kJyxcbiAgICAgICAgcHVycG9zZVByb21wdDogJ1doeSBkb2VzIENoYXB0ZXIgMyBoaWdobGlnaHQgTWlyYSBnbGFuY2luZyBhdCB0aGUgaXJvbiBjaGltbmV5IGZsdWU/JyxcbiAgICAgICAgcHVycG9zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnaGludF9tZXRob2QnLCBsYWJlbDogJ0ZvcmVzaGFkb3cgdGhlIGhpZGRlbiBlc2NhcGUgcm91dGUgYmVmb3JlIHRoZSBjbGltYXgnIH0sXG4gICAgICAgICAgeyBpZDogJ2NvbWljX3JlbGllZicsIGxhYmVsOiAnQWRkIGxpZ2h0aGVhcnRlZCBodW1vciBkdXJpbmcgYSB0ZW5zZSBpbnRlcnJvZ2F0aW9uJyB9LFxuICAgICAgICAgIHsgaWQ6ICdzZXR0aW5nX21vb2QnLCBsYWJlbDogJ1Nob3cgdGhhdCB0aGUgcGFybG9yIGZpcmVwbGFjZSBuZWVkcyBtb3JlIGNvYWwnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHB1cnBvc2VIaW50OiAnVGhpbmsgYWJvdXQgaG93IHRoZSBuaWdodGluZ2FsZSBsZWZ0IGEgbG9ja2VkIGdsYXNzIHJvb21cdTIwMTR3aGVyZSBpcyBpdCBmb3VuZCBpbiBDaGFwdGVyIDU/JyxcbiAgICAgICAgbm90ZToge1xuICAgICAgICAgIGlkOiAnbm90ZV9jMV9mbHVlJyxcbiAgICAgICAgICB0aXRsZTogJ1RoZSBDaGltbmV5IEdsYW5jZSAoTWV0aG9kIENsdWUpJyxcbiAgICAgICAgICBib2R5OiAnQSBzdWJ0bGUgcGh5c2ljYWwgaGFiaXQgZHVyaW5nIHF1ZXN0aW9uaW5nIHF1aWV0bHkgc29sdmVzIHRoZSBsb2NrZWQtcm9vbSBpbXBvc3NpYmlsaXR5IGJlZm9yZSB0aGUgaW5zcGVjdG9yIGV4cGxhaW5zIGl0LicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX2xpbmtfZmxhc2hiYWNrJyxcbiAgICAgICAga2luZDogJ2ZsYXNoYmFjaycsXG4gICAgICAgIGZyb21JZDogJ2MxX240JyxcbiAgICAgICAgdG9JZDogJ2MxX3QxJyxcbiAgICAgICAgY29ycmVjdFB1cnBvc2VJZDogJ21vdGl2ZV9zdXNwZW5zZScsXG4gICAgICAgIHB1cnBvc2VQcm9tcHQ6ICdXaHkgZGlkIHRoZSBhdXRob3IgaW5zZXJ0IHRoaXMgMy15ZWFyIGZsYXNoYmFjayByaWdodCBhcyB0aGUgdmF1bHQgZG9vciBvcGVucz8nLFxuICAgICAgICBwdXJwb3NlT3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdtb3RpdmVfc3VzcGVuc2UnLCBsYWJlbDogJ0J1aWxkIHN1c3BlbnNlIGF0IGEgY2xpZmZoYW5nZXIgd2hpbGUgZXhwbGFpbmluZyBNaXJhXHUyMDE5cyBtb3RpdmUnIH0sXG4gICAgICAgICAgeyBpZDogJ3JlZF9oZXJyaW5nJywgbGFiZWw6ICdEaXN0cmFjdCB0aGUgcmVhZGVyIHNvIHRoZXkgZm9yZ2V0IGFib3V0IHRoZSBzdG9sZW4gYmlyZCcgfSxcbiAgICAgICAgICB7IGlkOiAnY2hyb25vbG9neV9maXgnLCBsYWJlbDogJ0JlY2F1c2UgdGhlIGF1dGhvciBmb3Jnb3QgdG8gaW5jbHVkZSBpdCBpbiBDaGFwdGVyIDEnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHB1cnBvc2VIaW50OiAnTG9vayBhdCB0aGUgZXhhY3QgbW9tZW50IENoYXB0ZXIgNCBpbnRlcnJ1cHRzXHUyMDE0dGhlIHZhdWx0IGhhbmRsZSBpcyB0dXJuaW5nISBXaGF0IGRvZXMgaXQgZXhwbGFpbiBhYm91dCBNaXJhPycsXG4gICAgICAgIG5vdGU6IHtcbiAgICAgICAgICBpZDogJ25vdGVfYzFfZmxhc2hiYWNrJyxcbiAgICAgICAgICB0aXRsZTogJ0RlbGF5ZWQgTW90aXZlIChQcmUtQ2xpbWF4IEZsYXNoYmFjayknLFxuICAgICAgICAgIGJvZHk6ICdQYXVzaW5nIHJpZ2h0IGF0IHRoZSB2YXVsdCB0aHJlc2hvbGQgc3RyZXRjaGVzIHRoZSBjbGlmZmhhbmdlciB3aGlsZSByZXZlYWxpbmcgd2h5IE1pcmEgZmVsdCBkcml2ZW4gdG8gcmVjbGFpbSBoZXIgbWVudG9yXHUyMDE5cyB3b3JrLicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ2VuZXJpY0ZvcmVzaGFkb3dQdXJwb3NlczogW1xuICAgICAgeyBpZDogJ3BheW9mZl9jbHVlJywgbGFiZWw6ICdQbGFudCBhIHBoeXNpY2FsIGNsdWUgdGhhdCBwYXlzIG9mZiBhdCB0aGUgZmluYWwgcmV2ZWFsJyB9LFxuICAgICAgeyBpZDogJ2hpbnRfbWV0aG9kJywgbGFiZWw6ICdGb3Jlc2hhZG93IGEgaGlkZGVuIG1ldGhvZCBvciB0d2lzdCBsYXRlciBpbiB0aGUgc3RvcnknIH0sXG4gICAgICB7IGlkOiAncmVkX2hlcnJpbmcnLCBsYWJlbDogJ1BsYW50IGEgcmVkIGhlcnJpbmcgdG8gbWlzZGlyZWN0IHRoZSByZWFkZXInIH0sXG4gICAgXSxcbiAgICBnZW5lcmljRmxhc2hiYWNrUHVycG9zZXM6IFtcbiAgICAgIHsgaWQ6ICdtb3RpdmVfc3VzcGVuc2UnLCBsYWJlbDogJ0J1aWxkIHN1c3BlbnNlIGF0IGEgY2xpZmZoYW5nZXIgd2hpbGUgZXhwbGFpbmluZyBtb3RpdmUnIH0sXG4gICAgICB7IGlkOiAnYmFja3N0b3J5X2NvbnRleHQnLCBsYWJlbDogJ1JldmVhbCBhIGNoYXJhY3Rlclx1MjAxOXMgaGlkZGVuIGJhY2tzdG9yeSBmcm9tIGVhcmxpZXIgeWVhcnMnIH0sXG4gICAgICB7IGlkOiAncmVkX2hlcnJpbmcnLCBsYWJlbDogJ01pc2RpcmVjdCB0aGUgcmVhZGVyIHdpdGggYW4gdW5yZWxhdGVkIG1lbW9yeScgfSxcbiAgICBdLFxuICB9LFxuXG4gIHtcbiAgICBpZDogJ21pZG5pZ2h0LWV4cHJlc3MtbGVkZ2VyJyxcbiAgICBjYXNlTnVtYmVyOiAnQ0FTRSBJSScsXG4gICAgdGl0bGU6ICdUaGUgTWlkbmlnaHQgRXhwcmVzcyBMZWRnZXInLFxuICAgIHN1YnRpdGxlOiAnQSBibGFja291dCBoZWlzdCBhYm9hcmQgYSBzbm93Ym91bmQgc2xlZXBlciB0cmFpbicsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnVHJhY2UgdHdvIGVhcmx5IGNsdWVzIHBsYW50ZWQgaW4gdGhlIGRpbmluZyBjYXIgYW5kIGFuY2hvciBib3RoIG5vbi1saW5lYXIgZmxhc2hiYWNrcyB0byB0aGVpciB0cnVlIGNocm9ub2xvZ2ljYWwgbW9tZW50cy4nLFxuICAgIHBpbkJ1ZGdldDogNSxcbiAgICBuYXJyYXRpdmVDYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MyX24xJyxcbiAgICAgICAgcmFpbDogJ25hcnJhdGl2ZScsXG4gICAgICAgIGNvZGU6ICdDSC4gMDEnLFxuICAgICAgICB0aXRsZTogJ1RoZSBTbG93IFBvY2tldCBXYXRjaCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0F0IGJvYXJkaW5nLCBDb25kdWN0b3IgSGFsZSB0YXBzIGhpcyBjcmFja2VkIHBvY2tldCB3YXRjaCBhbmQgZ3J1bWJsZXMgdGhhdCBpdCBhbHdheXMgbG9zZXMgZm91ciBtaW51dGVzIGluIGZyZWV6aW5nIHdlYXRoZXIuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnUExBTlRFRCBDTFVFJyxcbiAgICAgICAgcGFjaW5nSGludDogJ1RpbWUgZGlzY3JlcGFuY3kgYWxlcnQhIFdhdGNoIGZvciBhIGxhdGVyIGFsaWJpIHRoYXQgZGVwZW5kcyBvbiBleGFjdCBtaW51dGVzLicsXG4gICAgICAgIHRlbnNpb246IDI0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9uMicsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDAyJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgQmVudCBCcmFzcyBUYWcnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdJbiB0aGUgZGluaW5nIGNhciwgQmFua2VyIFN0ZXJsaW5nIGxvY2tzIGhpcyBjaXBoZXIgbGVkZ2VyIGluIGEgdHJ1bmsgbWFya2VkIGJ5IGEgZGlzdGluY3RpdmUgYmVudCBicmFzcyBsdWdnYWdlIHRhZy4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdQTEFOVEVEIENMVUUnLFxuICAgICAgICBwYWNpbmdIaW50OiAnQSB2aXN1YWwgbWFya2VyIGludHJvZHVjZWQgZWFybHlcdTIwMTRzZWUgd2hlcmUgdGhhdCBiZW50IGJyYXNzIHRhZyByZWFwcGVhcnMuJyxcbiAgICAgICAgdGVuc2lvbjogNDIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX24zJyxcbiAgICAgICAgcmFpbDogJ25hcnJhdGl2ZScsXG4gICAgICAgIGNvZGU6ICdDSC4gMDMgXHUwMEI3IEZMQVNIQkFDSycsXG4gICAgICAgIHRpdGxlOiAnVGhlIFBsYXRmb3JtIEV4Y2hhbmdlJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnTWlkLWludmVzdGlnYXRpb24sIHRoZSBuYXJyYXRpdmUgZmxhc2hlcyBiYWNrIHR3byBob3VycyB0byB0aGUgc25vd3kgc3RhdGlvbjogYSB2ZWlsZWQgcGFzc2VuZ2VyIGJyaWJlcyBhIHBvcnRlciBmb3IgYSBkdXBsaWNhdGUgdHJ1bmsga2V5LicsXG4gICAgICAgIHBhY2luZ1RhZzogJ01JRC1TVE9SWSBGTEFTSEJBQ0snLFxuICAgICAgICBwYWNpbmdIaW50OiAnUmV2ZWFscyBob3cgdGhlIGNyaW1lIHdhcyBwcmVwYXJlZCBiZWZvcmUgZGVwYXJ0dXJlXHUyMDE0bGluayBpdCB0byBpdHMgdHJ1ZSBjaHJvbm9sb2dpY2FsIHNsb3QgYmVsb3cuJyxcbiAgICAgICAgdGVuc2lvbjogNjIsXG4gICAgICAgIGlzRmxhc2hiYWNrOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9uNCcsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDA0JyxcbiAgICAgICAgdGl0bGU6ICdCbGFja291dCBpbiBQaW5lIFR1bm5lbCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1RoZSBsYW1wcyBmbGlja2VyIG91dCBhdCAyMjowMC4gV2hlbiBsaWdodCByZXR1cm5zLCB0aGUgY2lwaGVyIGxlZGdlciBpcyBnb25lXHUyMDE0eWV0IEhhbGUgc3dlYXJzIGhlIHdhcyBwdW5jaGluZyB0aWNrZXRzIGluIENhciAzIGF0IDIyOjAwLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ1JJU0lORyBDUklTSVMnLFxuICAgICAgICBwYWNpbmdIaW50OiAnTm90aWNlIEhhbGVcdTIwMTlzIGV4YWN0IHRpbWVzdGFtcCBhbGliaSBkdXJpbmcgdGhlIGJsYWNrb3V0LicsXG4gICAgICAgIHRlbnNpb246IDc2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9uNScsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDA1IFx1MDBCNyBGTEFTSEJBQ0snLFxuICAgICAgICB0aXRsZTogJ1RoZSBGb3JlY2xvc2VkIFN0YXRpb24nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdSaWdodCBhcyB0aGUgZW1lcmdlbmN5IGJyYWtlIHNjcmVlY2hlcyBiZWZvcmUgdGhlIGJvcmRlciBicmlkZ2UsIHRoZSBzdG9yeSBmbGFzaGVzIGJhY2sgb25lIHllYXI6IFN0ZXJsaW5nXHUyMDE5cyBiYW5rIHJ1aW5lZCBIYWxlXHUyMDE5cyBmYW1pbHkgcmFpbCBsaW5lLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0NMSUZGSEFOR0VSIEZMQVNIQkFDSycsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdJbnNlcnRlZCBhdCBtYXhpbXVtIHRlbnNpb24gcmlnaHQgYmVmb3JlIHRoZSBjb25mcm9udGF0aW9uISBMaW5rIGl0IHRvIHRoZSBlYXJsaWVzdCBldmVudCBiZWxvdy4nLFxuICAgICAgICB0ZW5zaW9uOiA5MCxcbiAgICAgICAgaXNGbGFzaGJhY2s6IHRydWUsXG4gICAgICAgIGlzQ2xpbWF4UGVhazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfbjYnLFxuICAgICAgICByYWlsOiAnbmFycmF0aXZlJyxcbiAgICAgICAgY29kZTogJ0NILiAwNiBcdTAwQjcgQ0xJTUFYJyxcbiAgICAgICAgdGl0bGU6ICdGb3VyIE1pbnV0ZXMgVG9vIExhdGUnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdIYWxlXHUyMDE5cyBmb3VyLW1pbnV0ZS1zbG93IHdhdGNoIHNoYXR0ZXJzIGhpcyBhbGliaSwgYW5kIHRoZSBiZW50IGJyYXNzIHRhZyBpcyBmb3VuZCBjbGlwcGVkIGluc2lkZSBoaXMgY29hdCBiZXNpZGUgdGhlIHN0b2xlbiBsZWRnZXIuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnQ0xJTUFYICYgRE9VQkxFIFBBWU9GRicsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdCb3RoIENoYXB0ZXIgMVx1MjAxOXMgc2xvdyB3YXRjaCBhbmQgQ2hhcHRlciAyXHUyMDE5cyBiZW50IGJyYXNzIHRhZyBwYXkgb2ZmIHJpZ2h0IGhlcmUuJyxcbiAgICAgICAgdGVuc2lvbjogOTgsXG4gICAgICAgIGlzQ2xpbWF4UGVhazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaHJvbm9sb2dpY2FsQ2FyZHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl90MScsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzEgWVIgQUdPJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgQmFuayBGb3JlY2xvc3VyZScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0JhbmtlciBTdGVybGluZ1x1MjAxOXMgc3luZGljYXRlIHNlaXplcyBIYWxlXHUyMDE5cyBmYW1pbHkgZGVwb3QsIGxlYXZpbmcgSGFsZSBxdWlldGx5IHBsb3R0aW5nIHRvIGV4cG9zZSBTdGVybGluZ1x1MjAxOXMgaGlkZGVuIGRlYnRzLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0VBUkxJRVNUIEJBQ0tTVE9SWScsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdUaGUgdHJ1ZSBvcmlnaW4gb2YgdGhlIGN1bHByaXRcdTIwMTlzIGdydWRnZVx1MjAxNHdpdGhoZWxkIHVudGlsIENoYXB0ZXIgNS4nLFxuICAgICAgICB0ZW5zaW9uOiAyNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfdDInLFxuICAgICAgICByYWlsOiAnY2hyb25vbG9naWNhbCcsXG4gICAgICAgIGNvZGU6ICcxOTo0MCcsXG4gICAgICAgIHRpdGxlOiAnQnJpYmUgb24gdGhlIFBsYXRmb3JtJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnQmVmb3JlIGRlcGFydHVyZSwgYW4gYWNjb21wbGljZSBhY3F1aXJlcyBhIGR1cGxpY2F0ZSB0cnVuayBrZXkgb24gdGhlIHNub3d5IGJvYXJkaW5nIHBsYXRmb3JtLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ1BSRS1ERVBBUlRVUkUgUFJFUCcsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdIYXBwZW5lZCB0d28gaG91cnMgYmVmb3JlIHRoZSB0dW5uZWwgYmxhY2tvdXQuJyxcbiAgICAgICAgdGVuc2lvbjogNDUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX3QzJyxcbiAgICAgICAgcmFpbDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBjb2RlOiAnMjA6MTAnLFxuICAgICAgICB0aXRsZTogJ0JvYXJkaW5nICYgV2F0Y2ggQ2hlY2snLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdIYWxlIGNvbXBsYWlucyBhYm91dCBoaXMgc2xvdyBwb2NrZXQgd2F0Y2ggd2hpbGUgd2VsY29taW5nIHBhc3NlbmdlcnMgYWJvYXJkIHRoZSBNaWRuaWdodCBFeHByZXNzLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0RFUEFSVFVSRScsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdPcGVuaW5nIHNjZW5lIGluIHByZXNlbnQtZGF5IHRyYWluIHRpbWUuJyxcbiAgICAgICAgdGVuc2lvbjogNTAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX3Q0JyxcbiAgICAgICAgcmFpbDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBjb2RlOiAnMjE6MTUnLFxuICAgICAgICB0aXRsZTogJ0xvY2tpbmcgdGhlIExlZGdlcicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1N0ZXJsaW5nIHNlY3VyZXMgdGhlIGNpcGhlciBsZWRnZXIgaW5zaWRlIHRoZSB0cnVuayB3aXRoIHRoZSBiZW50IGJyYXNzIGx1Z2dhZ2UgdGFnLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0RJTklORyBDQVInLFxuICAgICAgICBwYWNpbmdIaW50OiAnU2V0cyB0aGUgdGFyZ2V0IG9iamVjdCBpbiBwbGFjZS4nLFxuICAgICAgICB0ZW5zaW9uOiA2MCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfdDUnLFxuICAgICAgICByYWlsOiAnY2hyb25vbG9naWNhbCcsXG4gICAgICAgIGNvZGU6ICcyMjowMCcsXG4gICAgICAgIHRpdGxlOiAnVGhlIFR1bm5lbCBUaGVmdCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1VuZGVyIGNvdmVyIG9mIHRoZSBQaW5lIFR1bm5lbCBibGFja291dCwgdGhlIGxlZGdlciBpcyBzd2FwcGVkIHdoaWxlIEhhbGUgdXNlcyBoaXMgc2xvdyB3YXRjaCB0byBzdGFnZSBhbiBhbGliaS4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdDUklNRSBPQ0NVUlMnLFxuICAgICAgICBwYWNpbmdIaW50OiAnVGhlIHRoZWZ0IHRha2VzIHBsYWNlIGluIHRvdGFsIGRhcmtuZXNzLicsXG4gICAgICAgIHRlbnNpb246IDgyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl90NicsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzIyOjQ1JyxcbiAgICAgICAgdGl0bGU6ICdDb25mcm9udGF0aW9uIGF0IHRoZSBCcmlkZ2UnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdBcyB0aGUgdHJhaW4gaGFsdHMgYXQgdGhlIGJvcmRlciBicmlkZ2UsIHRoZSBkZXRlY3RpdmUgZXhwb3NlcyB0aGUgZm91ci1taW51dGUgZ2FwIGFuZCByZWNvdmVycyB0aGUgYmVudCB0YWcuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnUkVTT0xVVElPTicsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdDaHJvbm9sb2dpY2FsIGZpbmFsZS4nLFxuICAgICAgICB0ZW5zaW9uOiA5NSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXF1aXJlZExpbmtzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfbGlua193YXRjaCcsXG4gICAgICAgIGtpbmQ6ICdmb3Jlc2hhZG93aW5nJyxcbiAgICAgICAgZnJvbUlkOiAnYzJfbjEnLFxuICAgICAgICB0b0lkOiAnYzJfbjYnLFxuICAgICAgICBjb3JyZWN0UHVycG9zZUlkOiAnYnJlYWtfYWxpYmknLFxuICAgICAgICBwdXJwb3NlUHJvbXB0OiAnV2h5IGRpZCB0aGUgYXV0aG9yIGVzdGFibGlzaCBIYWxlXHUyMDE5cyA0LW1pbnV0ZS1zbG93IHBvY2tldCB3YXRjaCBpbiBDaGFwdGVyIDE/JyxcbiAgICAgICAgcHVycG9zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnYnJlYWtfYWxpYmknLCBsYWJlbDogJ0ZvcmVzaGFkb3cgdGhlIGV4YWN0IGZsYXcgdGhhdCBicmVha3MgaGlzIGFsaWJpIGluIENoYXB0ZXIgNicgfSxcbiAgICAgICAgICB7IGlkOiAnd2VhdGhlcl9kZXRhaWwnLCBsYWJlbDogJ1NpbXBseSBlbXBoYXNpemUgaG93IGNvbGQgdGhlIHNub3dzdG9ybSBpcyBvdXRzaWRlJyB9LFxuICAgICAgICAgIHsgaWQ6ICdyZWRfaGVycmluZycsIGxhYmVsOiAnTWlzbGVhZCByZWFkZXJzIGludG8gc3VzcGVjdGluZyB0aGUgdHJhaW4gZW5naW5lZXInIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHB1cnBvc2VIaW50OiAnQSBmb3VyLW1pbnV0ZSBkaXNjcmVwYW5jeSBzZWVtcyB0cml2aWFsIGluIENoYXB0ZXIgMSwgdW50aWwgYW4gYWxpYmkgZGVwZW5kcyBvbiB0aGUgZXhhY3QgbWludXRlIGluIENoYXB0ZXIgNi4nLFxuICAgICAgICBub3RlOiB7XG4gICAgICAgICAgaWQ6ICdub3RlX2MyX3dhdGNoJyxcbiAgICAgICAgICB0aXRsZTogJ0Nsb2Nrd29yayBBbGliaSAoRm9yZXNoYWRvd2luZyknLFxuICAgICAgICAgIGJvZHk6ICdQbGFudGluZyB0aGUgZmF1bHR5IHdhdGNoIGR1cmluZyBjYXN1YWwgYm9hcmRpbmcgZGlhbG9ndWUgbWFrZXMgdGhlIGRldGVjdGl2ZVx1MjAxOXMgZmluYWwgbWF0aCBmZWVsIGxpa2UgYW4gZWFybmVkIFwiYWhhIVwiIG1vbWVudC4nLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9saW5rX3RhZycsXG4gICAgICAgIGtpbmQ6ICdmb3Jlc2hhZG93aW5nJyxcbiAgICAgICAgZnJvbUlkOiAnYzJfbjInLFxuICAgICAgICB0b0lkOiAnYzJfbjYnLFxuICAgICAgICBjb3JyZWN0UHVycG9zZUlkOiAndHJhY2tfb2JqZWN0JyxcbiAgICAgICAgcHVycG9zZVByb21wdDogJ1doeSBkb2VzIENoYXB0ZXIgMiB6b29tIGluIG9uIHRoZSBiZW50IGJyYXNzIGx1Z2dhZ2UgdGFnPycsXG4gICAgICAgIHB1cnBvc2VPcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ3RyYWNrX29iamVjdCcsIGxhYmVsOiAnRXN0YWJsaXNoIGEgcmVjb2duaXphYmxlIHZpc3VhbCBjbHVlIHRoYXQgcmVzdXJmYWNlcyBhdCB0aGUgY2xpbWF4JyB9LFxuICAgICAgICAgIHsgaWQ6ICdjaGFyYWN0ZXJfcXVpcmsnLCBsYWJlbDogJ1Nob3cgdGhhdCBCYW5rZXIgU3RlcmxpbmcgaXMgY2FyZWxlc3Mgd2l0aCBoaXMgYmVsb25naW5ncycgfSxcbiAgICAgICAgICB7IGlkOiAncGFjaW5nX2JyYWtlJywgbGFiZWw6ICdQYXVzZSB0aGUgYWN0aW9uIHRvIGRlc2NyaWJlIGRpbmluZyBjYXIgZGVjb3InIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHB1cnBvc2VIaW50OiAnTG9vayBhdCB3aGF0IHBoeXNpY2FsIGl0ZW0gbGlua3MgdGhlIHN0b2xlbiB0cnVuayBkaXJlY3RseSB0byBIYWxlXHUyMDE5cyBjb2F0IGluIENoYXB0ZXIgNi4nLFxuICAgICAgICBub3RlOiB7XG4gICAgICAgICAgaWQ6ICdub3RlX2MyX3RhZycsXG4gICAgICAgICAgdGl0bGU6ICdUaGUgQmVudCBCcmFzcyBUYWcgKFZpc3VhbCBBbmNob3IpJyxcbiAgICAgICAgICBib2R5OiAnR2l2aW5nIGEgcGxhaW4gb2JqZWN0IG9uZSB1bmZvcmdldHRhYmxlIGZsYXdcdTIwMTRhIGJlbnQgY29ybmVyXHUyMDE0bGV0cyB0aGUgcmVhZGVyIGluc3RhbnRseSByZWNvZ25pemUgaXQgd2hlbiBpdCByZWFwcGVhcnMuJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfbGlua19wbGF0Zm9ybScsXG4gICAgICAgIGtpbmQ6ICdmbGFzaGJhY2snLFxuICAgICAgICBmcm9tSWQ6ICdjMl9uMycsXG4gICAgICAgIHRvSWQ6ICdjMl90MicsXG4gICAgICAgIGNvcnJlY3RQdXJwb3NlSWQ6ICdyZXZlYWxfcHJlcCcsXG4gICAgICAgIHB1cnBvc2VQcm9tcHQ6ICdXaHkgZG9lcyB0aGUgYXV0aG9yIGluc2VydCB0aGUgcGxhdGZvcm0gYnJpYmUgZmxhc2hiYWNrIGluIENoYXB0ZXIgMz8nLFxuICAgICAgICBwdXJwb3NlT3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdyZXZlYWxfcHJlcCcsIGxhYmVsOiAnUmV2ZWFsIGhvdyB0aGUgY3VscHJpdCBwcmVwYXJlZCB0aGUgdGhlZnQgd2l0aG91dCBuYW1pbmcgdGhlbSB5ZXQnIH0sXG4gICAgICAgICAgeyBpZDogJ2VuZF9teXN0ZXJ5JywgbGFiZWw6ICdJbW1lZGlhdGVseSBzb2x2ZSB0aGUgZW50aXJlIG15c3RlcnkgaGFsZndheSB0aHJvdWdoIHRoZSBib29rJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjb21pY19zaGlmdCcsIGxhYmVsOiAnTGlnaHRlbiB0aGUgbW9vZCB3aXRoIGEgYnVzdGxpbmcgdHJhaW4gc3RhdGlvbiBzY2VuZScgfSxcbiAgICAgICAgXSxcbiAgICAgICAgcHVycG9zZUhpbnQ6ICdOb3RpY2UgdGhlIHBhc3NlbmdlciBpcyBcInZlaWxlZFwiXHUyMDE0aXQgc2hvd3MgdGhlIG1ldGhvZCBvZiBlbnRyeSB3aGlsZSBrZWVwaW5nIHRoZSBjdWxwcml0XHUyMDE5cyBpZGVudGl0eSBoaWRkZW4hJyxcbiAgICAgICAgbm90ZToge1xuICAgICAgICAgIGlkOiAnbm90ZV9jMl9wbGF0Zm9ybScsXG4gICAgICAgICAgdGl0bGU6ICdWZWlsZWQgUHJlcGFyYXRpb24gKE1pZC1TdG9yeSBGbGFzaGJhY2spJyxcbiAgICAgICAgICBib2R5OiAnUmV2ZWFsaW5nIHRoZSBkdXBsaWNhdGUga2V5IG1pZC1zdG9yeSBlc2NhbGF0ZXMgdGhlIHB1enpsZVx1MjAxNHJlYWRlcnMgbm93IGtub3cgaXQgd2FzIHByZW1lZGl0YXRlZCwgcmFpc2luZyB0ZW5zaW9uIGZvciB0aGUgYmxhY2tvdXQuJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfbGlua19mb3JlY2xvc3VyZScsXG4gICAgICAgIGtpbmQ6ICdmbGFzaGJhY2snLFxuICAgICAgICBmcm9tSWQ6ICdjMl9uNScsXG4gICAgICAgIHRvSWQ6ICdjMl90MScsXG4gICAgICAgIGNvcnJlY3RQdXJwb3NlSWQ6ICdjbGltYXhfbW90aXZlJyxcbiAgICAgICAgcHVycG9zZVByb21wdDogJ1doeSBpcyB0aGUgMS15ZWFyLWFnbyBmb3JlY2xvc3VyZSBmbGFzaGJhY2sgcGxhY2VkIHJpZ2h0IGFzIHRoZSBlbWVyZ2VuY3kgYnJha2VzIHNjcmVlY2g/JyxcbiAgICAgICAgcHVycG9zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnY2xpbWF4X21vdGl2ZScsIGxhYmVsOiAnSGVpZ2h0ZW4gY2xpZmZoYW5nZXIgc3VzcGVuc2Ugd2hpbGUgZXhwb3NpbmcgSGFsZVx1MjAxOXMgaGlkZGVuIG1vdGl2ZScgfSxcbiAgICAgICAgICB7IGlkOiAnZmlsbGVyX3NjZW5lJywgbGFiZWw6ICdGaWxsIGV4dHJhIHBhZ2VzIGJlZm9yZSB0aGUgdHJhaW4gYXJyaXZlcyBhdCB0aGUgc3RhdGlvbicgfSxcbiAgICAgICAgICB7IGlkOiAncmVkX2hlcnJpbmcnLCBsYWJlbDogJ0NvbnZpbmNlIHRoZSByZWFkZXIgdGhhdCBCYW5rZXIgU3RlcmxpbmcgaXMgaW5ub2NlbnQnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHB1cnBvc2VIaW50OiAnQ3V0dGluZyBhd2F5IGR1cmluZyBzY3JlZWNoaW5nIGJyYWtlcyBzdHJldGNoZXMgdGhlIGNsaW1heCBhbmQgZXhwbGFpbnMgKndoeSogSGFsZSB0YXJnZXRlZCBTdGVybGluZy4nLFxuICAgICAgICBub3RlOiB7XG4gICAgICAgICAgaWQ6ICdub3RlX2MyX2ZvcmVjbG9zdXJlJyxcbiAgICAgICAgICB0aXRsZTogJ0JyYWtlcyAmIEJhY2tzdG9yeSAoQ2xpZmZoYW5nZXIgUGFjaW5nKScsXG4gICAgICAgICAgYm9keTogJ1NwbGl0dGluZyB0aGUgYnJha2Utc2NyZWVjaCBjbGltYXggd2l0aCBhIHllYXItb2xkIGJldHJheWFsIHRyYW5zZm9ybXMgYSBzaW1wbGUgdGhlZnQgaW50byBhIGRlZXBseSBwZXJzb25hbCBjb25mcm9udGF0aW9uLicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ2VuZXJpY0ZvcmVzaGFkb3dQdXJwb3NlczogW1xuICAgICAgeyBpZDogJ2JyZWFrX2FsaWJpJywgbGFiZWw6ICdGb3Jlc2hhZG93IGEgZmxhdyB0aGF0IGJyZWFrcyBhbiBhbGliaSBsYXRlcicgfSxcbiAgICAgIHsgaWQ6ICd0cmFja19vYmplY3QnLCBsYWJlbDogJ0VzdGFibGlzaCBhIHBoeXNpY2FsIGNsdWUgdGhhdCBwYXlzIG9mZiBhdCB0aGUgY2xpbWF4JyB9LFxuICAgICAgeyBpZDogJ3JlZF9oZXJyaW5nJywgbGFiZWw6ICdQbGFudCBhIHJlZCBoZXJyaW5nIHRvIG1pc2RpcmVjdCB0aGUgcmVhZGVyJyB9LFxuICAgIF0sXG4gICAgZ2VuZXJpY0ZsYXNoYmFja1B1cnBvc2VzOiBbXG4gICAgICB7IGlkOiAnY2xpbWF4X21vdGl2ZScsIGxhYmVsOiAnSGVpZ2h0ZW4gY2xpZmZoYW5nZXIgc3VzcGVuc2Ugd2hpbGUgZXhwb3NpbmcgYSBtb3RpdmUnIH0sXG4gICAgICB7IGlkOiAncmV2ZWFsX3ByZXAnLCBsYWJlbDogJ1JldmVhbCBob3cgdGhlIGNyaW1lIHdhcyBwcmVwYXJlZCBiZWZvcmUgdGhlIHN0b3J5IGJlZ2FuJyB9LFxuICAgICAgeyBpZDogJ3JlZF9oZXJyaW5nJywgbGFiZWw6ICdEaXN0cmFjdCB0aGUgcmVhZGVyIHdpdGggYW4gdW5yZWxhdGVkIG1lbW9yeScgfSxcbiAgICBdLFxuICB9LFxuXG4gIHtcbiAgICBpZDogJ2xpZ2h0aG91c2UtY2lwaGVyJyxcbiAgICBjYXNlTnVtYmVyOiAnQ0FTRSBJSUknLFxuICAgIHRpdGxlOiAnVGhlIExpZ2h0aG91c2UgS2VlcGVyXHUyMDE5cyBDaXBoZXInLFxuICAgIHN1YnRpdGxlOiAnQSBmYWxzZSBzaWduYWwgZmxhc2hlZCBhY3Jvc3MgYSBzdG9ybXkgc3RyYWl0JyxcbiAgICBicmllZmluZzpcbiAgICAgICdXaXRoIDcgbmFycmF0aXZlIHNjZW5lcyBhbmQgb25seSA1IGFtYmVyIHBpbnMsIHNlcGFyYXRlIHRoZSB0cnVlIHN0cnVjdHVyYWwgY2x1ZXMgZnJvbSBzdG9ybS1uaWdodCBkaXN0cmFjdGlvbnMgYW5kIG1hcCBib3RoIGZsYXNoYmFja3MuJyxcbiAgICBwaW5CdWRnZXQ6IDUsXG4gICAgbmFycmF0aXZlQ2FyZHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19uMScsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDAxJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgTWlzc2luZyBSZWQgTGVucycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0F0IHN1bnNldCwgSW5zcGVjdG9yIFdyZW4gaW5zcGVjdHMgdGhlIGxhbnRlcm4gcm9vbSBhbmQgbm90aWNlcyB0aGUgc3BhcmUgY3JpbXNvbiBzdG9ybS13YXJuaW5nIHBhbmUgaXMgbWlzc2luZyBmcm9tIGl0cyByYWNrLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ1BMQU5URUQgQ0xVRScsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdBIG1pc3NpbmcgcGllY2Ugb2Ygc2FmZXR5IGVxdWlwbWVudCBpbiBDaGFwdGVyIDFcdTIwMTR0cmFjayB3aGVyZSBjcmltc29uIGxpZ2h0IHR1cm5zIHVwIGxhdGVyLicsXG4gICAgICAgIHRlbnNpb246IDI4LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19uMicsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDAyJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgUGhhbnRvbSBNb3JzZScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0R1cmluZyB0aGUgbWlkbmlnaHQgZ2FsZSwgdGhlIGhhcmJvciBtYXN0ZXIgbG9ncyBhbiB1bmF1dGhvcml6ZWQgc2h1dHRlciBjb2RlIGZsYXNoaW5nIHRvd2FyZCB0aGUgcmVlZnNcdTIwMTR5ZXQgdGhlIGxpZ2h0aG91c2UgbG9nYm9vayBpcyBibGFuay4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdJTkNJVElORyBDUklTSVMnLFxuICAgICAgICBwYWNpbmdIaW50OiAnVGhlIGNlbnRyYWwgbXlzdGVyeSBraWNrcyBvZmYgaW4gdGhlIHN0b3JtLicsXG4gICAgICAgIHRlbnNpb246IDUyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19uMycsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDAzJyxcbiAgICAgICAgdGl0bGU6ICdTYWx0IG9uIHRoZSBCcmFzcyBLZXknLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdEZXB1dHkgS2VlcGVyIENvcmluIGNsYWltcyBoZSBzbGVwdCBkb3duc3RhaXJzIGFsbCBuaWdodCwgYnV0IFdyZW4gc3BvdHMgZnJlc2ggc2VhLXNhbHQgY3J1c3Qgb24gaGlzIGRyeSB3b29sIGdsb3Zlcy4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdQTEFOVEVEIENMVUUnLFxuICAgICAgICBwYWNpbmdIaW50OiAnV2h5IHdvdWxkIGRyeSBpbmRvb3IgZ2xvdmVzIGNhcnJ5IGZyZXNoIHNlYS1zYWx0IHNwcmF5PyBMb29rIGZvciB0aGUgcm9vZnRvcCBwYXlvZmYuJyxcbiAgICAgICAgdGVuc2lvbjogNjQsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX240JyxcbiAgICAgICAgcmFpbDogJ25hcnJhdGl2ZScsXG4gICAgICAgIGNvZGU6ICdDSC4gMDQgXHUwMEI3IEZMQVNIQkFDSycsXG4gICAgICAgIHRpdGxlOiAnVGhlIEhhcmJvciBMZWRnZXInLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdUaGUgY2hhcHRlciBqdW1wcyBiYWNrIHR3byBkYXlzIHRvIHRoZSBjb2FzdGFsIHRhdmVybjogYSBzbXVnZ2xlciBjYXB0YWluIHBheXMgYSBjbG9ha2VkIHNpZ25hbG1hbiB0byBndWlkZSBoaXMgc2hpcCBwYXN0IHRoZSBwYXRyb2wuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnUExPVCBGTEFTSEJBQ0snLFxuICAgICAgICBwYWNpbmdIaW50OiAnRXhwbGFpbnMgdGhlIHNlY3JldCBhZ3JlZW1lbnQgYmVoaW5kIHRoZSBmYWxzZSBzaWduYWxcdTIwMTRhbmNob3IgaXQgdG8gaXRzIGNocm9ub2xvZ2ljYWwgc2xvdCBiZWxvdy4nLFxuICAgICAgICB0ZW5zaW9uOiA3MixcbiAgICAgICAgaXNGbGFzaGJhY2s6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX241JyxcbiAgICAgICAgcmFpbDogJ25hcnJhdGl2ZScsXG4gICAgICAgIGNvZGU6ICdDSC4gMDUnLFxuICAgICAgICB0aXRsZTogJ1N0ZXBzIG9uIHRoZSBTcGlyYWwgU3RhaXInLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdXcmVuIGNsaW1icyB0b3dhcmQgdGhlIGxvY2tlZCBsYW50ZXJuIGdhbGxlcnkgYXMgdGh1bmRlciByYXR0bGVzIHRoZSBpcm9uIGRvb3IuIFNvbWVvbmUgaXMgc3RpbGwgbW92aW5nIG9uIHRoZSBvdXRlciBjYXR3YWxrLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0NMSUZGSEFOR0VSIFNQSUtFJyxcbiAgICAgICAgcGFjaW5nSGludDogJ1B1cmUgcmlzaW5nIHRlbnNpb24gbGVhZGluZyBkaXJlY3RseSBpbnRvIHRoZSBpbnRlcnJ1cHRlZCBjbGltYXguJyxcbiAgICAgICAgdGVuc2lvbjogODYsXG4gICAgICAgIGlzQ2xpbWF4UGVhazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfbjYnLFxuICAgICAgICByYWlsOiAnbmFycmF0aXZlJyxcbiAgICAgICAgY29kZTogJ0NILiAwNiBcdTAwQjcgRkxBU0hCQUNLJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgV3JlY2sgb2YgdGhlIEhhbGN5b24nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdKdXN0IGFzIFdyZW4gdW5ib2x0cyB0aGUgZ2FsbGVyeSBkb29yLCB0aGUgc3RvcnkgZmxhc2hlcyBiYWNrIHRlbiB5ZWFyczogdGhlIHBhdHJvbCBhYmFuZG9uZWQgQ29yaW5cdTIwMTlzIGZhdGhlclx1MjAxOXMgc2hpcCBkdXJpbmcgYSBzdG9ybS4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdQUkUtQ0xJTUFYIEZMQVNIQkFDSycsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdJbnNlcnRlZCByaWdodCBhdCB0aGUgZG9vci11bmJvbHRpbmcgY2xpZmZoYW5nZXIhIEFuY2hvciBpdCB0byB0aGUgZWFybGllc3QgZXZlbnQgb24gdGhlIEJvdHRvbSBSYWlsLicsXG4gICAgICAgIHRlbnNpb246IDkyLFxuICAgICAgICBpc0ZsYXNoYmFjazogdHJ1ZSxcbiAgICAgICAgaXNDbGltYXhQZWFrOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19uNycsXG4gICAgICAgIHJhaWw6ICduYXJyYXRpdmUnLFxuICAgICAgICBjb2RlOiAnQ0guIDA3IFx1MDBCNyBDTElNQVgnLFxuICAgICAgICB0aXRsZTogJ0NyaW1zb24gaW4gdGhlIEdhbGUnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdPbiB0aGUgc3ByYXktbGFzaGVkIG91dGVyIGNhdHdhbGssIFdyZW4gY2F0Y2hlcyBDb3JpbiBoaWRpbmcgdGhlIHN0b2xlbiByZWQgc3Rvcm0gbGVuc1x1MjAxNHByb3ZpbmcgaGUgYnJhdmVkIHRoZSBzZWEgc3ByYXkgdG8gZmxhc2ggdGhlIGNvZGUuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnQ0xJTUFYICYgUkVTT0xVVElPTicsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdQYXlzIG9mZiBib3RoIHRoZSBDaGFwdGVyIDEgbWlzc2luZyByZWQgbGVucyBhbmQgdGhlIENoYXB0ZXIgMyBzZWEtc2FsdCBnbG92ZXMhJyxcbiAgICAgICAgdGVuc2lvbjogOTksXG4gICAgICAgIGlzQ2xpbWF4UGVhazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaHJvbm9sb2dpY2FsQ2FyZHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM190MScsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzEwIFlSUyBBR08nLFxuICAgICAgICB0aXRsZTogJ1RoZSBIYWxjeW9uIFNoaXB3cmVjaycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0NvYXN0YWwgcGF0cm9sIGJvYXRzIHR1cm4gYmFjayBmcm9tIGEgZ2FsZSwgbGVhdmluZyBDb3Jpblx1MjAxOXMgZmF0aGVyXHUyMDE5cyB2ZXNzZWwgdG8gc2luayBhbmQgZnVlbGluZyBDb3Jpblx1MjAxOXMgcmVzZW50bWVudC4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdFQVJMSUVTVCBCQUNLU1RPUlknLFxuICAgICAgICBwYWNpbmdIaW50OiAnVGhlIGRlY2FkZS1vbGQgdHJhZ2VkeSBoZWxkIGJhY2sgdW50aWwgQ2hhcHRlciA2LicsXG4gICAgICAgIHRlbnNpb246IDI2LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM190MicsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzIgREFZUyBBR08nLFxuICAgICAgICB0aXRsZTogJ1RoZSBUYXZlcm4gQmFyZ2FpbicsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0Egc211Z2dsZXIgY2FwdGFpbiBoaXJlcyBhIGNsb2FrZWQgbGlnaHRob3VzZSBpbnNpZGVyIHRvIGZsYXNoIGEgc2VjcmV0IGNyaW1zb24gc2lnbmFsIGR1cmluZyB0aGUgY29taW5nIHN0b3JtLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ0NPTlNQSVJBQ1kgQkVHSU5TJyxcbiAgICAgICAgcGFjaW5nSGludDogJ09jY3VycmVkIHR3byBuaWdodHMgYmVmb3JlIHRoZSBzdG9ybS4nLFxuICAgICAgICB0ZW5zaW9uOiA0NCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfdDMnLFxuICAgICAgICByYWlsOiAnY2hyb25vbG9naWNhbCcsXG4gICAgICAgIGNvZGU6ICcxODowMCcsXG4gICAgICAgIHRpdGxlOiAnU3Vuc2V0IEluc3BlY3Rpb24nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdJbnNwZWN0b3IgV3JlbiBpbnNwZWN0cyB0aGUgbGFudGVybiByb29tIGFuZCBub3RlcyB0aGUgbWlzc2luZyBjcmltc29uIHN0b3JtLXdhcm5pbmcgcGFuZS4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdEVVNLJyxcbiAgICAgICAgcGFjaW5nSGludDogJ0ZpcnN0IHByZXNlbnQtZGF5IHNjZW5lLicsXG4gICAgICAgIHRlbnNpb246IDUwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM190NCcsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzIzOjMwJyxcbiAgICAgICAgdGl0bGU6ICdUaGUgVW5hdXRob3JpemVkIFNpZ25hbCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0NvcmluIHNsaXBzIG9udG8gdGhlIHNwcmF5LXNvYWtlZCBjYXR3YWxrIHdpdGggdGhlIHJlZCBwYW5lIGFuZCBmbGFzaGVzIHRoZSBzaHV0dGVyIGNpcGhlciB0byB0aGUgc211Z2dsZXIgc2hpcC4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdDUklNRSBPQ0NVUlMnLFxuICAgICAgICBwYWNpbmdIaW50OiAnVGhlIHNpZ25hbCBpcyBzZW50IGR1cmluZyBwZWFrIHN0b3JtIHdpbmRzLicsXG4gICAgICAgIHRlbnNpb246IDc0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM190NScsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzAwOjIwJyxcbiAgICAgICAgdGl0bGU6ICdRdWVzdGlvbmluZyBCZWxvdycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1dyZW4gY2hlY2tzIHRoZSBibGFuayBsb2dib29rIGFuZCBub3RpY2VzIGZyZXNoIHNlYS1zYWx0IGRyeWluZyBvbiBDb3Jpblx1MjAxOXMgd29vbCBnbG92ZXMuJyxcbiAgICAgICAgcGFjaW5nVGFnOiAnSU5WRVNUSUdBVElPTicsXG4gICAgICAgIHBhY2luZ0hpbnQ6ICdDbHVlIGdhdGhlcmVkIHJpZ2h0IGFmdGVyIHRoZSBzaWduYWwgc3RvcHMuJyxcbiAgICAgICAgdGVuc2lvbjogODAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX3Q2JyxcbiAgICAgICAgcmFpbDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBjb2RlOiAnMDA6NTAnLFxuICAgICAgICB0aXRsZTogJ0FzY2VudCB0byB0aGUgR2FsbGVyeScsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0hlYXJpbmcgbW92ZW1lbnQgYWJvdmUsIFdyZW4gY2xpbWJzIHRoZSBzcGlyYWwgc3RhaXIgYW5kIHVuYm9sdHMgdGhlIGlyb24gZ2FsbGVyeSBkb29yLicsXG4gICAgICAgIHBhY2luZ1RhZzogJ1BVUlNVSVQnLFxuICAgICAgICBwYWNpbmdIaW50OiAnTGVhZHMgc3RyYWlnaHQgaW50byB0aGUgY2F0d2FsayBjb25mcm9udGF0aW9uLicsXG4gICAgICAgIHRlbnNpb246IDg4LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM190NycsXG4gICAgICAgIHJhaWw6ICdjaHJvbm9sb2dpY2FsJyxcbiAgICAgICAgY29kZTogJzAxOjA1JyxcbiAgICAgICAgdGl0bGU6ICdDYXB0dXJlIG9uIHRoZSBDYXR3YWxrJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnV3JlbiBpbnRlcmNlcHRzIENvcmluIG9uIHRoZSBvdXRlciBjYXR3YWxrIHdpdGggdGhlIGhpZGRlbiByZWQgbGVucy4nLFxuICAgICAgICBwYWNpbmdUYWc6ICdSRVNPTFVUSU9OJyxcbiAgICAgICAgcGFjaW5nSGludDogJ1RydWUgY2hyb25vbG9naWNhbCBlbmQgb2YgdGhlIGNhc2UuJyxcbiAgICAgICAgdGVuc2lvbjogOTYsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVxdWlyZWRMaW5rczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MzX2xpbmtfbGVucycsXG4gICAgICAgIGtpbmQ6ICdmb3Jlc2hhZG93aW5nJyxcbiAgICAgICAgZnJvbUlkOiAnYzNfbjEnLFxuICAgICAgICB0b0lkOiAnYzNfbjcnLFxuICAgICAgICBjb3JyZWN0UHVycG9zZUlkOiAnbWlzc2luZ190b29sJyxcbiAgICAgICAgcHVycG9zZVByb21wdDogJ1doeSBkaWQgQ2hhcHRlciAxIGNhbGwgYXR0ZW50aW9uIHRvIHRoZSBtaXNzaW5nIGNyaW1zb24gc3Rvcm0gbGVucz8nLFxuICAgICAgICBwdXJwb3NlT3B0aW9uczogW1xuICAgICAgICAgIHsgaWQ6ICdtaXNzaW5nX3Rvb2wnLCBsYWJlbDogJ0ZvcmVzaGFkb3cgdGhlIGV4YWN0IHRvb2wgdXNlZCB0byBzZW5kIHRoZSBzZWNyZXQgc2lnbmFsJyB9LFxuICAgICAgICAgIHsgaWQ6ICdyZWRfaGVycmluZycsIGxhYmVsOiAnTWlzZGlyZWN0IHJlYWRlcnMgaW50byB0aGlua2luZyB0aGUgbGlnaHRob3VzZSBpcyBicm9rZW4nIH0sXG4gICAgICAgICAgeyBpZDogJ21vb2Rfb25seScsIGxhYmVsOiAnQWRkIGNvbG9yZnVsIGxpZ2h0aW5nIGltYWdlcnkgd2l0aCBubyBwbG90IGZ1bmN0aW9uJyB9LFxuICAgICAgICBdLFxuICAgICAgICBwdXJwb3NlSGludDogJ0NoZWNrIHdoYXQgcGh5c2ljYWwgb2JqZWN0IFdyZW4gY2F0Y2hlcyBDb3JpbiBoaWRpbmcgb24gdGhlIGNhdHdhbGsgaW4gQ2hhcHRlciA3LicsXG4gICAgICAgIG5vdGU6IHtcbiAgICAgICAgICBpZDogJ25vdGVfYzNfbGVucycsXG4gICAgICAgICAgdGl0bGU6ICdUaGUgQ3JpbXNvbiBQYW5lIChDaGVraG92XHUyMDE5cyBMZW5zKScsXG4gICAgICAgICAgYm9keTogJ1Nob3dpbmcgdGhlIGVtcHR5IGxlbnMgcmFjayBhdCBzdW5zZXQgcGxhbnRzIHRoZSBleGFjdCBtZWNoYW5pc20gb2YgdGhlIHNlY3JldCBjb2RlIGxvbmcgYmVmb3JlIHRoZSBzdG9ybSBicmVha3MuJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfbGlua19zYWx0JyxcbiAgICAgICAga2luZDogJ2ZvcmVzaGFkb3dpbmcnLFxuICAgICAgICBmcm9tSWQ6ICdjM19uMycsXG4gICAgICAgIHRvSWQ6ICdjM19uNycsXG4gICAgICAgIGNvcnJlY3RQdXJwb3NlSWQ6ICdkaXNwcm92ZV9hbGliaScsXG4gICAgICAgIHB1cnBvc2VQcm9tcHQ6ICdXaHkgZG9lcyBDaGFwdGVyIDMgaGlnaGxpZ2h0IGZyZXNoIHNlYS1zYWx0IGNydXN0IG9uIENvcmluXHUyMDE5cyBnbG92ZXM/JyxcbiAgICAgICAgcHVycG9zZU9wdGlvbnM6IFtcbiAgICAgICAgICB7IGlkOiAnZGlzcHJvdmVfYWxpYmknLCBsYWJlbDogJ1BsYW50IHBoeXNpY2FsIHByb29mIHRoYXQgaGUgd2FzIG91dHNpZGUgb24gdGhlIHNwcmF5LWxhc2hlZCBjYXR3YWxrJyB9LFxuICAgICAgICAgIHsgaWQ6ICdjaGFyYWN0ZXJfaGFiaXQnLCBsYWJlbDogJ1Nob3cgdGhhdCBsaWdodGhvdXNlIGtlZXBlcnMgcmFyZWx5IHdhc2ggdGhlaXIgdW5pZm9ybXMnIH0sXG4gICAgICAgICAgeyBpZDogJ2NvbWljX3JlbGllZicsIGxhYmVsOiAnQnJlYWsgdGhlIHRlbnNpb24gd2l0aCBhbiBhbXVzaW5nIGxhdW5kcnkgcmVtYXJrJyB9LFxuICAgICAgICBdLFxuICAgICAgICBwdXJwb3NlSGludDogJ0NvcmluIGNsYWltZWQgaGUgc3RheWVkIGluZG9vcnMgYWxsIG5pZ2h0XHUyMDE0d2hlcmUgZG9lcyBDaGFwdGVyIDcgY29uZmlybSB0aGUgY3VscHJpdCBoYWQgdG8gc3RhbmQ/JyxcbiAgICAgICAgbm90ZToge1xuICAgICAgICAgIGlkOiAnbm90ZV9jM19zYWx0JyxcbiAgICAgICAgICB0aXRsZTogJ1NlYS1TYWx0IFByb29mIChGb3Jlc2hhZG93aW5nKScsXG4gICAgICAgICAgYm9keTogJ0ZyZXNoIHNhbHQgc3ByYXkgb24gZHJ5IGluZG9vciBnbG92ZXMgcXVpZXRseSBjb250cmFkaWN0cyBDb3Jpblx1MjAxOXMgYWxpYmkgZm91ciBjaGFwdGVycyBiZWZvcmUgaGUgaXMgY2F1Z2h0IG9uIHRoZSBjYXR3YWxrLicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX2xpbmtfdGF2ZXJuJyxcbiAgICAgICAga2luZDogJ2ZsYXNoYmFjaycsXG4gICAgICAgIGZyb21JZDogJ2MzX240JyxcbiAgICAgICAgdG9JZDogJ2MzX3QyJyxcbiAgICAgICAgY29ycmVjdFB1cnBvc2VJZDogJ3JldmVhbF9jb25zcGlyYWN5JyxcbiAgICAgICAgcHVycG9zZVByb21wdDogJ1doeSBkb2VzIHRoZSBhdXRob3IgcGxhY2UgdGhlIDItZGF5cy1lYXJsaWVyIHRhdmVybiBmbGFzaGJhY2sgaW4gQ2hhcHRlciA0PycsXG4gICAgICAgIHB1cnBvc2VPcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ3JldmVhbF9jb25zcGlyYWN5JywgbGFiZWw6ICdDb25maXJtIGFuIGluc2lkZXIgY29uc3BpcmFjeSB3aGlsZSBrZWVwaW5nIHRoZSBzaWduYWxtYW4gbWFza2VkJyB9LFxuICAgICAgICAgIHsgaWQ6ICdzbG93X3N0b3J5JywgbGFiZWw6ICdQYXVzZSB0aGUgbXlzdGVyeSBiZWNhdXNlIG5vdGhpbmcgaGFwcGVucyBkdXJpbmcgdGhlIHN0b3JtJyB9LFxuICAgICAgICAgIHsgaWQ6ICdlbmRfc3VzcGVuc2UnLCBsYWJlbDogJ1JlbW92ZSBhbGwgc3VzcGVuc2UgYnkgcmV2ZWFsaW5nIHRoZSBjdWxwcml0IGltbWVkaWF0ZWx5JyB9LFxuICAgICAgICBdLFxuICAgICAgICBwdXJwb3NlSGludDogJ1RoZSBzaWduYWxtYW4gaXMgY2xvYWtlZCwgc28gdGhlIGZsYXNoYmFjayB3aWRlbnMgdGhlIG15c3RlcnlcdTIwMTlzIHN0YWtlcyB3aXRob3V0IGdpdmluZyBhd2F5IHRoZSBjdWxwcml0XHUyMDE5cyBmYWNlLicsXG4gICAgICAgIG5vdGU6IHtcbiAgICAgICAgICBpZDogJ25vdGVfYzNfdGF2ZXJuJyxcbiAgICAgICAgICB0aXRsZTogJ1RoZSBNYXNrZWQgQmFyZ2FpbiAoTWlkLVBsb3QgRmxhc2hiYWNrKScsXG4gICAgICAgICAgYm9keTogJ0p1bXBpbmcgYmFjayB0d28gZGF5cyBwcm92ZXMgdGhlIGZhbHNlIHNpZ25hbCB3YXNuXHUyMDE5dCBhbiBhY2NpZGVudFx1MjAxNHJhaXNpbmcgdGhlIHN0YWtlcyByaWdodCBiZWZvcmUgV3JlbiBjbGltYnMgdGhlIHRvd2VyLicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX2xpbmtfaGFsY3lvbicsXG4gICAgICAgIGtpbmQ6ICdmbGFzaGJhY2snLFxuICAgICAgICBmcm9tSWQ6ICdjM19uNicsXG4gICAgICAgIHRvSWQ6ICdjM190MScsXG4gICAgICAgIGNvcnJlY3RQdXJwb3NlSWQ6ICdjbGlmZmhhbmdlcl9tb3RpdmUnLFxuICAgICAgICBwdXJwb3NlUHJvbXB0OiAnV2h5IGlzIHRoZSAxMC15ZWFyLW9sZCBIYWxjeW9uIHNoaXB3cmVjayBmbGFzaGJhY2sgaW5zZXJ0ZWQgYXMgV3JlbiB1bmJvbHRzIHRoZSBkb29yPycsXG4gICAgICAgIHB1cnBvc2VPcHRpb25zOiBbXG4gICAgICAgICAgeyBpZDogJ2NsaWZmaGFuZ2VyX21vdGl2ZScsIGxhYmVsOiAnU3RyZXRjaCB0aGUgY2xpbWF4IGNsaWZmaGFuZ2VyIHdoaWxlIHJldmVhbGluZyBDb3Jpblx1MjAxOXMgZGVlcGVyIG1vdGl2ZScgfSxcbiAgICAgICAgICB7IGlkOiAnaGlzdG9yeV9sZXNzb24nLCBsYWJlbDogJ1Byb3ZpZGUgdW5yZWxhdGVkIG1hcml0aW1lIHRyaXZpYSBhYm91dCBsb2NhbCBzdG9ybXMnIH0sXG4gICAgICAgICAgeyBpZDogJ3JlZF9oZXJyaW5nJywgbGFiZWw6ICdCbGFtZSB0aGUgaGFyYm9yIG1hc3RlciBmb3IgdGhlIG1pc3NpbmcgcmVkIGxlbnMnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHB1cnBvc2VIaW50OiAnTm90aWNlIGhvdyBDaGFwdGVyIDYgZGVsYXlzIHRoZSBkb29yIG9wZW5pbmdcdTIwMTRidWlsZGluZyB1bmJlYXJhYmxlIHN1c3BlbnNlIHdoaWxlIGdpdmluZyBlbW90aW9uYWwgd2VpZ2h0IHRvIENvcmluXHUyMDE5cyBiZXRyYXlhbC4nLFxuICAgICAgICBub3RlOiB7XG4gICAgICAgICAgaWQ6ICdub3RlX2MzX2hhbGN5b24nLFxuICAgICAgICAgIHRpdGxlOiAnVGhlIEhhbGN5b24gRWNobyAoUHJlLUNsaW1heCBQYWNpbmcpJyxcbiAgICAgICAgICBib2R5OiAnSG9sZGluZyBiYWNrIGEgZGVjYWRlLW9sZCB0cmFnZWR5IHVudGlsIHRoZSBmaW5hbCB0aHJlc2hvbGQgZ2l2ZXMgdGhlIGNsaW1heCBib3RoIHBlYWsgc3VzcGVuc2UgYW5kIGdlbnVpbmUgZW1vdGlvbmFsIHJlc29uYW5jZS4nLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGdlbmVyaWNGb3Jlc2hhZG93UHVycG9zZXM6IFtcbiAgICAgIHsgaWQ6ICdtaXNzaW5nX3Rvb2wnLCBsYWJlbDogJ0ZvcmVzaGFkb3cgYSBjcnVjaWFsIHBoeXNpY2FsIGNsdWUgdGhhdCBwYXlzIG9mZiBsYXRlcicgfSxcbiAgICAgIHsgaWQ6ICdkaXNwcm92ZV9hbGliaScsIGxhYmVsOiAnUGxhbnQgZXZpZGVuY2UgdGhhdCBjb250cmFkaWN0cyBhIHN1c3BlY3RcdTIwMTlzIGFsaWJpIGxhdGVyJyB9LFxuICAgICAgeyBpZDogJ3JlZF9oZXJyaW5nJywgbGFiZWw6ICdQbGFudCBhIHJlZCBoZXJyaW5nIHRvIG1pc2RpcmVjdCB0aGUgcmVhZGVyJyB9LFxuICAgIF0sXG4gICAgZ2VuZXJpY0ZsYXNoYmFja1B1cnBvc2VzOiBbXG4gICAgICB7IGlkOiAnY2xpZmZoYW5nZXJfbW90aXZlJywgbGFiZWw6ICdTdHJldGNoIGEgY2xpZmZoYW5nZXIgd2hpbGUgZXhwbGFpbmluZyBhIGNoYXJhY3Rlclx1MjAxOXMgbW90aXZlJyB9LFxuICAgICAgeyBpZDogJ3JldmVhbF9jb25zcGlyYWN5JywgbGFiZWw6ICdSZXZlYWwgc2VjcmV0IGJhY2tzdG9yeSB0aGF0IHJhaXNlcyB0aGUgc3RvcnlcdTIwMTlzIHN0YWtlcycgfSxcbiAgICAgIHsgaWQ6ICdyZWRfaGVycmluZycsIGxhYmVsOiAnRGlzdHJhY3QgdGhlIHJlYWRlciB3aXRoIGFuIHVucmVsYXRlZCBtZW1vcnknIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9ub2lyX2JnbS5tcDMnLFxuICBwaW5fcGxhY2U6ICdhc3NldHMvYXVkaW8vcGluX3BsYWNlLndhdicsXG4gIHBpbl9yZW1vdmU6ICdhc3NldHMvYXVkaW8vcGluX3JlbW92ZS53YXYnLFxuICB5YXJuX3NuYXA6ICdhc3NldHMvYXVkaW8veWFybl9zbmFwLndhdicsXG4gIGNhcmRfZmxpcDogJ2Fzc2V0cy9hdWRpby9jYXJkX2ZsaXAud2F2JyxcbiAgbGVuc19jaGltZTogJ2Fzc2V0cy9hdWRpby9sZW5zX2NoaW1lLndhdicsXG4gIG5vdGVfdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL25vdGVfdW5sb2NrLndhdicsXG4gIGF1ZGl0X3Bhc3M6ICdhc3NldHMvYXVkaW8vYXVkaXRfcGFzcy53YXYnLFxuICBhdWRpdF93YXJuOiAnYXNzZXRzL2F1ZGlvL2F1ZGl0X3dhcm4ud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBOb2lyQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29ya2JvYXJkX2Nocm9ub2xvZ3lfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRPbkdlc3R1cmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFuZXh0ICYmICF0aGlzLmJnbVN0YXJ0ZWQgJiYgdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA1MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcGxheVBpblBsYWNlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3Bpbl9wbGFjZScsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwbGF5UGluUmVtb3ZlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3Bpbl9yZW1vdmUnLCB7IHZvbHVtZTogMC41OCwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheVlhcm5TbmFwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3lhcm5fc25hcCcsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5Q2FyZEZsaXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2FyZF9mbGlwJywgeyB2b2x1bWU6IDAuNSwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcGxheUxlbnNDaGltZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdsZW5zX2NoaW1lJywgeyB2b2x1bWU6IDAuNiwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheU5vdGVVbmxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnbm90ZV91bmxvY2snLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHBsYXlBdWRpdFBhc3MoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnYXVkaXRfcGFzcycsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICBwbGF5QXVkaXRXYXJuKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2F1ZGl0X3dhcm4nLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTXlzdGVyeUNhc2UsIFBsYXllckxpbmsgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEJvYXJkUmVuZGVyQ29udGV4dCB7XG4gIGN1cnJlbnRDYXNlOiBNeXN0ZXJ5Q2FzZTtcbiAgbGlua3M6IFBsYXllckxpbmtbXTtcbiAgLyoqIENhcmQgaWQgLT4gc2NyZWVuLXNwYWNlIHBpbiBhbmNob3IgY29vcmRpbmF0ZSAqL1xuICBwaW5BbmNob3JzOiBNYXA8c3RyaW5nLCBQb2ludD47XG4gIC8qKiBBY3RpdmUgZHJhZ2dpbmcvbGlua2luZyBzb3VyY2UgY2FyZCBpZCAqL1xuICBhY3RpdmVTb3VyY2VJZDogc3RyaW5nIHwgbnVsbDtcbiAgLyoqIEN1cnJlbnQgcG9pbnRlciBwb3NpdGlvbiAqL1xuICBwb2ludGVyOiBQb2ludDtcbiAgLyoqIFdoZXRoZXIgdGhlIG1hZ25pZnlpbmcgZ2xhc3MgcGFjaW5nIGF1ZGl0IGxlbnMgaXMgYWN0aXZlICovXG4gIG1hZ25pZnlpbmdHbGFzc0FjdGl2ZTogYm9vbGVhbjtcbiAgLyoqIFdoZXRoZXIgcG9pbnRlciBpcyBvdmVyIHRoZSBib2FyZCAqL1xuICBwb2ludGVySW5zaWRlOiBib29sZWFuO1xuICAvKiogSGlnaGxpZ2h0ZWQgbGluayBpZCAoaG92ZXJlZCBiYWRnZSkgKi9cbiAgaG92ZXJlZExpbmtJZDogc3RyaW5nIHwgbnVsbDtcbiAgLyoqIENhcmQgaWQgLT4gY2VudGVyIFggZm9yIHRlbnNpb24gd2F2ZWZvcm0gKi9cbiAgbmFycmF0aXZlQ2VudGVyczogQXJyYXk8e1xuICAgIGlkOiBzdHJpbmc7XG4gICAgeDogbnVtYmVyO1xuICAgIHk6IG51bWJlcjtcbiAgICB0ZW5zaW9uOiBudW1iZXI7XG4gICAgY29kZTogc3RyaW5nO1xuICAgIGlzQ2xpbWF4UGVhaz86IGJvb2xlYW47XG4gICAgaXNGbGFzaGJhY2s/OiBib29sZWFuO1xuICB9PjtcbiAgLyoqIE1pZGRsZSBjaGFubmVsIFkgYm91bmRzIGJldHdlZW4gVG9wIFJhaWwgYW5kIEJvdHRvbSBSYWlsICovXG4gIG1pZENoYW5uZWxUb3A6IG51bWJlcjtcbiAgbWlkQ2hhbm5lbEJvdHRvbTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEJvYXJkQ2FudmFzIHtcbiAgcHJpdmF0ZSBiZ0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgYmdDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB5YXJuQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSB5YXJuQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBnbGFzc0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBnbGFzc0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBtb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGJnQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgeWFybkNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmJnQ2FudmFzID0gYmdDYW52YXM7XG4gICAgdGhpcy55YXJuQ2FudmFzID0geWFybkNhbnZhcztcbiAgICBjb25zdCBiZ0N0eCA9IGJnQ2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgY29uc3QgeWFybkN0eCA9IHlhcm5DYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWJnQ3R4IHx8ICF5YXJuQ3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0cycpO1xuICAgIH1cbiAgICB0aGlzLmJnQ3R4ID0gYmdDdHg7XG4gICAgdGhpcy55YXJuQ3R4ID0geWFybkN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltZy5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2Nvcmtib2FyZC5wbmcnO1xuXG4gICAgdGhpcy5nbGFzc0ltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuZ2xhc3NJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5nbGFzc0xvYWRlZCA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmdsYXNzSW1nLnNyYyA9ICdhc3NldHMvc3ByaXRlcy9tYWduaWZ5aW5nX2dsYXNzLnBuZyc7XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMuaW5pdE1vdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRNb3RlcygpOiB2b2lkIHtcbiAgICB0aGlzLm1vdGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNDsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy53aWR0aCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMuaGVpZ2h0LFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgICAgdnk6IC0zIC0gTWF0aC5yYW5kb20oKSAqIDcsXG4gICAgICAgIHI6IDEuMCArIE1hdGgucmFuZG9tKCkgKiAyLjEsXG4gICAgICAgIGFscGhhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjgsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG5cbiAgICBmb3IgKGNvbnN0IFtjYW52YXMsIGN0eF0gb2YgW1xuICAgICAgW3RoaXMuYmdDYW52YXMsIHRoaXMuYmdDdHhdLFxuICAgICAgW3RoaXMueWFybkNhbnZhcywgdGhpcy55YXJuQ3R4XSxcbiAgICBdIGFzIGNvbnN0KSB7XG4gICAgICBjYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICAgIGNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgICAgY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcbiAgICAgIGN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgICB9XG4gIH1cblxuICBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvciA9ICcjZjRiZTU1JywgY291bnQgPSAxNik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gMzUgKyBNYXRoLnJhbmRvbSgpICogOTU7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDEuOCArIE1hdGgucmFuZG9tKCkgKiAyLjQsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSAobS52eCArIE1hdGguc2luKHRoaXMudGltZSAqIDAuNyArIG0ucGhhc2UpICogNCkgKiBjbGFtcGVkO1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkO1xuICAgICAgaWYgKG0ueSA8IC0xMikge1xuICAgICAgICBtLnkgPSB0aGlzLmhlaWdodCArIDEyO1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpICogdGhpcy53aWR0aDtcbiAgICAgIH1cbiAgICAgIGlmIChtLnggPCAtMTIpIG0ueCA9IHRoaXMud2lkdGggKyAxMjtcbiAgICAgIGlmIChtLnggPiB0aGlzLndpZHRoICsgMTIpIG0ueCA9IC0xMjtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSArPSBjbGFtcGVkO1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogY2xhbXBlZDtcbiAgICAgIHMueSArPSBzLnZ5ICogY2xhbXBlZDtcbiAgICAgIHMudnggKj0gMC45NDtcbiAgICAgIHMudnkgPSBzLnZ5ICogMC45NCArIDQ1ICogY2xhbXBlZDtcbiAgICB9XG4gIH1cblxuICAvKiogQ29tcHV0ZSBtaWRwb2ludCBhbG9uZyB0aGUgcXVhZHJhdGljIGN1cnZlIG9mIGEgbGluayAodXNlZCB0byBwb3NpdGlvbiBjbGlja2FibGUgYmFkZ2VzKSAqL1xuICBjb21wdXRlTGlua0N1cnZlKFxuICAgIGZyb206IFBvaW50LFxuICAgIHRvOiBQb2ludCxcbiAgICBraW5kOiAnZm9yZXNoYWRvd2luZycgfCAnZmxhc2hiYWNrJyxcbiAgICBpbmRleE9mZnNldDogbnVtYmVyLFxuICApOiB7IGNwOiBQb2ludDsgbWlkOiBQb2ludCB9IHtcbiAgICBjb25zdCBteCA9IChmcm9tLnggKyB0by54KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChmcm9tLnkgKyB0by55KSAqIDAuNTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh0by54IC0gZnJvbS54LCB0by55IC0gZnJvbS55KTtcbiAgICBjb25zdCBzd2F5ID0gTWF0aC5zaW4odGhpcy50aW1lICogMS45ICsgaW5kZXhPZmZzZXQgKiAxLjMpICogMS44O1xuXG4gICAgbGV0IGNweCA9IG14O1xuICAgIGxldCBjcHkgPSBteTtcbiAgICBpZiAoa2luZCA9PT0gJ2ZvcmVzaGFkb3dpbmcnKSB7XG4gICAgICAvLyBTd2VlcCBjbGVhbmx5IHVwd2FyZCBhYm92ZSB0aGUgVG9wIFJhaWwgY2FyZHMgc28geWFybiAmIGJhZGdlIG5ldmVyIG9ic2N1cmUgY2FyZCB0ZXh0XG4gICAgICBjb25zdCBsaWZ0ID0gTWF0aC5taW4oNTQsIE1hdGgubWF4KDM0LCBkaXN0ICogMC4wNTUpKSArIChpbmRleE9mZnNldCAlIDIpICogMTY7XG4gICAgICBjcHkgPSBNYXRoLm1pbihmcm9tLnksIHRvLnkpIC0gbGlmdCArIHN3YXk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIE5hdHVyYWwgeWFybiBncmF2aXR5IHNhZyBhY3Jvc3MgdGhlIG9wZW4gbWlkZGxlIGNoYW5uZWxcbiAgICAgIGNvbnN0IHNhZyA9IE1hdGgubWluKDQ4LCBNYXRoLm1heCgyMCwgZGlzdCAqIDAuMDgpKTtcbiAgICAgIGNweSA9IG15ICsgc2FnICsgc3dheTtcbiAgICB9XG5cbiAgICBjb25zdCBtaWQgPSB7XG4gICAgICB4OiAwLjI1ICogZnJvbS54ICsgMC41ICogY3B4ICsgMC4yNSAqIHRvLngsXG4gICAgICB5OiAwLjI1ICogZnJvbS55ICsgMC41ICogY3B5ICsgMC4yNSAqIHRvLnksXG4gICAgfTtcbiAgICByZXR1cm4geyBjcDogeyB4OiBjcHgsIHk6IGNweSB9LCBtaWQgfTtcbiAgfVxuXG4gIHJlbmRlcihyYzogQm9hcmRSZW5kZXJDb250ZXh0KTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJCYWNrZHJvcChyYyk7XG4gICAgdGhpcy5yZW5kZXJZYXJuT3ZlcmxheShyYyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJhY2tkcm9wKHJjOiBCb2FyZFJlbmRlckNvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmJnQ3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gMS4gQ29ya2JvYXJkIGJhY2tkcm9wIChjb3Zlci1maXR0ZWQpXG4gICAgaWYgKHRoaXMuYmdMb2FkZWQpIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmdJbWcud2lkdGggLyB0aGlzLmJnSW1nLmhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB0aGlzLndpZHRoIC8gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHcgPSB0aGlzLndpZHRoO1xuICAgICAgbGV0IGRoID0gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHggPSAwO1xuICAgICAgbGV0IGR5ID0gMDtcbiAgICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRoID0gdGhpcy53aWR0aCAvIGltZ0FzcGVjdDtcbiAgICAgICAgZHkgPSAodGhpcy5oZWlnaHQgLSBkaCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkdyA9IHRoaXMuaGVpZ2h0ICogaW1nQXNwZWN0O1xuICAgICAgICBkeCA9ICh0aGlzLndpZHRoIC0gZHcpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkeCwgZHksIGR3LCBkaCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzI0MTgxMSc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIDIuIFdhcm0gZGVzay1sYW1wIGF0bW9zcGhlcmljIGJyZWF0aGluZyBzcG90bGlnaHQgKyBtb29keSBkYXJrIGVkZ2VzXG4gICAgY29uc3QgbGFtcFB1bHNlID0gMC45NiArIE1hdGguc2luKHRoaXMudGltZSAqIDAuOSkgKiAwLjA0O1xuICAgIGNvbnN0IGxhbXBHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC4xNCxcbiAgICAgIDIwLFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC40OCxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzIsXG4gICAgKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyMDQsIDExOCwgJHswLjEyICogbGFtcFB1bHNlfSlgKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMzAsIDE4LCAxMSwgMC4yMiknKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoOSwgNSwgMywgMC43NiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gbGFtcEdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIDMuIER1c3QgbW90ZXMgZHJpZnRpbmcgaW4gdGhlIHdhcm0gZGVzayBsYW1wIGJlYW1cbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy50aW1lICogMi4xICsgbS5waGFzZSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCwgbS55LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDIxOSwgMTUzLCAke20uYWxwaGEgKiB0d2lua2xlfSlgO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBNYWduaWZ5aW5nIEdsYXNzIFBhY2luZyBUZW5zaW9uIFdhdmVmb3JtIGluIHRoZSBtaWRkbGUgY2hhbm5lbFxuICAgIGlmIChyYy5tYWduaWZ5aW5nR2xhc3NBY3RpdmUgJiYgcmMubmFycmF0aXZlQ2VudGVycy5sZW5ndGggPiAxKSB7XG4gICAgICB0aGlzLmRyYXdUZW5zaW9uV2F2ZWZvcm0ocmMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyWWFybk92ZXJsYXkocmM6IEJvYXJkUmVuZGVyQ29udGV4dCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMueWFybkN0eDtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIDEuIERyYXcgcGlubmVkIHlhcm4gc3RyaW5ncyByaWdodCBvdmVyIHRoZSBwaW4gaGVhZHNcbiAgICByYy5saW5rcy5mb3JFYWNoKChsaW5rLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGZyb20gPSByYy5waW5BbmNob3JzLmdldChsaW5rLmZyb21JZCk7XG4gICAgICBjb25zdCB0byA9IHJjLnBpbkFuY2hvcnMuZ2V0KGxpbmsudG9JZCk7XG4gICAgICBpZiAoIWZyb20gfHwgIXRvKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IHsgY3AgfSA9IHRoaXMuY29tcHV0ZUxpbmtDdXJ2ZShmcm9tLCB0bywgbGluay5raW5kLCBpZHgpO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gcmMuaG92ZXJlZExpbmtJZCA9PT0gbGluay5pZDtcbiAgICAgIHRoaXMuZHJhd1lhcm4oY3R4LCBmcm9tLCBjcCwgdG8sIGxpbmssIGlzSG92ZXJlZCk7XG4gICAgfSk7XG5cbiAgICAvLyAyLiBBY3RpdmUgZHJhZ2dpbmcgLyBsaW5raW5nIHByZXZpZXcgeWFyblxuICAgIGlmIChyYy5hY3RpdmVTb3VyY2VJZCkge1xuICAgICAgY29uc3QgZnJvbSA9IHJjLnBpbkFuY2hvcnMuZ2V0KHJjLmFjdGl2ZVNvdXJjZUlkKTtcbiAgICAgIGlmIChmcm9tKSB7XG4gICAgICAgIGNvbnN0IHRvID0gcmMucG9pbnRlcjtcbiAgICAgICAgY29uc3QgY3AgPSB7XG4gICAgICAgICAgeDogKGZyb20ueCArIHRvLngpICogMC41LFxuICAgICAgICAgIHk6IChmcm9tLnkgKyB0by55KSAqIDAuNSArIDI0LFxuICAgICAgICB9O1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oZnJvbS54LCBmcm9tLnkpO1xuICAgICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhjcC54LCBjcC55LCB0by54LCB0by55KTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ3LCAxOTgsIDkyLCAwLjkyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzgsIDZdKTtcbiAgICAgICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXRoaXMudGltZSAqIDI4O1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyNDcsIDE5OCwgOTIsIDAuNiknO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHRvLngsIHRvLnksIDcsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NywgMTk4LCA5MiwgMC44NSknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIFNwYXJrc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNC4gTWFnbmlmeWluZyBnbGFzcyBjdXJzb3IgbGVucyBhdXJhIHdoZW4gYWN0aXZlXG4gICAgaWYgKHJjLm1hZ25pZnlpbmdHbGFzc0FjdGl2ZSAmJiByYy5wb2ludGVySW5zaWRlKSB7XG4gICAgICB0aGlzLmRyYXdNYWduaWZ5aW5nTGVucyhjdHgsIHJjLnBvaW50ZXIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1lhcm4oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgZnJvbTogUG9pbnQsXG4gICAgY3A6IFBvaW50LFxuICAgIHRvOiBQb2ludCxcbiAgICBsaW5rOiBQbGF5ZXJMaW5rLFxuICAgIGlzSG92ZXJlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFNvZnQgZHJvcCBzaGFkb3dcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhmcm9tLngsIGZyb20ueSArIDQpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGNwLngsIGNwLnkgKyA2LCB0by54LCB0by55ICsgNCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMCwgMCwgMCwgMC40MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSBpc0hvdmVyZWQgPyA1LjUgOiA0LjI7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIE1haW4geWFybiBjb2xvciBieSB0eXBlICYgYXVkaXQgc3RhdHVzXG4gICAgbGV0IG1haW5Db2xvciA9IGxpbmsua2luZCA9PT0gJ2ZvcmVzaGFkb3dpbmcnID8gJyNmMGI2NDknIDogJyNkNjQ1M2EnO1xuICAgIGxldCBnbG93Q29sb3IgPVxuICAgICAgbGluay5raW5kID09PSAnZm9yZXNoYWRvd2luZycgPyAncmdiYSgyNDAsIDE4MiwgNzMsIDAuNDgpJyA6ICdyZ2JhKDIxNCwgNjksIDU4LCAwLjQ4KSc7XG5cbiAgICBpZiAobGluay5zdGF0dXMgPT09ICd2ZXJpZmllZCcpIHtcbiAgICAgIG1haW5Db2xvciA9ICcjNmJlMDlhJztcbiAgICAgIGdsb3dDb2xvciA9ICdyZ2JhKDEwNywgMjI0LCAxNTQsIDAuNjUpJztcbiAgICB9IGVsc2UgaWYgKGxpbmsuc3RhdHVzID09PSAnd3JvbmdfcHVycG9zZScpIHtcbiAgICAgIG1haW5Db2xvciA9ICcjZjU5ZTQyJztcbiAgICAgIGdsb3dDb2xvciA9ICdyZ2JhKDI0NSwgMTU4LCA2NiwgMC42NSknO1xuICAgIH0gZWxzZSBpZiAobGluay5zdGF0dXMgPT09ICd3cm9uZ19wYWlyJykge1xuICAgICAgbWFpbkNvbG9yID0gJyNmMjU3NTcnO1xuICAgICAgZ2xvd0NvbG9yID0gJ3JnYmEoMjQyLCA4NywgODcsIDAuNjUpJztcbiAgICB9XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhmcm9tLngsIGZyb20ueSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oY3AueCwgY3AueSwgdG8ueCwgdG8ueSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbWFpbkNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBpc0hvdmVyZWQgPyA0LjQgOiAzLjI7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGdsb3dDb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IGlzSG92ZXJlZCB8fCBsaW5rLnN0YXR1cyA9PT0gJ3ZlcmlmaWVkJyA/IDE0IDogNjtcbiAgICBpZiAobGluay5zdGF0dXMgPT09ICd3cm9uZ19wYWlyJyB8fCBsaW5rLnN0YXR1cyA9PT0gJ3dyb25nX3B1cnBvc2UnKSB7XG4gICAgICBjdHguc2V0TGluZURhc2goWzksIDVdKTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIHR3aXN0ZWQgeWFybiBmaWJlciBoaWdobGlnaHRcbiAgICBjdHguc2V0TGluZURhc2goWzMsIDddKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI0NCwgMjE4LCAwLjQyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUGluIHdyYXAga25vdHMgYXQgYm90aCBlbmRzXG4gICAgZm9yIChjb25zdCBwdCBvZiBbZnJvbSwgdG9dKSB7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBtYWluQ29sb3I7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxZDEyMGMnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGVuc2lvbldhdmVmb3JtKHJjOiBCb2FyZFJlbmRlckNvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmJnQ3R4O1xuICAgIGNvbnN0IHB0cyA9IHJjLm5hcnJhdGl2ZUNlbnRlcnM7XG4gICAgaWYgKHB0cy5sZW5ndGggPCAyKSByZXR1cm47XG5cbiAgICBjb25zdCB0b3BZID0gcmMubWlkQ2hhbm5lbFRvcCArIDg7XG4gICAgY29uc3QgYm90WSA9IHJjLm1pZENoYW5uZWxCb3R0b20gLSA4O1xuICAgIGNvbnN0IGJhbmRIID0gTWF0aC5tYXgoMjYsIGJvdFkgLSB0b3BZKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgbGVmdFggPSBwdHNbMF0ueCAtIDM2O1xuICAgIGNvbnN0IHJpZ2h0WCA9IHB0c1twdHMubGVuZ3RoIC0gMV0ueCArIDM2O1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxOCwgMTIsIDgsIDAuNyknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0MCwgMTgyLCA3MywgMC4zNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KGxlZnRYLCB0b3BZIC0gNCwgcmlnaHRYIC0gbGVmdFgsIGJhbmRIICsgOCwgMTApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQ0LCAxOTgsIDEwNiwgMC44NSknO1xuICAgIGN0eC5maWxsVGV4dCgnUEFDSU5HIFRFTlNJT04gQVVESVQnLCBsZWZ0WCArIDEyLCB0b3BZICsgMTEpO1xuXG4gICAgY29uc3Qgd2F2ZVB0cyA9IHB0cy5tYXAoKHApID0+ICh7XG4gICAgICAuLi5wLFxuICAgICAgd3k6IGJvdFkgLSAocC50ZW5zaW9uIC8gMTAwKSAqIChiYW5kSCAtIDE0KSxcbiAgICB9KSk7XG5cbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHRvcFksIDAsIGJvdFkpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0MCwgMTY4LCA1NiwgMC4zNCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDAsIDE2OCwgNTYsIDAuMDIpJyk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh3YXZlUHRzWzBdLngsIGJvdFkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgd2F2ZVB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgY3VyciA9IHdhdmVQdHNbaV07XG4gICAgICBpZiAoaSA9PT0gMCkge1xuICAgICAgICBjdHgubGluZVRvKGN1cnIueCwgY3Vyci53eSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBwcmV2ID0gd2F2ZVB0c1tpIC0gMV07XG4gICAgICAgIGNvbnN0IGN4ID0gKHByZXYueCArIGN1cnIueCkgKiAwLjU7XG4gICAgICAgIGN0eC5iZXppZXJDdXJ2ZVRvKGN4LCBwcmV2Lnd5LCBjeCwgY3Vyci53eSwgY3Vyci54LCBjdXJyLnd5KTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LmxpbmVUbyh3YXZlUHRzW3dhdmVQdHMubGVuZ3RoIC0gMV0ueCwgYm90WSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB3YXZlUHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBjdXJyID0gd2F2ZVB0c1tpXTtcbiAgICAgIGlmIChpID09PSAwKSB7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3Vyci54LCBjdXJyLnd5KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHByZXYgPSB3YXZlUHRzW2kgLSAxXTtcbiAgICAgICAgY29uc3QgY3ggPSAocHJldi54ICsgY3Vyci54KSAqIDAuNTtcbiAgICAgICAgY3R4LmJlemllckN1cnZlVG8oY3gsIHByZXYud3ksIGN4LCBjdXJyLnd5LCBjdXJyLngsIGN1cnIud3kpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y2YzM1OCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyNDYsIDE5NSwgODgsIDAuNyknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gODtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgZm9yIChjb25zdCBwIG9mIHdhdmVQdHMpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnd5LCBwLmlzQ2xpbWF4UGVhayA/IDUuNSA6IDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmlzRmxhc2hiYWNrID8gJyNlODVhNGYnIDogcC5pc0NsaW1heFBlYWsgPyAnI2ZmZTA4MicgOiAnI2Y0YmU1NSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxYjExMGInO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZhZThjOCc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoYCR7cC50ZW5zaW9ufSVgLCBwLngsIHAud3kgLSA4KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWFnbmlmeWluZ0xlbnMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHBvaW50ZXI6IFBvaW50KTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCByYWRpdXMgPSA1NjtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHBvaW50ZXIueCwgcG9pbnRlci55LCA2LCBwb2ludGVyLngsIHBvaW50ZXIueSwgcmFkaXVzKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDIyNCwgMTQ2LCAwLjE0KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICdyZ2JhKDI0NCwgMTg0LCA3MiwgMC4wNiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDQsIDE4NCwgNzIsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocG9pbnRlci54LCBwb2ludGVyLnksIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDYsIDE5NywgOTQsIDAuNTIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHBvaW50ZXIueCwgcG9pbnRlci55LCByYWRpdXMgKiAwLjcyLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgaWYgKHRoaXMuZ2xhc3NMb2FkZWQpIHtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMjU7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuZ2xhc3NJbWcsIHBvaW50ZXIueCAtIDMwLCBwb2ludGVyLnkgLSAzMCwgNzQsIDc0KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBNWVNURVJZX0NBU0VTIH0gZnJvbSAnLi9jYXNlcyc7XG5pbXBvcnQgeyBOb2lyQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJvYXJkQ2FudmFzLCB0eXBlIFBvaW50IH0gZnJvbSAnLi9ib2FyZENhbnZhcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEF1dGhvclB1cnBvc2VPcHRpb24sXG4gIENhc2VQcm9ncmVzcyxcbiAgRGV0ZWN0aXZlTm90ZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExpbmtLaW5kLFxuICBNeXN0ZXJ5Q2FzZSxcbiAgUGxheWVyTGluayxcbiAgUmVxdWlyZWRMaW5rLFxuICBTY3JlZW5TdGF0ZSxcbiAgU3RvcnlDYXJkLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnY29ya2JvYXJkX2Nocm9ub2xvZ3lfcHJvZ3Jlc3NfdjEnO1xuXG5jb25zdCBERUZBVUxUX1BST0dSRVNTOiBDYXNlUHJvZ3Jlc3MgPSB7XG4gIHNvbHZlZENhc2VJZHM6IFtdLFxuICB1bmxvY2tlZE5vdGVJZHM6IFtdLFxuICBiZXN0U2NvcmU6IDAsXG4gIGN1cnJlbnRDYXNlSW5kZXg6IDAsXG59O1xuXG5pbnRlcmZhY2UgUGVuZGluZ0xpbmtEcmFmdCB7XG4gIGtpbmQ6IExpbmtLaW5kO1xuICBmcm9tQ2FyZDogU3RvcnlDYXJkO1xuICB0b0NhcmQ6IFN0b3J5Q2FyZDtcbiAgbWF0Y2hlZFJlcTogUmVxdWlyZWRMaW5rIHwgbnVsbDtcbiAgb3B0aW9uczogQXV0aG9yUHVycG9zZU9wdGlvbltdO1xuICBwcm9tcHQ6IHN0cmluZztcbn1cblxuY2xhc3MgQ29ya2JvYXJkQ2hyb25vbG9neUdhbWUge1xuICBwcml2YXRlIGNhbnZhc0VsOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBib2FyZDogQm9hcmRDYW52YXM7XG4gIHByaXZhdGUgYXVkaW86IE5vaXJBdWRpbztcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgY2FzZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBwcm9ncmVzczogQ2FzZVByb2dyZXNzID0geyAuLi5ERUZBVUxUX1BST0dSRVNTIH07XG5cbiAgcHJpdmF0ZSBsaW5rczogUGxheWVyTGlua1tdID0gW107XG4gIHByaXZhdGUgYWN0aXZlU291cmNlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdTdGFydFBvaW50OiBQb2ludCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdZYXJuID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlcjogUG9pbnQgPSB7IHg6IDY0MCwgeTogMzYwIH07XG4gIHByaXZhdGUgcG9pbnRlckluc2lkZSA9IGZhbHNlO1xuICBwcml2YXRlIG1hZ25pZnlpbmdHbGFzc0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGhvdmVyZWRMaW5rSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBlbmRpbmdEcmFmdDogUGVuZGluZ0xpbmtEcmFmdCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgcGluQW5jaG9ycyA9IG5ldyBNYXA8c3RyaW5nLCBQb2ludD4oKTtcbiAgcHJpdmF0ZSBiYWRnZUVsZW1lbnRzID0gbmV3IE1hcDxzdHJpbmcsIEhUTUxCdXR0b25FbGVtZW50PigpO1xuICBwcml2YXRlIGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgY2FzZVRhYnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLXRhYnMnKSE7XG4gIHByaXZhdGUgY2FzZVRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS10aXRsZScpITtcbiAgcHJpdmF0ZSBjYXNlU3ViRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1zdWInKSE7XG4gIHByaXZhdGUgcGluQ291bnRUZXh0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluLWNvdW50LXRleHQnKSE7XG4gIHByaXZhdGUgc3RhdHVzU3RyaXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtc3RyaXAnKSE7XG4gIHByaXZhdGUgc3RhdHVzVGV4dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy10ZXh0JykhO1xuICBwcml2YXRlIG5hcnJhdGl2ZVJhaWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCduYXJyYXRpdmUtcmFpbCcpITtcbiAgcHJpdmF0ZSBjaHJvbm9sb2dpY2FsUmFpbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nocm9ub2xvZ2ljYWwtcmFpbCcpITtcbiAgcHJpdmF0ZSBtaWRDaGFubmVsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlkLWNoYW5uZWwnKSE7XG4gIHByaXZhdGUgYmFkZ2VzTGF5ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaW5rLWJhZGdlcy1sYXllcicpITtcblxuICBwcml2YXRlIGJ0bkxlbnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGVucycpITtcbiAgcHJpdmF0ZSBsZW5zTGFiZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZW5zLWxhYmVsJykhO1xuICBwcml2YXRlIGJ0bk5vdGVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5vdGVzJykhO1xuICBwcml2YXRlIG5vdGVzTGFiZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3Rlcy1sYWJlbCcpITtcbiAgcHJpdmF0ZSBidG5BdWRpdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hdWRpdCcpITtcbiAgcHJpdmF0ZSBidG5IZWxwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykhO1xuXG4gIHByaXZhdGUgbm90ZXNEcmF3ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdub3Rlcy1kcmF3ZXInKSE7XG4gIHByaXZhdGUgbm90ZXNMaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZXMtbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5DbG9zZU5vdGVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLW5vdGVzJykhO1xuXG4gIHByaXZhdGUgcHVycG9zZU1vZGFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHVycG9zZS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBwdXJwb3NlRXllYnJvd0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3B1cnBvc2UtZXllYnJvdycpITtcbiAgcHJpdmF0ZSBwdXJwb3NlVGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwdXJwb3NlLXRpdGxlJykhO1xuICBwcml2YXRlIHB1cnBvc2VEZXNjRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHVycG9zZS1kZXNjJykhO1xuICBwcml2YXRlIHB1cnBvc2VPcHRpb25zRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHVycG9zZS1vcHRpb25zJykhO1xuICBwcml2YXRlIGJ0bkNhbmNlbFB1cnBvc2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2FuY2VsLXB1cnBvc2UnKSE7XG5cbiAgcHJpdmF0ZSBoZWxwTW9kYWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWxwLW1vZGFsJykhO1xuICBwcml2YXRlIGJ0bkNsb3NlSGVscEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1oZWxwJykhO1xuXG4gIHByaXZhdGUgY29tcGxldGVNb2RhbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLW1vZGFsJykhO1xuICBwcml2YXRlIGNvbXBsZXRlRXllYnJvd0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWV5ZWJyb3cnKSE7XG4gIHByaXZhdGUgY29tcGxldGVUaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXRpdGxlJykhO1xuICBwcml2YXRlIGNvbXBsZXRlRGVzY0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWRlc2MnKSE7XG4gIHByaXZhdGUgY29tcGxldGVOb3Rlc1ByZXZpZXdFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1ub3Rlcy1wcmV2aWV3JykhO1xuICBwcml2YXRlIGJ0blJldmlld0JvYXJkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJldmlldy1ib2FyZCcpITtcbiAgcHJpdmF0ZSBidG5OZXh0Q2FzZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWNhc2UnKSE7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0R2FtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJykhO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9hcmQtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgY29uc3QgeWFybkNhbnZhc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3lhcm4tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5ib2FyZCA9IG5ldyBCb2FyZENhbnZhcyh0aGlzLmNhbnZhc0VsLCB5YXJuQ2FudmFzRWwpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgTm9pckF1ZGlvKCk7XG5cbiAgICBkb2N1bWVudC5ib2R5LmNsYXNzTGlzdC5hZGQoJ29uLXRpdGxlJyk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXJDYXNlVGFicygpO1xuICAgIHRoaXMubG9hZENhc2UoMCwgZmFsc2UpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93R2FtZSgpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcblxuICAgIHRoaXMubGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50Q2FzZSgpOiBNeXN0ZXJ5Q2FzZSB7XG4gICAgcmV0dXJuIE1ZU1RFUllfQ0FTRVNbdGhpcy5jYXNlSW5kZXhdID8/IE1ZU1RFUllfQ0FTRVNbMF07XG4gIH1cblxuICBwcml2YXRlIGdldCBwaW5zUmVtYWluaW5nKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIHRoaXMuY3VycmVudENhc2UucGluQnVkZ2V0IC0gdGhpcy5saW5rcy5sZW5ndGgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8Q2FzZVByb2dyZXNzPihTQVZFX0tFWSwgREVGQVVMVF9QUk9HUkVTUyk7XG4gICAgICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnByb2dyZXNzID0ge1xuICAgICAgICAgIHNvbHZlZENhc2VJZHM6IEFycmF5LmlzQXJyYXkoc2F2ZWQuc29sdmVkQ2FzZUlkcykgPyBzYXZlZC5zb2x2ZWRDYXNlSWRzIDogW10sXG4gICAgICAgICAgdW5sb2NrZWROb3RlSWRzOiBBcnJheS5pc0FycmF5KHNhdmVkLnVubG9ja2VkTm90ZUlkcykgPyBzYXZlZC51bmxvY2tlZE5vdGVJZHMgOiBbXSxcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZC5iZXN0U2NvcmUpID8gc2F2ZWQuYmVzdFNjb3JlIDogMCxcbiAgICAgICAgICBjdXJyZW50Q2FzZUluZGV4OlxuICAgICAgICAgICAgTnVtYmVyLmlzRmluaXRlKHNhdmVkLmN1cnJlbnRDYXNlSW5kZXgpICYmXG4gICAgICAgICAgICBzYXZlZC5jdXJyZW50Q2FzZUluZGV4ID49IDAgJiZcbiAgICAgICAgICAgIHNhdmVkLmN1cnJlbnRDYXNlSW5kZXggPCBNWVNURVJZX0NBU0VTLmxlbmd0aFxuICAgICAgICAgICAgICA/IHNhdmVkLmN1cnJlbnRDYXNlSW5kZXhcbiAgICAgICAgICAgICAgOiAwLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNjb3JlID0gdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmU7XG4gICAgICAgIHRoaXMucmVuZGVyQ2FzZVRhYnMoKTtcbiAgICAgICAgdGhpcy51cGRhdGVOb3Rlc1VJKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgc3RvcmFnZSBlcnJvcnMgYW5kIGtlZXAgZGVmYXVsdHNcbiAgICB9XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgW1NBVkVfS0VZXToge1xuICAgICAgICAgIC4uLnRoaXMucHJvZ3Jlc3MsXG4gICAgICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnByb2dyZXNzLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICAgICAgY3VycmVudENhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTUwMDAgfSxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLnByb2dyZXNzLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5wcm9ncmVzcy5jdXJyZW50Q2FzZUluZGV4ID0gdGhpcy5jYXNlSW5kZXg7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMucHJvZ3Jlc3MpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmJvYXJkLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5tZWFzdXJlQW5jaG9ycygpO1xuICAgICAgdGhpcy5zeW5jTGlua0JhZGdlcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5uYXJyYXRpdmVSYWlsRWwuYWRkRXZlbnRMaXN0ZW5lcignc2Nyb2xsJywgKCkgPT4ge1xuICAgICAgdGhpcy5tZWFzdXJlQW5jaG9ycygpO1xuICAgICAgdGhpcy5zeW5jTGlua0JhZGdlcygpO1xuICAgIH0pO1xuICAgIHRoaXMuY2hyb25vbG9naWNhbFJhaWxFbC5hZGRFdmVudExpc3RlbmVyKCdzY3JvbGwnLCAoKSA9PiB7XG4gICAgICB0aGlzLm1lYXN1cmVBbmNob3JzKCk7XG4gICAgICB0aGlzLnN5bmNMaW5rQmFkZ2VzKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICAgICAgdGhpcy5wb2ludGVySW5zaWRlID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVNvdXJjZUlkICYmIHRoaXMuZHJhZ1N0YXJ0UG9pbnQpIHtcbiAgICAgICAgaWYgKE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRQb2ludC54LCBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFBvaW50LnkpID4gMTIpIHtcbiAgICAgICAgICB0aGlzLmlzRHJhZ2dpbmdZYXJuID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVTb3VyY2VJZCAmJiB0aGlzLmlzRHJhZ2dpbmdZYXJuKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IGRvY3VtZW50LmVsZW1lbnRGcm9tUG9pbnQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICBjb25zdCBjYXJkRWwgPSB0YXJnZXQ/LmNsb3Nlc3QoJy5zdG9yeS1jYXJkJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgICBpZiAoY2FyZEVsICYmIGNhcmRFbC5kYXRhc2V0LmNhcmRJZCAmJiBjYXJkRWwuZGF0YXNldC5jYXJkSWQgIT09IHRoaXMuYWN0aXZlU291cmNlSWQpIHtcbiAgICAgICAgICB0aGlzLmF0dGVtcHRDcmVhdGVMaW5rKHRoaXMuYWN0aXZlU291cmNlSWQsIGNhcmRFbC5kYXRhc2V0LmNhcmRJZCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hY3RpdmVTb3VyY2VJZCA9IG51bGw7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0UG9pbnQgPSBudWxsO1xuICAgICAgICB0aGlzLmlzRHJhZ2dpbmdZYXJuID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVmcmVzaENhcmRTdGF0ZXMoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0UG9pbnQgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRGcm9tVGl0bGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAodGhpcy5wdXJwb3NlTW9kYWxFbC5jbGFzc0xpc3QuY29udGFpbnMoJ29wZW4nKSkge1xuICAgICAgICAgIHRoaXMuY2xvc2VQdXJwb3NlTW9kYWwoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmhlbHBNb2RhbEVsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpKSB7XG4gICAgICAgICAgdGhpcy5oZWxwTW9kYWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5jb21wbGV0ZU1vZGFsRWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdvcGVuJykpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlTW9kYWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVTb3VyY2VJZCkge1xuICAgICAgICAgIHRoaXMuYWN0aXZlU291cmNlSWQgPSBudWxsO1xuICAgICAgICAgIHRoaXMucmVmcmVzaENhcmRTdGF0ZXMoKTtcbiAgICAgICAgICB0aGlzLnNldFN0YXR1cygnUGluIHNlbGVjdGlvbiBjYW5jZWxlZC4nLCAnbmV1dHJhbCcpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy50b2dnbGVNYWduaWZ5aW5nR2xhc3MoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3RhcnRHYW1lRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0RnJvbVRpdGxlKCkpO1xuICAgIC8vIEFsc28gYWxsb3cgdGFwcGluZyBhbnl3aGVyZSBvbiB0aXRsZSBiYWNrZHJvcCB0byBzdGFydCBzZWFtbGVzc2x5IG9uIHRvdWNoL2Rlc2t0b3BcbiAgICB0aGlzLnRpdGxlT3ZlcmxheUVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy50aXRsZU92ZXJsYXlFbCkge1xuICAgICAgICB0aGlzLnN0YXJ0RnJvbVRpdGxlKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxlbnNFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG4gICAgICB0aGlzLnRvZ2dsZU1hZ25pZnlpbmdHbGFzcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ob3Rlc0VsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRGbGlwKCk7XG4gICAgICB0aGlzLm5vdGVzRHJhd2VyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnb3BlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZU5vdGVzRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDYXJkRmxpcCgpO1xuICAgICAgdGhpcy5ub3Rlc0RyYXdlckVsLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQXVkaXRFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG4gICAgICB0aGlzLmF1ZGl0Q2FzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWxwRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2FyZEZsaXAoKTtcbiAgICAgIHRoaXMuaGVscE1vZGFsRWwuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZUhlbHBFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRGbGlwKCk7XG4gICAgICB0aGlzLmhlbHBNb2RhbEVsLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZUVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGVFbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DYW5jZWxQdXJwb3NlRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQaW5SZW1vdmUoKTtcbiAgICAgIHRoaXMuY2xvc2VQdXJwb3NlTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV2aWV3Qm9hcmRFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRGbGlwKCk7XG4gICAgICB0aGlzLmNvbXBsZXRlTW9kYWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdvcGVuJyk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRDYXNlRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDYXJkRmxpcCgpO1xuICAgICAgdGhpcy5jb21wbGV0ZU1vZGFsRWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLmNhc2VJbmRleCArIDEpICUgTVlTVEVSWV9DQVNFUy5sZW5ndGg7XG4gICAgICB0aGlzLmxvYWRDYXNlKG5leHRJZHgsIHRydWUpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXVubG9hZCcsICgpID0+IHtcbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gICAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRGcm9tVGl0bGUoKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDYXJkRmxpcCgpO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuYnRuTXV0ZUVsLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgdGhpcy5sb2FkQ2FzZSh0aGlzLmNhc2VJbmRleCwgZmFsc2UpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGlzQ2FzZVVubG9ja2VkKGluZGV4OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoaW5kZXggPT09IDApIHJldHVybiB0cnVlO1xuICAgIGNvbnN0IHByZXZDYXNlID0gTVlTVEVSWV9DQVNFU1tpbmRleCAtIDFdO1xuICAgIHJldHVybiB0aGlzLnByb2dyZXNzLnNvbHZlZENhc2VJZHMuaW5jbHVkZXMocHJldkNhc2UuaWQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYXNlVGFicygpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VUYWJzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgTVlTVEVSWV9DQVNFUy5mb3JFYWNoKChtYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2FzZS10YWInO1xuICAgICAgaWYgKGlkeCA9PT0gdGhpcy5jYXNlSW5kZXgpIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIGlmICh0aGlzLnByb2dyZXNzLnNvbHZlZENhc2VJZHMuaW5jbHVkZXMobWMuaWQpKSBidG4uY2xhc3NMaXN0LmFkZCgnc29sdmVkJyk7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMuaXNDYXNlVW5sb2NrZWQoaWR4KTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHVubG9ja2VkID8gbWMuY2FzZU51bWJlciA6IGBcdUQ4M0RcdUREMTIgJHttYy5jYXNlTnVtYmVyfWA7XG4gICAgICBidG4udGl0bGUgPSB1bmxvY2tlZCA/IG1jLnRpdGxlIDogYFNvbHZlICR7TVlTVEVSWV9DQVNFU1tpZHggLSAxXS5jYXNlTnVtYmVyfSB0byB1bmxvY2tgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXVubG9ja2VkKSByZXR1cm47XG4gICAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNhcmRGbGlwKCk7XG4gICAgICAgIHRoaXMubG9hZENhc2UoaWR4LCB0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jYXNlVGFic0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBsb2FkQ2FzZShpbmRleDogbnVtYmVyLCBhbm5vdW5jZSA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKE1ZU1RFUllfQ0FTRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmxpbmtzID0gW107XG4gICAgdGhpcy5hY3RpdmVTb3VyY2VJZCA9IG51bGw7XG4gICAgdGhpcy5ob3ZlcmVkTGlua0lkID0gbnVsbDtcbiAgICB0aGlzLnBlbmRpbmdEcmFmdCA9IG51bGw7XG4gICAgdGhpcy5jb21wbGV0ZU1vZGFsRWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIHRoaXMucHVycG9zZU1vZGFsRWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgfVxuXG4gICAgY29uc3QgbWMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIHRoaXMuY2FzZVRpdGxlRWwudGV4dENvbnRlbnQgPSBtYy50aXRsZTtcbiAgICB0aGlzLmNhc2VTdWJFbC50ZXh0Q29udGVudCA9IG1jLnN1YnRpdGxlO1xuICAgIHRoaXMucmVuZGVyQ2FzZVRhYnMoKTtcbiAgICB0aGlzLnJlbmRlckNhcmRzKCk7XG4gICAgdGhpcy51cGRhdGVQaW5Db3VudGVyKCk7XG4gICAgdGhpcy51cGRhdGVOb3Rlc1VJKCk7XG4gICAgdGhpcy5zZXRTdGF0dXMobWMuYnJpZWZpbmcsICduZXV0cmFsJyk7XG5cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuICAgICAgdGhpcy5tZWFzdXJlQW5jaG9ycygpO1xuICAgICAgdGhpcy5zeW5jTGlua0JhZGdlcygpO1xuICAgIH0pO1xuXG4gICAgaWYgKGFubm91bmNlKSB7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYXJkcygpOiB2b2lkIHtcbiAgICBjb25zdCBtYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgdGhpcy5uYXJyYXRpdmVSYWlsRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5jaHJvbm9sb2dpY2FsUmFpbEVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBjYXJkIG9mIG1jLm5hcnJhdGl2ZUNhcmRzKSB7XG4gICAgICB0aGlzLm5hcnJhdGl2ZVJhaWxFbC5hcHBlbmRDaGlsZCh0aGlzLmNyZWF0ZUNhcmRFbGVtZW50KGNhcmQpKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBjYXJkIG9mIG1jLmNocm9ub2xvZ2ljYWxDYXJkcykge1xuICAgICAgdGhpcy5jaHJvbm9sb2dpY2FsUmFpbEVsLmFwcGVuZENoaWxkKHRoaXMuY3JlYXRlQ2FyZEVsZW1lbnQoY2FyZCkpO1xuICAgIH1cbiAgICB0aGlzLnJlZnJlc2hDYXJkU3RhdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNhcmRFbGVtZW50KGNhcmQ6IFN0b3J5Q2FyZCk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2FydGljbGUnKTtcbiAgICBlbC5jbGFzc05hbWUgPSAnc3RvcnktY2FyZCc7XG4gICAgaWYgKGNhcmQuaXNGbGFzaGJhY2spIGVsLmNsYXNzTGlzdC5hZGQoJ2lzLWZsYXNoYmFjaycpO1xuICAgIGVsLmRhdGFzZXQuY2FyZElkID0gY2FyZC5pZDtcbiAgICBlbC5kYXRhc2V0LnJhaWwgPSBjYXJkLnJhaWw7XG5cbiAgICBlbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1waW4tYW5jaG9yXCIgZGF0YS1waW4tYW5jaG9yPVwiJHtjYXJkLmlkfVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1waW4tc29ja2V0XCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWNvZGVcIj5cbiAgICAgICAgPHNwYW4+JHtjYXJkLmNvZGV9PC9zcGFuPlxuICAgICAgICAke2NhcmQuaXNDbGltYXhQZWFrID8gJzxzcGFuIHRpdGxlPVwiSGlnaCBuYXJyYXRpdmUgdGVuc2lvblwiPlx1MjYwNTwvc3Bhbj4nIDogJyd9XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRpdGxlXCI+JHtjYXJkLnRpdGxlfTwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJjYXJkLXN1bW1hcnlcIj4ke2NhcmQuc3VtbWFyeX08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1wYWNpbmctcmV2ZWFsXCI+XG4gICAgICAgIDxzdHJvbmc+JHtjYXJkLnBhY2luZ1RhZ308L3N0cm9uZz4gXHUwMEI3ICR7Y2FyZC5wYWNpbmdIaW50fVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuICAgICAgaWYgKGNhcmQucmFpbCA9PT0gJ25hcnJhdGl2ZScgJiYgIXRoaXMuYWN0aXZlU291cmNlSWQpIHtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRQb2ludCA9IHsgeDogZS5jbGllbnRYLCB5OiBlLmNsaWVudFkgfTtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nWWFybiA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuICAgICAgdGhpcy5oYW5kbGVDYXJkQ2xpY2soY2FyZCk7XG4gICAgfSk7XG5cbiAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5tYWduaWZ5aW5nR2xhc3NBY3RpdmUgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnNldFN0YXR1cyhgUEFDSU5HIExFTlMgWyR7Y2FyZC5jb2RlfSBcdTAwQjcgJHtjYXJkLnBhY2luZ1RhZ31dOiAke2NhcmQucGFjaW5nSGludH1gLCAnbmV1dHJhbCcpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDYXJkQ2xpY2soY2FyZDogU3RvcnlDYXJkKTogdm9pZCB7XG4gICAgLy8gSWYgY2xpY2tpbmcgdGhlIGN1cnJlbnRseSBzZWxlY3RlZCBzb3VyY2UgY2FyZCwgZGVzZWxlY3QgaXRcbiAgICBpZiAodGhpcy5hY3RpdmVTb3VyY2VJZCA9PT0gY2FyZC5pZCkge1xuICAgICAgdGhpcy5hY3RpdmVTb3VyY2VJZCA9IG51bGw7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQaW5SZW1vdmUoKTtcbiAgICAgIHRoaXMucmVmcmVzaENhcmRTdGF0ZXMoKTtcbiAgICAgIHRoaXMuc2V0U3RhdHVzKCdTZWxlY3Rpb24gY2xlYXJlZC4gQ2hvb3NlIGEgVG9wIFJhaWwgY2FyZCB0byBzdGFydCBhIG5ldyBsaW5rLicsICduZXV0cmFsJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU3RhcnRpbmcgYSBuZXcgbGluazogbXVzdCBzdGFydCBmcm9tIFRvcCBSYWlsIChOYXJyYXRpdmUgUHJlc2VudGF0aW9uIE9yZGVyKVxuICAgIGlmICghdGhpcy5hY3RpdmVTb3VyY2VJZCkge1xuICAgICAgaWYgKGNhcmQucmFpbCA9PT0gJ2Nocm9ub2xvZ2ljYWwnKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUF1ZGl0V2FybigpO1xuICAgICAgICB0aGlzLnNldFN0YXR1cyhcbiAgICAgICAgICAnU3RhcnQgZnJvbSBhIGNhcmQgb24gdGhlIFRPUCBSQUlMIChOYXJyYXRpdmUgT3JkZXIpLCB0aGVuIGxpbmsgaXQgdG8gYSBsYXRlciBwYXlvZmYgKFRvcCBSYWlsKSBvciBpdHMgdHJ1ZSBjaHJvbm9sb2dpY2FsIHNsb3QgKEJvdHRvbSBSYWlsKS4nLFxuICAgICAgICAgICd3YXJuJyxcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMucGluc1JlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUF1ZGl0V2FybigpO1xuICAgICAgICB0aGlzLnNldFN0YXR1cyhcbiAgICAgICAgICAnTm8gYW1iZXIgcGlucyBsZWZ0ISBDbGljayBhbnkgeWFybiBiYWRnZSBvbiB0aGUgYm9hcmQgdG8gdW5waW4gYW5kIHJlY2xhaW0gYSBwaW4uJyxcbiAgICAgICAgICAnd2FybicsXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuYWN0aXZlU291cmNlSWQgPSBjYXJkLmlkO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGluUGxhY2UoKTtcbiAgICAgIGNvbnN0IGFuY2hvciA9IHRoaXMucGluQW5jaG9ycy5nZXQoY2FyZC5pZCk7XG4gICAgICBpZiAoYW5jaG9yKSB0aGlzLmJvYXJkLnNwYXduQnVyc3QoYW5jaG9yLngsIGFuY2hvci55LCAnI2Y0YmU1NScsIDEwKTtcbiAgICAgIHRoaXMucmVmcmVzaENhcmRTdGF0ZXMoKTtcbiAgICAgIGNvbnN0IGhpbnQgPSBjYXJkLmlzRmxhc2hiYWNrXG4gICAgICAgID8gYFBpbm5lZCBcIiR7Y2FyZC50aXRsZX1cIiAoRmxhc2hiYWNrKS4gTm93IGNsaWNrIGl0cyB0cnVlIENocm9ub2xvZ2ljYWwgU2xvdCBvbiB0aGUgQk9UVE9NIFJBSUwuYFxuICAgICAgICA6IGBQaW5uZWQgXCIke2NhcmQudGl0bGV9XCIuIENsaWNrIGEgbGF0ZXIgVG9wIFJhaWwgY2FyZCB0byBsaW5rIEZvcmVzaGFkb3dpbmdcdTIxOTJQYXlvZmYsIG9yIGEgQm90dG9tIFJhaWwgc2xvdCBmb3IgYSBGbGFzaGJhY2suYDtcbiAgICAgIHRoaXMuc2V0U3RhdHVzKGhpbnQsICduZXV0cmFsJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ29tcGxldGluZyBhIGxpbmsgZnJvbSBhY3RpdmVTb3VyY2VJZCAtPiBjYXJkLmlkXG4gICAgdGhpcy5hdHRlbXB0Q3JlYXRlTGluayh0aGlzLmFjdGl2ZVNvdXJjZUlkLCBjYXJkLmlkKTtcbiAgICB0aGlzLmFjdGl2ZVNvdXJjZUlkID0gbnVsbDtcbiAgICB0aGlzLnJlZnJlc2hDYXJkU3RhdGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmRDYXJkQnlJZChpZDogc3RyaW5nKTogU3RvcnlDYXJkIHwgdW5kZWZpbmVkIHtcbiAgICBjb25zdCBtYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgcmV0dXJuIChcbiAgICAgIG1jLm5hcnJhdGl2ZUNhcmRzLmZpbmQoKGMpID0+IGMuaWQgPT09IGlkKSA/P1xuICAgICAgbWMuY2hyb25vbG9naWNhbENhcmRzLmZpbmQoKGMpID0+IGMuaWQgPT09IGlkKVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRDcmVhdGVMaW5rKGZyb21JZDogc3RyaW5nLCB0b0lkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBmcm9tQ2FyZCA9IHRoaXMuZmluZENhcmRCeUlkKGZyb21JZCk7XG4gICAgY29uc3QgdG9DYXJkID0gdGhpcy5maW5kQ2FyZEJ5SWQodG9JZCk7XG4gICAgaWYgKCFmcm9tQ2FyZCB8fCAhdG9DYXJkKSByZXR1cm47XG5cbiAgICBpZiAoZnJvbUNhcmQucmFpbCAhPT0gJ25hcnJhdGl2ZScpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUF1ZGl0V2FybigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFByZXZlbnQgZHVwbGljYXRlIGxpbmsgYmV0d2VlbiBzYW1lIHBhaXJcbiAgICBjb25zdCBkdXBsaWNhdGUgPSB0aGlzLmxpbmtzLmZpbmQoXG4gICAgICAobCkgPT5cbiAgICAgICAgKGwuZnJvbUlkID09PSBmcm9tSWQgJiYgbC50b0lkID09PSB0b0lkKSB8fFxuICAgICAgICAobC5mcm9tSWQgPT09IHRvSWQgJiYgbC50b0lkID09PSBmcm9tSWQpLFxuICAgICk7XG4gICAgaWYgKGR1cGxpY2F0ZSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QXVkaXRXYXJuKCk7XG4gICAgICB0aGlzLnNldFN0YXR1cygnVGhvc2UgdHdvIGNhcmRzIGFyZSBhbHJlYWR5IGxpbmtlZCEgQ2xpY2sgdGhlIHlhcm4gYmFkZ2UgdG8gcmVtb3ZlIG9yIGVkaXQgaXQuJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waW5zUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUF1ZGl0V2FybigpO1xuICAgICAgdGhpcy5zZXRTdGF0dXMoJ091dCBvZiBhbWJlciBwaW5zISBDbGljayBhbiBleGlzdGluZyB5YXJuIGJhZGdlIHRvIHJlY2xhaW0gYSBwaW4uJywgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBsZXQga2luZDogTGlua0tpbmQgPSAnZm9yZXNoYWRvd2luZyc7XG4gICAgbGV0IG9yZGVyZWRGcm9tID0gZnJvbUNhcmQ7XG4gICAgbGV0IG9yZGVyZWRUbyA9IHRvQ2FyZDtcblxuICAgIGlmICh0b0NhcmQucmFpbCA9PT0gJ2Nocm9ub2xvZ2ljYWwnKSB7XG4gICAgICBraW5kID0gJ2ZsYXNoYmFjayc7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEVuc3VyZSBmb3Jlc2hhZG93aW5nIGZsb3dzIGVhcmxpZXIgLT4gbGF0ZXIgYWxvbmcgdGhlIHRvcCByYWlsXG4gICAgICBjb25zdCBpZHhBID0gdGhpcy5jdXJyZW50Q2FzZS5uYXJyYXRpdmVDYXJkcy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IGZyb21JZCk7XG4gICAgICBjb25zdCBpZHhCID0gdGhpcy5jdXJyZW50Q2FzZS5uYXJyYXRpdmVDYXJkcy5maW5kSW5kZXgoKGMpID0+IGMuaWQgPT09IHRvSWQpO1xuICAgICAgaWYgKGlkeEEgPiBpZHhCKSB7XG4gICAgICAgIG9yZGVyZWRGcm9tID0gdG9DYXJkO1xuICAgICAgICBvcmRlcmVkVG8gPSBmcm9tQ2FyZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGaW5kIG1hdGNoaW5nIHJlcXVpcmVkIGxpbmsgKGlmIGFueSkgdG8gb2ZmZXIgdGFpbG9yZWQgQXV0aG9yJ3MgUHVycG9zZSBwcm9tcHRcbiAgICBjb25zdCBtYXRjaGVkUmVxID1cbiAgICAgIHRoaXMuY3VycmVudENhc2UucmVxdWlyZWRMaW5rcy5maW5kKFxuICAgICAgICAocikgPT5cbiAgICAgICAgICByLmtpbmQgPT09IGtpbmQgJiZcbiAgICAgICAgICByLmZyb21JZCA9PT0gb3JkZXJlZEZyb20uaWQgJiZcbiAgICAgICAgICByLnRvSWQgPT09IG9yZGVyZWRUby5pZCxcbiAgICAgICkgPz8gbnVsbDtcblxuICAgIGNvbnN0IG9wdGlvbnMgPSBtYXRjaGVkUmVxXG4gICAgICA/IG1hdGNoZWRSZXEucHVycG9zZU9wdGlvbnNcbiAgICAgIDoga2luZCA9PT0gJ2ZvcmVzaGFkb3dpbmcnXG4gICAgICAgID8gdGhpcy5jdXJyZW50Q2FzZS5nZW5lcmljRm9yZXNoYWRvd1B1cnBvc2VzXG4gICAgICAgIDogdGhpcy5jdXJyZW50Q2FzZS5nZW5lcmljRmxhc2hiYWNrUHVycG9zZXM7XG5cbiAgICBjb25zdCBwcm9tcHQgPSBtYXRjaGVkUmVxXG4gICAgICA/IG1hdGNoZWRSZXEucHVycG9zZVByb21wdFxuICAgICAgOiBraW5kID09PSAnZm9yZXNoYWRvd2luZydcbiAgICAgICAgPyBgV2h5IGRpZCB0aGUgYXV0aG9yIGxpbmsgXCIke29yZGVyZWRGcm9tLnRpdGxlfVwiIHRvIFwiJHtvcmRlcmVkVG8udGl0bGV9XCI/YFxuICAgICAgICA6IGBXaHkgZGlkIHRoZSBhdXRob3IgaW5zZXJ0IFwiJHtvcmRlcmVkRnJvbS50aXRsZX1cIiBhdCB0aGlzIHBvaW50IGluc3RlYWQgb2YgaW4gY2hyb25vbG9naWNhbCBvcmRlciBhdCBcIiR7b3JkZXJlZFRvLnRpdGxlfVwiP2A7XG5cbiAgICB0aGlzLnBlbmRpbmdEcmFmdCA9IHtcbiAgICAgIGtpbmQsXG4gICAgICBmcm9tQ2FyZDogb3JkZXJlZEZyb20sXG4gICAgICB0b0NhcmQ6IG9yZGVyZWRUbyxcbiAgICAgIG1hdGNoZWRSZXEsXG4gICAgICBvcHRpb25zLFxuICAgICAgcHJvbXB0LFxuICAgIH07XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlZYXJuU25hcCgpO1xuICAgIHRoaXMub3BlblB1cnBvc2VNb2RhbCh0aGlzLnBlbmRpbmdEcmFmdCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5QdXJwb3NlTW9kYWwoZHJhZnQ6IFBlbmRpbmdMaW5rRHJhZnQpOiB2b2lkIHtcbiAgICB0aGlzLnB1cnBvc2VFeWVicm93RWwudGV4dENvbnRlbnQgPVxuICAgICAgZHJhZnQua2luZCA9PT0gJ2ZvcmVzaGFkb3dpbmcnXG4gICAgICAgID8gJ0ZPUkVTSEFET1dJTkcgTElOSyBcdTAwQjcgQVVUSE9SXHUyMDE5UyBQVVJQT1NFJ1xuICAgICAgICA6ICdGTEFTSEJBQ0sgTElOSyBcdTAwQjcgQVVUSE9SXHUyMDE5UyBQVVJQT1NFJztcbiAgICB0aGlzLnB1cnBvc2VUaXRsZUVsLnRleHRDb250ZW50ID0gYCR7ZHJhZnQuZnJvbUNhcmQuY29kZX0gXHUyMTkyICR7ZHJhZnQudG9DYXJkLmNvZGV9YDtcbiAgICB0aGlzLnB1cnBvc2VEZXNjRWwudGV4dENvbnRlbnQgPSBkcmFmdC5wcm9tcHQ7XG5cbiAgICB0aGlzLnB1cnBvc2VPcHRpb25zRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgc2h1ZmZsZWQgPSBbLi4uZHJhZnQub3B0aW9uc10uc29ydCgoKSA9PiBNYXRoLnJhbmRvbSgpIC0gMC41KTtcbiAgICBmb3IgKGNvbnN0IG9wdCBvZiBzaHVmZmxlZCkge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3B1cnBvc2Utb3B0aW9uLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC5wdXJwb3NlSWQgPSBvcHQuaWQ7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQubGFiZWw7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuZmluYWxpemVQZW5kaW5nTGluayhvcHQpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnB1cnBvc2VPcHRpb25zRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLnB1cnBvc2VNb2RhbEVsLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VQdXJwb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5wZW5kaW5nRHJhZnQgPSBudWxsO1xuICAgIHRoaXMucHVycG9zZU1vZGFsRWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5hbGl6ZVBlbmRpbmdMaW5rKGNob3NlbjogQXV0aG9yUHVycG9zZU9wdGlvbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5wZW5kaW5nRHJhZnQpIHJldHVybjtcbiAgICBjb25zdCB7IGtpbmQsIGZyb21DYXJkLCB0b0NhcmQgfSA9IHRoaXMucGVuZGluZ0RyYWZ0O1xuXG4gICAgY29uc3QgbmV3TGluazogUGxheWVyTGluayA9IHtcbiAgICAgIGlkOiBgbGlua18ke0RhdGUubm93KCl9XyR7TWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc2xpY2UoMiwgNil9YCxcbiAgICAgIGtpbmQsXG4gICAgICBmcm9tSWQ6IGZyb21DYXJkLmlkLFxuICAgICAgdG9JZDogdG9DYXJkLmlkLFxuICAgICAgcHVycG9zZUlkOiBjaG9zZW4uaWQsXG4gICAgICBwdXJwb3NlTGFiZWw6IGNob3Nlbi5sYWJlbCxcbiAgICAgIHN0YXR1czogJ3BlbmRpbmcnLFxuICAgIH07XG5cbiAgICB0aGlzLmxpbmtzLnB1c2gobmV3TGluayk7XG4gICAgdGhpcy5wZW5kaW5nRHJhZnQgPSBudWxsO1xuICAgIHRoaXMucHVycG9zZU1vZGFsRWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5UGluUGxhY2UoKTtcbiAgICBjb25zdCB0b1B0ID0gdGhpcy5waW5BbmNob3JzLmdldCh0b0NhcmQuaWQpO1xuICAgIGlmICh0b1B0KSB7XG4gICAgICB0aGlzLmJvYXJkLnNwYXduQnVyc3QoXG4gICAgICAgIHRvUHQueCxcbiAgICAgICAgdG9QdC55LFxuICAgICAgICBraW5kID09PSAnZm9yZXNoYWRvd2luZycgPyAnI2YwYjY0OScgOiAnI2Q5NGIzZCcsXG4gICAgICAgIDE2LFxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVBpbkNvdW50ZXIoKTtcbiAgICB0aGlzLnJlZnJlc2hDYXJkU3RhdGVzKCk7XG4gICAgdGhpcy5tZWFzdXJlQW5jaG9ycygpO1xuICAgIHRoaXMuc3luY0xpbmtCYWRnZXMoKTtcbiAgICB0aGlzLnNldFN0YXR1cyhcbiAgICAgIGBQaW5uZWQgJHtraW5kID09PSAnZm9yZXNoYWRvd2luZycgPyAnRm9yZXNoYWRvd2luZycgOiAnRmxhc2hiYWNrJ30gbGluayAoJHtmcm9tQ2FyZC5jb2RlfSBcdTIxOTIgJHt0b0NhcmQuY29kZX0pLiBDbGljayBBVURJVCBDQVNFIHdoZW4gcmVhZHkgdG8gZXZhbHVhdGUhYCxcbiAgICAgICduZXV0cmFsJyxcbiAgICApO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbW92ZUxpbmsobGlua0lkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLmxpbmtzLmZpbmRJbmRleCgobCkgPT4gbC5pZCA9PT0gbGlua0lkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuICAgIHRoaXMubGlua3Muc3BsaWNlKGlkeCwgMSk7XG4gICAgdGhpcy5ob3ZlcmVkTGlua0lkID0gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQaW5SZW1vdmUoKTtcbiAgICB0aGlzLnVwZGF0ZVBpbkNvdW50ZXIoKTtcbiAgICB0aGlzLnJlZnJlc2hDYXJkU3RhdGVzKCk7XG4gICAgdGhpcy5zeW5jTGlua0JhZGdlcygpO1xuICAgIHRoaXMuc2V0U3RhdHVzKCdBbWJlciBwaW4gcmVjbGFpbWVkLiBZb3UgY2FuIHJlLXBpbiBhbm90aGVyIGNsdWUgb3IgZmxhc2hiYWNrLicsICduZXV0cmFsJyk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHRvZ2dsZU1hZ25pZnlpbmdHbGFzcygpOiB2b2lkIHtcbiAgICB0aGlzLm1hZ25pZnlpbmdHbGFzc0FjdGl2ZSA9ICF0aGlzLm1hZ25pZnlpbmdHbGFzc0FjdGl2ZTtcbiAgICBkb2N1bWVudC5ib2R5LmNsYXNzTGlzdC50b2dnbGUoJ2xlbnMtYWN0aXZlJywgdGhpcy5tYWduaWZ5aW5nR2xhc3NBY3RpdmUpO1xuICAgIHRoaXMuYnRuTGVuc0VsLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS10b29sJywgdGhpcy5tYWduaWZ5aW5nR2xhc3NBY3RpdmUpO1xuICAgIHRoaXMubGVuc0xhYmVsRWwudGV4dENvbnRlbnQgPSB0aGlzLm1hZ25pZnlpbmdHbGFzc0FjdGl2ZSA/ICdMRU5TOiBPTicgOiAnUEFDSU5HIExFTlMnO1xuICAgIHRoaXMuYXVkaW8ucGxheUxlbnNDaGltZSgpO1xuXG4gICAgaWYgKHRoaXMubWFnbmlmeWluZ0dsYXNzQWN0aXZlKSB7XG4gICAgICB0aGlzLnNldFN0YXR1cyhcbiAgICAgICAgJ01hZ25pZnlpbmcgR2xhc3MgUGFjaW5nIEF1ZGl0IGFjdGl2ZTogdGVuc2lvbiBjdXJ2ZSByZXZlYWxlZCBhY3Jvc3MgY2hhcHRlcnMhIEluc3BlY3QgY2FyZHMgZm9yIHN0cnVjdHVyYWwgaGludHMuJyxcbiAgICAgICAgJ25ldXRyYWwnLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZXRTdGF0dXMoJ01hZ25pZnlpbmcgR2xhc3Mgc3Rvd2VkLiBQaW4gY2x1ZXMgYW5kIGNsaWNrIEFVRElUIENBU0UgdG8gZXZhbHVhdGUuJywgJ25ldXRyYWwnKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIGF1ZGl0Q2FzZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgaWYgKHRoaXMubGlua3MubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBdWRpdFdhcm4oKTtcbiAgICAgIHRoaXMuc2V0U3RhdHVzKFxuICAgICAgICAnUGluIGF0IGxlYXN0IG9uZSBGb3Jlc2hhZG93aW5nIG9yIEZsYXNoYmFjayBjb25uZWN0aW9uIGJlZm9yZSBhdWRpdGluZyB0aGUgY2FzZSEnLFxuICAgICAgICAnd2FybicsXG4gICAgICApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGxldCB2ZXJpZmllZENvdW50ID0gMDtcbiAgICBsZXQgbmV3bHlVbmxvY2tlZE5vdGVzID0gMDtcbiAgICBjb25zdCBmZWVkYmFja01lc3NhZ2VzOiBzdHJpbmdbXSA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBsaW5rIG9mIHRoaXMubGlua3MpIHtcbiAgICAgIGNvbnN0IHJlcSA9IG1jLnJlcXVpcmVkTGlua3MuZmluZChcbiAgICAgICAgKHIpID0+XG4gICAgICAgICAgci5raW5kID09PSBsaW5rLmtpbmQgJiZcbiAgICAgICAgICByLmZyb21JZCA9PT0gbGluay5mcm9tSWQgJiZcbiAgICAgICAgICByLnRvSWQgPT09IGxpbmsudG9JZCxcbiAgICAgICk7XG5cbiAgICAgIGlmICghcmVxKSB7XG4gICAgICAgIGxpbmsuc3RhdHVzID0gJ3dyb25nX3BhaXInO1xuICAgICAgICBjb25zdCBmcm9tQ2FyZCA9IHRoaXMuZmluZENhcmRCeUlkKGxpbmsuZnJvbUlkKTtcbiAgICAgICAgY29uc3QgdG9DYXJkID0gdGhpcy5maW5kQ2FyZEJ5SWQobGluay50b0lkKTtcbiAgICAgICAgbGluay5mZWVkYmFjayA9IGAke2Zyb21DYXJkPy5jb2RlID8/ICcnfSBcdTIxOTIgJHt0b0NhcmQ/LmNvZGUgPz8gJyd9IGlzbid0IGEgcHJpbWFyeSBzdHJ1Y3R1cmFsIGxpbmsuIFVucGluIHRvIHJlY2xhaW0geW91ciBwaW4uYDtcbiAgICAgICAgZmVlZGJhY2tNZXNzYWdlcy5wdXNoKGxpbmsuZmVlZGJhY2spO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKGxpbmsucHVycG9zZUlkID09PSByZXEuY29ycmVjdFB1cnBvc2VJZCkge1xuICAgICAgICBsaW5rLnN0YXR1cyA9ICd2ZXJpZmllZCc7XG4gICAgICAgIHZlcmlmaWVkQ291bnQrKztcbiAgICAgICAgY29uc3QgYW5jaG9yID0gdGhpcy5waW5BbmNob3JzLmdldChsaW5rLnRvSWQpO1xuICAgICAgICBpZiAoYW5jaG9yKSB0aGlzLmJvYXJkLnNwYXduQnVyc3QoYW5jaG9yLngsIGFuY2hvci55LCAnIzY3ZDg5NCcsIDIwKTtcblxuICAgICAgICBpZiAoIXRoaXMucHJvZ3Jlc3MudW5sb2NrZWROb3RlSWRzLmluY2x1ZGVzKHJlcS5ub3RlLmlkKSkge1xuICAgICAgICAgIHRoaXMucHJvZ3Jlc3MudW5sb2NrZWROb3RlSWRzLnB1c2gocmVxLm5vdGUuaWQpO1xuICAgICAgICAgIG5ld2x5VW5sb2NrZWROb3RlcysrO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMjUwO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsaW5rLnN0YXR1cyA9ICd3cm9uZ19wdXJwb3NlJztcbiAgICAgICAgbGluay5mZWVkYmFjayA9IGBSaWdodCBjb25uZWN0aW9uICgke2xpbmsuZnJvbUlkLnNwbGl0KCdfJylbMV0/LnRvVXBwZXJDYXNlKCl9KSwgYnV0IHJldGhpbmsgdGhlIEF1dGhvcidzIFB1cnBvc2U6ICR7cmVxLnB1cnBvc2VIaW50fWA7XG4gICAgICAgIGZlZWRiYWNrTWVzc2FnZXMucHVzaChsaW5rLmZlZWRiYWNrKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNMaW5rQmFkZ2VzKCk7XG4gICAgdGhpcy51cGRhdGVOb3Rlc1VJKCk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcblxuICAgIGNvbnN0IHRvdGFsUmVxdWlyZWQgPSBtYy5yZXF1aXJlZExpbmtzLmxlbmd0aDtcbiAgICBpZiAodmVyaWZpZWRDb3VudCA9PT0gdG90YWxSZXF1aXJlZCkge1xuICAgICAgLy8gQ2FzZSBzb2x2ZWQhXG4gICAgICBpZiAoIXRoaXMucHJvZ3Jlc3Muc29sdmVkQ2FzZUlkcy5pbmNsdWRlcyhtYy5pZCkpIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzcy5zb2x2ZWRDYXNlSWRzLnB1c2gobWMuaWQpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDUwMDtcbiAgICAgIH1cbiAgICAgIHRoaXMuYXVkaW8ucGxheUF1ZGl0UGFzcygpO1xuICAgICAgdGhpcy5yZW5kZXJDYXNlVGFicygpO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMuc2V0U3RhdHVzKFxuICAgICAgICBgQ0FTRSBWRVJJRklFRCEgQWxsICR7dG90YWxSZXF1aXJlZH0gc3RydWN0dXJhbCBsaW5rcyBjb25maXJtZWQgYW5kICR7dG90YWxSZXF1aXJlZH0gSGlkZGVuIERldGVjdGl2ZSBOb3RlcyB1bmxvY2tlZC5gLFxuICAgICAgICAnb2snLFxuICAgICAgKTtcbiAgICAgIHRoaXMub3BlbkNvbXBsZXRlTW9kYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKG5ld2x5VW5sb2NrZWROb3RlcyA+IDApIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Tm90ZVVubG9jaygpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QXVkaXRXYXJuKCk7XG4gICAgICB9XG4gICAgICBjb25zdCByZW1haW5pbmcgPSB0b3RhbFJlcXVpcmVkIC0gdmVyaWZpZWRDb3VudDtcbiAgICAgIGNvbnN0IGZpcnN0SGludCA9IGZlZWRiYWNrTWVzc2FnZXNbMF1cbiAgICAgICAgPyBgIFRpcDogJHtmZWVkYmFja01lc3NhZ2VzWzBdfWBcbiAgICAgICAgOiBgIFRvZ2dsZSB0aGUgUGFjaW5nIExlbnMgdG8gc3BvdCB0aGUgcmVtYWluaW5nICR7cmVtYWluaW5nfSBzdHJ1Y3R1cmFsIGxpbmske3JlbWFpbmluZyA+IDEgPyAncycgOiAnJ30uYDtcbiAgICAgIHRoaXMuc2V0U3RhdHVzKFxuICAgICAgICBgQXVkaXQgUmVzdWx0OiAke3ZlcmlmaWVkQ291bnR9IC8gJHt0b3RhbFJlcXVpcmVkfSBjb3JlIGxpbmtzIHZlcmlmaWVkLiR7bmV3bHlVbmxvY2tlZE5vdGVzID4gMCA/IGAgVW5sb2NrZWQgJHtuZXdseVVubG9ja2VkTm90ZXN9IEhpZGRlbiBEZXRlY3RpdmUgTm90ZSR7bmV3bHlVbmxvY2tlZE5vdGVzID4gMSA/ICdzJyA6ICcnfSFgIDogJyd9JHtmaXJzdEhpbnR9YCxcbiAgICAgICAgbmV3bHlVbmxvY2tlZE5vdGVzID4gMCA/ICdvaycgOiAnd2FybicsXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Db21wbGV0ZU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IG1jID0gdGhpcy5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCBhbGxTb2x2ZWQgPSBNWVNURVJZX0NBU0VTLmV2ZXJ5KChjKSA9PiB0aGlzLnByb2dyZXNzLnNvbHZlZENhc2VJZHMuaW5jbHVkZXMoYy5pZCkpO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcblxuICAgIHRoaXMuY29tcGxldGVFeWVicm93RWwudGV4dENvbnRlbnQgPSBhbGxTb2x2ZWRcbiAgICAgID8gJ0FMTCBNWVNURVJZIERPU1NJRVJTIFNPTFZFRCdcbiAgICAgIDogYCR7bWMuY2FzZU51bWJlcn0gVkVSSUZJRURgO1xuICAgIHRoaXMuY29tcGxldGVUaXRsZUVsLnRleHRDb250ZW50ID0gbWMudGl0bGU7XG4gICAgdGhpcy5jb21wbGV0ZURlc2NFbC50ZXh0Q29udGVudCA9IGFsbFNvbHZlZFxuICAgICAgPyBgTWFzdGVyIE5hcnJhdGl2ZSBBbmFseXN0ISBZb3UgbWFwcGVkIGV2ZXJ5IGZvcmVzaGFkb3dpbmcgcGF5b2ZmIGFuZCBwcmUtY2xpbWF4IGZsYXNoYmFjayBhY3Jvc3MgYWxsIDMgbXlzdGVyeSBjYXNlcy4gRmluYWwgQW5hbHlzdCBTY29yZTogJHt0aGlzLnNjb3JlfS5gXG4gICAgICA6IGBDbGVhbiBzdHJ1Y3R1cmFsIGFuYWx5c2lzISBZb3UgdW5jb3ZlcmVkIGFsbCAke21jLnJlcXVpcmVkTGlua3MubGVuZ3RofSBuYXJyYXRpdmUgbGlua3MgYW5kIHVubG9ja2VkIGV2ZXJ5IEhpZGRlbiBEZXRlY3RpdmUgTm90ZSBpbiB0aGlzIGRvc3NpZXIuYDtcblxuICAgIHRoaXMuY29tcGxldGVOb3Rlc1ByZXZpZXdFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHJlcSBvZiBtYy5yZXF1aXJlZExpbmtzKSB7XG4gICAgICBjb25zdCBub3RlRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG5vdGVFbC5jbGFzc05hbWUgPSAnc3RpY2t5LW5vdGUnO1xuICAgICAgbm90ZUVsLmlubmVySFRNTCA9IGA8aDQ+JHtyZXEubm90ZS50aXRsZX08L2g0PjxwPiR7cmVxLm5vdGUuYm9keX08L3A+YDtcbiAgICAgIHRoaXMuY29tcGxldGVOb3Rlc1ByZXZpZXdFbC5hcHBlbmRDaGlsZChub3RlRWwpO1xuICAgIH1cblxuICAgIGNvbnN0IGhhc05leHQgPSB0aGlzLmNhc2VJbmRleCA8IE1ZU1RFUllfQ0FTRVMubGVuZ3RoIC0gMTtcbiAgICB0aGlzLmJ0bk5leHRDYXNlRWwudGV4dENvbnRlbnQgPSBoYXNOZXh0ID8gYE5FWFQ6ICR7TVlTVEVSWV9DQVNFU1t0aGlzLmNhc2VJbmRleCArIDFdLmNhc2VOdW1iZXJ9YCA6ICdSRVBMQVkgQ0FTRSBJJztcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWxFbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGluQ291bnRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBtYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgdGhpcy5waW5Db3VudFRleHRFbC50ZXh0Q29udGVudCA9IGAke3RoaXMucGluc1JlbWFpbmluZ30gLyAke21jLnBpbkJ1ZGdldH0gUElOU2A7XG4gIH1cblxuICBwcml2YXRlIGdldFVubG9ja2VkTm90ZXNGb3JDdXJyZW50Q2FzZSgpOiBEZXRlY3RpdmVOb3RlW10ge1xuICAgIHJldHVybiB0aGlzLmN1cnJlbnRDYXNlLnJlcXVpcmVkTGlua3NcbiAgICAgIC5tYXAoKHIpID0+IHIubm90ZSlcbiAgICAgIC5maWx0ZXIoKG4pID0+IHRoaXMucHJvZ3Jlc3MudW5sb2NrZWROb3RlSWRzLmluY2x1ZGVzKG4uaWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTm90ZXNVSSgpOiB2b2lkIHtcbiAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMuZ2V0VW5sb2NrZWROb3Rlc0ZvckN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLmN1cnJlbnRDYXNlLnJlcXVpcmVkTGlua3MubGVuZ3RoO1xuICAgIHRoaXMubm90ZXNMYWJlbEVsLnRleHRDb250ZW50ID0gYE5PVEVTICgke3VubG9ja2VkLmxlbmd0aH0vJHt0b3RhbH0pYDtcblxuICAgIHRoaXMubm90ZXNMaXN0RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgaWYgKHVubG9ja2VkLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3AnKTtcbiAgICAgIHAuY2xhc3NOYW1lID0gJ2VtcHR5LW5vdGVzJztcbiAgICAgIHAudGV4dENvbnRlbnQgPVxuICAgICAgICAnTm8gSGlkZGVuIERldGVjdGl2ZSBOb3RlcyB1bmxvY2tlZCBmb3IgdGhpcyBjYXNlIHlldC4gTGluayBjbHVlcyBvciBmbGFzaGJhY2tzIHdpdGggdGhlIHJpZ2h0IEF1dGhvclx1MjAxOXMgUHVycG9zZSBhbmQgY2xpY2sgQVVESVQgQ0FTRSEnO1xuICAgICAgdGhpcy5ub3Rlc0xpc3RFbC5hcHBlbmRDaGlsZChwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IG5vdGUgb2YgdW5sb2NrZWQpIHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbC5jbGFzc05hbWUgPSAnc3RpY2t5LW5vdGUnO1xuICAgICAgZWwuaW5uZXJIVE1MID0gYDxoND4ke25vdGUudGl0bGV9PC9oND48cD4ke25vdGUuYm9keX08L3A+YDtcbiAgICAgIHRoaXMubm90ZXNMaXN0RWwuYXBwZW5kQ2hpbGQoZWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaENhcmRTdGF0ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgcGlubmVkQ2FyZElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGZvciAoY29uc3QgbCBvZiB0aGlzLmxpbmtzKSB7XG4gICAgICBwaW5uZWRDYXJkSWRzLmFkZChsLmZyb21JZCk7XG4gICAgICBwaW5uZWRDYXJkSWRzLmFkZChsLnRvSWQpO1xuICAgIH1cblxuICAgIGNvbnN0IGNhcmRzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5zdG9yeS1jYXJkJyk7XG4gICAgY2FyZHMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gZWwuZGF0YXNldC5jYXJkSWQgPz8gJyc7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5hY3RpdmVTb3VyY2VJZCA9PT0gaWQ7XG4gICAgICBjb25zdCBpc1Bpbm5lZCA9IHBpbm5lZENhcmRJZHMuaGFzKGlkKSB8fCBpc1NlbGVjdGVkO1xuXG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1zZWxlY3RlZCcsIGlzU2VsZWN0ZWQpO1xuICAgICAgZWwuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICAgJ2lzLXZhbGlkLXRhcmdldCcsXG4gICAgICAgIEJvb2xlYW4odGhpcy5hY3RpdmVTb3VyY2VJZCAmJiB0aGlzLmFjdGl2ZVNvdXJjZUlkICE9PSBpZCksXG4gICAgICApO1xuXG4gICAgICBjb25zdCBhbmNob3JFbCA9IGVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcuY2FyZC1waW4tYW5jaG9yJyk7XG4gICAgICBpZiAoYW5jaG9yRWwpIHtcbiAgICAgICAgaWYgKGlzUGlubmVkKSB7XG4gICAgICAgICAgYW5jaG9yRWwuaW5uZXJIVE1MID0gYDxpbWcgY2xhc3M9XCJjYXJkLXBpbi1pbWdcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9waW5fYW1iZXIucG5nXCIgYWx0PVwiUGlubmVkXCIgLz5gO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGFuY2hvckVsLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwiY2FyZC1waW4tc29ja2V0XCI+PC9kaXY+YDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRTdGF0dXMobXNnOiBzdHJpbmcsIHRvbmU6ICduZXV0cmFsJyB8ICdvaycgfCAnd2FybicpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c1RleHRFbC50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnN0YXR1c1N0cmlwRWwuY2xhc3NMaXN0LnJlbW92ZSgnc3RhdHVzLW9rJywgJ3N0YXR1cy13YXJuJyk7XG4gICAgaWYgKHRvbmUgPT09ICdvaycpIHRoaXMuc3RhdHVzU3RyaXBFbC5jbGFzc0xpc3QuYWRkKCdzdGF0dXMtb2snKTtcbiAgICBpZiAodG9uZSA9PT0gJ3dhcm4nKSB0aGlzLnN0YXR1c1N0cmlwRWwuY2xhc3NMaXN0LmFkZCgnc3RhdHVzLXdhcm4nKTtcbiAgfVxuXG4gIHByaXZhdGUgbWVhc3VyZUFuY2hvcnMoKTogdm9pZCB7XG4gICAgdGhpcy5waW5BbmNob3JzLmNsZWFyKCk7XG4gICAgY29uc3QgYW5jaG9ycyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS1waW4tYW5jaG9yXScpO1xuICAgIGFuY2hvcnMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gZWwuZGF0YXNldC5waW5BbmNob3I7XG4gICAgICBpZiAoIWlkKSByZXR1cm47XG4gICAgICBjb25zdCByZWN0ID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB0aGlzLnBpbkFuY2hvcnMuc2V0KGlkLCB7XG4gICAgICAgIHg6IHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUsXG4gICAgICAgIHk6IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjUsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0xpbmtCYWRnZXMoKTogdm9pZCB7XG4gICAgLy8gUmVtb3ZlIHN0YWxlIGJhZGdlc1xuICAgIGNvbnN0IGFjdGl2ZUlkcyA9IG5ldyBTZXQodGhpcy5saW5rcy5tYXAoKGwpID0+IGwuaWQpKTtcbiAgICBmb3IgKGNvbnN0IFtpZCwgZWxdIG9mIHRoaXMuYmFkZ2VFbGVtZW50cy5lbnRyaWVzKCkpIHtcbiAgICAgIGlmICghYWN0aXZlSWRzLmhhcyhpZCkpIHtcbiAgICAgICAgZWwucmVtb3ZlKCk7XG4gICAgICAgIHRoaXMuYmFkZ2VFbGVtZW50cy5kZWxldGUoaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyZWF0ZS91cGRhdGUgYWN0aXZlIGJhZGdlc1xuICAgIHRoaXMubGlua3MuZm9yRWFjaCgobGluaywgaWR4KSA9PiB7XG4gICAgICBsZXQgYmFkZ2UgPSB0aGlzLmJhZGdlRWxlbWVudHMuZ2V0KGxpbmsuaWQpO1xuICAgICAgaWYgKCFiYWRnZSkge1xuICAgICAgICBiYWRnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBiYWRnZS5jbGFzc05hbWUgPSAneWFybi1iYWRnZSc7XG4gICAgICAgIGJhZGdlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmhvdmVyZWRMaW5rSWQgPSBsaW5rLmlkO1xuICAgICAgICB9KTtcbiAgICAgICAgYmFkZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLmhvdmVyZWRMaW5rSWQgPT09IGxpbmsuaWQpIHRoaXMuaG92ZXJlZExpbmtJZCA9IG51bGw7XG4gICAgICAgIH0pO1xuICAgICAgICBiYWRnZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuICAgICAgICAgIHRoaXMucmVtb3ZlTGluayhsaW5rLmlkKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuYmFkZ2VzTGF5ZXJFbC5hcHBlbmRDaGlsZChiYWRnZSk7XG4gICAgICAgIHRoaXMuYmFkZ2VFbGVtZW50cy5zZXQobGluay5pZCwgYmFkZ2UpO1xuICAgICAgfVxuXG4gICAgICBiYWRnZS5jbGFzc05hbWUgPSAneWFybi1iYWRnZSc7XG4gICAgICBpZiAobGluay5raW5kID09PSAnZmxhc2hiYWNrJykgYmFkZ2UuY2xhc3NMaXN0LmFkZCgna2luZC1mbGFzaGJhY2snKTtcbiAgICAgIGlmIChsaW5rLnN0YXR1cyA9PT0gJ3ZlcmlmaWVkJykgYmFkZ2UuY2xhc3NMaXN0LmFkZCgnc3RhdHVzLXZlcmlmaWVkJyk7XG4gICAgICBpZiAobGluay5zdGF0dXMgPT09ICd3cm9uZ19wYWlyJyB8fCBsaW5rLnN0YXR1cyA9PT0gJ3dyb25nX3B1cnBvc2UnKSB7XG4gICAgICAgIGJhZGdlLmNsYXNzTGlzdC5hZGQoJ3N0YXR1cy13YXJuJyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGljb24gPVxuICAgICAgICBsaW5rLnN0YXR1cyA9PT0gJ3ZlcmlmaWVkJ1xuICAgICAgICAgID8gJ1x1MjcxMydcbiAgICAgICAgICA6IGxpbmsuc3RhdHVzID09PSAnd3JvbmdfcGFpcicgfHwgbGluay5zdGF0dXMgPT09ICd3cm9uZ19wdXJwb3NlJ1xuICAgICAgICAgICAgPyAnISdcbiAgICAgICAgICAgIDogJ1x1MjAyMic7XG4gICAgICBjb25zdCBsYWJlbCA9IGxpbmsua2luZCA9PT0gJ2ZvcmVzaGFkb3dpbmcnID8gJ0NMVUUnIDogJ0ZMQVNIQkFDSyc7XG4gICAgICBiYWRnZS5pbm5lckhUTUwgPSBgPHNwYW4+JHtpY29ufSAke2xhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cInVucGluLXhcIiB0aXRsZT1cIkNsaWNrIHRvIHVucGluXCI+XHUwMEQ3PC9zcGFuPmA7XG4gICAgICBiYWRnZS50aXRsZSA9IGAke2xpbmsucHVycG9zZUxhYmVsfSAoQ2xpY2sgdG8gdW5waW4pYDtcblxuICAgICAgY29uc3QgZnJvbSA9IHRoaXMucGluQW5jaG9ycy5nZXQobGluay5mcm9tSWQpO1xuICAgICAgY29uc3QgdG8gPSB0aGlzLnBpbkFuY2hvcnMuZ2V0KGxpbmsudG9JZCk7XG4gICAgICBpZiAoZnJvbSAmJiB0bykge1xuICAgICAgICBjb25zdCB7IG1pZCB9ID0gdGhpcy5ib2FyZC5jb21wdXRlTGlua0N1cnZlKGZyb20sIHRvLCBsaW5rLmtpbmQsIGlkeCk7XG4gICAgICAgIGJhZGdlLnN0eWxlLmxlZnQgPSBgJHttaWQueH1weGA7XG4gICAgICAgIGJhZGdlLnN0eWxlLnRvcCA9IGAke21pZC55fXB4YDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGROYXJyYXRpdmVDZW50ZXJzKCkge1xuICAgIHJldHVybiB0aGlzLmN1cnJlbnRDYXNlLm5hcnJhdGl2ZUNhcmRzLm1hcCgoY2FyZCkgPT4ge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLnBpbkFuY2hvcnMuZ2V0KGNhcmQuaWQpID8/IHsgeDogMCwgeTogMCB9O1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaWQ6IGNhcmQuaWQsXG4gICAgICAgIHg6IHB0LngsXG4gICAgICAgIHk6IHB0LnksXG4gICAgICAgIHRlbnNpb246IGNhcmQudGVuc2lvbixcbiAgICAgICAgY29kZTogY2FyZC5jb2RlLFxuICAgICAgICBpc0NsaW1heFBlYWs6IGNhcmQuaXNDbGltYXhQZWFrLFxuICAgICAgICBpc0ZsYXNoYmFjazogY2FyZC5pc0ZsYXNoYmFjayxcbiAgICAgIH07XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLmJvYXJkLnN0ZXAoZHQpO1xuICAgIH1cblxuICAgIC8vIEtlZXAgYmFkZ2UgcG9zaXRpb25zIHN1YnRseSBhbmltYXRlZCB3aXRoIHlhcm4gc3dheVxuICAgIGlmICh0aGlzLnBpbkFuY2hvcnMuc2l6ZSA9PT0gMCkge1xuICAgICAgdGhpcy5tZWFzdXJlQW5jaG9ycygpO1xuICAgIH1cbiAgICB0aGlzLmxpbmtzLmZvckVhY2goKGxpbmssIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmJhZGdlRWxlbWVudHMuZ2V0KGxpbmsuaWQpO1xuICAgICAgY29uc3QgZnJvbSA9IHRoaXMucGluQW5jaG9ycy5nZXQobGluay5mcm9tSWQpO1xuICAgICAgY29uc3QgdG8gPSB0aGlzLnBpbkFuY2hvcnMuZ2V0KGxpbmsudG9JZCk7XG4gICAgICBpZiAoYmFkZ2UgJiYgZnJvbSAmJiB0bykge1xuICAgICAgICBjb25zdCB7IG1pZCB9ID0gdGhpcy5ib2FyZC5jb21wdXRlTGlua0N1cnZlKGZyb20sIHRvLCBsaW5rLmtpbmQsIGlkeCk7XG4gICAgICAgIGJhZGdlLnN0eWxlLmxlZnQgPSBgJHttaWQueH1weGA7XG4gICAgICAgIGJhZGdlLnN0eWxlLnRvcCA9IGAke21pZC55fXB4YDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IG1pZFJlY3QgPSB0aGlzLm1pZENoYW5uZWxFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLmJvYXJkLnJlbmRlcih7XG4gICAgICBjdXJyZW50Q2FzZTogdGhpcy5jdXJyZW50Q2FzZSxcbiAgICAgIGxpbmtzOiB0aGlzLmxpbmtzLFxuICAgICAgcGluQW5jaG9yczogdGhpcy5waW5BbmNob3JzLFxuICAgICAgYWN0aXZlU291cmNlSWQ6IHRoaXMuYWN0aXZlU291cmNlSWQsXG4gICAgICBwb2ludGVyOiB0aGlzLnBvaW50ZXIsXG4gICAgICBtYWduaWZ5aW5nR2xhc3NBY3RpdmU6IHRoaXMubWFnbmlmeWluZ0dsYXNzQWN0aXZlLFxuICAgICAgcG9pbnRlckluc2lkZTogdGhpcy5wb2ludGVySW5zaWRlLFxuICAgICAgaG92ZXJlZExpbmtJZDogdGhpcy5ob3ZlcmVkTGlua0lkLFxuICAgICAgbmFycmF0aXZlQ2VudGVyczogdGhpcy5idWlsZE5hcnJhdGl2ZUNlbnRlcnMoKSxcbiAgICAgIG1pZENoYW5uZWxUb3A6IG1pZFJlY3QudG9wLFxuICAgICAgbWlkQ2hhbm5lbEJvdHRvbTogbWlkUmVjdC5ib3R0b20sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VGltZSA9IG5vdztcbiAgICB0aGlzLnJlbmRlckZyYW1lKGR0KTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCB2ZXJpZmllZENvdW50ID0gdGhpcy5saW5rcy5maWx0ZXIoKGwpID0+IGwuc3RhdHVzID09PSAndmVyaWZpZWQnKS5sZW5ndGg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgY2FzZUluZGV4OiB0aGlzLmNhc2VJbmRleCxcbiAgICAgIGNhc2VJZDogdGhpcy5jdXJyZW50Q2FzZS5pZCxcbiAgICAgIHBpbnNSZW1haW5pbmc6IHRoaXMucGluc1JlbWFpbmluZyxcbiAgICAgIHBpbkJ1ZGdldDogdGhpcy5jdXJyZW50Q2FzZS5waW5CdWRnZXQsXG4gICAgICBsaW5rc0NvdW50OiB0aGlzLmxpbmtzLmxlbmd0aCxcbiAgICAgIHZlcmlmaWVkQ291bnQsXG4gICAgICByZXF1aXJlZENvdW50OiB0aGlzLmN1cnJlbnRDYXNlLnJlcXVpcmVkTGlua3MubGVuZ3RoLFxuICAgICAgdW5sb2NrZWROb3Rlc0NvdW50OiB0aGlzLnByb2dyZXNzLnVubG9ja2VkTm90ZUlkcy5sZW5ndGgsXG4gICAgICBtYWduaWZ5aW5nR2xhc3NBY3RpdmU6IHRoaXMubWFnbmlmeWluZ0dsYXNzQWN0aXZlLFxuICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQodGhpcy5wb2ludGVyLngpLCB5OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlci55KSB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gdGhpcy5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5yZW5kZXJGcmFtZSgxIC8gNjApO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0Q2FzZTogKGluZGV4ID0gMCkgPT4ge1xuICAgICAgICBkb2N1bWVudC5ib2R5LmNsYXNzTGlzdC5yZW1vdmUoJ29uLXRpdGxlJyk7XG4gICAgICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLmxvYWRDYXNlKGluZGV4LCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlTWFnbmlmeWluZ0dsYXNzOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudG9nZ2xlTWFnbmlmeWluZ0dsYXNzKCk7XG4gICAgICB9LFxuICAgICAgYXVkaXRDYXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaXRDYXNlKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgdm9pZCBkb2N1bWVudC5mb250cz8ucmVhZHkuZmluYWxseSgoKSA9PiB7XG4gICAgbmV3IENvcmtib2FyZENocm9ub2xvZ3lHYW1lKCk7XG4gIH0pO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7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
