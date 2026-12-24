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

  // src/data/cases.ts
  var BRIEFINGS = [
    {
      id: "briefing-1",
      title: "Briefing I: Core Ambiguities",
      subtitle: "Sanction, Temper, Execute & Currency across Law, Science, Arts & Economics",
      targetWords: ["sanction", "temper", "execute", "currency"],
      cases: [
        {
          id: "b1-sanction-law",
          caseCode: "CASE 01-A",
          word: "sanction",
          displayWord: "sanction",
          discipline: "law",
          subDiscipline: "International Law",
          sourceTitle: "Maritime Arbitration Docket, Art. 14",
          excerpt: "Following [[repeated treaty violations]], the tribunal imposed an immediate trade {{sanction}} to [[compel compliance]] from the shipping syndicate.",
          clueNotes: {
            "repeated treaty violations": "Breach of rules signals a punitive consequence, not approval.",
            "compel compliance": "Forcing obedience points to a coercive legal penalty."
          },
          lampHint: 'Notice "violations" and "compel compliance"\u2014here the court is penalizing misconduct.',
          footnote: 'Archival Note: In legal dockets, "impose a sanction" denotes a formal penalty or coercive restriction.',
          linkInsight: 'Contronym alert! "Sanction" flips from legal penalty to official approval depending on context.',
          options: [
            {
              id: "opt-1",
              label: "Legal Penalty",
              definition: "A formal coercive measure or penalty imposed to enforce obedience to a law or treaty.",
              trapType: "exact",
              isCorrect: true,
              feedback: 'Spot on! "Imposed" + "compel compliance" confirms the punitive legal sense.'
            },
            {
              id: "opt-2",
              label: "Official Approval",
              definition: "Formal permission, endorsement, or authorization granted by an authority.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain trap! "Sanction" can mean approval, but "violations" and "compel compliance" signal a penalty here.'
            },
            {
              id: "opt-3",
              label: "Sacred Sanctuary",
              definition: "A protected refuge or consecrated space set aside from public jurisdiction.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday sound-alike trap! That describes "sanctuary", not a trade sanction.'
            },
            {
              id: "opt-4",
              label: "Public Apology",
              definition: "A voluntary statement expressing regret for an administrative oversight.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Not quite\u2014a tribunal imposes sanctions to force compliance, not to issue an apology."
            }
          ]
        },
        {
          id: "b1-temper-science",
          caseCode: "CASE 01-B",
          word: "temper",
          displayWord: "temper",
          discipline: "science",
          subDiscipline: "Metallurgy",
          sourceTitle: "Foundry Materials Handbook, Sec. 7.2",
          excerpt: "After quenching the [[brittle high-carbon steel]] in oil, the smiths reheat the alloy to 260\xB0C to {{temper}} the blade for [[greater toughness]].",
          clueNotes: {
            "brittle high-carbon steel": "Refers to physical metal alloy properties, not human mood.",
            "greater toughness": "Describes improving structural durability through controlled heating."
          },
          lampHint: "Reheating quenched steel at 260\xB0C is a heat-treatment process, not an emotional reaction.",
          footnote: "Foundry Margin Note: Tempering relieves internal stress after quenching so steel resists shattering.",
          linkInsight: '"Temper" unites metallurgy and music through the idea of carefully moderating extremes.',
          options: [
            {
              id: "opt-1",
              label: "Heat-Treat Metal",
              definition: "To improve the hardness and elasticity of metal by controlled reheating and cooling.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Exact match! Quenching and reheating high-carbon steel defines metallurgical tempering."
            },
            {
              id: "opt-2",
              label: "Sudden Anger",
              definition: "A person\u2019s tendency to become irritated, frustrated, or lose emotional control.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday trap! In daily speech "temper" means anger, but here the subject is heated steel.'
            },
            {
              id: "opt-3",
              label: "Tune Pitch Intervals",
              definition: "To adjust the frequency ratios of a musical scale so instruments play in tune across keys.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain trap! That is the Music Theory sense of "temper", not Metallurgy.'
            },
            {
              id: "opt-4",
              label: "Measure Temperature",
              definition: "To record the exact thermal reading of a furnace using a calibrated thermometer.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Close word root, wrong meaning\u2014tempering actively alters the metal\u2019s structure rather than measuring heat."
            }
          ]
        },
        {
          id: "b1-execute-law",
          caseCode: "CASE 01-C",
          word: "execute",
          displayWord: "execute",
          discipline: "law",
          subDiscipline: "Contract Law",
          sourceTitle: "Commercial Conveyance Ledger, Folio 9",
          excerpt: "Both corporate counsels must [[sign and notarize]] the revised lease before Friday to legally {{execute}} the [[binding agreement]].",
          clueNotes: {
            "sign and notarize": "Formal signing steps make a legal document valid.",
            "binding agreement": "A contract is put into legal effect, not destroyed."
          },
          lampHint: 'Look at "sign and notarize" + "binding agreement"\u2014this is about validating a contract.',
          footnote: 'Clerk\u2019s Annotation: An "executed contract" is one completed with all required signatures and formalities.',
          linkInsight: 'Across Law and Performing Arts, "execute" means carrying out a formal plan with precision.',
          options: [
            {
              id: "opt-1",
              label: "Make Legally Valid",
              definition: "To complete and put a legal document or contract into effect through required signatures.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Precisely right! Signing and notarizing a lease legally executes the agreement."
            },
            {
              id: "opt-2",
              label: "Carry Out Death Sentence",
              definition: "To put a condemned prisoner to death in accordance with a judicial order.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Common trap! While "execute" has a capital-punishment sense, the object here is a commercial lease.'
            },
            {
              id: "opt-3",
              label: "Perform Choreography",
              definition: "To perform a demanding physical maneuver or artistic passage with technical skill.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That sense belongs to Performing Arts, not Contract Law."
            },
            {
              id: "opt-4",
              label: "Cancel a Clause",
              definition: "To strike out or permanently revoke a disputed paragraph from a draft.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Opposite direction\u2014executing a lease activates it rather than canceling it."
            }
          ]
        },
        {
          id: "b1-currency-arts",
          caseCode: "CASE 01-D",
          word: "currency",
          displayWord: "currency",
          discipline: "arts",
          subDiscipline: "Journalism & Media",
          sourceTitle: "Editorial Style Review, Vol. 12",
          excerpt: "Although the essay was drafted in 1998, its critique of [[viral misinformation]] has gained remarkable {{currency}} among [[modern readers]].",
          clueNotes: {
            "viral misinformation": "A contemporary issue that makes an older essay newly relevant.",
            "modern readers": "Points to widespread acceptance and relevance in the present moment."
          },
          lampHint: "An essay from 1998 isn\u2019t earning coins\u2014it is gaining relevance and circulation today.",
          footnote: 'Editorial Margin: In journalism and rhetoric, "currency" means being widely accepted or relevant right now.',
          linkInsight: 'Both Economics and Journalism trace "currency" to Latin currere ("to run/flow")\u2014money or ideas in circulation!',
          options: [
            {
              id: "opt-1",
              label: "Widespread Relevance",
              definition: "The quality of being widely accepted, circulated, or relevant at the present time.",
              trapType: "exact",
              isCorrect: true,
              feedback: 'Brilliant! The 1998 essay gained renewed relevance ("currency") among modern readers.'
            },
            {
              id: "opt-2",
              label: "Paper Money & Coins",
              definition: "A system of physical banknotes and minted coins used as a medium of exchange.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday trap! An essay doesn\u2019t gain banknotes\u2014look at "1998" contrasted with "modern readers."'
            },
            {
              id: "opt-3",
              label: "Electric Flow",
              definition: "The rate at which electric charge moves through a conductive wire.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Careful\u2014that is "current" in physics, not "currency" in journalism.'
            },
            {
              id: "opt-4",
              label: "Monetary Exchange Rate",
              definition: "The floating market value of one nation\u2019s tender measured against another.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! Exchange rates belong to Economics, whereas this excerpt analyzes an essay."
            }
          ]
        },
        {
          id: "b1-sanction-economics",
          caseCode: "CASE 01-E",
          word: "sanction",
          displayWord: "sanction",
          discipline: "economics",
          subDiscipline: "Financial Governance",
          sourceTitle: "Central Treasury Bulletin, Issue 42",
          excerpt: "The municipal bond expansion cannot proceed until the [[budget oversight board]] grants formal {{sanction}} for the [[infrastructure credit line]].",
          clueNotes: {
            "budget oversight board": "An approving authority reviewing a funding proposal.",
            "infrastructure credit line": 'Wait for permission ("cannot proceed until... grants") signals authorization.'
          },
          lampHint: 'Look at the verb "grants" and "cannot proceed until"\u2014this is permission, not punishment!',
          footnote: 'Treasury Footnote: "Grant formal sanction" is standard financial prose for official budgetary approval.',
          linkInsight: 'EVIDENCE LINK: "Sanction" flips from a punitive legal penalty (Law) to official authorization (Economics)!',
          options: [
            {
              id: "opt-1",
              label: "Official Authorization",
              definition: "Formal approval, endorsement, or permission granted by a governing body.",
              trapType: "exact",
              isCorrect: true,
              feedback: 'Masterful! "Grants formal sanction" confirms official approval\u2014linking both contronym senses!'
            },
            {
              id: "opt-2",
              label: "Trade Embargo Penalty",
              definition: "A punitive economic restriction imposed to punish a nation or corporation.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain trap! You don\u2019t wait for a board to "grant" a penalty before launching a bond expansion.'
            },
            {
              id: "opt-3",
              label: "Tax Deduction",
              definition: "A routine rebate reducing a household\u2019s annual taxable income.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Not quite\u2014the board is approving the entire bond expansion, not issuing a tax rebate."
            },
            {
              id: "opt-4",
              label: "Public Protest",
              definition: "An organized boycott opposing a government spending proposal.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Context shows the project needs the board\u2019s official green light."
            }
          ]
        },
        {
          id: "b1-temper-arts",
          caseCode: "CASE 01-F",
          word: "temper",
          displayWord: "temper",
          discipline: "arts",
          subDiscipline: "Music Theory",
          sourceTitle: "Conservatory Acoustics Monograph, Ch. 3",
          excerpt: "To allow the harpsichord to modulate cleanly into [[distant keys]], the technician must {{temper}} the [[fifth intervals]] by narrowing them slightly.",
          clueNotes: {
            "distant keys": "Harmonic modulation across the musical circle of fifths.",
            "fifth intervals": "Tuning musical pitch relationships by tiny acoustic adjustments."
          },
          lampHint: '"Modulate into distant keys" and "narrowing fifth intervals" refer strictly to musical tuning.',
          footnote: "Conservatory Note: Equal temperament slightly adjusts pure acoustic intervals so all 12 keys sound harmonious.",
          linkInsight: 'EVIDENCE LINK: "Temper" balances extremes in both Metallurgy (steel toughness) and Music (pitch intervals)!',
          options: [
            {
              id: "opt-1",
              label: "Adjust Pitch Tuning",
              definition: "To subtly alter musical intervals from pure ratios so an instrument plays cleanly across keys.",
              trapType: "exact",
              isCorrect: true,
              feedback: 'Spot on! Narrowing fifth intervals for modulation is the exact music-theory sense of "temper."'
            },
            {
              id: "opt-2",
              label: "Harden Heated Steel",
              definition: "To reheat and cool metal alloy to reduce brittleness and increase durability.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That is the Metallurgy sense\u2014here we are tuning harpsichord intervals."
            },
            {
              id: "opt-3",
              label: "Fiery Mood",
              definition: "A quick inclination toward irritation or explosive anger.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday trap! A technician cannot "narrow" an angry mood on a harpsichord.'
            },
            {
              id: "opt-4",
              label: "Play Faster Tempo",
              definition: "To accelerate the rhythmic beats per minute during a musical finale.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Watch out for "tempo"! Tempering adjusts pitch intervals, not speed.'
            }
          ]
        },
        {
          id: "b1-execute-arts",
          caseCode: "CASE 01-G",
          word: "execute",
          displayWord: "execute",
          discipline: "arts",
          subDiscipline: "Performing Arts",
          sourceTitle: "Choreography Guild Critique, No. 18",
          excerpt: "During the final act, the lead soloist managed to {{execute}} a [[triple pirouette]] without losing [[rhythmic alignment]] with the orchestra.",
          clueNotes: {
            "triple pirouette": "A precise, technically demanding dance maneuver.",
            "rhythmic alignment": "Artistic precision during live stage performance."
          },
          lampHint: 'A soloist performing a "triple pirouette" in time with an orchestra is carrying out a skilled move.',
          footnote: 'Stage Review Note: In dance and music, "execute" evaluates technical precision in performing a passage.',
          linkInsight: 'EVIDENCE LINK: "Execute" shifts from validating legal contracts (Law) to performing skilled choreography (Arts)!',
          options: [
            {
              id: "opt-1",
              label: "Perform with Skill",
              definition: "To carry out or perform a demanding artistic movement or passage with technical precision.",
              trapType: "exact",
              isCorrect: true,
              feedback: 'Bravo! Performing a triple pirouette cleanly is the exact artistic sense of "execute."'
            },
            {
              id: "opt-2",
              label: "Sign a Legal Contract",
              definition: "To validate and put a formal written deed into binding legal effect.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Contract Law\u2014here the soloist is dancing on stage."
            },
            {
              id: "opt-3",
              label: "Put to Death",
              definition: "To carry out a sentence of capital punishment.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Context is a live ballet performance, not a courtroom sentence."
            },
            {
              id: "opt-4",
              label: "Design Stage Lighting",
              definition: "To draft electrical cues and spotlight diagrams prior to opening night.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Too indirect\u2014the soloist is actively performing the pirouette on stage."
            }
          ]
        },
        {
          id: "b1-currency-economics",
          caseCode: "CASE 01-H",
          word: "currency",
          displayWord: "currency",
          discipline: "economics",
          subDiscipline: "Macroeconomics",
          sourceTitle: "Reserve Monetary Report, Q3",
          excerpt: "To stabilize [[import prices]], the central bank intervened in [[foreign exchange markets]] to defend the national {{currency}}.",
          clueNotes: {
            "import prices": "International trade pricing depends on monetary exchange value.",
            "foreign exchange markets": "Global trading venues for sovereign money systems."
          },
          lampHint: '"Central bank" and "foreign exchange markets" anchor this squarely in macroeconomic money.',
          footnote: "Reserve Margin: Sovereign currency denotes a state\u2019s official monetary unit traded on FX markets.",
          linkInsight: 'EVIDENCE LINK: "Currency" bridges Journalism (circulating ideas) and Economics (circulating national money)!',
          options: [
            {
              id: "opt-1",
              label: "Sovereign Monetary System",
              definition: "A nation\u2019s official system of money used as a medium of exchange and traded on FX markets.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Clean sweep! Foreign exchange intervention confirms the macroeconomic monetary sense."
            },
            {
              id: "opt-2",
              label: "Cultural Relevance",
              definition: "The state of an idea or essay being widely discussed and accepted today.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s the Journalism sense\u2014central banks defend monetary units, not essays."
            },
            {
              id: "opt-3",
              label: "Ocean Stream",
              definition: "A continuous directional movement of seawater driven by wind and temperature.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Look-alike trap! That\u2019s an ocean "current", not a national currency.'
            },
            {
              id: "opt-4",
              label: "Up-to-Date News",
              definition: "Breaking headlines broadcast within minutes of a press conference.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Close to "current events," but "import prices" and "central bank" point to money.'
            }
          ]
        }
      ]
    },
    {
      id: "briefing-2",
      title: "Briefing II: Technical Precision",
      subtitle: "Scale, Instrument, Articulate & Compound across four disciplines",
      targetWords: ["scale", "instrument", "articulate", "compound"],
      cases: [
        {
          id: "b2-scale-science",
          caseCode: "CASE 02-A",
          word: "scale",
          displayWord: "scale",
          discipline: "science",
          subDiscipline: "Chemistry & Engineering",
          sourceTitle: "Geothermal Plant Maintenance Log",
          excerpt: "Hard groundwater left thick [[calcium carbonate]] {{scale}} inside the [[boiler pipes]], reducing thermal transfer efficiency by eighteen percent.",
          clueNotes: {
            "calcium carbonate": "Mineral crust deposited by hard water.",
            "boiler pipes": "Industrial heating conduits where mineral buildup forms."
          },
          lampHint: 'Notice "calcium carbonate" inside "boiler pipes"\u2014this is a hard mineral crust, not a weighing device!',
          footnote: 'Plant Footnote: Industrial "scale" (or limescale) is an insoluble mineral flake coating heated pipes.',
          linkInsight: '"Scale" shifts dramatically from mineral pipe deposits to musical pitch ladders.',
          options: [
            {
              id: "opt-1",
              label: "Mineral Crust Deposit",
              definition: "A hard, flaky coating of mineral residue formed inside pipes or boilers by hard water.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Sharp deduction! Calcium carbonate inside boiler pipes is classic limescale."
            },
            {
              id: "opt-2",
              label: "Weighing Balance",
              definition: "A laboratory device used to measure the mass or weight of a sample.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Hard water doesn\u2019t leave a weighing machine inside boiler pipes."
            },
            {
              id: "opt-3",
              label: "Graduated Musical Notes",
              definition: "An ordered sequence of ascending or descending musical pitches.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain trap! That\u2019s the Music sense of "scale", not industrial chemistry.'
            },
            {
              id: "opt-4",
              label: "Map Distance Ratio",
              definition: "The proportional relationship between a distance on a map and the real ground.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Good academic sense, wrong context\u2014here it\u2019s physical calcium carbonate buildup."
            }
          ]
        },
        {
          id: "b2-instrument-law",
          caseCode: "CASE 02-B",
          word: "instrument",
          displayWord: "instrument",
          discipline: "law",
          subDiscipline: "Estate & Property Law",
          sourceTitle: "Probate Registry Filing #408",
          excerpt: "The court verified that the [[handwritten codicil]] qualified as a valid [[testamentary]] {{instrument}} transferring ownership of the orchard.",
          clueNotes: {
            "handwritten codicil": "A formal legal supplement to a will.",
            "testamentary": "Relating to a written will or legal transfer of estate property."
          },
          lampHint: 'A "codicil" transferring an orchard is a legal document, not a violin or lab gauge.',
          footnote: 'Probate Margin: In law, an "instrument" is any formal written legal document (deed, will, bond, or contract).',
          linkInsight: 'Law calls binding documents "instruments", while Science uses the word for precision sensors.',
          options: [
            {
              id: "opt-1",
              label: "Formal Legal Document",
              definition: "An official written document, such as a deed, will, or contract, that establishes legal rights.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Exact! A testamentary codicil is a classic legal instrument."
            },
            {
              id: "opt-2",
              label: "Musical Device",
              definition: "An acoustic or electronic object played to produce musical tones.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Probate courts verify written documents, not orchestral instruments."
            },
            {
              id: "opt-3",
              label: "Scientific Measuring Gauge",
              definition: "A calibrated apparatus used to detect or record physical measurements.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain trap! That\u2019s the Science sense\u2014look at "codicil" and "transferring ownership."'
            },
            {
              id: "opt-4",
              label: "Courtroom Witness",
              definition: "An individual summoned under oath to testify about disputed events.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Not a person\u2014the excerpt specifies a "handwritten codicil."'
            }
          ]
        },
        {
          id: "b2-articulate-science",
          caseCode: "CASE 02-C",
          word: "articulate",
          displayWord: "articulate",
          discipline: "science",
          subDiscipline: "Anatomy & Paleontology",
          sourceTitle: "Vertebrate Fossil Monograph, Plate 6",
          excerpt: "The paleontologist demonstrated how the [[upper humerus]] and [[shoulder socket]] {{articulate}} to allow a wide circular sweep of the wing.",
          clueNotes: {
            "upper humerus": "A skeletal limb bone.",
            "shoulder socket": "The anatomical joint where two bones connect and pivot."
          },
          lampHint: "Bones and sockets don\u2019t give speeches\u2014they connect at a movable joint!",
          footnote: 'Anatomy Note: In biology, "articulate" means to unite or connect by a flexible joint.',
          linkInsight: 'Both Anatomy (connecting bones) and Rhetoric (connecting clear syllables) come from Latin artus ("joint").',
          options: [
            {
              id: "opt-1",
              label: "Connect at a Joint",
              definition: "To join together at a movable anatomical joint so two skeletal parts can pivot.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Spot on! Humerus + shoulder socket confirms the anatomical joint sense."
            },
            {
              id: "opt-2",
              label: "Speak Eloqently",
              definition: "To express complex thoughts fluently and clearly in spoken language.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Fossil bones don\u2019t speak\u2014they connect at a joint."
            },
            {
              id: "opt-3",
              label: "Pronounce Musical Notes",
              definition: "To shape the attack and separation between consecutive notes in a melody.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s the Arts/Music sense of articulation."
            },
            {
              id: "opt-4",
              label: "Fossilize in Stone",
              definition: "To replace organic bone tissue with minerals over millions of years.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Look at "allow a wide circular sweep"\u2014the verb describes how the joint moves.'
            }
          ]
        },
        {
          id: "b2-compound-economics",
          caseCode: "CASE 02-D",
          word: "compound",
          displayWord: "compound",
          discipline: "economics",
          subDiscipline: "Finance & Banking",
          sourceTitle: "Long-Term Savings Advisory, Sec. 3",
          excerpt: "Because dividends are reinvested automatically, interest continues to {{compound}} [[quarterly]] on both the [[original principal]] and prior gains.",
          clueNotes: {
            "quarterly": "Recurring calculation periods four times a year.",
            "original principal": "Financial base sum that grows faster when interest earns interest."
          },
          lampHint: 'Reinvested dividends growing on "principal and prior gains" is the hallmark of financial compounding.',
          footnote: "Actuarial Note: Compound interest calculates returns on accumulated prior interest, not just initial principal.",
          linkInsight: '"Compound" builds layered growth in Finance and bonded substances in Chemistry.',
          options: [
            {
              id: "opt-1",
              label: "Accrue Interest on Interest",
              definition: "To calculate financial returns on both the initial principal and previously accumulated interest.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Exactly right! Principal + prior gains reinvested quarterly defines financial compounding."
            },
            {
              id: "opt-2",
              label: "Make a Problem Worse",
              definition: "To intensify an existing mistake or difficulty by adding new complications.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Here compounding grows savings dividends\u2014it\u2019s not worsening a crisis."
            },
            {
              id: "opt-3",
              label: "Chemically Bonded Substance",
              definition: "A pure material formed when two or more distinct elements bond in fixed proportions.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Chemistry\u2014this excerpt is from a savings advisory."
            },
            {
              id: "opt-4",
              label: "Walled Enclosure",
              definition: "A fenced residential or diplomatic complex containing several buildings.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Wrong part of speech and domain\u2014here "compound" is a financial verb.'
            }
          ]
        },
        {
          id: "b2-scale-arts",
          caseCode: "CASE 02-E",
          word: "scale",
          displayWord: "scale",
          discipline: "arts",
          subDiscipline: "Music Composition",
          sourceTitle: "Chamber Music Workbook, Unit 5",
          excerpt: "To evoke a [[dreamlike atmosphere]], the composer abandoned the major key and built the flute melody on a [[whole-tone]] {{scale}}.",
          clueNotes: {
            "dreamlike atmosphere": "Artistic tonal color created by specific pitch intervals.",
            "whole-tone": "A musical pitch sequence separated evenly by whole steps."
          },
          lampHint: '"Major key" and "whole-tone" point directly to an ordered set of musical pitches.',
          footnote: "Theory Margin: A whole-tone scale divides the octave into six equal whole steps, blurring tonal center.",
          linkInsight: 'EVIDENCE LINK: "Scale" links industrial Chemistry (mineral crust) with Music Composition (pitch ladder)!',
          options: [
            {
              id: "opt-1",
              label: "Ordered Pitch Sequence",
              definition: "A graduated series of musical notes arranged by ascending or descending pitch intervals.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Spot on! A whole-tone scale is a classic compositional pitch structure."
            },
            {
              id: "opt-2",
              label: "Mineral Boiler Residue",
              definition: "Flaky calcium deposits accumulating inside heated water pipes.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s industrial Chemistry\u2014here we\u2019re analyzing a flute melody."
            },
            {
              id: "opt-3",
              label: "Climb a Steep Cliff",
              definition: "To ascend a sheer rock wall using ropes and handholds.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday verb trap! Here "scale" is a noun modified by "whole-tone."'
            },
            {
              id: "opt-4",
              label: "Fish Armor Plate",
              definition: "One of the small overlapping bony plates protecting a reptile or fish.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Biological meaning\u2014unrelated to flute melodies or major keys."
            }
          ]
        },
        {
          id: "b2-instrument-science",
          caseCode: "CASE 02-F",
          word: "instrument",
          displayWord: "instrument",
          discipline: "science",
          subDiscipline: "Observational Astronomy",
          sourceTitle: "Orbital Telemetry Brief, Rev. 4",
          excerpt: "Engineers calibrated the [[infrared spectrograph]], the satellite\u2019s primary {{instrument}} for [[measuring atmospheric methane]] on distant exoplanets.",
          clueNotes: {
            "infrared spectrograph": "A specialized scientific sensor analyzing light wavelengths.",
            "measuring atmospheric methane": "Precision quantitative data collection."
          },
          lampHint: 'An "infrared spectrograph" used for "measuring" is a calibrated scientific apparatus.',
          footnote: "Mission Spec: Payload instruments convert faint optical or thermal signals into calibrated telemetry.",
          linkInsight: 'EVIDENCE LINK: "Instrument" connects Probate Law (binding documents) with Astronomy (precision sensors)!',
          options: [
            {
              id: "opt-1",
              label: "Precision Measuring Device",
              definition: "A calibrated scientific apparatus designed to detect, measure, or record physical phenomena.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Exact calibration! The spectrograph is a scientific measuring instrument."
            },
            {
              id: "opt-2",
              label: "Formal Legal Deed",
              definition: "A signed written document that conveys property or establishes legal obligations.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Estate Law\u2014satellites carry optical sensors, not deeds."
            },
            {
              id: "opt-3",
              label: "Band or Orchestra Piece",
              definition: "A musical device played to create melody or rhythm.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! An infrared spectrograph measures light, not music."
            },
            {
              id: "opt-4",
              label: "Rocket Booster Fuel",
              definition: "A chemical propellant burned to push a spacecraft into orbit.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Not fuel\u2014the spectrograph is the measurement tool aboard the satellite."
            }
          ]
        },
        {
          id: "b2-articulate-arts",
          caseCode: "CASE 02-G",
          word: "articulate",
          displayWord: "articulate",
          discipline: "arts",
          subDiscipline: "Vocal & Instrumental Performance",
          sourceTitle: "Baroque Strings Masterclass Notes",
          excerpt: "Rather than slurring the rapid sixteenth notes together, the cellist used crisp bow strokes to {{articulate}} every [[staccato phrase]] with [[crystal clarity]].",
          clueNotes: {
            "staccato phrase": "Short, detached musical notes requiring crisp separation.",
            "crystal clarity": "Distinct shaping of individual notes during performance."
          },
          lampHint: '"Crisp bow strokes" and "staccato phrase" describe shaping individual musical notes distinctly.',
          footnote: "Performance Note: Musical articulation governs how cleanly each note starts, sustains, and separates.",
          linkInsight: 'EVIDENCE LINK: "Articulate" connects Paleontology (skeletal joints) and Music (distinct note shaping)!',
          options: [
            {
              id: "opt-1",
              label: "Shape Distinct Musical Notes",
              definition: "To execute individual notes with clear attack, separation, and expressive phrasing.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Crisp execution! Shaping staccato cello strokes is musical articulation."
            },
            {
              id: "opt-2",
              label: "Form a Skeletal Joint",
              definition: "To connect two bones so a limb can pivot freely.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Anatomy\u2014here the cellist is shaping staccato notes."
            },
            {
              id: "opt-3",
              label: "Give a Persuasive Speech",
              definition: "To explain a personal opinion smoothly in everyday conversation.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! The cellist is bowing a cello, not delivering a speech."
            },
            {
              id: "opt-4",
              label: "Tune String Tension",
              definition: "To tighten pegs before a concert so open strings match concert A.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Tuning happens before playing; articulation happens in the bow strokes during the phrase."
            }
          ]
        },
        {
          id: "b2-compound-science",
          caseCode: "CASE 02-H",
          word: "compound",
          displayWord: "compound",
          discipline: "science",
          subDiscipline: "Analytical Chemistry",
          sourceTitle: "Lab Synthesis Protocol #19",
          excerpt: "When sodium reacts with chlorine gas, the two [[reactive elements]] bond to form a stable [[crystalline]] {{compound}} known as table salt.",
          clueNotes: {
            "reactive elements": "Individual chemical elements combining at the atomic level.",
            "crystalline": "Physical molecular structure of the resulting substance."
          },
          lampHint: 'Two "reactive elements" bonding into table salt defines a chemical compound.',
          footnote: "Lab Margin: Unlike a physical mixture, a chemical compound has fixed atomic ratios and new properties.",
          linkInsight: 'EVIDENCE LINK: "Compound" bridges Finance (layered interest) and Chemistry (bonded elements)!',
          options: [
            {
              id: "opt-1",
              label: "Bonded Chemical Substance",
              definition: "A distinct substance formed when two or more chemical elements bond in fixed proportions.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Pure chemistry! Sodium + chlorine forming table salt is the textbook chemical compound."
            },
            {
              id: "opt-2",
              label: "Grow Interest Exponentially",
              definition: "To earn financial returns on previously accumulated dividends.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Finance\u2014here we\u2019re bonding sodium and chlorine."
            },
            {
              id: "opt-3",
              label: "Worsen an Error",
              definition: "To make an unfortunate situation more severe.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday verb trap! Here "compound" is a noun describing table salt.'
            },
            {
              id: "opt-4",
              label: "Guarded Courtyard",
              definition: "A walled residential enclosure housing several structures.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Wrong domain\u2014table salt is a crystalline substance, not a courtyard."
            }
          ]
        }
      ]
    },
    {
      id: "briefing-3",
      title: "Briefing III: Cross-Domain Mastery",
      subtitle: "Deposit, Conduct, Tender & Constitution in advanced contexts",
      targetWords: ["deposit", "conduct", "tender", "constitution"],
      cases: [
        {
          id: "b3-deposit-science",
          caseCode: "CASE 03-A",
          word: "deposit",
          displayWord: "deposit",
          discipline: "science",
          subDiscipline: "Geology",
          sourceTitle: "Basin Core Survey, Strata 4",
          excerpt: "Over millennia, the [[receding glacier]] left behind an extensive [[alluvial gravel]] {{deposit}} stretching twelve kilometers across the valley.",
          clueNotes: {
            "receding glacier": "Natural geological transport force dropping sediment.",
            "alluvial gravel": "Rock and sediment material laid down by water or ice."
          },
          lampHint: 'A "receding glacier" leaving "gravel" is natural geological accumulation, not a bank transaction.',
          footnote: "Field Note: Geological deposits are natural accumulations of sediment, ore, or minerals laid down over time.",
          linkInsight: '"Deposit" links Geology (laid-down strata) and Banking (placed funds) via Latin deponere ("lay down").',
          options: [
            {
              id: "opt-1",
              label: "Natural Sediment Layer",
              definition: "A natural accumulation of mineral, ore, or rock sediment laid down by geological forces.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Rock solid! Glacial gravel stretching across a valley is a geological deposit."
            },
            {
              id: "opt-2",
              label: "Bank Account Sum",
              definition: "Money placed into a financial institution for safekeeping or to earn interest.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday trap! Glaciers lay down gravel sediment, not checking-account funds."
            },
            {
              id: "opt-3",
              label: "Security Down Payment",
              definition: "A refundable advance fee paid to reserve a rental apartment or purchase.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain trap! That\u2019s Economics/Real Estate\u2014look at "glacier" and "alluvial gravel."'
            },
            {
              id: "opt-4",
              label: "Volcanic Eruption",
              definition: "The sudden explosive release of magma and ash from a mountain vent.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Not quite\u2014glaciers slowly lay down gravel rather than erupting."
            }
          ]
        },
        {
          id: "b3-conduct-science",
          caseCode: "CASE 03-B",
          word: "conduct",
          displayWord: "conduct",
          discipline: "science",
          subDiscipline: "Physics & Materials",
          sourceTitle: "Cryogenic Lab Report #88",
          excerpt: "Unlike ceramic insulators, pure copper coils rapidly {{conduct}} both [[thermal energy]] and [[electrical current]] with minimal resistance.",
          clueNotes: {
            "thermal energy": "Heat moving through a physical medium.",
            "electrical current": "Flow of charge transmitted through metal wire."
          },
          lampHint: '"Copper coils" contrasted with "insulators" tells you this is physical transmission of heat/electricity.',
          footnote: "Physics Margin: Conductors permit free electron flow, transmitting heat or electric charge efficiently.",
          linkInsight: '"Conduct" means guiding a flow\u2014whether electrical charge in Physics or musicians in an orchestra!',
          options: [
            {
              id: "opt-1",
              label: "Transmit Heat or Charge",
              definition: "To serve as a physical medium that transmits electricity, heat, or sound energy.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Electrifying! Copper transmitting thermal and electrical energy is physical conduction."
            },
            {
              id: "opt-2",
              label: "Personal Behavior",
              definition: "The manner in which a person behaves, especially in a formal or ethical setting.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday noun trap! Copper coils don\u2019t have manners\u2014here "conduct" is a physics verb.'
            },
            {
              id: "opt-3",
              label: "Direct an Orchestra",
              definition: "To lead musicians in tempo and dynamics using expressive baton gestures.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s the Arts/Music sense, not Cryogenic Physics."
            },
            {
              id: "opt-4",
              label: "Block Energy Flow",
              definition: "To prevent heat or electricity from passing across a barrier.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'That\u2019s what the "ceramic insulators" do\u2014copper does the exact opposite!'
            }
          ]
        },
        {
          id: "b3-tender-economics",
          caseCode: "CASE 03-C",
          word: "tender",
          displayWord: "tender",
          discipline: "economics",
          subDiscipline: "Public Procurement",
          sourceTitle: "Transit Authority Bid Register",
          excerpt: "Three regional engineering firms submitted a [[sealed competitive]] {{tender}} to construct the [[solar ferry terminal]] within budget.",
          clueNotes: {
            "sealed competitive": "Formal confidential bidding process among contractors.",
            "solar ferry terminal": "A major public construction contract up for bid."
          },
          lampHint: '"Submitted a sealed competitive" bid for a construction project has nothing to do with being gentle!',
          footnote: 'Procurement Note: In economics and commerce, a "tender" is a formal written bid or offer to supply work.',
          linkInsight: 'In Economics and Law, "tender" means formally offering payment, bids, or legal notice.',
          options: [
            {
              id: "opt-1",
              label: "Formal Written Bid",
              definition: "A formal written offer or price quotation submitted to win a contract or supply goods.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Nailed it! A sealed competitive tender is a formal procurement bid."
            },
            {
              id: "opt-2",
              label: "Gentle and Kind",
              definition: "Showing warmth, affection, or soft physical delicacy.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday adjective trap! Engineering firms submit formal bids, not gentle feelings."
            },
            {
              id: "opt-3",
              label: "Formally Present Resignation",
              definition: "To officially offer a legal notice or formal surrender of an office.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: 'Cross-domain verb trap! Here "tender" is a noun referring to a sealed construction bid.'
            },
            {
              id: "opt-4",
              label: "Supply Ship Vessel",
              definition: "A small boat that ferries passengers or supplies to a larger anchored ship.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'Clever nautical sense, but "submitted a sealed competitive" confirms a written bid.'
            }
          ]
        },
        {
          id: "b3-constitution-science",
          caseCode: "CASE 03-D",
          word: "constitution",
          displayWord: "constitution",
          discipline: "science",
          subDiscipline: "Botany & Physiology",
          sourceTitle: "Alpine Ecology Field Notes, Vol. 7",
          excerpt: "Because of its [[waxy needle coating]] and dense root resin, the bristlecone pine possesses a remarkably resilient {{constitution}} against [[subzero winds]].",
          clueNotes: {
            "waxy needle coating": "Physical biological traits of the organism.",
            "subzero winds": "Harsh environmental stress testing physical hardiness."
          },
          lampHint: "A pine tree doesn\u2019t have a written government charter\u2014this is its physical biological makeup!",
          footnote: 'Botany Margin: In life sciences, "constitution" describes an organism\u2019s physical makeup and innate hardiness.',
          linkInsight: 'Both Law (national charter) and Biology (physical makeup) use "constitution" for fundamental structure.',
          options: [
            {
              id: "opt-1",
              label: "Physical Biological Makeup",
              definition: "The physical structure, composition, and natural health or hardiness of an organism.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Spot on! A pine\u2019s resilient constitution is its physical biological hardiness."
            },
            {
              id: "opt-2",
              label: "Founding National Charter",
              definition: "The supreme written body of fundamental laws governing a nation or state.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Everyday/civics trap! Bristlecone pines don\u2019t ratify written political charters."
            },
            {
              id: "opt-3",
              label: "Judicial Amendment",
              definition: "A formal legislative revision added to a statutory code.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Constitutional Law\u2014here we are studying alpine botany."
            },
            {
              id: "opt-4",
              label: "Seasonal Migration",
              definition: "The annual movement of a species from winter to summer habitats.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Pine trees stay rooted\u2014the excerpt describes their resilient physical makeup."
            }
          ]
        },
        {
          id: "b3-deposit-economics",
          caseCode: "CASE 03-E",
          word: "deposit",
          displayWord: "deposit",
          discipline: "economics",
          subDiscipline: "Commercial Banking",
          sourceTitle: "Credit Union Ledger Rules, Art. 6",
          excerpt: "To secure the [[commercial equipment lease]], the studio wired a refundable twenty-percent {{deposit}} into an [[insured escrow account]].",
          clueNotes: {
            "commercial equipment lease": "A business rental agreement requiring upfront security.",
            "insured escrow account": "A protected banking holding account for funds."
          },
          lampHint: 'Wiring twenty percent into an "escrow account" is clearly a financial security payment.',
          footnote: "Banking Note: A security deposit is money placed in trust as partial payment or collateral for a lease.",
          linkInsight: 'EVIDENCE LINK: "Deposit" bridges Geology (glacial strata) and Banking (escrow funds)!',
          options: [
            {
              id: "opt-1",
              label: "Advance Financial Payment",
              definition: "A sum of money placed in an account or paid upfront as security or partial payment.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Verified! Wiring twenty percent into escrow is a textbook financial deposit."
            },
            {
              id: "opt-2",
              label: "Glacial Sediment Layer",
              definition: "A natural bed of gravel or mineral ore laid down by ice or water.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Geology\u2014you can\u2019t wire gravel into an escrow account."
            },
            {
              id: "opt-3",
              label: "Drop Off Mail",
              definition: "To casually place a stamped postcard into a roadside mailbox.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday verb trap! Here "deposit" is a noun representing twenty percent of a lease.'
            },
            {
              id: "opt-4",
              label: "Corporate Dividend",
              definition: "A share of annual company profits distributed to stockholders.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Not a profit payout\u2014this is an upfront refundable sum to secure a lease."
            }
          ]
        },
        {
          id: "b3-conduct-arts",
          caseCode: "CASE 03-F",
          word: "conduct",
          displayWord: "conduct",
          discipline: "arts",
          subDiscipline: "Orchestral Direction",
          sourceTitle: "Philharmonic Season Program, Note 2",
          excerpt: "Stepping onto the podium without a printed score, the guest maestro prepared to {{conduct}} the [[ninety-piece symphony]] through its [[allegro finale]].",
          clueNotes: {
            "ninety-piece symphony": "An ensemble of orchestral musicians awaiting direction.",
            "allegro finale": "A lively musical closing movement guided in tempo."
          },
          lampHint: 'A "maestro" on a "podium" guiding a "symphony" is directing a live musical performance.',
          footnote: "Program Note: Orchestral conducting coordinates tempo, cues, and phrasing across all instrument sections.",
          linkInsight: 'EVIDENCE LINK: "Conduct" links Cryogenic Physics (guiding charge) with Orchestral Arts (guiding musicians)!',
          options: [
            {
              id: "opt-1",
              label: "Direct a Musical Ensemble",
              definition: "To lead an orchestra or choir in tempo, cues, and expressive interpretation.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Maestro-level! Podium + symphony + allegro finale confirms orchestral conducting."
            },
            {
              id: "opt-2",
              label: "Transmit Electric Current",
              definition: "To allow heat or electrical charge to travel through a metal wire.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Physics\u2014here the maestro is directing musicians."
            },
            {
              id: "opt-3",
              label: "Ethical Behavior",
              definition: "The standard of polite or lawful behavior expected of a citizen.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday noun trap! "Prepared to conduct" uses the action verb of leading an orchestra.'
            },
            {
              id: "opt-4",
              label: "Compose Sheet Music",
              definition: "To write original melodies and harmonies onto blank staff paper.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Composers write the score; conductors direct the live ensemble."
            }
          ]
        },
        {
          id: "b3-tender-law",
          caseCode: "CASE 03-G",
          word: "tender",
          displayWord: "tender",
          discipline: "law",
          subDiscipline: "Constitutional & Civil Procedure",
          sourceTitle: "Judicial Bench Minutes, Session 11",
          excerpt: "Before the appellate panel could convene, the senior magistrate chose to {{tender}} a [[formal written resignation]] to the [[chief justice]].",
          clueNotes: {
            "formal written resignation": "An official legal notice being formally presented.",
            "chief justice": "The presiding authority receiving the official submission."
          },
          lampHint: '"Chose to tender a formal written resignation" uses "tender" as a formal legal verb meaning to present.',
          footnote: 'Court Clerk Note: In legal procedure, to "tender" is to formally present an offer, plea, or resignation.',
          linkInsight: 'EVIDENCE LINK: "Tender" connects Public Procurement (sealed bids) with Legal Procedure (formal presentation)!',
          options: [
            {
              id: "opt-1",
              label: "Formally Present or Offer",
              definition: "To officially present a legal notice, resignation, or payment for formal acceptance.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Precise! Tendering a written resignation is classic legal-procedural vocabulary."
            },
            {
              id: "opt-2",
              label: "Soft and Delicate",
              definition: "Easily bruised, gentle in touch, or showing warm affection.",
              trapType: "everyday",
              isCorrect: false,
              feedback: 'Everyday adjective trap! Here "tender" is a transitive verb ("to tender a resignation").'
            },
            {
              id: "opt-3",
              label: "Sealed Construction Bid",
              definition: "A contractor\u2019s competitive price proposal to build public infrastructure.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain noun trap! The magistrate isn\u2019t bidding on a bridge\u2014they are presenting a resignation."
            },
            {
              id: "opt-4",
              label: "Delay a Hearing",
              definition: "To postpone a scheduled court session to a later calendar date.",
              trapType: "distractor",
              isCorrect: false,
              feedback: 'That\u2019s "adjourn" or "continue"\u2014tendering means formally presenting a document.'
            }
          ]
        },
        {
          id: "b3-constitution-law",
          caseCode: "CASE 03-H",
          word: "constitution",
          displayWord: "constitution",
          discipline: "law",
          subDiscipline: "Constitutional Law",
          sourceTitle: "Supreme Charter Commentary, Ch. 1",
          excerpt: "The court struck down the municipal ordinance because it violated [[Article III]] of the state {{constitution}} guaranteeing [[due process]].",
          clueNotes: {
            "Article III": "A numbered foundational clause within a supreme legal charter.",
            "due process": "Protected civic right established by governing law."
          },
          lampHint: '"Article III" and "guaranteeing due process" identify a supreme written governing charter.',
          footnote: "Jurist\u2019s Note: Constitutional provisions override conflicting local ordinances and statutes.",
          linkInsight: 'EVIDENCE LINK: "Constitution" unites Alpine Botany (biological structure) and Supreme Law (governing charter)!',
          options: [
            {
              id: "opt-1",
              label: "Supreme Governing Charter",
              definition: "The foundational body of supreme laws and principles establishing how a state is governed.",
              trapType: "exact",
              isCorrect: true,
              feedback: "Case closed! Article III and due process confirm the supreme legal charter."
            },
            {
              id: "opt-2",
              label: "Physical Biological Hardiness",
              definition: "An organism\u2019s innate physical makeup and resistance to harsh climates.",
              trapType: "cross-domain",
              isCorrect: false,
              feedback: "Cross-domain trap! That\u2019s Botany/Biology\u2014here we are citing Article III and due process."
            },
            {
              id: "opt-3",
              label: "Casual Neighborhood Rule",
              definition: "An informal agreement among neighbors about shared garden hours.",
              trapType: "everyday",
              isCorrect: false,
              feedback: "Understated trap! A state constitution is supreme law capable of striking down ordinances."
            },
            {
              id: "opt-4",
              label: "Chemical Formula",
              definition: "The symbolic list of atoms present in a laboratory reagent.",
              trapType: "distractor",
              isCorrect: false,
              feedback: "Wrong domain\u2014Article III and due process belong strictly to Law."
            }
          ]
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
  var StudioAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.58,
        muteStorageKey: "lexicon_desk_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/studio_bgm.mp3",
          pin_snap: "assets/audio/pin_snap.wav",
          thread_connect: "assets/audio/thread_connect.wav",
          evidence_link: "assets/audio/evidence_link.wav",
          lamp_click: "assets/audio/lamp_click.wav",
          lens_focus: "assets/audio/lens_focus.wav",
          clue_hover: "assets/audio/clue_hover.wav",
          wrong_buzz: "assets/audio/wrong_buzz.wav",
          briefing_complete: "assets/audio/briefing_complete.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/canvas/deskRenderer.ts
  var DeskRenderer = class {
    bgCanvas;
    fxCanvas;
    bgCtx;
    fxCtx;
    width = 1280;
    height = 720;
    dpr = 1;
    deskImg;
    lampImg;
    lensImg;
    pinImg;
    deskLoaded = false;
    lampLoaded = false;
    lensLoaded = false;
    pinLoaded = false;
    threads = [];
    sparks = [];
    dust = [];
    elapsed = 0;
    lampOn = true;
    lensOn = false;
    isTitleScreen = true;
    lampTarget = { x: 480, y: 360 };
    lampCurrent = { x: 480, y: 360 };
    lensPos = { x: 480, y: 460 };
    lensTarget = { x: 480, y: 460 };
    constructor(bgCanvas, fxCanvas) {
      this.bgCanvas = bgCanvas;
      this.fxCanvas = fxCanvas;
      const bgCtx = bgCanvas.getContext("2d");
      const fxCtx = fxCanvas.getContext("2d");
      if (!bgCtx || !fxCtx) {
        throw new Error("Could not acquire 2D canvas contexts");
      }
      this.bgCtx = bgCtx;
      this.fxCtx = fxCtx;
      this.deskImg = this.loadImage("assets/backgrounds/desk_surface.png", () => {
        this.deskLoaded = true;
        this.drawBackground();
      });
      this.lampImg = this.loadImage("assets/sprites/desk_lamp.png", () => {
        this.lampLoaded = true;
      });
      this.lensImg = this.loadImage("assets/sprites/magnifying_glass.png", () => {
        this.lensLoaded = true;
      });
      this.pinImg = this.loadImage("assets/sprites/pushpin_brass.png", () => {
        this.pinLoaded = true;
      });
      this.initDust();
      this.resize();
    }
    loadImage(src, onLoad) {
      const img = new Image();
      img.onload = onLoad;
      img.src = src;
      return img;
    }
    initDust() {
      this.dust = [];
      for (let i = 0; i < 24; i++) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.012,
          vy: -4e-3 - Math.random() * 8e-3,
          r: 1.1 + Math.random() * 1.8,
          alpha: 0.14 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [this.bgCanvas, this.fxCanvas]) {
        c.width = Math.floor(this.width * this.dpr);
        c.height = Math.floor(this.height * this.dpr);
        c.style.width = `${this.width}px`;
        c.style.height = `${this.height}px`;
      }
      this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.lampTarget = { x: this.width * 0.38, y: this.height * 0.52 };
      this.drawBackground();
    }
    clearThreads() {
      this.threads = [];
    }
    addThread(thread) {
      this.threads.push({
        ...thread,
        progress: 0,
        pulsePhase: 0
      });
      this.spawnSparks(thread.fromX, thread.fromY, thread.color, thread.isEvidenceLink ? 18 : 10);
      this.spawnSparks(thread.toX, thread.toY, thread.color, thread.isEvidenceLink ? 24 : 14);
    }
    spawnSparks(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
        const speed = 55 + Math.random() * 155;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
          size: 2 + Math.random() * 2.6
        });
      }
    }
    step(dt) {
      const clamped = Math.min(dt, 0.05);
      this.elapsed += clamped;
      const lerp = 1 - Math.exp(-clamped * 7);
      this.lampCurrent.x += (this.lampTarget.x - this.lampCurrent.x) * lerp;
      this.lampCurrent.y += (this.lampTarget.y - this.lampCurrent.y) * lerp;
      const lensLerp = 1 - Math.exp(-clamped * 16);
      this.lensPos.x += (this.lensTarget.x - this.lensPos.x) * lensLerp;
      this.lensPos.y += (this.lensTarget.y - this.lensPos.y) * lensLerp;
      for (const th of this.threads) {
        if (th.progress < 1) {
          th.progress = Math.min(1, th.progress + clamped * 3.4);
        }
        th.pulsePhase = (th.pulsePhase + clamped * (th.isEvidenceLink ? 1.15 : 0.7)) % 1;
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
        s.vy *= 0.94;
      }
      for (const m of this.dust) {
        m.x += m.vx * clamped;
        m.y += m.vy * clamped;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
      }
    }
    drawBackground() {
      const ctx = this.bgCtx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      if (this.deskLoaded && this.deskImg.naturalWidth > 0) {
        const imgRatio = this.deskImg.naturalWidth / this.deskImg.naturalHeight;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (viewRatio > imgRatio) {
          drawW = w;
          drawH = w / imgRatio;
          oy = (h - drawH) * 0.5;
        } else {
          drawH = h;
          drawW = h * imgRatio;
          ox = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.deskImg, ox, oy, drawW, drawH);
      } else {
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
        grad.addColorStop(0, "#1f2d3d");
        grad.addColorStop(1, "#0e151f");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(6, 10, 16, 0.04)");
      vig.addColorStop(1, "rgba(4, 7, 12, 0.52)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }
    renderFx() {
      const ctx = this.fxCtx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      if (this.isTitleScreen) {
        this.drawAmbientTitleThreads(ctx, w, h);
      }
      for (const th of this.threads) {
        this.drawNeonThread(ctx, th);
      }
      this.drawDeskLamp(ctx, w, h);
      for (const s of this.sparks) {
        const t = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = t;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * t, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.lensOn && !this.isTitleScreen) {
        this.drawMagnifyingGlass(ctx);
      }
    }
    drawAmbientTitleThreads(ctx, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const anchors = [
        { x: w * 0.18, y: h * 0.16, color: "#60a5fa", glow: "rgba(96,165,250,0.5)" },
        { x: w * 0.82, y: h * 0.18, color: "#34d399", glow: "rgba(52,211,153,0.5)" },
        { x: w * 0.16, y: h * 0.84, color: "#f472b6", glow: "rgba(244,114,182,0.5)" },
        { x: w * 0.84, y: h * 0.82, color: "#fbbf24", glow: "rgba(251,191,36,0.5)" }
      ];
      anchors.forEach((a, idx) => {
        const phase = (this.elapsed * 0.35 + idx * 0.25) % 1;
        const demo = {
          id: `demo-${idx}`,
          fromX: cx,
          fromY: cy,
          toX: a.x,
          toY: a.y,
          color: a.color,
          glow: a.glow,
          progress: 1,
          pulsePhase: phase,
          isEvidenceLink: false
        };
        ctx.save();
        ctx.globalAlpha = 0.52;
        this.drawNeonThread(ctx, demo);
        ctx.restore();
      });
    }
    drawNeonThread(ctx, th) {
      const p = this.easeOutBack(th.progress);
      const curX = th.fromX + (th.toX - th.fromX) * Math.min(1, p);
      const curY = th.fromY + (th.toY - th.fromY) * Math.min(1, p);
      const midX = (th.fromX + curX) * 0.5;
      const sag = th.isEvidenceLink ? -36 : 26;
      const midY = (th.fromY + curY) * 0.5 + sag;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = th.color;
      ctx.shadowColor = th.color;
      ctx.shadowBlur = th.isEvidenceLink ? 18 : 12;
      ctx.lineWidth = th.isEvidenceLink ? 4.2 : 2.8;
      ctx.globalAlpha = th.isEvidenceLink ? 0.92 : 0.78;
      ctx.beginPath();
      ctx.moveTo(th.fromX, th.fromY);
      ctx.quadraticCurveTo(midX, midY, curX, curY);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.shadowBlur = 4;
      ctx.lineWidth = th.isEvidenceLink ? 1.5 : 1;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(th.fromX, th.fromY);
      ctx.quadraticCurveTo(midX, midY, curX, curY);
      ctx.stroke();
      if (th.progress >= 0.95) {
        const t = th.pulsePhase;
        const inv = 1 - t;
        const px = inv * inv * th.fromX + 2 * inv * t * midX + t * t * th.toX;
        const py = inv * inv * th.fromY + 2 * inv * t * midY + t * t * th.toY;
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = th.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(px, py, th.isEvidenceLink ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.pinLoaded) {
        const pinSize = th.isEvidenceLink ? 22 : 18;
        ctx.shadowBlur = 6;
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.drawImage(this.pinImg, th.fromX - pinSize / 2, th.fromY - pinSize / 2, pinSize, pinSize);
        if (th.progress > 0.85) {
          ctx.drawImage(this.pinImg, curX - pinSize / 2, curY - pinSize / 2, pinSize, pinSize);
        }
      }
      ctx.restore();
    }
    drawDeskLamp(ctx, w, h) {
      const compact = w < 900 || h < 500;
      const lampSize = compact ? 70 : 98;
      const anchorX = w - (compact ? 32 : 44);
      const anchorY = compact ? 36 : 44;
      if (this.lampOn) {
        const tx = this.lampCurrent.x;
        const ty = this.lampCurrent.y;
        const poolRadius = Math.min(w, h) * (compact ? 0.58 : 0.52);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const pool = ctx.createRadialGradient(tx, ty, 18, tx, ty, poolRadius);
        pool.addColorStop(0, "rgba(255, 226, 152, 0.22)");
        pool.addColorStop(0.45, "rgba(251, 191, 36, 0.11)");
        pool.addColorStop(0.8, "rgba(251, 191, 36, 0.03)");
        pool.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = pool;
        ctx.fillRect(0, 0, w, h);
        const bulbHalo = ctx.createRadialGradient(anchorX - 18, anchorY + 14, 4, anchorX - 18, anchorY + 14, lampSize * 1.15);
        bulbHalo.addColorStop(0, "rgba(255, 236, 178, 0.28)");
        bulbHalo.addColorStop(0.5, "rgba(251, 191, 36, 0.08)");
        bulbHalo.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = bulbHalo;
        ctx.fillRect(anchorX - lampSize * 1.5, anchorY - lampSize, lampSize * 2.5, lampSize * 2.5);
        for (const m of this.dust) {
          const mx = m.x * w;
          const my = m.y * h;
          const dist = Math.hypot(mx - tx, my - ty);
          if (dist < poolRadius * 1.1) {
            const fade = 1 - dist / (poolRadius * 1.1);
            const twinkle = 0.65 + 0.35 * Math.sin(this.elapsed * 2.2 + m.phase);
            ctx.fillStyle = `rgba(255, 238, 186, ${(m.alpha * fade * twinkle).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(mx, my, m.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      if (this.lampLoaded) {
        ctx.save();
        ctx.translate(anchorX, anchorY);
        const aimAngle = Math.atan2(this.lampCurrent.y - anchorY, this.lampCurrent.x - anchorX);
        const rotOffset = Math.max(-0.35, Math.min(0.35, (aimAngle - 2.35) * 0.35));
        ctx.rotate(rotOffset);
        ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
        ctx.globalAlpha = this.lampOn ? 1 : 0.65;
        ctx.drawImage(this.lampImg, -lampSize * 0.55, -lampSize * 0.45, lampSize, lampSize);
        ctx.restore();
      }
    }
    drawMagnifyingGlass(ctx) {
      const x = this.lensPos.x;
      const y = this.lensPos.y;
      const size = this.width < 900 ? 94 : 124;
      ctx.save();
      const ringGrad = ctx.createRadialGradient(x, y, size * 0.14, x, y, size * 0.36);
      ringGrad.addColorStop(0, "rgba(255, 250, 224, 0.12)");
      ringGrad.addColorStop(0.75, "rgba(251, 191, 36, 0.18)");
      ringGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(x, y, size * 0.36, 0, Math.PI * 2);
      ctx.fill();
      if (this.lensLoaded) {
        ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(this.lensImg, x - size * 0.34, y - size * 0.34, size, size);
      }
      ctx.restore();
    }
    easeOutBack(t) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const x = Math.max(0, Math.min(1, t));
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
  };

  // src/types.ts
  var DISCIPLINES = {
    law: {
      id: "law",
      label: "Law",
      color: "#60a5fa",
      glow: "rgba(96, 165, 250, 0.72)",
      bgTint: "rgba(37, 99, 235, 0.22)",
      shortCode: "LAW"
    },
    science: {
      id: "science",
      label: "Science",
      color: "#34d399",
      glow: "rgba(52, 211, 153, 0.72)",
      bgTint: "rgba(16, 185, 129, 0.22)",
      shortCode: "SCI"
    },
    arts: {
      id: "arts",
      label: "Arts",
      color: "#f472b6",
      glow: "rgba(244, 114, 182, 0.72)",
      bgTint: "rgba(236, 72, 153, 0.22)",
      shortCode: "ART"
    },
    economics: {
      id: "economics",
      label: "Economics",
      color: "#fbbf24",
      glow: "rgba(251, 191, 36, 0.72)",
      bgTint: "rgba(245, 158, 11, 0.22)",
      shortCode: "ECO"
    }
  };
  var DISCIPLINE_ORDER = ["law", "science", "arts", "economics"];

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    totalEvidenceLinks: 0,
    completedBriefings: []
  };
  function shuffleOptions(options, seed) {
    const arr = [...options];
    let s = seed >>> 0;
    for (let i = arr.length - 1; i > 0; i--) {
      s = s * 1664525 + 1013904223 >>> 0;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  var LexiconEvidenceDesk = class {
    renderer;
    audio;
    // DOM refs
    uiLayer = document.getElementById("ui-layer");
    titleOverlay = document.getElementById("title-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    briefingSelector = document.getElementById("briefing-selector");
    btnStart = document.getElementById("btn-start");
    btnLamp = document.getElementById("btn-lamp");
    btnLens = document.getElementById("btn-lens");
    btnMute = document.getElementById("btn-mute");
    muteLabel = document.getElementById("mute-label");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudProgress = document.getElementById("hud-progress");
    hudLinks = document.getElementById("hud-links");
    dossierCard = document.getElementById("dossier-card");
    caseCodeEl = document.getElementById("case-code");
    subdomainBadge = document.getElementById("subdomain-badge");
    sourceCitation = document.getElementById("source-citation");
    targetWordEl = document.getElementById("target-word");
    excerptBox = document.getElementById("excerpt-box");
    clueReadout = document.getElementById("clue-readout");
    wordMatrixStrip = document.getElementById("word-matrix-strip");
    pinDropZone = document.getElementById("pin-drop-zone");
    pinAnchor = document.getElementById("pin-anchor");
    pinStatusText = document.getElementById("pin-status-text");
    btnNextCase = document.getElementById("btn-next-case");
    footnoteStrip = document.getElementById("footnote-strip");
    footnoteText = document.getElementById("footnote-text");
    cardsGrid = document.getElementById("cards-grid");
    speedBarFill = document.getElementById("speed-bar-fill");
    evidenceBanner = document.getElementById("evidence-banner");
    summaryTitle = document.getElementById("summary-title");
    summarySubtitle = document.getElementById("summary-subtitle");
    sumScore = document.getElementById("sum-score");
    sumAccuracy = document.getElementById("sum-accuracy");
    sumStreak = document.getElementById("sum-streak");
    sumLinks = document.getElementById("sum-links");
    btnNextBriefing = document.getElementById("btn-next-briefing");
    btnReplay = document.getElementById("btn-replay");
    // Game state
    screen = "title";
    selectedBriefingIdx = 0;
    caseIndex = 0;
    currentOptions = [];
    eliminatedIds = /* @__PURE__ */ new Set();
    solvedRecords = [];
    wordDisciplineMap = /* @__PURE__ */ new Map();
    disciplineCounts = {
      law: 0,
      science: 0,
      arts: 0,
      economics: 0
    };
    score = 0;
    streak = 0;
    bestStreak = 0;
    evidenceLinks = 0;
    firstTryCorrect = 0;
    hadMistakeOnCase = false;
    caseSolved = false;
    caseElapsed = 0;
    lampOn = true;
    lensOn = false;
    footnoteRevealed = false;
    paused = false;
    bannerTimer = 0;
    draggingOptionIdx = null;
    pointerPos = { x: 640, y: 360 };
    saveData = structuredClone(DEFAULT_SAVE);
    rafId = 0;
    lastTs = 0;
    constructor() {
      const bgCanvas = document.getElementById("desk-bg-canvas");
      const fxCanvas = document.getElementById("desk-fx-canvas");
      this.renderer = new DeskRenderer(bgCanvas, fxCanvas);
      this.audio = new StudioAudio();
      this.buildBriefingSelector();
      this.bindEvents();
      this.registerWindowHandle();
      this.hydrateSave();
      this.audio.preload();
      this.lastTs = performance.now();
      this.loop(this.lastTs);
    }
    async hydrateSave() {
      try {
        const raw = await loadState("lexicon_progress", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.saveData = {
            schemaVersion: 1,
            highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
            bestStreak: Number.isFinite(raw.bestStreak) ? Number(raw.bestStreak) : 0,
            totalEvidenceLinks: Number.isFinite(raw.totalEvidenceLinks) ? Number(raw.totalEvidenceLinks) : 0,
            completedBriefings: Array.isArray(raw.completedBriefings) ? raw.completedBriefings : []
          };
        }
        registerAutoSave(() => ({ lexicon_progress: this.saveData }), { intervalMs: 15e3 });
      } catch {
      }
    }
    persistProgress() {
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.bestStreak);
      saveState("lexicon_progress", this.saveData).catch(() => {
      });
    }
    buildBriefingSelector() {
      this.briefingSelector.innerHTML = "";
      BRIEFINGS.forEach((b, idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `briefing-chip${idx === this.selectedBriefingIdx ? " selected" : ""}`;
        chip.innerHTML = `
        <div class="briefing-chip-title">${b.title.split(":")[0]}</div>
        <div class="briefing-chip-words">${b.targetWords.join(", ")}</div>
      `;
        chip.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("clue_hover");
          this.selectedBriefingIdx = idx;
          this.updateBriefingSelectorUI();
        });
        this.briefingSelector.appendChild(chip);
      });
    }
    updateBriefingSelectorUI() {
      const chips = this.briefingSelector.querySelectorAll(".briefing-chip");
      chips.forEach((el, idx) => {
        el.classList.toggle("selected", idx === this.selectedBriefingIdx);
      });
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.renderer.resize();
        if (this.screen === "playing") {
          this.rebuildThreadsFromSolved();
        }
      });
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("pin_snap");
        this.startBriefing(this.selectedBriefingIdx);
      });
      this.btnLamp.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.toggleLamp();
      });
      this.btnLens.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.toggleLens();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteLabel.textContent = muted ? "Muted" : "Audio On";
        this.btnMute.classList.toggle("active", !muted);
      });
      this.btnNextCase.addEventListener("click", () => {
        this.audio.play("clue_hover");
        this.nextCase();
      });
      this.btnNextBriefing.addEventListener("click", () => {
        this.audio.play("pin_snap");
        const nextIdx = (this.selectedBriefingIdx + 1) % BRIEFINGS.length;
        this.selectedBriefingIdx = nextIdx;
        this.updateBriefingSelectorUI();
        this.startBriefing(nextIdx);
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.play("pin_snap");
        this.startBriefing(this.selectedBriefingIdx);
      });
      const inspectFootnote = () => {
        if (this.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        if (!this.lensOn) {
          this.lensOn = true;
          this.renderer.lensOn = true;
          this.btnLens.classList.add("active");
        }
        const rect = this.footnoteStrip.getBoundingClientRect();
        this.renderer.lensTarget = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
        if (!this.footnoteRevealed) {
          this.footnoteRevealed = true;
          this.footnoteStrip.classList.add("revealed");
          this.audio.play("lens_focus");
        }
      };
      this.footnoteStrip.addEventListener("click", inspectFootnote);
      this.footnoteStrip.addEventListener("pointerenter", () => {
        if (this.lensOn && !this.footnoteRevealed) {
          this.footnoteRevealed = true;
          this.footnoteStrip.classList.add("revealed");
          this.audio.play("lens_focus");
        }
      });
      this.pinDropZone.addEventListener("dragover", (e) => {
        if (this.caseSolved) return;
        e.preventDefault();
        this.pinDropZone.classList.add("drag-over");
      });
      this.pinDropZone.addEventListener("dragleave", () => {
        this.pinDropZone.classList.remove("drag-over");
      });
      this.pinDropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        this.pinDropZone.classList.remove("drag-over");
        if (this.caseSolved) return;
        if (this.draggingOptionIdx !== null) {
          this.pinOption(this.draggingOptionIdx);
          this.draggingOptionIdx = null;
        }
      });
      window.addEventListener("pointermove", (e) => {
        this.pointerPos.x = e.clientX;
        this.pointerPos.y = e.clientY;
        if (this.screen === "playing") {
          if (this.lampOn) {
            const dRect = this.dossierCard.getBoundingClientRect();
            const dcx = dRect.left + dRect.width * 0.5;
            const dcy = dRect.top + dRect.height * 0.5;
            this.renderer.lampTarget = {
              x: dcx * 0.65 + e.clientX * 0.35,
              y: dcy * 0.65 + e.clientY * 0.35
            };
          }
          if (this.lensOn) {
            this.renderer.lensTarget = { x: e.clientX, y: e.clientY };
          }
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startBriefing(this.selectedBriefingIdx);
          return;
        }
        if (this.screen !== "playing") return;
        const k = e.key.toLowerCase();
        if (k === "l") {
          this.toggleLamp();
        } else if (k === "m") {
          this.toggleLens();
        } else if (k === "u") {
          const muted = this.audio.toggleMute();
          this.muteLabel.textContent = muted ? "Muted" : "Audio On";
        } else if ((k === "enter" || k === " ") && this.caseSolved) {
          e.preventDefault();
          this.nextCase();
        } else if (["1", "2", "3", "4"].includes(k) && !this.caseSolved) {
          this.pinOption(Number(k) - 1);
        }
      });
    }
    startBriefing(index = this.selectedBriefingIdx) {
      this.selectedBriefingIdx = Math.max(0, Math.min(BRIEFINGS.length - 1, index));
      this.screen = "playing";
      this.caseIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.evidenceLinks = 0;
      this.firstTryCorrect = 0;
      this.solvedRecords = [];
      this.wordDisciplineMap.clear();
      this.disciplineCounts = { law: 0, science: 0, arts: 0, economics: 0 };
      this.renderer.clearThreads();
      this.renderer.isTitleScreen = false;
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden-play");
      this.loadCase(0);
      this.updateHud();
      this.updateDisciplineTabs();
    }
    getCurrentBriefing() {
      return BRIEFINGS[this.selectedBriefingIdx];
    }
    getCurrentCase() {
      const b = this.getCurrentBriefing();
      return b.cases[Math.min(this.caseIndex, b.cases.length - 1)];
    }
    getMultiplier() {
      if (this.streak >= 8) return 5;
      if (this.streak >= 6) return 4;
      if (this.streak >= 4) return 3;
      if (this.streak >= 2) return 2;
      return 1;
    }
    loadCase(index) {
      this.caseIndex = index;
      const item = this.getCurrentCase();
      const meta = DISCIPLINES[item.discipline];
      this.eliminatedIds.clear();
      this.hadMistakeOnCase = false;
      this.caseSolved = false;
      this.caseElapsed = 0;
      this.footnoteRevealed = false;
      this.footnoteStrip.classList.remove("revealed");
      this.btnNextCase.style.display = "none";
      this.caseCodeEl.textContent = item.caseCode;
      this.subdomainBadge.textContent = `${meta.label} \xB7 ${item.subDiscipline}`;
      this.subdomainBadge.style.color = meta.color;
      this.subdomainBadge.style.backgroundColor = "rgba(15, 23, 42, 0.88)";
      this.sourceCitation.textContent = item.sourceTitle;
      this.targetWordEl.textContent = item.displayWord;
      this.dossierCard.style.setProperty("--active-disc-color", meta.color);
      this.excerptBox.innerHTML = this.formatExcerptHtml(item);
      this.excerptBox.querySelectorAll(".clue-token").forEach((el) => {
        const phrase = el.dataset.phrase || "";
        const showNote = () => {
          el.classList.add("inspected");
          const note = item.clueNotes[phrase] || item.lampHint;
          this.clueReadout.textContent = `Syntax Clue "${phrase}": ${note}`;
          this.audio.play("clue_hover", { volume: 0.35 });
        };
        el.addEventListener("pointerenter", showNote);
        el.addEventListener("click", showNote);
      });
      this.clueReadout.textContent = this.lampOn ? `Desk Lamp Spotlight: ${item.lampHint}` : "Turn on the Desk Lamp (L) or tap underlined phrases to inspect clue syntax.";
      this.footnoteText.textContent = item.footnote;
      this.pinDropZone.className = "pin-drop-zone";
      this.pinStatusText.textContent = "Click or drag the exact technical definition card here to pin it.";
      this.currentOptions = shuffleOptions(item.options, (this.selectedBriefingIdx + 1) * 97 + index * 31 + 17);
      this.renderCards();
      this.updateDisciplineTabs(item.discipline);
      requestAnimationFrame(() => {
        const rect = this.dossierCard.getBoundingClientRect();
        this.renderer.lampTarget = {
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.45
        };
      });
    }
    formatExcerptHtml(item) {
      const escaped = item.excerpt.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return escaped.replace(/\{\{([^}]+)\}\}/g, '<span class="target-token">$1</span>').replace(/\[\[([^\]]+)\]\]/g, '<span class="clue-token" data-phrase="$1">$1</span>');
    }
    renderCards() {
      this.cardsGrid.innerHTML = "";
      this.currentOptions.forEach((opt, idx) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "def-card";
        card.draggable = true;
        card.dataset.optionIndex = String(idx);
        const isEliminated = this.eliminatedIds.has(opt.id);
        if (isEliminated) {
          card.classList.add("wrong-eliminated");
          card.disabled = true;
        }
        const trapLabel = isEliminated ? opt.trapType === "everyday" ? '<span class="trap-stamp">EVERYDAY TRAP</span>' : '<span class="trap-stamp">WRONG DOMAIN</span>' : `<span class="def-key-badge">[${idx + 1}]</span>`;
        card.innerHTML = `
        <div class="def-card-top">
          <span class="def-card-title">${opt.label}</span>
          ${trapLabel}
        </div>
        <div class="def-card-body">${opt.definition}</div>
      `;
        card.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.pinOption(idx);
        });
        card.addEventListener("dragstart", () => {
          this.draggingOptionIdx = idx;
        });
        card.addEventListener("dragend", () => {
          this.draggingOptionIdx = null;
          this.pinDropZone.classList.remove("drag-over");
        });
        this.cardsGrid.appendChild(card);
      });
    }
    pinOption(optionIndex) {
      if (this.screen !== "playing" || this.caseSolved) return;
      const opt = this.currentOptions[optionIndex];
      if (!opt || this.eliminatedIds.has(opt.id)) return;
      const item = this.getCurrentCase();
      const meta = DISCIPLINES[item.discipline];
      if (opt.isCorrect) {
        this.caseSolved = true;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        if (!this.hadMistakeOnCase) {
          this.firstTryCorrect += 1;
        }
        const mult = this.getMultiplier();
        const speedRatio = Math.max(0, 1 - this.caseElapsed / 22);
        const speedBonus = Math.round(speedRatio * 50);
        let pointsEarned = (150 + speedBonus) * mult;
        this.disciplineCounts[item.discipline] += 1;
        const prevDisciplines = this.wordDisciplineMap.get(item.word) || [];
        let triggeredEvidenceLink = false;
        let linkedFromDiscipline = null;
        if (prevDisciplines.length > 0 && !prevDisciplines.includes(item.discipline)) {
          triggeredEvidenceLink = true;
          linkedFromDiscipline = prevDisciplines[0];
          this.evidenceLinks += 1;
          this.saveData.totalEvidenceLinks += 1;
          pointsEarned += 250 * mult;
        }
        prevDisciplines.push(item.discipline);
        this.wordDisciplineMap.set(item.word, prevDisciplines);
        this.score += pointsEarned;
        this.solvedRecords.push({
          caseId: item.id,
          word: item.word,
          discipline: item.discipline,
          subDiscipline: item.subDiscipline,
          firstTry: !this.hadMistakeOnCase,
          pointsEarned
        });
        this.audio.play("pin_snap");
        this.audio.play("thread_connect", { rate: 0.95 + Math.min(this.streak * 0.05, 0.35) });
        const fromPt = this.getElementCenter(this.pinAnchor);
        const toPt = this.getDisciplineTabCenter(item.discipline);
        this.renderer.addThread({
          id: `case-${item.id}`,
          fromX: fromPt.x,
          fromY: fromPt.y,
          toX: toPt.x,
          toY: toPt.y,
          color: meta.color,
          glow: meta.glow,
          isEvidenceLink: false
        });
        if (triggeredEvidenceLink && linkedFromDiscipline) {
          const tabA = this.getDisciplineTabCenter(linkedFromDiscipline);
          const tabB = toPt;
          this.renderer.addThread({
            id: `link-${item.word}`,
            fromX: tabA.x,
            fromY: tabA.y,
            toX: tabB.x,
            toY: tabB.y,
            color: "#fde047",
            glow: "rgba(253, 224, 71, 0.85)",
            isEvidenceLink: true,
            label: item.word
          });
          this.audio.play("evidence_link");
          const cleanInsight = item.linkInsight.replace(/^EVIDENCE LINK:\s*/i, "");
          this.showEvidenceBanner(`EVIDENCE LINK +${250 * mult}! ${cleanInsight}`);
        }
        const cardEls = this.cardsGrid.querySelectorAll(".def-card");
        cardEls.forEach((c, idx) => {
          c.disabled = true;
          if (idx === optionIndex) c.classList.add("correct-pinned");
        });
        this.pinDropZone.className = "pin-drop-zone solved-ok";
        this.pinStatusText.textContent = `+${pointsEarned} pts (${mult}x) \u2014 ${opt.feedback}`;
        this.btnNextCase.style.display = "inline-block";
        this.btnNextCase.textContent = this.caseIndex + 1 >= this.getCurrentBriefing().cases.length ? "Finish Briefing \u2192" : "Next Case \u2192";
        this.updateHud();
        this.updateDisciplineTabs(item.discipline);
        this.persistProgress();
      } else {
        this.hadMistakeOnCase = true;
        this.streak = 0;
        this.eliminatedIds.add(opt.id);
        this.audio.play("wrong_buzz");
        this.pinDropZone.className = "pin-drop-zone feedback-err";
        this.pinStatusText.textContent = opt.feedback;
        this.renderCards();
        this.updateHud();
      }
    }
    nextCase() {
      if (this.screen !== "playing") return;
      const briefing = this.getCurrentBriefing();
      if (this.caseIndex + 1 >= briefing.cases.length) {
        this.finishBriefing();
      } else {
        this.loadCase(this.caseIndex + 1);
        this.updateHud();
      }
    }
    finishBriefing() {
      this.screen = "gameover";
      const briefing = this.getCurrentBriefing();
      if (!this.saveData.completedBriefings.includes(briefing.id)) {
        this.saveData.completedBriefings.push(briefing.id);
      }
      this.persistProgress();
      this.audio.play("briefing_complete");
      const total = briefing.cases.length;
      const accuracy = Math.round(this.firstTryCorrect / Math.max(1, total) * 100);
      this.summaryTitle.textContent = `${briefing.title.split(":")[0]} Archived`;
      this.summarySubtitle.textContent = accuracy >= 88 ? "Outstanding cross-disciplinary precision! Your neon lexicon map is crystal clear." : "Solid archival work! Replay to sharpen your first-try streak or advance to the next briefing.";
      this.sumScore.textContent = String(this.score);
      this.sumAccuracy.textContent = `${accuracy}%`;
      this.sumStreak.textContent = `${this.bestStreak}`;
      this.sumLinks.textContent = `${this.evidenceLinks}`;
      this.summaryOverlay.classList.remove("hidden");
    }
    toggleLamp() {
      this.lampOn = !this.lampOn;
      this.renderer.lampOn = this.lampOn;
      this.btnLamp.classList.toggle("active", this.lampOn);
      this.dossierCard.classList.toggle("lamp-lit", this.lampOn);
      this.audio.play("lamp_click");
      if (this.screen === "playing") {
        const item = this.getCurrentCase();
        this.clueReadout.textContent = this.lampOn ? `Desk Lamp Spotlight: ${item.lampHint}` : "Desk Lamp dimmed. Toggle Lamp (L) or tap underlined phrases for syntax clues.";
      }
    }
    toggleLens() {
      this.lensOn = !this.lensOn;
      this.renderer.lensOn = this.lensOn;
      this.btnLens.classList.toggle("active", this.lensOn);
      this.audio.play("lens_focus");
      if (this.lensOn && this.screen === "playing") {
        const rect = this.footnoteStrip.getBoundingClientRect();
        this.renderer.lensTarget = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
        if (!this.footnoteRevealed) {
          this.footnoteRevealed = true;
          this.footnoteStrip.classList.add("revealed");
        }
      }
    }
    showEvidenceBanner(msg) {
      this.evidenceBanner.textContent = msg;
      this.evidenceBanner.classList.add("visible");
      this.bannerTimer = 4.2;
    }
    updateHud() {
      const total = this.getCurrentBriefing().cases.length;
      const mult = this.getMultiplier();
      this.hudScore.textContent = String(this.score);
      this.hudStreak.textContent = this.streak > 0 ? `${this.streak} (${mult}x)` : "x1";
      this.hudStreak.classList.toggle("streak-hot", mult >= 2);
      this.hudProgress.textContent = `${Math.min(this.caseIndex + 1, total)} / ${total}`;
      this.hudLinks.textContent = String(this.evidenceLinks);
    }
    updateDisciplineTabs(activeDisc) {
      for (const d of DISCIPLINE_ORDER) {
        const countEl = document.getElementById(`count-${d}`);
        if (countEl) countEl.textContent = String(this.disciplineCounts[d]);
        const tabEl = document.querySelector(`.disc-tab[data-disc="${d}"]`);
        if (tabEl) {
          tabEl.classList.toggle("active-domain", d === activeDisc);
        }
      }
      this.updateWordMatrix();
    }
    updateWordMatrix() {
      if (!this.wordMatrixStrip) return;
      const briefing = this.getCurrentBriefing();
      const activeWord = this.getCurrentCase().word;
      this.wordMatrixStrip.innerHTML = "";
      for (const w of briefing.targetWords) {
        const solvedDiscs = this.wordDisciplineMap.get(w) || [];
        const chip = document.createElement("div");
        const isLinked = solvedDiscs.length >= 2;
        chip.className = `matrix-chip${w === activeWord ? " active-word" : ""}${isLinked ? " linked" : ""}`;
        const dot0Color = solvedDiscs[0] ? DISCIPLINES[solvedDiscs[0]].color : "";
        const dot1Color = solvedDiscs[1] ? DISCIPLINES[solvedDiscs[1]].color : "";
        chip.innerHTML = `
        <span>${w}</span>
        <span class="matrix-dots">
          <span class="matrix-dot" style="${dot0Color ? `background:${dot0Color};border-color:${dot0Color};box-shadow:0 0 6px ${dot0Color}` : ""}"></span>
          <span class="matrix-dot" style="${dot1Color ? `background:${dot1Color};border-color:${dot1Color};box-shadow:0 0 6px ${dot1Color}` : ""}"></span>
        </span>
      `;
        this.wordMatrixStrip.appendChild(chip);
      }
    }
    getElementCenter(el) {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    }
    getDisciplineTabCenter(disc) {
      const tab = document.querySelector(`.disc-tab[data-disc="${disc}"]`);
      if (!tab) return { x: window.innerWidth * 0.5, y: 72 };
      const r = tab.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.bottom - 4 };
    }
    rebuildThreadsFromSolved() {
      this.renderer.clearThreads();
      const fromPt = this.getElementCenter(this.pinAnchor);
      const seenWord = /* @__PURE__ */ new Map();
      for (const rec of this.solvedRecords) {
        const meta = DISCIPLINES[rec.discipline];
        const toPt = this.getDisciplineTabCenter(rec.discipline);
        this.renderer.addThread({
          id: `rebuild-${rec.caseId}`,
          fromX: fromPt.x,
          fromY: fromPt.y,
          toX: toPt.x,
          toY: toPt.y,
          color: meta.color,
          glow: meta.glow,
          isEvidenceLink: false
        });
        const prevDisc = seenWord.get(rec.word);
        if (prevDisc && prevDisc !== rec.discipline) {
          const tabA = this.getDisciplineTabCenter(prevDisc);
          this.renderer.addThread({
            id: `rebuild-link-${rec.word}`,
            fromX: tabA.x,
            fromY: tabA.y,
            toX: toPt.x,
            toY: toPt.y,
            color: "#fde047",
            glow: "rgba(253, 224, 71, 0.85)",
            isEvidenceLink: true
          });
        } else {
          seenWord.set(rec.word, rec.discipline);
        }
      }
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.renderer.step(dt);
      if (this.screen === "playing" && !this.caseSolved) {
        this.caseElapsed += dt;
        const pct = Math.max(0, Math.min(100, (1 - this.caseElapsed / 22) * 100));
        this.speedBarFill.style.width = `${pct.toFixed(1)}%`;
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) {
          this.evidenceBanner.classList.remove("visible");
        }
      }
    }
    loop = (ts) => {
      const dt = Math.min((ts - this.lastTs) / 1e3, 0.05);
      this.lastTs = ts;
      this.stepSimulation(dt);
      this.renderer.renderFx();
      this.rafId = requestAnimationFrame(this.loop);
    };
    getStateSnapshot() {
      const briefing = this.getCurrentBriefing();
      const item = this.getCurrentCase();
      return {
        screen: this.screen,
        briefingIndex: this.selectedBriefingIdx,
        briefingTitle: briefing.title,
        caseIndex: this.caseIndex,
        totalCases: briefing.cases.length,
        currentWord: item.word,
        currentDiscipline: item.discipline,
        score: this.score,
        highScore: Math.max(this.saveData.highScore, this.score),
        streak: this.streak,
        bestStreak: this.bestStreak,
        multiplier: this.getMultiplier(),
        lives: 3,
        evidenceLinks: this.evidenceLinks,
        firstTryCorrect: this.firstTryCorrect,
        lampOn: this.lampOn,
        lensOn: this.lensOn,
        footnoteRevealed: this.footnoteRevealed,
        muted: this.audio.isMuted(),
        caseSolved: this.caseSolved,
        player: { x: Math.round(this.pointerPos.x), y: Math.round(this.pointerPos.y) }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderer.renderFx();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startBriefing(index) {
          self.startBriefing(index);
        },
        toggleLamp() {
          self.toggleLamp();
        },
        toggleLens() {
          self.toggleLens();
        },
        pinOption(optionIndex) {
          self.pinOption(optionIndex);
        },
        nextCase() {
          self.nextCase();
        }
      };
    }
  };
  document.fonts.ready.finally(() => {
    new LexiconEvidenceDesk();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzL2Rlc2tSZW5kZXJlci50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQnJpZWZpbmdTZXQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBCUklFRklOR1M6IEJyaWVmaW5nU2V0W10gPSBbXG4gIHtcbiAgICBpZDogJ2JyaWVmaW5nLTEnLFxuICAgIHRpdGxlOiAnQnJpZWZpbmcgSTogQ29yZSBBbWJpZ3VpdGllcycsXG4gICAgc3VidGl0bGU6ICdTYW5jdGlvbiwgVGVtcGVyLCBFeGVjdXRlICYgQ3VycmVuY3kgYWNyb3NzIExhdywgU2NpZW5jZSwgQXJ0cyAmIEVjb25vbWljcycsXG4gICAgdGFyZ2V0V29yZHM6IFsnc2FuY3Rpb24nLCAndGVtcGVyJywgJ2V4ZWN1dGUnLCAnY3VycmVuY3knXSxcbiAgICBjYXNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2IxLXNhbmN0aW9uLWxhdycsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMS1BJyxcbiAgICAgICAgd29yZDogJ3NhbmN0aW9uJyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICdzYW5jdGlvbicsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdsYXcnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnSW50ZXJuYXRpb25hbCBMYXcnLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ01hcml0aW1lIEFyYml0cmF0aW9uIERvY2tldCwgQXJ0LiAxNCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0ZvbGxvd2luZyBbW3JlcGVhdGVkIHRyZWF0eSB2aW9sYXRpb25zXV0sIHRoZSB0cmlidW5hbCBpbXBvc2VkIGFuIGltbWVkaWF0ZSB0cmFkZSB7e3NhbmN0aW9ufX0gdG8gW1tjb21wZWwgY29tcGxpYW5jZV1dIGZyb20gdGhlIHNoaXBwaW5nIHN5bmRpY2F0ZS4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAncmVwZWF0ZWQgdHJlYXR5IHZpb2xhdGlvbnMnOiAnQnJlYWNoIG9mIHJ1bGVzIHNpZ25hbHMgYSBwdW5pdGl2ZSBjb25zZXF1ZW5jZSwgbm90IGFwcHJvdmFsLicsXG4gICAgICAgICAgJ2NvbXBlbCBjb21wbGlhbmNlJzogJ0ZvcmNpbmcgb2JlZGllbmNlIHBvaW50cyB0byBhIGNvZXJjaXZlIGxlZ2FsIHBlbmFsdHkuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdOb3RpY2UgXCJ2aW9sYXRpb25zXCIgYW5kIFwiY29tcGVsIGNvbXBsaWFuY2VcIlx1MjAxNGhlcmUgdGhlIGNvdXJ0IGlzIHBlbmFsaXppbmcgbWlzY29uZHVjdC4nLFxuICAgICAgICBmb290bm90ZTogJ0FyY2hpdmFsIE5vdGU6IEluIGxlZ2FsIGRvY2tldHMsIFwiaW1wb3NlIGEgc2FuY3Rpb25cIiBkZW5vdGVzIGEgZm9ybWFsIHBlbmFsdHkgb3IgY29lcmNpdmUgcmVzdHJpY3Rpb24uJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdDb250cm9ueW0gYWxlcnQhIFwiU2FuY3Rpb25cIiBmbGlwcyBmcm9tIGxlZ2FsIHBlbmFsdHkgdG8gb2ZmaWNpYWwgYXBwcm92YWwgZGVwZW5kaW5nIG9uIGNvbnRleHQuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdMZWdhbCBQZW5hbHR5JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIGZvcm1hbCBjb2VyY2l2ZSBtZWFzdXJlIG9yIHBlbmFsdHkgaW1wb3NlZCB0byBlbmZvcmNlIG9iZWRpZW5jZSB0byBhIGxhdyBvciB0cmVhdHkuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBcIkltcG9zZWRcIiArIFwiY29tcGVsIGNvbXBsaWFuY2VcIiBjb25maXJtcyB0aGUgcHVuaXRpdmUgbGVnYWwgc2Vuc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdPZmZpY2lhbCBBcHByb3ZhbCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnRm9ybWFsIHBlcm1pc3Npb24sIGVuZG9yc2VtZW50LCBvciBhdXRob3JpemF0aW9uIGdyYW50ZWQgYnkgYW4gYXV0aG9yaXR5LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Nyb3NzLWRvbWFpbicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcm9zcy1kb21haW4gdHJhcCEgXCJTYW5jdGlvblwiIGNhbiBtZWFuIGFwcHJvdmFsLCBidXQgXCJ2aW9sYXRpb25zXCIgYW5kIFwiY29tcGVsIGNvbXBsaWFuY2VcIiBzaWduYWwgYSBwZW5hbHR5IGhlcmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdTYWNyZWQgU2FuY3R1YXJ5JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHByb3RlY3RlZCByZWZ1Z2Ugb3IgY29uc2VjcmF0ZWQgc3BhY2Ugc2V0IGFzaWRlIGZyb20gcHVibGljIGp1cmlzZGljdGlvbi4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdldmVyeWRheScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFdmVyeWRheSBzb3VuZC1hbGlrZSB0cmFwISBUaGF0IGRlc2NyaWJlcyBcInNhbmN0dWFyeVwiLCBub3QgYSB0cmFkZSBzYW5jdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ1B1YmxpYyBBcG9sb2d5JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHZvbHVudGFyeSBzdGF0ZW1lbnQgZXhwcmVzc2luZyByZWdyZXQgZm9yIGFuIGFkbWluaXN0cmF0aXZlIG92ZXJzaWdodC4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ05vdCBxdWl0ZVx1MjAxNGEgdHJpYnVuYWwgaW1wb3NlcyBzYW5jdGlvbnMgdG8gZm9yY2UgY29tcGxpYW5jZSwgbm90IHRvIGlzc3VlIGFuIGFwb2xvZ3kuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMS10ZW1wZXItc2NpZW5jZScsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMS1CJyxcbiAgICAgICAgd29yZDogJ3RlbXBlcicsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAndGVtcGVyJyxcbiAgICAgICAgZGlzY2lwbGluZTogJ3NjaWVuY2UnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnTWV0YWxsdXJneScsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnRm91bmRyeSBNYXRlcmlhbHMgSGFuZGJvb2ssIFNlYy4gNy4yJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQWZ0ZXIgcXVlbmNoaW5nIHRoZSBbW2JyaXR0bGUgaGlnaC1jYXJib24gc3RlZWxdXSBpbiBvaWwsIHRoZSBzbWl0aHMgcmVoZWF0IHRoZSBhbGxveSB0byAyNjBcdTAwQjBDIHRvIHt7dGVtcGVyfX0gdGhlIGJsYWRlIGZvciBbW2dyZWF0ZXIgdG91Z2huZXNzXV0uJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ2JyaXR0bGUgaGlnaC1jYXJib24gc3RlZWwnOiAnUmVmZXJzIHRvIHBoeXNpY2FsIG1ldGFsIGFsbG95IHByb3BlcnRpZXMsIG5vdCBodW1hbiBtb29kLicsXG4gICAgICAgICAgJ2dyZWF0ZXIgdG91Z2huZXNzJzogJ0Rlc2NyaWJlcyBpbXByb3Zpbmcgc3RydWN0dXJhbCBkdXJhYmlsaXR5IHRocm91Z2ggY29udHJvbGxlZCBoZWF0aW5nLicsXG4gICAgICAgIH0sXG4gICAgICAgIGxhbXBIaW50OiAnUmVoZWF0aW5nIHF1ZW5jaGVkIHN0ZWVsIGF0IDI2MFx1MDBCMEMgaXMgYSBoZWF0LXRyZWF0bWVudCBwcm9jZXNzLCBub3QgYW4gZW1vdGlvbmFsIHJlYWN0aW9uLicsXG4gICAgICAgIGZvb3Rub3RlOiAnRm91bmRyeSBNYXJnaW4gTm90ZTogVGVtcGVyaW5nIHJlbGlldmVzIGludGVybmFsIHN0cmVzcyBhZnRlciBxdWVuY2hpbmcgc28gc3RlZWwgcmVzaXN0cyBzaGF0dGVyaW5nLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnXCJUZW1wZXJcIiB1bml0ZXMgbWV0YWxsdXJneSBhbmQgbXVzaWMgdGhyb3VnaCB0aGUgaWRlYSBvZiBjYXJlZnVsbHkgbW9kZXJhdGluZyBleHRyZW1lcy4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ0hlYXQtVHJlYXQgTWV0YWwnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIGltcHJvdmUgdGhlIGhhcmRuZXNzIGFuZCBlbGFzdGljaXR5IG9mIG1ldGFsIGJ5IGNvbnRyb2xsZWQgcmVoZWF0aW5nIGFuZCBjb29saW5nLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXhhY3QgbWF0Y2ghIFF1ZW5jaGluZyBhbmQgcmVoZWF0aW5nIGhpZ2gtY2FyYm9uIHN0ZWVsIGRlZmluZXMgbWV0YWxsdXJnaWNhbCB0ZW1wZXJpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdTdWRkZW4gQW5nZXInLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0EgcGVyc29uXHUyMDE5cyB0ZW5kZW5jeSB0byBiZWNvbWUgaXJyaXRhdGVkLCBmcnVzdHJhdGVkLCBvciBsb3NlIGVtb3Rpb25hbCBjb250cm9sLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHRyYXAhIEluIGRhaWx5IHNwZWVjaCBcInRlbXBlclwiIG1lYW5zIGFuZ2VyLCBidXQgaGVyZSB0aGUgc3ViamVjdCBpcyBoZWF0ZWQgc3RlZWwuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdUdW5lIFBpdGNoIEludGVydmFscycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gYWRqdXN0IHRoZSBmcmVxdWVuY3kgcmF0aW9zIG9mIGEgbXVzaWNhbCBzY2FsZSBzbyBpbnN0cnVtZW50cyBwbGF5IGluIHR1bmUgYWNyb3NzIGtleXMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiB0cmFwISBUaGF0IGlzIHRoZSBNdXNpYyBUaGVvcnkgc2Vuc2Ugb2YgXCJ0ZW1wZXJcIiwgbm90IE1ldGFsbHVyZ3kuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTQnLFxuICAgICAgICAgICAgbGFiZWw6ICdNZWFzdXJlIFRlbXBlcmF0dXJlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyByZWNvcmQgdGhlIGV4YWN0IHRoZXJtYWwgcmVhZGluZyBvZiBhIGZ1cm5hY2UgdXNpbmcgYSBjYWxpYnJhdGVkIHRoZXJtb21ldGVyLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ2xvc2Ugd29yZCByb290LCB3cm9uZyBtZWFuaW5nXHUyMDE0dGVtcGVyaW5nIGFjdGl2ZWx5IGFsdGVycyB0aGUgbWV0YWxcdTIwMTlzIHN0cnVjdHVyZSByYXRoZXIgdGhhbiBtZWFzdXJpbmcgaGVhdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2IxLWV4ZWN1dGUtbGF3JyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAxLUMnLFxuICAgICAgICB3b3JkOiAnZXhlY3V0ZScsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnZXhlY3V0ZScsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdsYXcnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnQ29udHJhY3QgTGF3JyxcbiAgICAgICAgc291cmNlVGl0bGU6ICdDb21tZXJjaWFsIENvbnZleWFuY2UgTGVkZ2VyLCBGb2xpbyA5JyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQm90aCBjb3Jwb3JhdGUgY291bnNlbHMgbXVzdCBbW3NpZ24gYW5kIG5vdGFyaXplXV0gdGhlIHJldmlzZWQgbGVhc2UgYmVmb3JlIEZyaWRheSB0byBsZWdhbGx5IHt7ZXhlY3V0ZX19IHRoZSBbW2JpbmRpbmcgYWdyZWVtZW50XV0uJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ3NpZ24gYW5kIG5vdGFyaXplJzogJ0Zvcm1hbCBzaWduaW5nIHN0ZXBzIG1ha2UgYSBsZWdhbCBkb2N1bWVudCB2YWxpZC4nLFxuICAgICAgICAgICdiaW5kaW5nIGFncmVlbWVudCc6ICdBIGNvbnRyYWN0IGlzIHB1dCBpbnRvIGxlZ2FsIGVmZmVjdCwgbm90IGRlc3Ryb3llZC4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ0xvb2sgYXQgXCJzaWduIGFuZCBub3Rhcml6ZVwiICsgXCJiaW5kaW5nIGFncmVlbWVudFwiXHUyMDE0dGhpcyBpcyBhYm91dCB2YWxpZGF0aW5nIGEgY29udHJhY3QuJyxcbiAgICAgICAgZm9vdG5vdGU6ICdDbGVya1x1MjAxOXMgQW5ub3RhdGlvbjogQW4gXCJleGVjdXRlZCBjb250cmFjdFwiIGlzIG9uZSBjb21wbGV0ZWQgd2l0aCBhbGwgcmVxdWlyZWQgc2lnbmF0dXJlcyBhbmQgZm9ybWFsaXRpZXMuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdBY3Jvc3MgTGF3IGFuZCBQZXJmb3JtaW5nIEFydHMsIFwiZXhlY3V0ZVwiIG1lYW5zIGNhcnJ5aW5nIG91dCBhIGZvcm1hbCBwbGFuIHdpdGggcHJlY2lzaW9uLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnTWFrZSBMZWdhbGx5IFZhbGlkJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBjb21wbGV0ZSBhbmQgcHV0IGEgbGVnYWwgZG9jdW1lbnQgb3IgY29udHJhY3QgaW50byBlZmZlY3QgdGhyb3VnaCByZXF1aXJlZCBzaWduYXR1cmVzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnUHJlY2lzZWx5IHJpZ2h0ISBTaWduaW5nIGFuZCBub3Rhcml6aW5nIGEgbGVhc2UgbGVnYWxseSBleGVjdXRlcyB0aGUgYWdyZWVtZW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ2FycnkgT3V0IERlYXRoIFNlbnRlbmNlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBwdXQgYSBjb25kZW1uZWQgcHJpc29uZXIgdG8gZGVhdGggaW4gYWNjb3JkYW5jZSB3aXRoIGEganVkaWNpYWwgb3JkZXIuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29tbW9uIHRyYXAhIFdoaWxlIFwiZXhlY3V0ZVwiIGhhcyBhIGNhcGl0YWwtcHVuaXNobWVudCBzZW5zZSwgdGhlIG9iamVjdCBoZXJlIGlzIGEgY29tbWVyY2lhbCBsZWFzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMycsXG4gICAgICAgICAgICBsYWJlbDogJ1BlcmZvcm0gQ2hvcmVvZ3JhcGh5JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBwZXJmb3JtIGEgZGVtYW5kaW5nIHBoeXNpY2FsIG1hbmV1dmVyIG9yIGFydGlzdGljIHBhc3NhZ2Ugd2l0aCB0ZWNobmljYWwgc2tpbGwuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiB0cmFwISBUaGF0IHNlbnNlIGJlbG9uZ3MgdG8gUGVyZm9ybWluZyBBcnRzLCBub3QgQ29udHJhY3QgTGF3LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ2FuY2VsIGEgQ2xhdXNlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBzdHJpa2Ugb3V0IG9yIHBlcm1hbmVudGx5IHJldm9rZSBhIGRpc3B1dGVkIHBhcmFncmFwaCBmcm9tIGEgZHJhZnQuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdPcHBvc2l0ZSBkaXJlY3Rpb25cdTIwMTRleGVjdXRpbmcgYSBsZWFzZSBhY3RpdmF0ZXMgaXQgcmF0aGVyIHRoYW4gY2FuY2VsaW5nIGl0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjEtY3VycmVuY3ktYXJ0cycsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMS1EJyxcbiAgICAgICAgd29yZDogJ2N1cnJlbmN5JyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICdjdXJyZW5jeScsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdhcnRzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ0pvdXJuYWxpc20gJiBNZWRpYScsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnRWRpdG9yaWFsIFN0eWxlIFJldmlldywgVm9sLiAxMicsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0FsdGhvdWdoIHRoZSBlc3NheSB3YXMgZHJhZnRlZCBpbiAxOTk4LCBpdHMgY3JpdGlxdWUgb2YgW1t2aXJhbCBtaXNpbmZvcm1hdGlvbl1dIGhhcyBnYWluZWQgcmVtYXJrYWJsZSB7e2N1cnJlbmN5fX0gYW1vbmcgW1ttb2Rlcm4gcmVhZGVyc11dLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICd2aXJhbCBtaXNpbmZvcm1hdGlvbic6ICdBIGNvbnRlbXBvcmFyeSBpc3N1ZSB0aGF0IG1ha2VzIGFuIG9sZGVyIGVzc2F5IG5ld2x5IHJlbGV2YW50LicsXG4gICAgICAgICAgJ21vZGVybiByZWFkZXJzJzogJ1BvaW50cyB0byB3aWRlc3ByZWFkIGFjY2VwdGFuY2UgYW5kIHJlbGV2YW5jZSBpbiB0aGUgcHJlc2VudCBtb21lbnQuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdBbiBlc3NheSBmcm9tIDE5OTggaXNuXHUyMDE5dCBlYXJuaW5nIGNvaW5zXHUyMDE0aXQgaXMgZ2FpbmluZyByZWxldmFuY2UgYW5kIGNpcmN1bGF0aW9uIHRvZGF5LicsXG4gICAgICAgIGZvb3Rub3RlOiAnRWRpdG9yaWFsIE1hcmdpbjogSW4gam91cm5hbGlzbSBhbmQgcmhldG9yaWMsIFwiY3VycmVuY3lcIiBtZWFucyBiZWluZyB3aWRlbHkgYWNjZXB0ZWQgb3IgcmVsZXZhbnQgcmlnaHQgbm93LicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnQm90aCBFY29ub21pY3MgYW5kIEpvdXJuYWxpc20gdHJhY2UgXCJjdXJyZW5jeVwiIHRvIExhdGluIGN1cnJlcmUgKFwidG8gcnVuL2Zsb3dcIilcdTIwMTRtb25leSBvciBpZGVhcyBpbiBjaXJjdWxhdGlvbiEnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ1dpZGVzcHJlYWQgUmVsZXZhbmNlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgcXVhbGl0eSBvZiBiZWluZyB3aWRlbHkgYWNjZXB0ZWQsIGNpcmN1bGF0ZWQsIG9yIHJlbGV2YW50IGF0IHRoZSBwcmVzZW50IHRpbWUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdCcmlsbGlhbnQhIFRoZSAxOTk4IGVzc2F5IGdhaW5lZCByZW5ld2VkIHJlbGV2YW5jZSAoXCJjdXJyZW5jeVwiKSBhbW9uZyBtb2Rlcm4gcmVhZGVycy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMicsXG4gICAgICAgICAgICBsYWJlbDogJ1BhcGVyIE1vbmV5ICYgQ29pbnMnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0Egc3lzdGVtIG9mIHBoeXNpY2FsIGJhbmtub3RlcyBhbmQgbWludGVkIGNvaW5zIHVzZWQgYXMgYSBtZWRpdW0gb2YgZXhjaGFuZ2UuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgdHJhcCEgQW4gZXNzYXkgZG9lc25cdTIwMTl0IGdhaW4gYmFua25vdGVzXHUyMDE0bG9vayBhdCBcIjE5OThcIiBjb250cmFzdGVkIHdpdGggXCJtb2Rlcm4gcmVhZGVycy5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRWxlY3RyaWMgRmxvdycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIHJhdGUgYXQgd2hpY2ggZWxlY3RyaWMgY2hhcmdlIG1vdmVzIHRocm91Z2ggYSBjb25kdWN0aXZlIHdpcmUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDYXJlZnVsXHUyMDE0dGhhdCBpcyBcImN1cnJlbnRcIiBpbiBwaHlzaWNzLCBub3QgXCJjdXJyZW5jeVwiIGluIGpvdXJuYWxpc20uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTQnLFxuICAgICAgICAgICAgbGFiZWw6ICdNb25ldGFyeSBFeGNoYW5nZSBSYXRlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgZmxvYXRpbmcgbWFya2V0IHZhbHVlIG9mIG9uZSBuYXRpb25cdTIwMTlzIHRlbmRlciBtZWFzdXJlZCBhZ2FpbnN0IGFub3RoZXIuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiB0cmFwISBFeGNoYW5nZSByYXRlcyBiZWxvbmcgdG8gRWNvbm9taWNzLCB3aGVyZWFzIHRoaXMgZXhjZXJwdCBhbmFseXplcyBhbiBlc3NheS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2IxLXNhbmN0aW9uLWVjb25vbWljcycsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMS1FJyxcbiAgICAgICAgd29yZDogJ3NhbmN0aW9uJyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICdzYW5jdGlvbicsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdlY29ub21pY3MnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnRmluYW5jaWFsIEdvdmVybmFuY2UnLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ0NlbnRyYWwgVHJlYXN1cnkgQnVsbGV0aW4sIElzc3VlIDQyJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnVGhlIG11bmljaXBhbCBib25kIGV4cGFuc2lvbiBjYW5ub3QgcHJvY2VlZCB1bnRpbCB0aGUgW1tidWRnZXQgb3ZlcnNpZ2h0IGJvYXJkXV0gZ3JhbnRzIGZvcm1hbCB7e3NhbmN0aW9ufX0gZm9yIHRoZSBbW2luZnJhc3RydWN0dXJlIGNyZWRpdCBsaW5lXV0uJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ2J1ZGdldCBvdmVyc2lnaHQgYm9hcmQnOiAnQW4gYXBwcm92aW5nIGF1dGhvcml0eSByZXZpZXdpbmcgYSBmdW5kaW5nIHByb3Bvc2FsLicsXG4gICAgICAgICAgJ2luZnJhc3RydWN0dXJlIGNyZWRpdCBsaW5lJzogJ1dhaXQgZm9yIHBlcm1pc3Npb24gKFwiY2Fubm90IHByb2NlZWQgdW50aWwuLi4gZ3JhbnRzXCIpIHNpZ25hbHMgYXV0aG9yaXphdGlvbi4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ0xvb2sgYXQgdGhlIHZlcmIgXCJncmFudHNcIiBhbmQgXCJjYW5ub3QgcHJvY2VlZCB1bnRpbFwiXHUyMDE0dGhpcyBpcyBwZXJtaXNzaW9uLCBub3QgcHVuaXNobWVudCEnLFxuICAgICAgICBmb290bm90ZTogJ1RyZWFzdXJ5IEZvb3Rub3RlOiBcIkdyYW50IGZvcm1hbCBzYW5jdGlvblwiIGlzIHN0YW5kYXJkIGZpbmFuY2lhbCBwcm9zZSBmb3Igb2ZmaWNpYWwgYnVkZ2V0YXJ5IGFwcHJvdmFsLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnRVZJREVOQ0UgTElOSzogXCJTYW5jdGlvblwiIGZsaXBzIGZyb20gYSBwdW5pdGl2ZSBsZWdhbCBwZW5hbHR5IChMYXcpIHRvIG9mZmljaWFsIGF1dGhvcml6YXRpb24gKEVjb25vbWljcykhJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdPZmZpY2lhbCBBdXRob3JpemF0aW9uJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdGb3JtYWwgYXBwcm92YWwsIGVuZG9yc2VtZW50LCBvciBwZXJtaXNzaW9uIGdyYW50ZWQgYnkgYSBnb3Zlcm5pbmcgYm9keS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ01hc3RlcmZ1bCEgXCJHcmFudHMgZm9ybWFsIHNhbmN0aW9uXCIgY29uZmlybXMgb2ZmaWNpYWwgYXBwcm92YWxcdTIwMTRsaW5raW5nIGJvdGggY29udHJvbnltIHNlbnNlcyEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMicsXG4gICAgICAgICAgICBsYWJlbDogJ1RyYWRlIEVtYmFyZ28gUGVuYWx0eScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBwdW5pdGl2ZSBlY29ub21pYyByZXN0cmljdGlvbiBpbXBvc2VkIHRvIHB1bmlzaCBhIG5hdGlvbiBvciBjb3Jwb3JhdGlvbi4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFlvdSBkb25cdTIwMTl0IHdhaXQgZm9yIGEgYm9hcmQgdG8gXCJncmFudFwiIGEgcGVuYWx0eSBiZWZvcmUgbGF1bmNoaW5nIGEgYm9uZCBleHBhbnNpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdUYXggRGVkdWN0aW9uJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHJvdXRpbmUgcmViYXRlIHJlZHVjaW5nIGEgaG91c2Vob2xkXHUyMDE5cyBhbm51YWwgdGF4YWJsZSBpbmNvbWUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdOb3QgcXVpdGVcdTIwMTR0aGUgYm9hcmQgaXMgYXBwcm92aW5nIHRoZSBlbnRpcmUgYm9uZCBleHBhbnNpb24sIG5vdCBpc3N1aW5nIGEgdGF4IHJlYmF0ZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ1B1YmxpYyBQcm90ZXN0JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBbiBvcmdhbml6ZWQgYm95Y290dCBvcHBvc2luZyBhIGdvdmVybm1lbnQgc3BlbmRpbmcgcHJvcG9zYWwuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgdHJhcCEgQ29udGV4dCBzaG93cyB0aGUgcHJvamVjdCBuZWVkcyB0aGUgYm9hcmRcdTIwMTlzIG9mZmljaWFsIGdyZWVuIGxpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjEtdGVtcGVyLWFydHMnLFxuICAgICAgICBjYXNlQ29kZTogJ0NBU0UgMDEtRicsXG4gICAgICAgIHdvcmQ6ICd0ZW1wZXInLFxuICAgICAgICBkaXNwbGF5V29yZDogJ3RlbXBlcicsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdhcnRzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ011c2ljIFRoZW9yeScsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnQ29uc2VydmF0b3J5IEFjb3VzdGljcyBNb25vZ3JhcGgsIENoLiAzJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnVG8gYWxsb3cgdGhlIGhhcnBzaWNob3JkIHRvIG1vZHVsYXRlIGNsZWFubHkgaW50byBbW2Rpc3RhbnQga2V5c11dLCB0aGUgdGVjaG5pY2lhbiBtdXN0IHt7dGVtcGVyfX0gdGhlIFtbZmlmdGggaW50ZXJ2YWxzXV0gYnkgbmFycm93aW5nIHRoZW0gc2xpZ2h0bHkuJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ2Rpc3RhbnQga2V5cyc6ICdIYXJtb25pYyBtb2R1bGF0aW9uIGFjcm9zcyB0aGUgbXVzaWNhbCBjaXJjbGUgb2YgZmlmdGhzLicsXG4gICAgICAgICAgJ2ZpZnRoIGludGVydmFscyc6ICdUdW5pbmcgbXVzaWNhbCBwaXRjaCByZWxhdGlvbnNoaXBzIGJ5IHRpbnkgYWNvdXN0aWMgYWRqdXN0bWVudHMuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdcIk1vZHVsYXRlIGludG8gZGlzdGFudCBrZXlzXCIgYW5kIFwibmFycm93aW5nIGZpZnRoIGludGVydmFsc1wiIHJlZmVyIHN0cmljdGx5IHRvIG11c2ljYWwgdHVuaW5nLicsXG4gICAgICAgIGZvb3Rub3RlOiAnQ29uc2VydmF0b3J5IE5vdGU6IEVxdWFsIHRlbXBlcmFtZW50IHNsaWdodGx5IGFkanVzdHMgcHVyZSBhY291c3RpYyBpbnRlcnZhbHMgc28gYWxsIDEyIGtleXMgc291bmQgaGFybW9uaW91cy4nLFxuICAgICAgICBsaW5rSW5zaWdodDogJ0VWSURFTkNFIExJTks6IFwiVGVtcGVyXCIgYmFsYW5jZXMgZXh0cmVtZXMgaW4gYm90aCBNZXRhbGx1cmd5IChzdGVlbCB0b3VnaG5lc3MpIGFuZCBNdXNpYyAocGl0Y2ggaW50ZXJ2YWxzKSEnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ0FkanVzdCBQaXRjaCBUdW5pbmcnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIHN1YnRseSBhbHRlciBtdXNpY2FsIGludGVydmFscyBmcm9tIHB1cmUgcmF0aW9zIHNvIGFuIGluc3RydW1lbnQgcGxheXMgY2xlYW5seSBhY3Jvc3Mga2V5cy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Nwb3Qgb24hIE5hcnJvd2luZyBmaWZ0aCBpbnRlcnZhbHMgZm9yIG1vZHVsYXRpb24gaXMgdGhlIGV4YWN0IG11c2ljLXRoZW9yeSBzZW5zZSBvZiBcInRlbXBlci5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnSGFyZGVuIEhlYXRlZCBTdGVlbCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gcmVoZWF0IGFuZCBjb29sIG1ldGFsIGFsbG95IHRvIHJlZHVjZSBicml0dGxlbmVzcyBhbmQgaW5jcmVhc2UgZHVyYWJpbGl0eS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXQgaXMgdGhlIE1ldGFsbHVyZ3kgc2Vuc2VcdTIwMTRoZXJlIHdlIGFyZSB0dW5pbmcgaGFycHNpY2hvcmQgaW50ZXJ2YWxzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRmllcnkgTW9vZCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBxdWljayBpbmNsaW5hdGlvbiB0b3dhcmQgaXJyaXRhdGlvbiBvciBleHBsb3NpdmUgYW5nZXIuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgdHJhcCEgQSB0ZWNobmljaWFuIGNhbm5vdCBcIm5hcnJvd1wiIGFuIGFuZ3J5IG1vb2Qgb24gYSBoYXJwc2ljaG9yZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ1BsYXkgRmFzdGVyIFRlbXBvJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBhY2NlbGVyYXRlIHRoZSByaHl0aG1pYyBiZWF0cyBwZXIgbWludXRlIGR1cmluZyBhIG11c2ljYWwgZmluYWxlLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnV2F0Y2ggb3V0IGZvciBcInRlbXBvXCIhIFRlbXBlcmluZyBhZGp1c3RzIHBpdGNoIGludGVydmFscywgbm90IHNwZWVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjEtZXhlY3V0ZS1hcnRzJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAxLUcnLFxuICAgICAgICB3b3JkOiAnZXhlY3V0ZScsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnZXhlY3V0ZScsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdhcnRzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ1BlcmZvcm1pbmcgQXJ0cycsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnQ2hvcmVvZ3JhcGh5IEd1aWxkIENyaXRpcXVlLCBOby4gMTgnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdEdXJpbmcgdGhlIGZpbmFsIGFjdCwgdGhlIGxlYWQgc29sb2lzdCBtYW5hZ2VkIHRvIHt7ZXhlY3V0ZX19IGEgW1t0cmlwbGUgcGlyb3VldHRlXV0gd2l0aG91dCBsb3NpbmcgW1tyaHl0aG1pYyBhbGlnbm1lbnRdXSB3aXRoIHRoZSBvcmNoZXN0cmEuJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ3RyaXBsZSBwaXJvdWV0dGUnOiAnQSBwcmVjaXNlLCB0ZWNobmljYWxseSBkZW1hbmRpbmcgZGFuY2UgbWFuZXV2ZXIuJyxcbiAgICAgICAgICAncmh5dGhtaWMgYWxpZ25tZW50JzogJ0FydGlzdGljIHByZWNpc2lvbiBkdXJpbmcgbGl2ZSBzdGFnZSBwZXJmb3JtYW5jZS4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ0Egc29sb2lzdCBwZXJmb3JtaW5nIGEgXCJ0cmlwbGUgcGlyb3VldHRlXCIgaW4gdGltZSB3aXRoIGFuIG9yY2hlc3RyYSBpcyBjYXJyeWluZyBvdXQgYSBza2lsbGVkIG1vdmUuJyxcbiAgICAgICAgZm9vdG5vdGU6ICdTdGFnZSBSZXZpZXcgTm90ZTogSW4gZGFuY2UgYW5kIG11c2ljLCBcImV4ZWN1dGVcIiBldmFsdWF0ZXMgdGVjaG5pY2FsIHByZWNpc2lvbiBpbiBwZXJmb3JtaW5nIGEgcGFzc2FnZS4nLFxuICAgICAgICBsaW5rSW5zaWdodDogJ0VWSURFTkNFIExJTks6IFwiRXhlY3V0ZVwiIHNoaWZ0cyBmcm9tIHZhbGlkYXRpbmcgbGVnYWwgY29udHJhY3RzIChMYXcpIHRvIHBlcmZvcm1pbmcgc2tpbGxlZCBjaG9yZW9ncmFwaHkgKEFydHMpIScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnUGVyZm9ybSB3aXRoIFNraWxsJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBjYXJyeSBvdXQgb3IgcGVyZm9ybSBhIGRlbWFuZGluZyBhcnRpc3RpYyBtb3ZlbWVudCBvciBwYXNzYWdlIHdpdGggdGVjaG5pY2FsIHByZWNpc2lvbi4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0JyYXZvISBQZXJmb3JtaW5nIGEgdHJpcGxlIHBpcm91ZXR0ZSBjbGVhbmx5IGlzIHRoZSBleGFjdCBhcnRpc3RpYyBzZW5zZSBvZiBcImV4ZWN1dGUuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMicsXG4gICAgICAgICAgICBsYWJlbDogJ1NpZ24gYSBMZWdhbCBDb250cmFjdCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gdmFsaWRhdGUgYW5kIHB1dCBhIGZvcm1hbCB3cml0dGVuIGRlZWQgaW50byBiaW5kaW5nIGxlZ2FsIGVmZmVjdC4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIENvbnRyYWN0IExhd1x1MjAxNGhlcmUgdGhlIHNvbG9pc3QgaXMgZGFuY2luZyBvbiBzdGFnZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMycsXG4gICAgICAgICAgICBsYWJlbDogJ1B1dCB0byBEZWF0aCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gY2Fycnkgb3V0IGEgc2VudGVuY2Ugb2YgY2FwaXRhbCBwdW5pc2htZW50LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHRyYXAhIENvbnRleHQgaXMgYSBsaXZlIGJhbGxldCBwZXJmb3JtYW5jZSwgbm90IGEgY291cnRyb29tIHNlbnRlbmNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnRGVzaWduIFN0YWdlIExpZ2h0aW5nJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBkcmFmdCBlbGVjdHJpY2FsIGN1ZXMgYW5kIHNwb3RsaWdodCBkaWFncmFtcyBwcmlvciB0byBvcGVuaW5nIG5pZ2h0LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVG9vIGluZGlyZWN0XHUyMDE0dGhlIHNvbG9pc3QgaXMgYWN0aXZlbHkgcGVyZm9ybWluZyB0aGUgcGlyb3VldHRlIG9uIHN0YWdlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjEtY3VycmVuY3ktZWNvbm9taWNzJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAxLUgnLFxuICAgICAgICB3b3JkOiAnY3VycmVuY3knLFxuICAgICAgICBkaXNwbGF5V29yZDogJ2N1cnJlbmN5JyxcbiAgICAgICAgZGlzY2lwbGluZTogJ2Vjb25vbWljcycsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdNYWNyb2Vjb25vbWljcycsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnUmVzZXJ2ZSBNb25ldGFyeSBSZXBvcnQsIFEzJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnVG8gc3RhYmlsaXplIFtbaW1wb3J0IHByaWNlc11dLCB0aGUgY2VudHJhbCBiYW5rIGludGVydmVuZWQgaW4gW1tmb3JlaWduIGV4Y2hhbmdlIG1hcmtldHNdXSB0byBkZWZlbmQgdGhlIG5hdGlvbmFsIHt7Y3VycmVuY3l9fS4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAnaW1wb3J0IHByaWNlcyc6ICdJbnRlcm5hdGlvbmFsIHRyYWRlIHByaWNpbmcgZGVwZW5kcyBvbiBtb25ldGFyeSBleGNoYW5nZSB2YWx1ZS4nLFxuICAgICAgICAgICdmb3JlaWduIGV4Y2hhbmdlIG1hcmtldHMnOiAnR2xvYmFsIHRyYWRpbmcgdmVudWVzIGZvciBzb3ZlcmVpZ24gbW9uZXkgc3lzdGVtcy4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ1wiQ2VudHJhbCBiYW5rXCIgYW5kIFwiZm9yZWlnbiBleGNoYW5nZSBtYXJrZXRzXCIgYW5jaG9yIHRoaXMgc3F1YXJlbHkgaW4gbWFjcm9lY29ub21pYyBtb25leS4nLFxuICAgICAgICBmb290bm90ZTogJ1Jlc2VydmUgTWFyZ2luOiBTb3ZlcmVpZ24gY3VycmVuY3kgZGVub3RlcyBhIHN0YXRlXHUyMDE5cyBvZmZpY2lhbCBtb25ldGFyeSB1bml0IHRyYWRlZCBvbiBGWCBtYXJrZXRzLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnRVZJREVOQ0UgTElOSzogXCJDdXJyZW5jeVwiIGJyaWRnZXMgSm91cm5hbGlzbSAoY2lyY3VsYXRpbmcgaWRlYXMpIGFuZCBFY29ub21pY3MgKGNpcmN1bGF0aW5nIG5hdGlvbmFsIG1vbmV5KSEnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ1NvdmVyZWlnbiBNb25ldGFyeSBTeXN0ZW0nLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0EgbmF0aW9uXHUyMDE5cyBvZmZpY2lhbCBzeXN0ZW0gb2YgbW9uZXkgdXNlZCBhcyBhIG1lZGl1bSBvZiBleGNoYW5nZSBhbmQgdHJhZGVkIG9uIEZYIG1hcmtldHMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDbGVhbiBzd2VlcCEgRm9yZWlnbiBleGNoYW5nZSBpbnRlcnZlbnRpb24gY29uZmlybXMgdGhlIG1hY3JvZWNvbm9taWMgbW9uZXRhcnkgc2Vuc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdDdWx0dXJhbCBSZWxldmFuY2UnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RoZSBzdGF0ZSBvZiBhbiBpZGVhIG9yIGVzc2F5IGJlaW5nIHdpZGVseSBkaXNjdXNzZWQgYW5kIGFjY2VwdGVkIHRvZGF5LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Nyb3NzLWRvbWFpbicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcm9zcy1kb21haW4gdHJhcCEgVGhhdFx1MjAxOXMgdGhlIEpvdXJuYWxpc20gc2Vuc2VcdTIwMTRjZW50cmFsIGJhbmtzIGRlZmVuZCBtb25ldGFyeSB1bml0cywgbm90IGVzc2F5cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMycsXG4gICAgICAgICAgICBsYWJlbDogJ09jZWFuIFN0cmVhbScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBjb250aW51b3VzIGRpcmVjdGlvbmFsIG1vdmVtZW50IG9mIHNlYXdhdGVyIGRyaXZlbiBieSB3aW5kIGFuZCB0ZW1wZXJhdHVyZS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdldmVyeWRheScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdMb29rLWFsaWtlIHRyYXAhIFRoYXRcdTIwMTlzIGFuIG9jZWFuIFwiY3VycmVudFwiLCBub3QgYSBuYXRpb25hbCBjdXJyZW5jeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ1VwLXRvLURhdGUgTmV3cycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQnJlYWtpbmcgaGVhZGxpbmVzIGJyb2FkY2FzdCB3aXRoaW4gbWludXRlcyBvZiBhIHByZXNzIGNvbmZlcmVuY2UuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDbG9zZSB0byBcImN1cnJlbnQgZXZlbnRzLFwiIGJ1dCBcImltcG9ydCBwcmljZXNcIiBhbmQgXCJjZW50cmFsIGJhbmtcIiBwb2ludCB0byBtb25leS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JyaWVmaW5nLTInLFxuICAgIHRpdGxlOiAnQnJpZWZpbmcgSUk6IFRlY2huaWNhbCBQcmVjaXNpb24nLFxuICAgIHN1YnRpdGxlOiAnU2NhbGUsIEluc3RydW1lbnQsIEFydGljdWxhdGUgJiBDb21wb3VuZCBhY3Jvc3MgZm91ciBkaXNjaXBsaW5lcycsXG4gICAgdGFyZ2V0V29yZHM6IFsnc2NhbGUnLCAnaW5zdHJ1bWVudCcsICdhcnRpY3VsYXRlJywgJ2NvbXBvdW5kJ10sXG4gICAgY2FzZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMi1zY2FsZS1zY2llbmNlJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAyLUEnLFxuICAgICAgICB3b3JkOiAnc2NhbGUnLFxuICAgICAgICBkaXNwbGF5V29yZDogJ3NjYWxlJyxcbiAgICAgICAgZGlzY2lwbGluZTogJ3NjaWVuY2UnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnQ2hlbWlzdHJ5ICYgRW5naW5lZXJpbmcnLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ0dlb3RoZXJtYWwgUGxhbnQgTWFpbnRlbmFuY2UgTG9nJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnSGFyZCBncm91bmR3YXRlciBsZWZ0IHRoaWNrIFtbY2FsY2l1bSBjYXJib25hdGVdXSB7e3NjYWxlfX0gaW5zaWRlIHRoZSBbW2JvaWxlciBwaXBlc11dLCByZWR1Y2luZyB0aGVybWFsIHRyYW5zZmVyIGVmZmljaWVuY3kgYnkgZWlnaHRlZW4gcGVyY2VudC4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAnY2FsY2l1bSBjYXJib25hdGUnOiAnTWluZXJhbCBjcnVzdCBkZXBvc2l0ZWQgYnkgaGFyZCB3YXRlci4nLFxuICAgICAgICAgICdib2lsZXIgcGlwZXMnOiAnSW5kdXN0cmlhbCBoZWF0aW5nIGNvbmR1aXRzIHdoZXJlIG1pbmVyYWwgYnVpbGR1cCBmb3Jtcy4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ05vdGljZSBcImNhbGNpdW0gY2FyYm9uYXRlXCIgaW5zaWRlIFwiYm9pbGVyIHBpcGVzXCJcdTIwMTR0aGlzIGlzIGEgaGFyZCBtaW5lcmFsIGNydXN0LCBub3QgYSB3ZWlnaGluZyBkZXZpY2UhJyxcbiAgICAgICAgZm9vdG5vdGU6ICdQbGFudCBGb290bm90ZTogSW5kdXN0cmlhbCBcInNjYWxlXCIgKG9yIGxpbWVzY2FsZSkgaXMgYW4gaW5zb2x1YmxlIG1pbmVyYWwgZmxha2UgY29hdGluZyBoZWF0ZWQgcGlwZXMuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdcIlNjYWxlXCIgc2hpZnRzIGRyYW1hdGljYWxseSBmcm9tIG1pbmVyYWwgcGlwZSBkZXBvc2l0cyB0byBtdXNpY2FsIHBpdGNoIGxhZGRlcnMuJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdNaW5lcmFsIENydXN0IERlcG9zaXQnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0EgaGFyZCwgZmxha3kgY29hdGluZyBvZiBtaW5lcmFsIHJlc2lkdWUgZm9ybWVkIGluc2lkZSBwaXBlcyBvciBib2lsZXJzIGJ5IGhhcmQgd2F0ZXIuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTaGFycCBkZWR1Y3Rpb24hIENhbGNpdW0gY2FyYm9uYXRlIGluc2lkZSBib2lsZXIgcGlwZXMgaXMgY2xhc3NpYyBsaW1lc2NhbGUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdXZWlnaGluZyBCYWxhbmNlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIGxhYm9yYXRvcnkgZGV2aWNlIHVzZWQgdG8gbWVhc3VyZSB0aGUgbWFzcyBvciB3ZWlnaHQgb2YgYSBzYW1wbGUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgdHJhcCEgSGFyZCB3YXRlciBkb2Vzblx1MjAxOXQgbGVhdmUgYSB3ZWlnaGluZyBtYWNoaW5lIGluc2lkZSBib2lsZXIgcGlwZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdHcmFkdWF0ZWQgTXVzaWNhbCBOb3RlcycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQW4gb3JkZXJlZCBzZXF1ZW5jZSBvZiBhc2NlbmRpbmcgb3IgZGVzY2VuZGluZyBtdXNpY2FsIHBpdGNoZXMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiB0cmFwISBUaGF0XHUyMDE5cyB0aGUgTXVzaWMgc2Vuc2Ugb2YgXCJzY2FsZVwiLCBub3QgaW5kdXN0cmlhbCBjaGVtaXN0cnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTQnLFxuICAgICAgICAgICAgbGFiZWw6ICdNYXAgRGlzdGFuY2UgUmF0aW8nLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RoZSBwcm9wb3J0aW9uYWwgcmVsYXRpb25zaGlwIGJldHdlZW4gYSBkaXN0YW5jZSBvbiBhIG1hcCBhbmQgdGhlIHJlYWwgZ3JvdW5kLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnR29vZCBhY2FkZW1pYyBzZW5zZSwgd3JvbmcgY29udGV4dFx1MjAxNGhlcmUgaXRcdTIwMTlzIHBoeXNpY2FsIGNhbGNpdW0gY2FyYm9uYXRlIGJ1aWxkdXAuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMi1pbnN0cnVtZW50LWxhdycsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMi1CJyxcbiAgICAgICAgd29yZDogJ2luc3RydW1lbnQnLFxuICAgICAgICBkaXNwbGF5V29yZDogJ2luc3RydW1lbnQnLFxuICAgICAgICBkaXNjaXBsaW5lOiAnbGF3JyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ0VzdGF0ZSAmIFByb3BlcnR5IExhdycsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnUHJvYmF0ZSBSZWdpc3RyeSBGaWxpbmcgIzQwOCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1RoZSBjb3VydCB2ZXJpZmllZCB0aGF0IHRoZSBbW2hhbmR3cml0dGVuIGNvZGljaWxdXSBxdWFsaWZpZWQgYXMgYSB2YWxpZCBbW3Rlc3RhbWVudGFyeV1dIHt7aW5zdHJ1bWVudH19IHRyYW5zZmVycmluZyBvd25lcnNoaXAgb2YgdGhlIG9yY2hhcmQuJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ2hhbmR3cml0dGVuIGNvZGljaWwnOiAnQSBmb3JtYWwgbGVnYWwgc3VwcGxlbWVudCB0byBhIHdpbGwuJyxcbiAgICAgICAgICAndGVzdGFtZW50YXJ5JzogJ1JlbGF0aW5nIHRvIGEgd3JpdHRlbiB3aWxsIG9yIGxlZ2FsIHRyYW5zZmVyIG9mIGVzdGF0ZSBwcm9wZXJ0eS4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ0EgXCJjb2RpY2lsXCIgdHJhbnNmZXJyaW5nIGFuIG9yY2hhcmQgaXMgYSBsZWdhbCBkb2N1bWVudCwgbm90IGEgdmlvbGluIG9yIGxhYiBnYXVnZS4nLFxuICAgICAgICBmb290bm90ZTogJ1Byb2JhdGUgTWFyZ2luOiBJbiBsYXcsIGFuIFwiaW5zdHJ1bWVudFwiIGlzIGFueSBmb3JtYWwgd3JpdHRlbiBsZWdhbCBkb2N1bWVudCAoZGVlZCwgd2lsbCwgYm9uZCwgb3IgY29udHJhY3QpLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnTGF3IGNhbGxzIGJpbmRpbmcgZG9jdW1lbnRzIFwiaW5zdHJ1bWVudHNcIiwgd2hpbGUgU2NpZW5jZSB1c2VzIHRoZSB3b3JkIGZvciBwcmVjaXNpb24gc2Vuc29ycy4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ0Zvcm1hbCBMZWdhbCBEb2N1bWVudCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQW4gb2ZmaWNpYWwgd3JpdHRlbiBkb2N1bWVudCwgc3VjaCBhcyBhIGRlZWQsIHdpbGwsIG9yIGNvbnRyYWN0LCB0aGF0IGVzdGFibGlzaGVzIGxlZ2FsIHJpZ2h0cy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V4YWN0ISBBIHRlc3RhbWVudGFyeSBjb2RpY2lsIGlzIGEgY2xhc3NpYyBsZWdhbCBpbnN0cnVtZW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnTXVzaWNhbCBEZXZpY2UnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0FuIGFjb3VzdGljIG9yIGVsZWN0cm9uaWMgb2JqZWN0IHBsYXllZCB0byBwcm9kdWNlIG11c2ljYWwgdG9uZXMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgdHJhcCEgUHJvYmF0ZSBjb3VydHMgdmVyaWZ5IHdyaXR0ZW4gZG9jdW1lbnRzLCBub3Qgb3JjaGVzdHJhbCBpbnN0cnVtZW50cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMycsXG4gICAgICAgICAgICBsYWJlbDogJ1NjaWVudGlmaWMgTWVhc3VyaW5nIEdhdWdlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIGNhbGlicmF0ZWQgYXBwYXJhdHVzIHVzZWQgdG8gZGV0ZWN0IG9yIHJlY29yZCBwaHlzaWNhbCBtZWFzdXJlbWVudHMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiB0cmFwISBUaGF0XHUyMDE5cyB0aGUgU2NpZW5jZSBzZW5zZVx1MjAxNGxvb2sgYXQgXCJjb2RpY2lsXCIgYW5kIFwidHJhbnNmZXJyaW5nIG93bmVyc2hpcC5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ291cnRyb29tIFdpdG5lc3MnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0FuIGluZGl2aWR1YWwgc3VtbW9uZWQgdW5kZXIgb2F0aCB0byB0ZXN0aWZ5IGFib3V0IGRpc3B1dGVkIGV2ZW50cy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ05vdCBhIHBlcnNvblx1MjAxNHRoZSBleGNlcnB0IHNwZWNpZmllcyBhIFwiaGFuZHdyaXR0ZW4gY29kaWNpbC5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjItYXJ0aWN1bGF0ZS1zY2llbmNlJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAyLUMnLFxuICAgICAgICB3b3JkOiAnYXJ0aWN1bGF0ZScsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnYXJ0aWN1bGF0ZScsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdzY2llbmNlJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ0FuYXRvbXkgJiBQYWxlb250b2xvZ3knLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ1ZlcnRlYnJhdGUgRm9zc2lsIE1vbm9ncmFwaCwgUGxhdGUgNicsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1RoZSBwYWxlb250b2xvZ2lzdCBkZW1vbnN0cmF0ZWQgaG93IHRoZSBbW3VwcGVyIGh1bWVydXNdXSBhbmQgW1tzaG91bGRlciBzb2NrZXRdXSB7e2FydGljdWxhdGV9fSB0byBhbGxvdyBhIHdpZGUgY2lyY3VsYXIgc3dlZXAgb2YgdGhlIHdpbmcuJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ3VwcGVyIGh1bWVydXMnOiAnQSBza2VsZXRhbCBsaW1iIGJvbmUuJyxcbiAgICAgICAgICAnc2hvdWxkZXIgc29ja2V0JzogJ1RoZSBhbmF0b21pY2FsIGpvaW50IHdoZXJlIHR3byBib25lcyBjb25uZWN0IGFuZCBwaXZvdC4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ0JvbmVzIGFuZCBzb2NrZXRzIGRvblx1MjAxOXQgZ2l2ZSBzcGVlY2hlc1x1MjAxNHRoZXkgY29ubmVjdCBhdCBhIG1vdmFibGUgam9pbnQhJyxcbiAgICAgICAgZm9vdG5vdGU6ICdBbmF0b215IE5vdGU6IEluIGJpb2xvZ3ksIFwiYXJ0aWN1bGF0ZVwiIG1lYW5zIHRvIHVuaXRlIG9yIGNvbm5lY3QgYnkgYSBmbGV4aWJsZSBqb2ludC4nLFxuICAgICAgICBsaW5rSW5zaWdodDogJ0JvdGggQW5hdG9teSAoY29ubmVjdGluZyBib25lcykgYW5kIFJoZXRvcmljIChjb25uZWN0aW5nIGNsZWFyIHN5bGxhYmxlcykgY29tZSBmcm9tIExhdGluIGFydHVzIChcImpvaW50XCIpLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ29ubmVjdCBhdCBhIEpvaW50JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBqb2luIHRvZ2V0aGVyIGF0IGEgbW92YWJsZSBhbmF0b21pY2FsIGpvaW50IHNvIHR3byBza2VsZXRhbCBwYXJ0cyBjYW4gcGl2b3QuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBIdW1lcnVzICsgc2hvdWxkZXIgc29ja2V0IGNvbmZpcm1zIHRoZSBhbmF0b21pY2FsIGpvaW50IHNlbnNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnU3BlYWsgRWxvcWVudGx5JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBleHByZXNzIGNvbXBsZXggdGhvdWdodHMgZmx1ZW50bHkgYW5kIGNsZWFybHkgaW4gc3Bva2VuIGxhbmd1YWdlLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHRyYXAhIEZvc3NpbCBib25lcyBkb25cdTIwMTl0IHNwZWFrXHUyMDE0dGhleSBjb25uZWN0IGF0IGEgam9pbnQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdQcm9ub3VuY2UgTXVzaWNhbCBOb3RlcycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gc2hhcGUgdGhlIGF0dGFjayBhbmQgc2VwYXJhdGlvbiBiZXR3ZWVuIGNvbnNlY3V0aXZlIG5vdGVzIGluIGEgbWVsb2R5LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Nyb3NzLWRvbWFpbicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcm9zcy1kb21haW4gdHJhcCEgVGhhdFx1MjAxOXMgdGhlIEFydHMvTXVzaWMgc2Vuc2Ugb2YgYXJ0aWN1bGF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnRm9zc2lsaXplIGluIFN0b25lJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyByZXBsYWNlIG9yZ2FuaWMgYm9uZSB0aXNzdWUgd2l0aCBtaW5lcmFscyBvdmVyIG1pbGxpb25zIG9mIHllYXJzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTG9vayBhdCBcImFsbG93IGEgd2lkZSBjaXJjdWxhciBzd2VlcFwiXHUyMDE0dGhlIHZlcmIgZGVzY3JpYmVzIGhvdyB0aGUgam9pbnQgbW92ZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMi1jb21wb3VuZC1lY29ub21pY3MnLFxuICAgICAgICBjYXNlQ29kZTogJ0NBU0UgMDItRCcsXG4gICAgICAgIHdvcmQ6ICdjb21wb3VuZCcsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnY29tcG91bmQnLFxuICAgICAgICBkaXNjaXBsaW5lOiAnZWNvbm9taWNzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ0ZpbmFuY2UgJiBCYW5raW5nJyxcbiAgICAgICAgc291cmNlVGl0bGU6ICdMb25nLVRlcm0gU2F2aW5ncyBBZHZpc29yeSwgU2VjLiAzJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQmVjYXVzZSBkaXZpZGVuZHMgYXJlIHJlaW52ZXN0ZWQgYXV0b21hdGljYWxseSwgaW50ZXJlc3QgY29udGludWVzIHRvIHt7Y29tcG91bmR9fSBbW3F1YXJ0ZXJseV1dIG9uIGJvdGggdGhlIFtbb3JpZ2luYWwgcHJpbmNpcGFsXV0gYW5kIHByaW9yIGdhaW5zLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICdxdWFydGVybHknOiAnUmVjdXJyaW5nIGNhbGN1bGF0aW9uIHBlcmlvZHMgZm91ciB0aW1lcyBhIHllYXIuJyxcbiAgICAgICAgICAnb3JpZ2luYWwgcHJpbmNpcGFsJzogJ0ZpbmFuY2lhbCBiYXNlIHN1bSB0aGF0IGdyb3dzIGZhc3RlciB3aGVuIGludGVyZXN0IGVhcm5zIGludGVyZXN0LicsXG4gICAgICAgIH0sXG4gICAgICAgIGxhbXBIaW50OiAnUmVpbnZlc3RlZCBkaXZpZGVuZHMgZ3Jvd2luZyBvbiBcInByaW5jaXBhbCBhbmQgcHJpb3IgZ2FpbnNcIiBpcyB0aGUgaGFsbG1hcmsgb2YgZmluYW5jaWFsIGNvbXBvdW5kaW5nLicsXG4gICAgICAgIGZvb3Rub3RlOiAnQWN0dWFyaWFsIE5vdGU6IENvbXBvdW5kIGludGVyZXN0IGNhbGN1bGF0ZXMgcmV0dXJucyBvbiBhY2N1bXVsYXRlZCBwcmlvciBpbnRlcmVzdCwgbm90IGp1c3QgaW5pdGlhbCBwcmluY2lwYWwuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdcIkNvbXBvdW5kXCIgYnVpbGRzIGxheWVyZWQgZ3Jvd3RoIGluIEZpbmFuY2UgYW5kIGJvbmRlZCBzdWJzdGFuY2VzIGluIENoZW1pc3RyeS4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ0FjY3J1ZSBJbnRlcmVzdCBvbiBJbnRlcmVzdCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gY2FsY3VsYXRlIGZpbmFuY2lhbCByZXR1cm5zIG9uIGJvdGggdGhlIGluaXRpYWwgcHJpbmNpcGFsIGFuZCBwcmV2aW91c2x5IGFjY3VtdWxhdGVkIGludGVyZXN0LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXhhY3RseSByaWdodCEgUHJpbmNpcGFsICsgcHJpb3IgZ2FpbnMgcmVpbnZlc3RlZCBxdWFydGVybHkgZGVmaW5lcyBmaW5hbmNpYWwgY29tcG91bmRpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdNYWtlIGEgUHJvYmxlbSBXb3JzZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gaW50ZW5zaWZ5IGFuIGV4aXN0aW5nIG1pc3Rha2Ugb3IgZGlmZmljdWx0eSBieSBhZGRpbmcgbmV3IGNvbXBsaWNhdGlvbnMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgdHJhcCEgSGVyZSBjb21wb3VuZGluZyBncm93cyBzYXZpbmdzIGRpdmlkZW5kc1x1MjAxNGl0XHUyMDE5cyBub3Qgd29yc2VuaW5nIGEgY3Jpc2lzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ2hlbWljYWxseSBCb25kZWQgU3Vic3RhbmNlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHB1cmUgbWF0ZXJpYWwgZm9ybWVkIHdoZW4gdHdvIG9yIG1vcmUgZGlzdGluY3QgZWxlbWVudHMgYm9uZCBpbiBmaXhlZCBwcm9wb3J0aW9ucy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIENoZW1pc3RyeVx1MjAxNHRoaXMgZXhjZXJwdCBpcyBmcm9tIGEgc2F2aW5ncyBhZHZpc29yeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ1dhbGxlZCBFbmNsb3N1cmUnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0EgZmVuY2VkIHJlc2lkZW50aWFsIG9yIGRpcGxvbWF0aWMgY29tcGxleCBjb250YWluaW5nIHNldmVyYWwgYnVpbGRpbmdzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnV3JvbmcgcGFydCBvZiBzcGVlY2ggYW5kIGRvbWFpblx1MjAxNGhlcmUgXCJjb21wb3VuZFwiIGlzIGEgZmluYW5jaWFsIHZlcmIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMi1zY2FsZS1hcnRzJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAyLUUnLFxuICAgICAgICB3b3JkOiAnc2NhbGUnLFxuICAgICAgICBkaXNwbGF5V29yZDogJ3NjYWxlJyxcbiAgICAgICAgZGlzY2lwbGluZTogJ2FydHMnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnTXVzaWMgQ29tcG9zaXRpb24nLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ0NoYW1iZXIgTXVzaWMgV29ya2Jvb2ssIFVuaXQgNScsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1RvIGV2b2tlIGEgW1tkcmVhbWxpa2UgYXRtb3NwaGVyZV1dLCB0aGUgY29tcG9zZXIgYWJhbmRvbmVkIHRoZSBtYWpvciBrZXkgYW5kIGJ1aWx0IHRoZSBmbHV0ZSBtZWxvZHkgb24gYSBbW3dob2xlLXRvbmVdXSB7e3NjYWxlfX0uJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ2RyZWFtbGlrZSBhdG1vc3BoZXJlJzogJ0FydGlzdGljIHRvbmFsIGNvbG9yIGNyZWF0ZWQgYnkgc3BlY2lmaWMgcGl0Y2ggaW50ZXJ2YWxzLicsXG4gICAgICAgICAgJ3dob2xlLXRvbmUnOiAnQSBtdXNpY2FsIHBpdGNoIHNlcXVlbmNlIHNlcGFyYXRlZCBldmVubHkgYnkgd2hvbGUgc3RlcHMuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdcIk1ham9yIGtleVwiIGFuZCBcIndob2xlLXRvbmVcIiBwb2ludCBkaXJlY3RseSB0byBhbiBvcmRlcmVkIHNldCBvZiBtdXNpY2FsIHBpdGNoZXMuJyxcbiAgICAgICAgZm9vdG5vdGU6ICdUaGVvcnkgTWFyZ2luOiBBIHdob2xlLXRvbmUgc2NhbGUgZGl2aWRlcyB0aGUgb2N0YXZlIGludG8gc2l4IGVxdWFsIHdob2xlIHN0ZXBzLCBibHVycmluZyB0b25hbCBjZW50ZXIuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdFVklERU5DRSBMSU5LOiBcIlNjYWxlXCIgbGlua3MgaW5kdXN0cmlhbCBDaGVtaXN0cnkgKG1pbmVyYWwgY3J1c3QpIHdpdGggTXVzaWMgQ29tcG9zaXRpb24gKHBpdGNoIGxhZGRlcikhJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdPcmRlcmVkIFBpdGNoIFNlcXVlbmNlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIGdyYWR1YXRlZCBzZXJpZXMgb2YgbXVzaWNhbCBub3RlcyBhcnJhbmdlZCBieSBhc2NlbmRpbmcgb3IgZGVzY2VuZGluZyBwaXRjaCBpbnRlcnZhbHMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBBIHdob2xlLXRvbmUgc2NhbGUgaXMgYSBjbGFzc2ljIGNvbXBvc2l0aW9uYWwgcGl0Y2ggc3RydWN0dXJlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnTWluZXJhbCBCb2lsZXIgUmVzaWR1ZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnRmxha3kgY2FsY2l1bSBkZXBvc2l0cyBhY2N1bXVsYXRpbmcgaW5zaWRlIGhlYXRlZCB3YXRlciBwaXBlcy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIGluZHVzdHJpYWwgQ2hlbWlzdHJ5XHUyMDE0aGVyZSB3ZVx1MjAxOXJlIGFuYWx5emluZyBhIGZsdXRlIG1lbG9keS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMycsXG4gICAgICAgICAgICBsYWJlbDogJ0NsaW1iIGEgU3RlZXAgQ2xpZmYnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIGFzY2VuZCBhIHNoZWVyIHJvY2sgd2FsbCB1c2luZyByb3BlcyBhbmQgaGFuZGhvbGRzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHZlcmIgdHJhcCEgSGVyZSBcInNjYWxlXCIgaXMgYSBub3VuIG1vZGlmaWVkIGJ5IFwid2hvbGUtdG9uZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnRmlzaCBBcm1vciBQbGF0ZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnT25lIG9mIHRoZSBzbWFsbCBvdmVybGFwcGluZyBib255IHBsYXRlcyBwcm90ZWN0aW5nIGEgcmVwdGlsZSBvciBmaXNoLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQmlvbG9naWNhbCBtZWFuaW5nXHUyMDE0dW5yZWxhdGVkIHRvIGZsdXRlIG1lbG9kaWVzIG9yIG1ham9yIGtleXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMi1pbnN0cnVtZW50LXNjaWVuY2UnLFxuICAgICAgICBjYXNlQ29kZTogJ0NBU0UgMDItRicsXG4gICAgICAgIHdvcmQ6ICdpbnN0cnVtZW50JyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICdpbnN0cnVtZW50JyxcbiAgICAgICAgZGlzY2lwbGluZTogJ3NjaWVuY2UnLFxuICAgICAgICBzdWJEaXNjaXBsaW5lOiAnT2JzZXJ2YXRpb25hbCBBc3Ryb25vbXknLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ09yYml0YWwgVGVsZW1ldHJ5IEJyaWVmLCBSZXYuIDQnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdFbmdpbmVlcnMgY2FsaWJyYXRlZCB0aGUgW1tpbmZyYXJlZCBzcGVjdHJvZ3JhcGhdXSwgdGhlIHNhdGVsbGl0ZVx1MjAxOXMgcHJpbWFyeSB7e2luc3RydW1lbnR9fSBmb3IgW1ttZWFzdXJpbmcgYXRtb3NwaGVyaWMgbWV0aGFuZV1dIG9uIGRpc3RhbnQgZXhvcGxhbmV0cy4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAnaW5mcmFyZWQgc3BlY3Ryb2dyYXBoJzogJ0Egc3BlY2lhbGl6ZWQgc2NpZW50aWZpYyBzZW5zb3IgYW5hbHl6aW5nIGxpZ2h0IHdhdmVsZW5ndGhzLicsXG4gICAgICAgICAgJ21lYXN1cmluZyBhdG1vc3BoZXJpYyBtZXRoYW5lJzogJ1ByZWNpc2lvbiBxdWFudGl0YXRpdmUgZGF0YSBjb2xsZWN0aW9uLicsXG4gICAgICAgIH0sXG4gICAgICAgIGxhbXBIaW50OiAnQW4gXCJpbmZyYXJlZCBzcGVjdHJvZ3JhcGhcIiB1c2VkIGZvciBcIm1lYXN1cmluZ1wiIGlzIGEgY2FsaWJyYXRlZCBzY2llbnRpZmljIGFwcGFyYXR1cy4nLFxuICAgICAgICBmb290bm90ZTogJ01pc3Npb24gU3BlYzogUGF5bG9hZCBpbnN0cnVtZW50cyBjb252ZXJ0IGZhaW50IG9wdGljYWwgb3IgdGhlcm1hbCBzaWduYWxzIGludG8gY2FsaWJyYXRlZCB0ZWxlbWV0cnkuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdFVklERU5DRSBMSU5LOiBcIkluc3RydW1lbnRcIiBjb25uZWN0cyBQcm9iYXRlIExhdyAoYmluZGluZyBkb2N1bWVudHMpIHdpdGggQXN0cm9ub215IChwcmVjaXNpb24gc2Vuc29ycykhJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdQcmVjaXNpb24gTWVhc3VyaW5nIERldmljZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBjYWxpYnJhdGVkIHNjaWVudGlmaWMgYXBwYXJhdHVzIGRlc2lnbmVkIHRvIGRldGVjdCwgbWVhc3VyZSwgb3IgcmVjb3JkIHBoeXNpY2FsIHBoZW5vbWVuYS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V4YWN0IGNhbGlicmF0aW9uISBUaGUgc3BlY3Ryb2dyYXBoIGlzIGEgc2NpZW50aWZpYyBtZWFzdXJpbmcgaW5zdHJ1bWVudC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMicsXG4gICAgICAgICAgICBsYWJlbDogJ0Zvcm1hbCBMZWdhbCBEZWVkJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHNpZ25lZCB3cml0dGVuIGRvY3VtZW50IHRoYXQgY29udmV5cyBwcm9wZXJ0eSBvciBlc3RhYmxpc2hlcyBsZWdhbCBvYmxpZ2F0aW9ucy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIEVzdGF0ZSBMYXdcdTIwMTRzYXRlbGxpdGVzIGNhcnJ5IG9wdGljYWwgc2Vuc29ycywgbm90IGRlZWRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQmFuZCBvciBPcmNoZXN0cmEgUGllY2UnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0EgbXVzaWNhbCBkZXZpY2UgcGxheWVkIHRvIGNyZWF0ZSBtZWxvZHkgb3Igcmh5dGhtLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHRyYXAhIEFuIGluZnJhcmVkIHNwZWN0cm9ncmFwaCBtZWFzdXJlcyBsaWdodCwgbm90IG11c2ljLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnUm9ja2V0IEJvb3N0ZXIgRnVlbCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBjaGVtaWNhbCBwcm9wZWxsYW50IGJ1cm5lZCB0byBwdXNoIGEgc3BhY2VjcmFmdCBpbnRvIG9yYml0LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTm90IGZ1ZWxcdTIwMTR0aGUgc3BlY3Ryb2dyYXBoIGlzIHRoZSBtZWFzdXJlbWVudCB0b29sIGFib2FyZCB0aGUgc2F0ZWxsaXRlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjItYXJ0aWN1bGF0ZS1hcnRzJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAyLUcnLFxuICAgICAgICB3b3JkOiAnYXJ0aWN1bGF0ZScsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnYXJ0aWN1bGF0ZScsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdhcnRzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ1ZvY2FsICYgSW5zdHJ1bWVudGFsIFBlcmZvcm1hbmNlJyxcbiAgICAgICAgc291cmNlVGl0bGU6ICdCYXJvcXVlIFN0cmluZ3MgTWFzdGVyY2xhc3MgTm90ZXMnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdSYXRoZXIgdGhhbiBzbHVycmluZyB0aGUgcmFwaWQgc2l4dGVlbnRoIG5vdGVzIHRvZ2V0aGVyLCB0aGUgY2VsbGlzdCB1c2VkIGNyaXNwIGJvdyBzdHJva2VzIHRvIHt7YXJ0aWN1bGF0ZX19IGV2ZXJ5IFtbc3RhY2NhdG8gcGhyYXNlXV0gd2l0aCBbW2NyeXN0YWwgY2xhcml0eV1dLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICdzdGFjY2F0byBwaHJhc2UnOiAnU2hvcnQsIGRldGFjaGVkIG11c2ljYWwgbm90ZXMgcmVxdWlyaW5nIGNyaXNwIHNlcGFyYXRpb24uJyxcbiAgICAgICAgICAnY3J5c3RhbCBjbGFyaXR5JzogJ0Rpc3RpbmN0IHNoYXBpbmcgb2YgaW5kaXZpZHVhbCBub3RlcyBkdXJpbmcgcGVyZm9ybWFuY2UuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdcIkNyaXNwIGJvdyBzdHJva2VzXCIgYW5kIFwic3RhY2NhdG8gcGhyYXNlXCIgZGVzY3JpYmUgc2hhcGluZyBpbmRpdmlkdWFsIG11c2ljYWwgbm90ZXMgZGlzdGluY3RseS4nLFxuICAgICAgICBmb290bm90ZTogJ1BlcmZvcm1hbmNlIE5vdGU6IE11c2ljYWwgYXJ0aWN1bGF0aW9uIGdvdmVybnMgaG93IGNsZWFubHkgZWFjaCBub3RlIHN0YXJ0cywgc3VzdGFpbnMsIGFuZCBzZXBhcmF0ZXMuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdFVklERU5DRSBMSU5LOiBcIkFydGljdWxhdGVcIiBjb25uZWN0cyBQYWxlb250b2xvZ3kgKHNrZWxldGFsIGpvaW50cykgYW5kIE11c2ljIChkaXN0aW5jdCBub3RlIHNoYXBpbmcpIScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnU2hhcGUgRGlzdGluY3QgTXVzaWNhbCBOb3RlcycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gZXhlY3V0ZSBpbmRpdmlkdWFsIG5vdGVzIHdpdGggY2xlYXIgYXR0YWNrLCBzZXBhcmF0aW9uLCBhbmQgZXhwcmVzc2l2ZSBwaHJhc2luZy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NyaXNwIGV4ZWN1dGlvbiEgU2hhcGluZyBzdGFjY2F0byBjZWxsbyBzdHJva2VzIGlzIG11c2ljYWwgYXJ0aWN1bGF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRm9ybSBhIFNrZWxldGFsIEpvaW50JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBjb25uZWN0IHR3byBib25lcyBzbyBhIGxpbWIgY2FuIHBpdm90IGZyZWVseS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIEFuYXRvbXlcdTIwMTRoZXJlIHRoZSBjZWxsaXN0IGlzIHNoYXBpbmcgc3RhY2NhdG8gbm90ZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdHaXZlIGEgUGVyc3Vhc2l2ZSBTcGVlY2gnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIGV4cGxhaW4gYSBwZXJzb25hbCBvcGluaW9uIHNtb290aGx5IGluIGV2ZXJ5ZGF5IGNvbnZlcnNhdGlvbi4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdldmVyeWRheScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFdmVyeWRheSB0cmFwISBUaGUgY2VsbGlzdCBpcyBib3dpbmcgYSBjZWxsbywgbm90IGRlbGl2ZXJpbmcgYSBzcGVlY2guJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTQnLFxuICAgICAgICAgICAgbGFiZWw6ICdUdW5lIFN0cmluZyBUZW5zaW9uJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyB0aWdodGVuIHBlZ3MgYmVmb3JlIGEgY29uY2VydCBzbyBvcGVuIHN0cmluZ3MgbWF0Y2ggY29uY2VydCBBLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVHVuaW5nIGhhcHBlbnMgYmVmb3JlIHBsYXlpbmc7IGFydGljdWxhdGlvbiBoYXBwZW5zIGluIHRoZSBib3cgc3Ryb2tlcyBkdXJpbmcgdGhlIHBocmFzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2IyLWNvbXBvdW5kLXNjaWVuY2UnLFxuICAgICAgICBjYXNlQ29kZTogJ0NBU0UgMDItSCcsXG4gICAgICAgIHdvcmQ6ICdjb21wb3VuZCcsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnY29tcG91bmQnLFxuICAgICAgICBkaXNjaXBsaW5lOiAnc2NpZW5jZScsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdBbmFseXRpY2FsIENoZW1pc3RyeScsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnTGFiIFN5bnRoZXNpcyBQcm90b2NvbCAjMTknLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdXaGVuIHNvZGl1bSByZWFjdHMgd2l0aCBjaGxvcmluZSBnYXMsIHRoZSB0d28gW1tyZWFjdGl2ZSBlbGVtZW50c11dIGJvbmQgdG8gZm9ybSBhIHN0YWJsZSBbW2NyeXN0YWxsaW5lXV0ge3tjb21wb3VuZH19IGtub3duIGFzIHRhYmxlIHNhbHQuJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ3JlYWN0aXZlIGVsZW1lbnRzJzogJ0luZGl2aWR1YWwgY2hlbWljYWwgZWxlbWVudHMgY29tYmluaW5nIGF0IHRoZSBhdG9taWMgbGV2ZWwuJyxcbiAgICAgICAgICAnY3J5c3RhbGxpbmUnOiAnUGh5c2ljYWwgbW9sZWN1bGFyIHN0cnVjdHVyZSBvZiB0aGUgcmVzdWx0aW5nIHN1YnN0YW5jZS4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ1R3byBcInJlYWN0aXZlIGVsZW1lbnRzXCIgYm9uZGluZyBpbnRvIHRhYmxlIHNhbHQgZGVmaW5lcyBhIGNoZW1pY2FsIGNvbXBvdW5kLicsXG4gICAgICAgIGZvb3Rub3RlOiAnTGFiIE1hcmdpbjogVW5saWtlIGEgcGh5c2ljYWwgbWl4dHVyZSwgYSBjaGVtaWNhbCBjb21wb3VuZCBoYXMgZml4ZWQgYXRvbWljIHJhdGlvcyBhbmQgbmV3IHByb3BlcnRpZXMuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdFVklERU5DRSBMSU5LOiBcIkNvbXBvdW5kXCIgYnJpZGdlcyBGaW5hbmNlIChsYXllcmVkIGludGVyZXN0KSBhbmQgQ2hlbWlzdHJ5IChib25kZWQgZWxlbWVudHMpIScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnQm9uZGVkIENoZW1pY2FsIFN1YnN0YW5jZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBkaXN0aW5jdCBzdWJzdGFuY2UgZm9ybWVkIHdoZW4gdHdvIG9yIG1vcmUgY2hlbWljYWwgZWxlbWVudHMgYm9uZCBpbiBmaXhlZCBwcm9wb3J0aW9ucy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1B1cmUgY2hlbWlzdHJ5ISBTb2RpdW0gKyBjaGxvcmluZSBmb3JtaW5nIHRhYmxlIHNhbHQgaXMgdGhlIHRleHRib29rIGNoZW1pY2FsIGNvbXBvdW5kLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnR3JvdyBJbnRlcmVzdCBFeHBvbmVudGlhbGx5JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBlYXJuIGZpbmFuY2lhbCByZXR1cm5zIG9uIHByZXZpb3VzbHkgYWNjdW11bGF0ZWQgZGl2aWRlbmRzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Nyb3NzLWRvbWFpbicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcm9zcy1kb21haW4gdHJhcCEgVGhhdFx1MjAxOXMgRmluYW5jZVx1MjAxNGhlcmUgd2VcdTIwMTlyZSBib25kaW5nIHNvZGl1bSBhbmQgY2hsb3JpbmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdXb3JzZW4gYW4gRXJyb3InLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIG1ha2UgYW4gdW5mb3J0dW5hdGUgc2l0dWF0aW9uIG1vcmUgc2V2ZXJlLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHZlcmIgdHJhcCEgSGVyZSBcImNvbXBvdW5kXCIgaXMgYSBub3VuIGRlc2NyaWJpbmcgdGFibGUgc2FsdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ0d1YXJkZWQgQ291cnR5YXJkJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHdhbGxlZCByZXNpZGVudGlhbCBlbmNsb3N1cmUgaG91c2luZyBzZXZlcmFsIHN0cnVjdHVyZXMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXcm9uZyBkb21haW5cdTIwMTR0YWJsZSBzYWx0IGlzIGEgY3J5c3RhbGxpbmUgc3Vic3RhbmNlLCBub3QgYSBjb3VydHlhcmQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdicmllZmluZy0zJyxcbiAgICB0aXRsZTogJ0JyaWVmaW5nIElJSTogQ3Jvc3MtRG9tYWluIE1hc3RlcnknLFxuICAgIHN1YnRpdGxlOiAnRGVwb3NpdCwgQ29uZHVjdCwgVGVuZGVyICYgQ29uc3RpdHV0aW9uIGluIGFkdmFuY2VkIGNvbnRleHRzJyxcbiAgICB0YXJnZXRXb3JkczogWydkZXBvc2l0JywgJ2NvbmR1Y3QnLCAndGVuZGVyJywgJ2NvbnN0aXR1dGlvbiddLFxuICAgIGNhc2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjMtZGVwb3NpdC1zY2llbmNlJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAzLUEnLFxuICAgICAgICB3b3JkOiAnZGVwb3NpdCcsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnZGVwb3NpdCcsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdzY2llbmNlJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ0dlb2xvZ3knLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ0Jhc2luIENvcmUgU3VydmV5LCBTdHJhdGEgNCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ092ZXIgbWlsbGVubmlhLCB0aGUgW1tyZWNlZGluZyBnbGFjaWVyXV0gbGVmdCBiZWhpbmQgYW4gZXh0ZW5zaXZlIFtbYWxsdXZpYWwgZ3JhdmVsXV0ge3tkZXBvc2l0fX0gc3RyZXRjaGluZyB0d2VsdmUga2lsb21ldGVycyBhY3Jvc3MgdGhlIHZhbGxleS4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAncmVjZWRpbmcgZ2xhY2llcic6ICdOYXR1cmFsIGdlb2xvZ2ljYWwgdHJhbnNwb3J0IGZvcmNlIGRyb3BwaW5nIHNlZGltZW50LicsXG4gICAgICAgICAgJ2FsbHV2aWFsIGdyYXZlbCc6ICdSb2NrIGFuZCBzZWRpbWVudCBtYXRlcmlhbCBsYWlkIGRvd24gYnkgd2F0ZXIgb3IgaWNlLicsXG4gICAgICAgIH0sXG4gICAgICAgIGxhbXBIaW50OiAnQSBcInJlY2VkaW5nIGdsYWNpZXJcIiBsZWF2aW5nIFwiZ3JhdmVsXCIgaXMgbmF0dXJhbCBnZW9sb2dpY2FsIGFjY3VtdWxhdGlvbiwgbm90IGEgYmFuayB0cmFuc2FjdGlvbi4nLFxuICAgICAgICBmb290bm90ZTogJ0ZpZWxkIE5vdGU6IEdlb2xvZ2ljYWwgZGVwb3NpdHMgYXJlIG5hdHVyYWwgYWNjdW11bGF0aW9ucyBvZiBzZWRpbWVudCwgb3JlLCBvciBtaW5lcmFscyBsYWlkIGRvd24gb3ZlciB0aW1lLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnXCJEZXBvc2l0XCIgbGlua3MgR2VvbG9neSAobGFpZC1kb3duIHN0cmF0YSkgYW5kIEJhbmtpbmcgKHBsYWNlZCBmdW5kcykgdmlhIExhdGluIGRlcG9uZXJlIChcImxheSBkb3duXCIpLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnTmF0dXJhbCBTZWRpbWVudCBMYXllcicsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBuYXR1cmFsIGFjY3VtdWxhdGlvbiBvZiBtaW5lcmFsLCBvcmUsIG9yIHJvY2sgc2VkaW1lbnQgbGFpZCBkb3duIGJ5IGdlb2xvZ2ljYWwgZm9yY2VzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnUm9jayBzb2xpZCEgR2xhY2lhbCBncmF2ZWwgc3RyZXRjaGluZyBhY3Jvc3MgYSB2YWxsZXkgaXMgYSBnZW9sb2dpY2FsIGRlcG9zaXQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdCYW5rIEFjY291bnQgU3VtJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdNb25leSBwbGFjZWQgaW50byBhIGZpbmFuY2lhbCBpbnN0aXR1dGlvbiBmb3Igc2FmZWtlZXBpbmcgb3IgdG8gZWFybiBpbnRlcmVzdC4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdldmVyeWRheScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFdmVyeWRheSB0cmFwISBHbGFjaWVycyBsYXkgZG93biBncmF2ZWwgc2VkaW1lbnQsIG5vdCBjaGVja2luZy1hY2NvdW50IGZ1bmRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnU2VjdXJpdHkgRG93biBQYXltZW50JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHJlZnVuZGFibGUgYWR2YW5jZSBmZWUgcGFpZCB0byByZXNlcnZlIGEgcmVudGFsIGFwYXJ0bWVudCBvciBwdXJjaGFzZS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIEVjb25vbWljcy9SZWFsIEVzdGF0ZVx1MjAxNGxvb2sgYXQgXCJnbGFjaWVyXCIgYW5kIFwiYWxsdXZpYWwgZ3JhdmVsLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTQnLFxuICAgICAgICAgICAgbGFiZWw6ICdWb2xjYW5pYyBFcnVwdGlvbicsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIHN1ZGRlbiBleHBsb3NpdmUgcmVsZWFzZSBvZiBtYWdtYSBhbmQgYXNoIGZyb20gYSBtb3VudGFpbiB2ZW50LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTm90IHF1aXRlXHUyMDE0Z2xhY2llcnMgc2xvd2x5IGxheSBkb3duIGdyYXZlbCByYXRoZXIgdGhhbiBlcnVwdGluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2IzLWNvbmR1Y3Qtc2NpZW5jZScsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMy1CJyxcbiAgICAgICAgd29yZDogJ2NvbmR1Y3QnLFxuICAgICAgICBkaXNwbGF5V29yZDogJ2NvbmR1Y3QnLFxuICAgICAgICBkaXNjaXBsaW5lOiAnc2NpZW5jZScsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdQaHlzaWNzICYgTWF0ZXJpYWxzJyxcbiAgICAgICAgc291cmNlVGl0bGU6ICdDcnlvZ2VuaWMgTGFiIFJlcG9ydCAjODgnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdVbmxpa2UgY2VyYW1pYyBpbnN1bGF0b3JzLCBwdXJlIGNvcHBlciBjb2lscyByYXBpZGx5IHt7Y29uZHVjdH19IGJvdGggW1t0aGVybWFsIGVuZXJneV1dIGFuZCBbW2VsZWN0cmljYWwgY3VycmVudF1dIHdpdGggbWluaW1hbCByZXNpc3RhbmNlLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICd0aGVybWFsIGVuZXJneSc6ICdIZWF0IG1vdmluZyB0aHJvdWdoIGEgcGh5c2ljYWwgbWVkaXVtLicsXG4gICAgICAgICAgJ2VsZWN0cmljYWwgY3VycmVudCc6ICdGbG93IG9mIGNoYXJnZSB0cmFuc21pdHRlZCB0aHJvdWdoIG1ldGFsIHdpcmUuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdcIkNvcHBlciBjb2lsc1wiIGNvbnRyYXN0ZWQgd2l0aCBcImluc3VsYXRvcnNcIiB0ZWxscyB5b3UgdGhpcyBpcyBwaHlzaWNhbCB0cmFuc21pc3Npb24gb2YgaGVhdC9lbGVjdHJpY2l0eS4nLFxuICAgICAgICBmb290bm90ZTogJ1BoeXNpY3MgTWFyZ2luOiBDb25kdWN0b3JzIHBlcm1pdCBmcmVlIGVsZWN0cm9uIGZsb3csIHRyYW5zbWl0dGluZyBoZWF0IG9yIGVsZWN0cmljIGNoYXJnZSBlZmZpY2llbnRseS4nLFxuICAgICAgICBsaW5rSW5zaWdodDogJ1wiQ29uZHVjdFwiIG1lYW5zIGd1aWRpbmcgYSBmbG93XHUyMDE0d2hldGhlciBlbGVjdHJpY2FsIGNoYXJnZSBpbiBQaHlzaWNzIG9yIG11c2ljaWFucyBpbiBhbiBvcmNoZXN0cmEhJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdUcmFuc21pdCBIZWF0IG9yIENoYXJnZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gc2VydmUgYXMgYSBwaHlzaWNhbCBtZWRpdW0gdGhhdCB0cmFuc21pdHMgZWxlY3RyaWNpdHksIGhlYXQsIG9yIHNvdW5kIGVuZXJneS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0VsZWN0cmlmeWluZyEgQ29wcGVyIHRyYW5zbWl0dGluZyB0aGVybWFsIGFuZCBlbGVjdHJpY2FsIGVuZXJneSBpcyBwaHlzaWNhbCBjb25kdWN0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnUGVyc29uYWwgQmVoYXZpb3InLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RoZSBtYW5uZXIgaW4gd2hpY2ggYSBwZXJzb24gYmVoYXZlcywgZXNwZWNpYWxseSBpbiBhIGZvcm1hbCBvciBldGhpY2FsIHNldHRpbmcuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgbm91biB0cmFwISBDb3BwZXIgY29pbHMgZG9uXHUyMDE5dCBoYXZlIG1hbm5lcnNcdTIwMTRoZXJlIFwiY29uZHVjdFwiIGlzIGEgcGh5c2ljcyB2ZXJiLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRGlyZWN0IGFuIE9yY2hlc3RyYScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gbGVhZCBtdXNpY2lhbnMgaW4gdGVtcG8gYW5kIGR5bmFtaWNzIHVzaW5nIGV4cHJlc3NpdmUgYmF0b24gZ2VzdHVyZXMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiB0cmFwISBUaGF0XHUyMDE5cyB0aGUgQXJ0cy9NdXNpYyBzZW5zZSwgbm90IENyeW9nZW5pYyBQaHlzaWNzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnQmxvY2sgRW5lcmd5IEZsb3cnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIHByZXZlbnQgaGVhdCBvciBlbGVjdHJpY2l0eSBmcm9tIHBhc3NpbmcgYWNyb3NzIGEgYmFycmllci4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoYXRcdTIwMTlzIHdoYXQgdGhlIFwiY2VyYW1pYyBpbnN1bGF0b3JzXCIgZG9cdTIwMTRjb3BwZXIgZG9lcyB0aGUgZXhhY3Qgb3Bwb3NpdGUhJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiMy10ZW5kZXItZWNvbm9taWNzJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAzLUMnLFxuICAgICAgICB3b3JkOiAndGVuZGVyJyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICd0ZW5kZXInLFxuICAgICAgICBkaXNjaXBsaW5lOiAnZWNvbm9taWNzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ1B1YmxpYyBQcm9jdXJlbWVudCcsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnVHJhbnNpdCBBdXRob3JpdHkgQmlkIFJlZ2lzdGVyJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnVGhyZWUgcmVnaW9uYWwgZW5naW5lZXJpbmcgZmlybXMgc3VibWl0dGVkIGEgW1tzZWFsZWQgY29tcGV0aXRpdmVdXSB7e3RlbmRlcn19IHRvIGNvbnN0cnVjdCB0aGUgW1tzb2xhciBmZXJyeSB0ZXJtaW5hbF1dIHdpdGhpbiBidWRnZXQuJyxcbiAgICAgICAgY2x1ZU5vdGVzOiB7XG4gICAgICAgICAgJ3NlYWxlZCBjb21wZXRpdGl2ZSc6ICdGb3JtYWwgY29uZmlkZW50aWFsIGJpZGRpbmcgcHJvY2VzcyBhbW9uZyBjb250cmFjdG9ycy4nLFxuICAgICAgICAgICdzb2xhciBmZXJyeSB0ZXJtaW5hbCc6ICdBIG1ham9yIHB1YmxpYyBjb25zdHJ1Y3Rpb24gY29udHJhY3QgdXAgZm9yIGJpZC4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ1wiU3VibWl0dGVkIGEgc2VhbGVkIGNvbXBldGl0aXZlXCIgYmlkIGZvciBhIGNvbnN0cnVjdGlvbiBwcm9qZWN0IGhhcyBub3RoaW5nIHRvIGRvIHdpdGggYmVpbmcgZ2VudGxlIScsXG4gICAgICAgIGZvb3Rub3RlOiAnUHJvY3VyZW1lbnQgTm90ZTogSW4gZWNvbm9taWNzIGFuZCBjb21tZXJjZSwgYSBcInRlbmRlclwiIGlzIGEgZm9ybWFsIHdyaXR0ZW4gYmlkIG9yIG9mZmVyIHRvIHN1cHBseSB3b3JrLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnSW4gRWNvbm9taWNzIGFuZCBMYXcsIFwidGVuZGVyXCIgbWVhbnMgZm9ybWFsbHkgb2ZmZXJpbmcgcGF5bWVudCwgYmlkcywgb3IgbGVnYWwgbm90aWNlLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRm9ybWFsIFdyaXR0ZW4gQmlkJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIGZvcm1hbCB3cml0dGVuIG9mZmVyIG9yIHByaWNlIHF1b3RhdGlvbiBzdWJtaXR0ZWQgdG8gd2luIGEgY29udHJhY3Qgb3Igc3VwcGx5IGdvb2RzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTmFpbGVkIGl0ISBBIHNlYWxlZCBjb21wZXRpdGl2ZSB0ZW5kZXIgaXMgYSBmb3JtYWwgcHJvY3VyZW1lbnQgYmlkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnR2VudGxlIGFuZCBLaW5kJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdTaG93aW5nIHdhcm10aCwgYWZmZWN0aW9uLCBvciBzb2Z0IHBoeXNpY2FsIGRlbGljYWN5LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IGFkamVjdGl2ZSB0cmFwISBFbmdpbmVlcmluZyBmaXJtcyBzdWJtaXQgZm9ybWFsIGJpZHMsIG5vdCBnZW50bGUgZmVlbGluZ3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdGb3JtYWxseSBQcmVzZW50IFJlc2lnbmF0aW9uJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBvZmZpY2lhbGx5IG9mZmVyIGEgbGVnYWwgbm90aWNlIG9yIGZvcm1hbCBzdXJyZW5kZXIgb2YgYW4gb2ZmaWNlLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Nyb3NzLWRvbWFpbicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcm9zcy1kb21haW4gdmVyYiB0cmFwISBIZXJlIFwidGVuZGVyXCIgaXMgYSBub3VuIHJlZmVycmluZyB0byBhIHNlYWxlZCBjb25zdHJ1Y3Rpb24gYmlkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnU3VwcGx5IFNoaXAgVmVzc2VsJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHNtYWxsIGJvYXQgdGhhdCBmZXJyaWVzIHBhc3NlbmdlcnMgb3Igc3VwcGxpZXMgdG8gYSBsYXJnZXIgYW5jaG9yZWQgc2hpcC4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NsZXZlciBuYXV0aWNhbCBzZW5zZSwgYnV0IFwic3VibWl0dGVkIGEgc2VhbGVkIGNvbXBldGl0aXZlXCIgY29uZmlybXMgYSB3cml0dGVuIGJpZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2IzLWNvbnN0aXR1dGlvbi1zY2llbmNlJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAzLUQnLFxuICAgICAgICB3b3JkOiAnY29uc3RpdHV0aW9uJyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICdjb25zdGl0dXRpb24nLFxuICAgICAgICBkaXNjaXBsaW5lOiAnc2NpZW5jZScsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdCb3RhbnkgJiBQaHlzaW9sb2d5JyxcbiAgICAgICAgc291cmNlVGl0bGU6ICdBbHBpbmUgRWNvbG9neSBGaWVsZCBOb3RlcywgVm9sLiA3JyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQmVjYXVzZSBvZiBpdHMgW1t3YXh5IG5lZWRsZSBjb2F0aW5nXV0gYW5kIGRlbnNlIHJvb3QgcmVzaW4sIHRoZSBicmlzdGxlY29uZSBwaW5lIHBvc3Nlc3NlcyBhIHJlbWFya2FibHkgcmVzaWxpZW50IHt7Y29uc3RpdHV0aW9ufX0gYWdhaW5zdCBbW3N1Ynplcm8gd2luZHNdXS4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAnd2F4eSBuZWVkbGUgY29hdGluZyc6ICdQaHlzaWNhbCBiaW9sb2dpY2FsIHRyYWl0cyBvZiB0aGUgb3JnYW5pc20uJyxcbiAgICAgICAgICAnc3ViemVybyB3aW5kcyc6ICdIYXJzaCBlbnZpcm9ubWVudGFsIHN0cmVzcyB0ZXN0aW5nIHBoeXNpY2FsIGhhcmRpbmVzcy4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ0EgcGluZSB0cmVlIGRvZXNuXHUyMDE5dCBoYXZlIGEgd3JpdHRlbiBnb3Zlcm5tZW50IGNoYXJ0ZXJcdTIwMTR0aGlzIGlzIGl0cyBwaHlzaWNhbCBiaW9sb2dpY2FsIG1ha2V1cCEnLFxuICAgICAgICBmb290bm90ZTogJ0JvdGFueSBNYXJnaW46IEluIGxpZmUgc2NpZW5jZXMsIFwiY29uc3RpdHV0aW9uXCIgZGVzY3JpYmVzIGFuIG9yZ2FuaXNtXHUyMDE5cyBwaHlzaWNhbCBtYWtldXAgYW5kIGlubmF0ZSBoYXJkaW5lc3MuJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdCb3RoIExhdyAobmF0aW9uYWwgY2hhcnRlcikgYW5kIEJpb2xvZ3kgKHBoeXNpY2FsIG1ha2V1cCkgdXNlIFwiY29uc3RpdHV0aW9uXCIgZm9yIGZ1bmRhbWVudGFsIHN0cnVjdHVyZS4nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ1BoeXNpY2FsIEJpb2xvZ2ljYWwgTWFrZXVwJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgcGh5c2ljYWwgc3RydWN0dXJlLCBjb21wb3NpdGlvbiwgYW5kIG5hdHVyYWwgaGVhbHRoIG9yIGhhcmRpbmVzcyBvZiBhbiBvcmdhbmlzbS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFjdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1Nwb3Qgb24hIEEgcGluZVx1MjAxOXMgcmVzaWxpZW50IGNvbnN0aXR1dGlvbiBpcyBpdHMgcGh5c2ljYWwgYmlvbG9naWNhbCBoYXJkaW5lc3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdGb3VuZGluZyBOYXRpb25hbCBDaGFydGVyJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgc3VwcmVtZSB3cml0dGVuIGJvZHkgb2YgZnVuZGFtZW50YWwgbGF3cyBnb3Zlcm5pbmcgYSBuYXRpb24gb3Igc3RhdGUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkvY2l2aWNzIHRyYXAhIEJyaXN0bGVjb25lIHBpbmVzIGRvblx1MjAxOXQgcmF0aWZ5IHdyaXR0ZW4gcG9saXRpY2FsIGNoYXJ0ZXJzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnSnVkaWNpYWwgQW1lbmRtZW50JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIGZvcm1hbCBsZWdpc2xhdGl2ZSByZXZpc2lvbiBhZGRlZCB0byBhIHN0YXR1dG9yeSBjb2RlLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Nyb3NzLWRvbWFpbicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDcm9zcy1kb21haW4gdHJhcCEgVGhhdFx1MjAxOXMgQ29uc3RpdHV0aW9uYWwgTGF3XHUyMDE0aGVyZSB3ZSBhcmUgc3R1ZHlpbmcgYWxwaW5lIGJvdGFueS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ1NlYXNvbmFsIE1pZ3JhdGlvbicsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGFubnVhbCBtb3ZlbWVudCBvZiBhIHNwZWNpZXMgZnJvbSB3aW50ZXIgdG8gc3VtbWVyIGhhYml0YXRzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnUGluZSB0cmVlcyBzdGF5IHJvb3RlZFx1MjAxNHRoZSBleGNlcnB0IGRlc2NyaWJlcyB0aGVpciByZXNpbGllbnQgcGh5c2ljYWwgbWFrZXVwLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjMtZGVwb3NpdC1lY29ub21pY3MnLFxuICAgICAgICBjYXNlQ29kZTogJ0NBU0UgMDMtRScsXG4gICAgICAgIHdvcmQ6ICdkZXBvc2l0JyxcbiAgICAgICAgZGlzcGxheVdvcmQ6ICdkZXBvc2l0JyxcbiAgICAgICAgZGlzY2lwbGluZTogJ2Vjb25vbWljcycsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdDb21tZXJjaWFsIEJhbmtpbmcnLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ0NyZWRpdCBVbmlvbiBMZWRnZXIgUnVsZXMsIEFydC4gNicsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1RvIHNlY3VyZSB0aGUgW1tjb21tZXJjaWFsIGVxdWlwbWVudCBsZWFzZV1dLCB0aGUgc3R1ZGlvIHdpcmVkIGEgcmVmdW5kYWJsZSB0d2VudHktcGVyY2VudCB7e2RlcG9zaXR9fSBpbnRvIGFuIFtbaW5zdXJlZCBlc2Nyb3cgYWNjb3VudF1dLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICdjb21tZXJjaWFsIGVxdWlwbWVudCBsZWFzZSc6ICdBIGJ1c2luZXNzIHJlbnRhbCBhZ3JlZW1lbnQgcmVxdWlyaW5nIHVwZnJvbnQgc2VjdXJpdHkuJyxcbiAgICAgICAgICAnaW5zdXJlZCBlc2Nyb3cgYWNjb3VudCc6ICdBIHByb3RlY3RlZCBiYW5raW5nIGhvbGRpbmcgYWNjb3VudCBmb3IgZnVuZHMuJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdXaXJpbmcgdHdlbnR5IHBlcmNlbnQgaW50byBhbiBcImVzY3JvdyBhY2NvdW50XCIgaXMgY2xlYXJseSBhIGZpbmFuY2lhbCBzZWN1cml0eSBwYXltZW50LicsXG4gICAgICAgIGZvb3Rub3RlOiAnQmFua2luZyBOb3RlOiBBIHNlY3VyaXR5IGRlcG9zaXQgaXMgbW9uZXkgcGxhY2VkIGluIHRydXN0IGFzIHBhcnRpYWwgcGF5bWVudCBvciBjb2xsYXRlcmFsIGZvciBhIGxlYXNlLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnRVZJREVOQ0UgTElOSzogXCJEZXBvc2l0XCIgYnJpZGdlcyBHZW9sb2d5IChnbGFjaWFsIHN0cmF0YSkgYW5kIEJhbmtpbmcgKGVzY3JvdyBmdW5kcykhJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTEnLFxuICAgICAgICAgICAgbGFiZWw6ICdBZHZhbmNlIEZpbmFuY2lhbCBQYXltZW50JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBIHN1bSBvZiBtb25leSBwbGFjZWQgaW4gYW4gYWNjb3VudCBvciBwYWlkIHVwZnJvbnQgYXMgc2VjdXJpdHkgb3IgcGFydGlhbCBwYXltZW50LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVmVyaWZpZWQhIFdpcmluZyB0d2VudHkgcGVyY2VudCBpbnRvIGVzY3JvdyBpcyBhIHRleHRib29rIGZpbmFuY2lhbCBkZXBvc2l0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0yJyxcbiAgICAgICAgICAgIGxhYmVsOiAnR2xhY2lhbCBTZWRpbWVudCBMYXllcicsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBuYXR1cmFsIGJlZCBvZiBncmF2ZWwgb3IgbWluZXJhbCBvcmUgbGFpZCBkb3duIGJ5IGljZSBvciB3YXRlci4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIEdlb2xvZ3lcdTIwMTR5b3UgY2FuXHUyMDE5dCB3aXJlIGdyYXZlbCBpbnRvIGFuIGVzY3JvdyBhY2NvdW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0zJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRHJvcCBPZmYgTWFpbCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gY2FzdWFsbHkgcGxhY2UgYSBzdGFtcGVkIHBvc3RjYXJkIGludG8gYSByb2Fkc2lkZSBtYWlsYm94LicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IHZlcmIgdHJhcCEgSGVyZSBcImRlcG9zaXRcIiBpcyBhIG5vdW4gcmVwcmVzZW50aW5nIHR3ZW50eSBwZXJjZW50IG9mIGEgbGVhc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTQnLFxuICAgICAgICAgICAgbGFiZWw6ICdDb3Jwb3JhdGUgRGl2aWRlbmQnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ0Egc2hhcmUgb2YgYW5udWFsIGNvbXBhbnkgcHJvZml0cyBkaXN0cmlidXRlZCB0byBzdG9ja2hvbGRlcnMuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdOb3QgYSBwcm9maXQgcGF5b3V0XHUyMDE0dGhpcyBpcyBhbiB1cGZyb250IHJlZnVuZGFibGUgc3VtIHRvIHNlY3VyZSBhIGxlYXNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjMtY29uZHVjdC1hcnRzJyxcbiAgICAgICAgY2FzZUNvZGU6ICdDQVNFIDAzLUYnLFxuICAgICAgICB3b3JkOiAnY29uZHVjdCcsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnY29uZHVjdCcsXG4gICAgICAgIGRpc2NpcGxpbmU6ICdhcnRzJyxcbiAgICAgICAgc3ViRGlzY2lwbGluZTogJ09yY2hlc3RyYWwgRGlyZWN0aW9uJyxcbiAgICAgICAgc291cmNlVGl0bGU6ICdQaGlsaGFybW9uaWMgU2Vhc29uIFByb2dyYW0sIE5vdGUgMicsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1N0ZXBwaW5nIG9udG8gdGhlIHBvZGl1bSB3aXRob3V0IGEgcHJpbnRlZCBzY29yZSwgdGhlIGd1ZXN0IG1hZXN0cm8gcHJlcGFyZWQgdG8ge3tjb25kdWN0fX0gdGhlIFtbbmluZXR5LXBpZWNlIHN5bXBob255XV0gdGhyb3VnaCBpdHMgW1thbGxlZ3JvIGZpbmFsZV1dLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICduaW5ldHktcGllY2Ugc3ltcGhvbnknOiAnQW4gZW5zZW1ibGUgb2Ygb3JjaGVzdHJhbCBtdXNpY2lhbnMgYXdhaXRpbmcgZGlyZWN0aW9uLicsXG4gICAgICAgICAgJ2FsbGVncm8gZmluYWxlJzogJ0EgbGl2ZWx5IG11c2ljYWwgY2xvc2luZyBtb3ZlbWVudCBndWlkZWQgaW4gdGVtcG8uJyxcbiAgICAgICAgfSxcbiAgICAgICAgbGFtcEhpbnQ6ICdBIFwibWFlc3Ryb1wiIG9uIGEgXCJwb2RpdW1cIiBndWlkaW5nIGEgXCJzeW1waG9ueVwiIGlzIGRpcmVjdGluZyBhIGxpdmUgbXVzaWNhbCBwZXJmb3JtYW5jZS4nLFxuICAgICAgICBmb290bm90ZTogJ1Byb2dyYW0gTm90ZTogT3JjaGVzdHJhbCBjb25kdWN0aW5nIGNvb3JkaW5hdGVzIHRlbXBvLCBjdWVzLCBhbmQgcGhyYXNpbmcgYWNyb3NzIGFsbCBpbnN0cnVtZW50IHNlY3Rpb25zLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnRVZJREVOQ0UgTElOSzogXCJDb25kdWN0XCIgbGlua3MgQ3J5b2dlbmljIFBoeXNpY3MgKGd1aWRpbmcgY2hhcmdlKSB3aXRoIE9yY2hlc3RyYWwgQXJ0cyAoZ3VpZGluZyBtdXNpY2lhbnMpIScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnRGlyZWN0IGEgTXVzaWNhbCBFbnNlbWJsZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gbGVhZCBhbiBvcmNoZXN0cmEgb3IgY2hvaXIgaW4gdGVtcG8sIGN1ZXMsIGFuZCBleHByZXNzaXZlIGludGVycHJldGF0aW9uLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTWFlc3Ryby1sZXZlbCEgUG9kaXVtICsgc3ltcGhvbnkgKyBhbGxlZ3JvIGZpbmFsZSBjb25maXJtcyBvcmNoZXN0cmFsIGNvbmR1Y3RpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTInLFxuICAgICAgICAgICAgbGFiZWw6ICdUcmFuc21pdCBFbGVjdHJpYyBDdXJyZW50JyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUbyBhbGxvdyBoZWF0IG9yIGVsZWN0cmljYWwgY2hhcmdlIHRvIHRyYXZlbCB0aHJvdWdoIGEgbWV0YWwgd2lyZS4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIFBoeXNpY3NcdTIwMTRoZXJlIHRoZSBtYWVzdHJvIGlzIGRpcmVjdGluZyBtdXNpY2lhbnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdFdGhpY2FsIEJlaGF2aW9yJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdUaGUgc3RhbmRhcmQgb2YgcG9saXRlIG9yIGxhd2Z1bCBiZWhhdmlvciBleHBlY3RlZCBvZiBhIGNpdGl6ZW4uJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXZlcnlkYXknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRXZlcnlkYXkgbm91biB0cmFwISBcIlByZXBhcmVkIHRvIGNvbmR1Y3RcIiB1c2VzIHRoZSBhY3Rpb24gdmVyYiBvZiBsZWFkaW5nIGFuIG9yY2hlc3RyYS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ0NvbXBvc2UgU2hlZXQgTXVzaWMnLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIHdyaXRlIG9yaWdpbmFsIG1lbG9kaWVzIGFuZCBoYXJtb25pZXMgb250byBibGFuayBzdGFmZiBwYXBlci4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NvbXBvc2VycyB3cml0ZSB0aGUgc2NvcmU7IGNvbmR1Y3RvcnMgZGlyZWN0IHRoZSBsaXZlIGVuc2VtYmxlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjMtdGVuZGVyLWxhdycsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMy1HJyxcbiAgICAgICAgd29yZDogJ3RlbmRlcicsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAndGVuZGVyJyxcbiAgICAgICAgZGlzY2lwbGluZTogJ2xhdycsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdDb25zdGl0dXRpb25hbCAmIENpdmlsIFByb2NlZHVyZScsXG4gICAgICAgIHNvdXJjZVRpdGxlOiAnSnVkaWNpYWwgQmVuY2ggTWludXRlcywgU2Vzc2lvbiAxMScsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0JlZm9yZSB0aGUgYXBwZWxsYXRlIHBhbmVsIGNvdWxkIGNvbnZlbmUsIHRoZSBzZW5pb3IgbWFnaXN0cmF0ZSBjaG9zZSB0byB7e3RlbmRlcn19IGEgW1tmb3JtYWwgd3JpdHRlbiByZXNpZ25hdGlvbl1dIHRvIHRoZSBbW2NoaWVmIGp1c3RpY2VdXS4nLFxuICAgICAgICBjbHVlTm90ZXM6IHtcbiAgICAgICAgICAnZm9ybWFsIHdyaXR0ZW4gcmVzaWduYXRpb24nOiAnQW4gb2ZmaWNpYWwgbGVnYWwgbm90aWNlIGJlaW5nIGZvcm1hbGx5IHByZXNlbnRlZC4nLFxuICAgICAgICAgICdjaGllZiBqdXN0aWNlJzogJ1RoZSBwcmVzaWRpbmcgYXV0aG9yaXR5IHJlY2VpdmluZyB0aGUgb2ZmaWNpYWwgc3VibWlzc2lvbi4nLFxuICAgICAgICB9LFxuICAgICAgICBsYW1wSGludDogJ1wiQ2hvc2UgdG8gdGVuZGVyIGEgZm9ybWFsIHdyaXR0ZW4gcmVzaWduYXRpb25cIiB1c2VzIFwidGVuZGVyXCIgYXMgYSBmb3JtYWwgbGVnYWwgdmVyYiBtZWFuaW5nIHRvIHByZXNlbnQuJyxcbiAgICAgICAgZm9vdG5vdGU6ICdDb3VydCBDbGVyayBOb3RlOiBJbiBsZWdhbCBwcm9jZWR1cmUsIHRvIFwidGVuZGVyXCIgaXMgdG8gZm9ybWFsbHkgcHJlc2VudCBhbiBvZmZlciwgcGxlYSwgb3IgcmVzaWduYXRpb24uJyxcbiAgICAgICAgbGlua0luc2lnaHQ6ICdFVklERU5DRSBMSU5LOiBcIlRlbmRlclwiIGNvbm5lY3RzIFB1YmxpYyBQcm9jdXJlbWVudCAoc2VhbGVkIGJpZHMpIHdpdGggTGVnYWwgUHJvY2VkdXJlIChmb3JtYWwgcHJlc2VudGF0aW9uKSEnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMScsXG4gICAgICAgICAgICBsYWJlbDogJ0Zvcm1hbGx5IFByZXNlbnQgb3IgT2ZmZXInLFxuICAgICAgICAgICAgZGVmaW5pdGlvbjogJ1RvIG9mZmljaWFsbHkgcHJlc2VudCBhIGxlZ2FsIG5vdGljZSwgcmVzaWduYXRpb24sIG9yIHBheW1lbnQgZm9yIGZvcm1hbCBhY2NlcHRhbmNlLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnUHJlY2lzZSEgVGVuZGVyaW5nIGEgd3JpdHRlbiByZXNpZ25hdGlvbiBpcyBjbGFzc2ljIGxlZ2FsLXByb2NlZHVyYWwgdm9jYWJ1bGFyeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMicsXG4gICAgICAgICAgICBsYWJlbDogJ1NvZnQgYW5kIERlbGljYXRlJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdFYXNpbHkgYnJ1aXNlZCwgZ2VudGxlIGluIHRvdWNoLCBvciBzaG93aW5nIHdhcm0gYWZmZWN0aW9uLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0V2ZXJ5ZGF5IGFkamVjdGl2ZSB0cmFwISBIZXJlIFwidGVuZGVyXCIgaXMgYSB0cmFuc2l0aXZlIHZlcmIgKFwidG8gdGVuZGVyIGEgcmVzaWduYXRpb25cIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3B0LTMnLFxuICAgICAgICAgICAgbGFiZWw6ICdTZWFsZWQgQ29uc3RydWN0aW9uIEJpZCcsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQSBjb250cmFjdG9yXHUyMDE5cyBjb21wZXRpdGl2ZSBwcmljZSBwcm9wb3NhbCB0byBidWlsZCBwdWJsaWMgaW5mcmFzdHJ1Y3R1cmUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnY3Jvc3MtZG9tYWluJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nyb3NzLWRvbWFpbiBub3VuIHRyYXAhIFRoZSBtYWdpc3RyYXRlIGlzblx1MjAxOXQgYmlkZGluZyBvbiBhIGJyaWRnZVx1MjAxNHRoZXkgYXJlIHByZXNlbnRpbmcgYSByZXNpZ25hdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtNCcsXG4gICAgICAgICAgICBsYWJlbDogJ0RlbGF5IGEgSGVhcmluZycsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVG8gcG9zdHBvbmUgYSBzY2hlZHVsZWQgY291cnQgc2Vzc2lvbiB0byBhIGxhdGVyIGNhbGVuZGFyIGRhdGUuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZGlzdHJhY3RvcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGF0XHUyMDE5cyBcImFkam91cm5cIiBvciBcImNvbnRpbnVlXCJcdTIwMTR0ZW5kZXJpbmcgbWVhbnMgZm9ybWFsbHkgcHJlc2VudGluZyBhIGRvY3VtZW50LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYjMtY29uc3RpdHV0aW9uLWxhdycsXG4gICAgICAgIGNhc2VDb2RlOiAnQ0FTRSAwMy1IJyxcbiAgICAgICAgd29yZDogJ2NvbnN0aXR1dGlvbicsXG4gICAgICAgIGRpc3BsYXlXb3JkOiAnY29uc3RpdHV0aW9uJyxcbiAgICAgICAgZGlzY2lwbGluZTogJ2xhdycsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6ICdDb25zdGl0dXRpb25hbCBMYXcnLFxuICAgICAgICBzb3VyY2VUaXRsZTogJ1N1cHJlbWUgQ2hhcnRlciBDb21tZW50YXJ5LCBDaC4gMScsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1RoZSBjb3VydCBzdHJ1Y2sgZG93biB0aGUgbXVuaWNpcGFsIG9yZGluYW5jZSBiZWNhdXNlIGl0IHZpb2xhdGVkIFtbQXJ0aWNsZSBJSUldXSBvZiB0aGUgc3RhdGUge3tjb25zdGl0dXRpb259fSBndWFyYW50ZWVpbmcgW1tkdWUgcHJvY2Vzc11dLicsXG4gICAgICAgIGNsdWVOb3Rlczoge1xuICAgICAgICAgICdBcnRpY2xlIElJSSc6ICdBIG51bWJlcmVkIGZvdW5kYXRpb25hbCBjbGF1c2Ugd2l0aGluIGEgc3VwcmVtZSBsZWdhbCBjaGFydGVyLicsXG4gICAgICAgICAgJ2R1ZSBwcm9jZXNzJzogJ1Byb3RlY3RlZCBjaXZpYyByaWdodCBlc3RhYmxpc2hlZCBieSBnb3Zlcm5pbmcgbGF3LicsXG4gICAgICAgIH0sXG4gICAgICAgIGxhbXBIaW50OiAnXCJBcnRpY2xlIElJSVwiIGFuZCBcImd1YXJhbnRlZWluZyBkdWUgcHJvY2Vzc1wiIGlkZW50aWZ5IGEgc3VwcmVtZSB3cml0dGVuIGdvdmVybmluZyBjaGFydGVyLicsXG4gICAgICAgIGZvb3Rub3RlOiAnSnVyaXN0XHUyMDE5cyBOb3RlOiBDb25zdGl0dXRpb25hbCBwcm92aXNpb25zIG92ZXJyaWRlIGNvbmZsaWN0aW5nIGxvY2FsIG9yZGluYW5jZXMgYW5kIHN0YXR1dGVzLicsXG4gICAgICAgIGxpbmtJbnNpZ2h0OiAnRVZJREVOQ0UgTElOSzogXCJDb25zdGl0dXRpb25cIiB1bml0ZXMgQWxwaW5lIEJvdGFueSAoYmlvbG9naWNhbCBzdHJ1Y3R1cmUpIGFuZCBTdXByZW1lIExhdyAoZ292ZXJuaW5nIGNoYXJ0ZXIpIScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC0xJyxcbiAgICAgICAgICAgIGxhYmVsOiAnU3VwcmVtZSBHb3Zlcm5pbmcgQ2hhcnRlcicsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGZvdW5kYXRpb25hbCBib2R5IG9mIHN1cHJlbWUgbGF3cyBhbmQgcHJpbmNpcGxlcyBlc3RhYmxpc2hpbmcgaG93IGEgc3RhdGUgaXMgZ292ZXJuZWQuJyxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhY3QnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDYXNlIGNsb3NlZCEgQXJ0aWNsZSBJSUkgYW5kIGR1ZSBwcm9jZXNzIGNvbmZpcm0gdGhlIHN1cHJlbWUgbGVnYWwgY2hhcnRlci4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMicsXG4gICAgICAgICAgICBsYWJlbDogJ1BoeXNpY2FsIEJpb2xvZ2ljYWwgSGFyZGluZXNzJyxcbiAgICAgICAgICAgIGRlZmluaXRpb246ICdBbiBvcmdhbmlzbVx1MjAxOXMgaW5uYXRlIHBoeXNpY2FsIG1ha2V1cCBhbmQgcmVzaXN0YW5jZSB0byBoYXJzaCBjbGltYXRlcy4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdjcm9zcy1kb21haW4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3Jvc3MtZG9tYWluIHRyYXAhIFRoYXRcdTIwMTlzIEJvdGFueS9CaW9sb2d5XHUyMDE0aGVyZSB3ZSBhcmUgY2l0aW5nIEFydGljbGUgSUlJIGFuZCBkdWUgcHJvY2Vzcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdvcHQtMycsXG4gICAgICAgICAgICBsYWJlbDogJ0Nhc3VhbCBOZWlnaGJvcmhvb2QgUnVsZScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnQW4gaW5mb3JtYWwgYWdyZWVtZW50IGFtb25nIG5laWdoYm9ycyBhYm91dCBzaGFyZWQgZ2FyZGVuIGhvdXJzLicsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V2ZXJ5ZGF5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1VuZGVyc3RhdGVkIHRyYXAhIEEgc3RhdGUgY29uc3RpdHV0aW9uIGlzIHN1cHJlbWUgbGF3IGNhcGFibGUgb2Ygc3RyaWtpbmcgZG93biBvcmRpbmFuY2VzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wdC00JyxcbiAgICAgICAgICAgIGxhYmVsOiAnQ2hlbWljYWwgRm9ybXVsYScsXG4gICAgICAgICAgICBkZWZpbml0aW9uOiAnVGhlIHN5bWJvbGljIGxpc3Qgb2YgYXRvbXMgcHJlc2VudCBpbiBhIGxhYm9yYXRvcnkgcmVhZ2VudC4nLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBmZWVkYmFjazogJ1dyb25nIGRvbWFpblx1MjAxNEFydGljbGUgSUlJIGFuZCBkdWUgcHJvY2VzcyBiZWxvbmcgc3RyaWN0bHkgdG8gTGF3LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdwaW5fc25hcCdcbiAgfCAndGhyZWFkX2Nvbm5lY3QnXG4gIHwgJ2V2aWRlbmNlX2xpbmsnXG4gIHwgJ2xhbXBfY2xpY2snXG4gIHwgJ2xlbnNfZm9jdXMnXG4gIHwgJ2NsdWVfaG92ZXInXG4gIHwgJ3dyb25nX2J1enonXG4gIHwgJ2JyaWVmaW5nX2NvbXBsZXRlJztcblxuZXhwb3J0IGNsYXNzIFN0dWRpb0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdsZXhpY29uX2Rlc2tfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0dWRpb19iZ20ubXAzJyxcbiAgICAgICAgcGluX3NuYXA6ICdhc3NldHMvYXVkaW8vcGluX3NuYXAud2F2JyxcbiAgICAgICAgdGhyZWFkX2Nvbm5lY3Q6ICdhc3NldHMvYXVkaW8vdGhyZWFkX2Nvbm5lY3Qud2F2JyxcbiAgICAgICAgZXZpZGVuY2VfbGluazogJ2Fzc2V0cy9hdWRpby9ldmlkZW5jZV9saW5rLndhdicsXG4gICAgICAgIGxhbXBfY2xpY2s6ICdhc3NldHMvYXVkaW8vbGFtcF9jbGljay53YXYnLFxuICAgICAgICBsZW5zX2ZvY3VzOiAnYXNzZXRzL2F1ZGlvL2xlbnNfZm9jdXMud2F2JyxcbiAgICAgICAgY2x1ZV9ob3ZlcjogJ2Fzc2V0cy9hdWRpby9jbHVlX2hvdmVyLndhdicsXG4gICAgICAgIHdyb25nX2J1eno6ICdhc3NldHMvYXVkaW8vd3JvbmdfYnV6ei53YXYnLFxuICAgICAgICBicmllZmluZ19jb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9icmllZmluZ19jb21wbGV0ZS53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3Mvb2ZmbGluZSBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBOZW9uVGhyZWFkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tSZW5kZXJlciB7XG4gIHByaXZhdGUgYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGZ4Q2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0N0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGZ4Q3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG5cbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgcHJpdmF0ZSBkZXNrSW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGxhbXBJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgbGVuc0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBwaW5JbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgZGVza0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhbXBMb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsZW5zTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgcGluTG9hZGVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB0aHJlYWRzOiBOZW9uVGhyZWFkW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0OiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHVibGljIGxhbXBPbiA9IHRydWU7XG4gIHB1YmxpYyBsZW5zT24gPSBmYWxzZTtcbiAgcHVibGljIGlzVGl0bGVTY3JlZW4gPSB0cnVlO1xuICBwdWJsaWMgbGFtcFRhcmdldCA9IHsgeDogNDgwLCB5OiAzNjAgfTtcbiAgcHVibGljIGxhbXBDdXJyZW50ID0geyB4OiA0ODAsIHk6IDM2MCB9O1xuICBwdWJsaWMgbGVuc1BvcyA9IHsgeDogNDgwLCB5OiA0NjAgfTtcbiAgcHVibGljIGxlbnNUYXJnZXQgPSB7IHg6IDQ4MCwgeTogNDYwIH07XG5cbiAgY29uc3RydWN0b3IoYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBmeENhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmJnQ2FudmFzID0gYmdDYW52YXM7XG4gICAgdGhpcy5meENhbnZhcyA9IGZ4Q2FudmFzO1xuICAgIGNvbnN0IGJnQ3R4ID0gYmdDYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBjb25zdCBmeEN0eCA9IGZ4Q2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFiZ0N0eCB8fCAhZnhDdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY2FudmFzIGNvbnRleHRzJyk7XG4gICAgfVxuICAgIHRoaXMuYmdDdHggPSBiZ0N0eDtcbiAgICB0aGlzLmZ4Q3R4ID0gZnhDdHg7XG5cbiAgICB0aGlzLmRlc2tJbWcgPSB0aGlzLmxvYWRJbWFnZSgnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfc3VyZmFjZS5wbmcnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRlc2tMb2FkZWQgPSB0cnVlO1xuICAgICAgdGhpcy5kcmF3QmFja2dyb3VuZCgpO1xuICAgIH0pO1xuICAgIHRoaXMubGFtcEltZyA9IHRoaXMubG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9kZXNrX2xhbXAucG5nJywgKCkgPT4ge1xuICAgICAgdGhpcy5sYW1wTG9hZGVkID0gdHJ1ZTtcbiAgICB9KTtcbiAgICB0aGlzLmxlbnNJbWcgPSB0aGlzLmxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvbWFnbmlmeWluZ19nbGFzcy5wbmcnLCAoKSA9PiB7XG4gICAgICB0aGlzLmxlbnNMb2FkZWQgPSB0cnVlO1xuICAgIH0pO1xuICAgIHRoaXMucGluSW1nID0gdGhpcy5sb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL3B1c2hwaW5fYnJhc3MucG5nJywgKCkgPT4ge1xuICAgICAgdGhpcy5waW5Mb2FkZWQgPSB0cnVlO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbml0RHVzdCgpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRJbWFnZShzcmM6IHN0cmluZywgb25Mb2FkOiAoKSA9PiB2b2lkKTogSFRNTEltYWdlRWxlbWVudCB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLm9ubG9hZCA9IG9uTG9hZDtcbiAgICBpbWcuc3JjID0gc3JjO1xuICAgIHJldHVybiBpbWc7XG4gIH1cblxuICBwcml2YXRlIGluaXREdXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZHVzdCA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgdGhpcy5kdXN0LnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMTIsXG4gICAgICAgIHZ5OiAtMC4wMDQgLSBNYXRoLnJhbmRvbSgpICogMC4wMDgsXG4gICAgICAgIHI6IDEuMSArIE1hdGgucmFuZG9tKCkgKiAxLjgsXG4gICAgICAgIGFscGhhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIFt0aGlzLmJnQ2FudmFzLCB0aGlzLmZ4Q2FudmFzXSkge1xuICAgICAgYy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICAgIGMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICAgIGMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICAgIGMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuICAgIH1cblxuICAgIHRoaXMuYmdDdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gICAgdGhpcy5meEN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIHRoaXMubGFtcFRhcmdldCA9IHsgeDogdGhpcy53aWR0aCAqIDAuMzgsIHk6IHRoaXMuaGVpZ2h0ICogMC41MiB9O1xuICAgIHRoaXMuZHJhd0JhY2tncm91bmQoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhclRocmVhZHMoKTogdm9pZCB7XG4gICAgdGhpcy50aHJlYWRzID0gW107XG4gIH1cblxuICBwdWJsaWMgYWRkVGhyZWFkKHRocmVhZDogT21pdDxOZW9uVGhyZWFkLCAncHJvZ3Jlc3MnIHwgJ3B1bHNlUGhhc2UnPik6IHZvaWQge1xuICAgIHRoaXMudGhyZWFkcy5wdXNoKHtcbiAgICAgIC4uLnRocmVhZCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgcHVsc2VQaGFzZTogMCxcbiAgICB9KTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKHRocmVhZC5mcm9tWCwgdGhyZWFkLmZyb21ZLCB0aHJlYWQuY29sb3IsIHRocmVhZC5pc0V2aWRlbmNlTGluayA/IDE4IDogMTApO1xuICAgIHRoaXMuc3Bhd25TcGFya3ModGhyZWFkLnRvWCwgdGhyZWFkLnRvWSwgdGhyZWFkLmNvbG9yLCB0aHJlYWQuaXNFdmlkZW5jZUxpbmsgPyAyNCA6IDE0KTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3blNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IHN0cmluZywgY291bnQgPSAxNCk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40NTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTUgKyBNYXRoLnJhbmRvbSgpICogMTU1O1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuNixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oZHQsIDAuMDUpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBjbGFtcGVkO1xuXG4gICAgLy8gU21vb3RoIGxhbXAgdGFyZ2V0IHRyYWNraW5nXG4gICAgY29uc3QgbGVycCA9IDEgLSBNYXRoLmV4cCgtY2xhbXBlZCAqIDcpO1xuICAgIHRoaXMubGFtcEN1cnJlbnQueCArPSAodGhpcy5sYW1wVGFyZ2V0LnggLSB0aGlzLmxhbXBDdXJyZW50LngpICogbGVycDtcbiAgICB0aGlzLmxhbXBDdXJyZW50LnkgKz0gKHRoaXMubGFtcFRhcmdldC55IC0gdGhpcy5sYW1wQ3VycmVudC55KSAqIGxlcnA7XG5cbiAgICBjb25zdCBsZW5zTGVycCA9IDEgLSBNYXRoLmV4cCgtY2xhbXBlZCAqIDE2KTtcbiAgICB0aGlzLmxlbnNQb3MueCArPSAodGhpcy5sZW5zVGFyZ2V0LnggLSB0aGlzLmxlbnNQb3MueCkgKiBsZW5zTGVycDtcbiAgICB0aGlzLmxlbnNQb3MueSArPSAodGhpcy5sZW5zVGFyZ2V0LnkgLSB0aGlzLmxlbnNQb3MueSkgKiBsZW5zTGVycDtcblxuICAgIGZvciAoY29uc3QgdGggb2YgdGhpcy50aHJlYWRzKSB7XG4gICAgICBpZiAodGgucHJvZ3Jlc3MgPCAxKSB7XG4gICAgICAgIHRoLnByb2dyZXNzID0gTWF0aC5taW4oMSwgdGgucHJvZ3Jlc3MgKyBjbGFtcGVkICogMy40KTtcbiAgICAgIH1cbiAgICAgIHRoLnB1bHNlUGhhc2UgPSAodGgucHVsc2VQaGFzZSArIGNsYW1wZWQgKiAodGguaXNFdmlkZW5jZUxpbmsgPyAxLjE1IDogMC43KSkgJSAxO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcy5saWZlICs9IGNsYW1wZWQ7XG4gICAgICBpZiAocy5saWZlID49IHMubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcy54ICs9IHMudnggKiBjbGFtcGVkO1xuICAgICAgcy55ICs9IHMudnkgKiBjbGFtcGVkO1xuICAgICAgcy52eCAqPSAwLjk0O1xuICAgICAgcy52eSAqPSAwLjk0O1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZDtcbiAgICAgIG0ueSArPSBtLnZ5ICogY2xhbXBlZDtcbiAgICAgIGlmIChtLnkgPCAtMC4wNSkge1xuICAgICAgICBtLnkgPSAxLjA1O1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0wLjA1KSBtLnggPSAxLjA1O1xuICAgICAgaWYgKG0ueCA+IDEuMDUpIG0ueCA9IC0wLjA1O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkcmF3QmFja2dyb3VuZCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmJnQ3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy5kZXNrTG9hZGVkICYmIHRoaXMuZGVza0ltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpbWdSYXRpbyA9IHRoaXMuZGVza0ltZy5uYXR1cmFsV2lkdGggLyB0aGlzLmRlc2tJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHcgLyBoO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgb3ggPSAwO1xuICAgICAgbGV0IG95ID0gMDtcbiAgICAgIGlmICh2aWV3UmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3VyA9IHc7XG4gICAgICAgIGRyYXdIID0gdyAvIGltZ1JhdGlvO1xuICAgICAgICBveSA9IChoIC0gZHJhd0gpICogMC41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd0ggPSBoO1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdSYXRpbztcbiAgICAgICAgb3ggPSAodyAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5kZXNrSW1nLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNDUsIDQwLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzUpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxZjJkM2QnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMGUxNTFmJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYXJjaGl2YWwgdmlnbmV0dGUgc28gZm9yZWdyb3VuZCBkb3NzaWVycyBwb3BcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNSwgTWF0aC5taW4odywgaCkgKiAwLjI1LCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzIpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNiwgMTAsIDE2LCAwLjA0KScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgNywgMTIsIDAuNTIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyRngoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5meEN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIE9uIFRpdGxlIFNjcmVlbiwgcmVuZGVyIGdlbnRsZSBhbWJpZW50IG5lb24gbGV4aWNvbiB0aHJlYWRzIGluIHRoZSBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMuaXNUaXRsZVNjcmVlbikge1xuICAgICAgdGhpcy5kcmF3QW1iaWVudFRpdGxlVGhyZWFkcyhjdHgsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIFJlbmRlciBhY3RpdmUgc29sdmVkIE5lb24gVGhyZWFkc1xuICAgIGZvciAoY29uc3QgdGggb2YgdGhpcy50aHJlYWRzKSB7XG4gICAgICB0aGlzLmRyYXdOZW9uVGhyZWFkKGN0eCwgdGgpO1xuICAgIH1cblxuICAgIC8vIFJlbmRlciBEZXNrIExhbXAgd2FybSBzcG90bGlnaHQgKyBkdXN0IG1vdGVzICsgYnJhc3MgbGFtcCBwcm9wXG4gICAgdGhpcy5kcmF3RGVza0xhbXAoY3R4LCB3LCBoKTtcblxuICAgIC8vIFJlbmRlciBjZWxlYnJhdG9yeSBzcGFya3NcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IHQgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHQ7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHMuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLngsIHMueSwgcy5zaXplICogdCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gUmVuZGVyIGludGVyYWN0aXZlIE1hZ25pZnlpbmcgR2xhc3Mgd2hlbiBhY3RpdmVcbiAgICBpZiAodGhpcy5sZW5zT24gJiYgIXRoaXMuaXNUaXRsZVNjcmVlbikge1xuICAgICAgdGhpcy5kcmF3TWFnbmlmeWluZ0dsYXNzKGN0eCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QW1iaWVudFRpdGxlVGhyZWFkcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBoICogMC41O1xuICAgIGNvbnN0IGFuY2hvcnMgPSBbXG4gICAgICB7IHg6IHcgKiAwLjE4LCB5OiBoICogMC4xNiwgY29sb3I6ICcjNjBhNWZhJywgZ2xvdzogJ3JnYmEoOTYsMTY1LDI1MCwwLjUpJyB9LFxuICAgICAgeyB4OiB3ICogMC44MiwgeTogaCAqIDAuMTgsIGNvbG9yOiAnIzM0ZDM5OScsIGdsb3c6ICdyZ2JhKDUyLDIxMSwxNTMsMC41KScgfSxcbiAgICAgIHsgeDogdyAqIDAuMTYsIHk6IGggKiAwLjg0LCBjb2xvcjogJyNmNDcyYjYnLCBnbG93OiAncmdiYSgyNDQsMTE0LDE4MiwwLjUpJyB9LFxuICAgICAgeyB4OiB3ICogMC44NCwgeTogaCAqIDAuODIsIGNvbG9yOiAnI2ZiYmYyNCcsIGdsb3c6ICdyZ2JhKDI1MSwxOTEsMzYsMC41KScgfSxcbiAgICBdO1xuXG4gICAgYW5jaG9ycy5mb3JFYWNoKChhLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHBoYXNlID0gKHRoaXMuZWxhcHNlZCAqIDAuMzUgKyBpZHggKiAwLjI1KSAlIDE7XG4gICAgICBjb25zdCBkZW1vOiBOZW9uVGhyZWFkID0ge1xuICAgICAgICBpZDogYGRlbW8tJHtpZHh9YCxcbiAgICAgICAgZnJvbVg6IGN4LFxuICAgICAgICBmcm9tWTogY3ksXG4gICAgICAgIHRvWDogYS54LFxuICAgICAgICB0b1k6IGEueSxcbiAgICAgICAgY29sb3I6IGEuY29sb3IsXG4gICAgICAgIGdsb3c6IGEuZ2xvdyxcbiAgICAgICAgcHJvZ3Jlc3M6IDEsXG4gICAgICAgIHB1bHNlUGhhc2U6IHBoYXNlLFxuICAgICAgICBpc0V2aWRlbmNlTGluazogZmFsc2UsXG4gICAgICB9O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNTI7XG4gICAgICB0aGlzLmRyYXdOZW9uVGhyZWFkKGN0eCwgZGVtbyk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TmVvblRocmVhZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGg6IE5lb25UaHJlYWQpOiB2b2lkIHtcbiAgICBjb25zdCBwID0gdGhpcy5lYXNlT3V0QmFjayh0aC5wcm9ncmVzcyk7XG4gICAgY29uc3QgY3VyWCA9IHRoLmZyb21YICsgKHRoLnRvWCAtIHRoLmZyb21YKSAqIE1hdGgubWluKDEsIHApO1xuICAgIGNvbnN0IGN1clkgPSB0aC5mcm9tWSArICh0aC50b1kgLSB0aC5mcm9tWSkgKiBNYXRoLm1pbigxLCBwKTtcblxuICAgIGNvbnN0IG1pZFggPSAodGguZnJvbVggKyBjdXJYKSAqIDAuNTtcbiAgICBjb25zdCBzYWcgPSB0aC5pc0V2aWRlbmNlTGluayA/IC0zNiA6IDI2O1xuICAgIGNvbnN0IG1pZFkgPSAodGguZnJvbVkgKyBjdXJZKSAqIDAuNSArIHNhZztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuXG4gICAgLy8gT3V0ZXIgbmVvbiBibG9vbVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHRoLmNvbG9yO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHRoLmNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gdGguaXNFdmlkZW5jZUxpbmsgPyAxOCA6IDEyO1xuICAgIGN0eC5saW5lV2lkdGggPSB0aC5pc0V2aWRlbmNlTGluayA/IDQuMiA6IDIuODtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSB0aC5pc0V2aWRlbmNlTGluayA/IDAuOTIgOiAwLjc4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHRoLmZyb21YLCB0aC5mcm9tWSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8obWlkWCwgbWlkWSwgY3VyWCwgY3VyWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSW5uZXIgYnJpZ2h0IGZpbGFtZW50XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gNDtcbiAgICBjdHgubGluZVdpZHRoID0gdGguaXNFdmlkZW5jZUxpbmsgPyAxLjUgOiAxLjA7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC44NTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0aC5mcm9tWCwgdGguZnJvbVkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKG1pZFgsIG1pZFksIGN1clgsIGN1clkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEFuaW1hdGVkIHRyYXZlbGluZyBsaWdodCBwdWxzZSBhbG9uZyB0aGUgYmV6aWVyIHRocmVhZFxuICAgIGlmICh0aC5wcm9ncmVzcyA+PSAwLjk1KSB7XG4gICAgICBjb25zdCB0ID0gdGgucHVsc2VQaGFzZTtcbiAgICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgICAgY29uc3QgcHggPSBpbnYgKiBpbnYgKiB0aC5mcm9tWCArIDIgKiBpbnYgKiB0ICogbWlkWCArIHQgKiB0ICogdGgudG9YO1xuICAgICAgY29uc3QgcHkgPSBpbnYgKiBpbnYgKiB0aC5mcm9tWSArIDIgKiBpbnYgKiB0ICogbWlkWSArIHQgKiB0ICogdGgudG9ZO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHRoLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCB0aC5pc0V2aWRlbmNlTGluayA/IDQuMiA6IDMuMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBCcmFzcyBwdXNocGlucyBhdCBib3RoIGFuY2hvcnNcbiAgICBpZiAodGhpcy5waW5Mb2FkZWQpIHtcbiAgICAgIGNvbnN0IHBpblNpemUgPSB0aC5pc0V2aWRlbmNlTGluayA/IDIyIDogMTg7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDY7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgwLDAsMCwwLjYpJztcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5waW5JbWcsIHRoLmZyb21YIC0gcGluU2l6ZSAvIDIsIHRoLmZyb21ZIC0gcGluU2l6ZSAvIDIsIHBpblNpemUsIHBpblNpemUpO1xuICAgICAgaWYgKHRoLnByb2dyZXNzID4gMC44NSkge1xuICAgICAgICBjdHguZHJhd0ltYWdlKHRoaXMucGluSW1nLCBjdXJYIC0gcGluU2l6ZSAvIDIsIGN1clkgLSBwaW5TaXplIC8gMiwgcGluU2l6ZSwgcGluU2l6ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Rlc2tMYW1wKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgOTAwIHx8IGggPCA1MDA7XG4gICAgY29uc3QgbGFtcFNpemUgPSBjb21wYWN0ID8gNzAgOiA5ODtcbiAgICBjb25zdCBhbmNob3JYID0gdyAtIChjb21wYWN0ID8gMzIgOiA0NCk7XG4gICAgY29uc3QgYW5jaG9yWSA9IGNvbXBhY3QgPyAzNiA6IDQ0O1xuXG4gICAgaWYgKHRoaXMubGFtcE9uKSB7XG4gICAgICBjb25zdCB0eCA9IHRoaXMubGFtcEN1cnJlbnQueDtcbiAgICAgIGNvbnN0IHR5ID0gdGhpcy5sYW1wQ3VycmVudC55O1xuICAgICAgY29uc3QgcG9vbFJhZGl1cyA9IE1hdGgubWluKHcsIGgpICogKGNvbXBhY3QgPyAwLjU4IDogMC41Mik7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NjcmVlbic7XG5cbiAgICAgIC8vIFNvZnQgd2FybSBvdmVyaGVhZCBkZXNrIGxhbXAgcG9vbCAobm8gaGFyZCBwb2x5Z29uIHNlYW0pXG4gICAgICBjb25zdCBwb29sID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHR4LCB0eSwgMTgsIHR4LCB0eSwgcG9vbFJhZGl1cyk7XG4gICAgICBwb29sLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDIyNiwgMTUyLCAwLjIyKScpO1xuICAgICAgcG9vbC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjExKScpO1xuICAgICAgcG9vbC5hZGRDb2xvclN0b3AoMC44LCAncmdiYSgyNTEsIDE5MSwgMzYsIDAuMDMpJyk7XG4gICAgICBwb29sLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTEsIDE5MSwgMzYsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcG9vbDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgICAgLy8gU29mdCB3YXJtIGJ1bGIgaGFsbyBkaXJlY3RseSBiZW5lYXRoIGxhbXAgaGVhZFxuICAgICAgY29uc3QgYnVsYkhhbG8gPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoYW5jaG9yWCAtIDE4LCBhbmNob3JZICsgMTQsIDQsIGFuY2hvclggLSAxOCwgYW5jaG9yWSArIDE0LCBsYW1wU2l6ZSAqIDEuMTUpO1xuICAgICAgYnVsYkhhbG8uYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjM2LCAxNzgsIDAuMjgpJyk7XG4gICAgICBidWxiSGFsby5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgyNTEsIDE5MSwgMzYsIDAuMDgpJyk7XG4gICAgICBidWxiSGFsby5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGJ1bGJIYWxvO1xuICAgICAgY3R4LmZpbGxSZWN0KGFuY2hvclggLSBsYW1wU2l6ZSAqIDEuNSwgYW5jaG9yWSAtIGxhbXBTaXplLCBsYW1wU2l6ZSAqIDIuNSwgbGFtcFNpemUgKiAyLjUpO1xuXG4gICAgICAvLyBGbG9hdGluZyB3YXJtIGR1c3QgbW90ZXMgaW5zaWRlIGxpZ2h0XG4gICAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0KSB7XG4gICAgICAgIGNvbnN0IG14ID0gbS54ICogdztcbiAgICAgICAgY29uc3QgbXkgPSBtLnkgKiBoO1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChteCAtIHR4LCBteSAtIHR5KTtcbiAgICAgICAgaWYgKGRpc3QgPCBwb29sUmFkaXVzICogMS4xKSB7XG4gICAgICAgICAgY29uc3QgZmFkZSA9IDEgLSBkaXN0IC8gKHBvb2xSYWRpdXMgKiAxLjEpO1xuICAgICAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMiArIG0ucGhhc2UpO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDIzOCwgMTg2LCAkeyhtLmFscGhhICogZmFkZSAqIHR3aW5rbGUpLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMobXgsIG15LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgYnJhc3MgZGVzayBsYW1wIHNwcml0ZSBpbiB0b3AtcmlnaHQgY29ybmVyXG4gICAgaWYgKHRoaXMubGFtcExvYWRlZCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoYW5jaG9yWCwgYW5jaG9yWSk7XG4gICAgICBjb25zdCBhaW1BbmdsZSA9IE1hdGguYXRhbjIodGhpcy5sYW1wQ3VycmVudC55IC0gYW5jaG9yWSwgdGhpcy5sYW1wQ3VycmVudC54IC0gYW5jaG9yWCk7XG4gICAgICAvLyBCYXNlIHNwcml0ZSBwb2ludHMgcm91Z2hseSBib3R0b20tbGVmdCAofjIuMzUgcmFkKSwgc28gcm90YXRlIHN1YnRseSBhcm91bmQgdGhhdFxuICAgICAgY29uc3Qgcm90T2Zmc2V0ID0gTWF0aC5tYXgoLTAuMzUsIE1hdGgubWluKDAuMzUsIChhaW1BbmdsZSAtIDIuMzUpICogMC4zNSkpO1xuICAgICAgY3R4LnJvdGF0ZShyb3RPZmZzZXQpO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwgMCwgMCwgMC42NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gNjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHRoaXMubGFtcE9uID8gMSA6IDAuNjU7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMubGFtcEltZywgLWxhbXBTaXplICogMC41NSwgLWxhbXBTaXplICogMC40NSwgbGFtcFNpemUsIGxhbXBTaXplKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWFnbmlmeWluZ0dsYXNzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgeCA9IHRoaXMubGVuc1Bvcy54O1xuICAgIGNvbnN0IHkgPSB0aGlzLmxlbnNQb3MueTtcbiAgICBjb25zdCBzaXplID0gdGhpcy53aWR0aCA8IDkwMCA/IDk0IDogMTI0O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTdWJ0bGUgbHVtaW5vdXMgY3lhbi1nb2xkIGluc3BlY3Rpb24gcmluZ1xuICAgIGNvbnN0IHJpbmdHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHgsIHksIHNpemUgKiAwLjE0LCB4LCB5LCBzaXplICogMC4zNik7XG4gICAgcmluZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjUwLCAyMjQsIDAuMTIpJyk7XG4gICAgcmluZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC4xOCknKTtcbiAgICByaW5nR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSByaW5nR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCBzaXplICogMC4zNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBpZiAodGhpcy5sZW5zTG9hZGVkKSB7XG4gICAgICAvLyBBbGlnbiB0aGUgbGVucyBjZW50ZXIgKGFwcHJveCAzMyUsIDMzJSBvZiBzcHJpdGUpIGRpcmVjdGx5IG9udG8gKHgsIHkpXG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgwLCAwLCAwLCAwLjU1KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgY3R4LnNoYWRvd09mZnNldFkgPSA1O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmxlbnNJbWcsIHggLSBzaXplICogMC4zNCwgeSAtIHNpemUgKiAwLjM0LCBzaXplLCBzaXplKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZWFzZU91dEJhY2sodDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBjMSA9IDEuNzAxNTg7XG4gICAgY29uc3QgYzMgPSBjMSArIDE7XG4gICAgY29uc3QgeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQpKTtcbiAgICByZXR1cm4gMSArIGMzICogTWF0aC5wb3coeCAtIDEsIDMpICsgYzEgKiBNYXRoLnBvdyh4IC0gMSwgMik7XG4gIH1cbn1cbiIsICJleHBvcnQgdHlwZSBEaXNjaXBsaW5lSWQgPSAnbGF3JyB8ICdzY2llbmNlJyB8ICdhcnRzJyB8ICdlY29ub21pY3MnO1xuXG5leHBvcnQgaW50ZXJmYWNlIERpc2NpcGxpbmVNZXRhIHtcbiAgaWQ6IERpc2NpcGxpbmVJZDtcbiAgbGFiZWw6IHN0cmluZztcbiAgY29sb3I6IHN0cmluZztcbiAgZ2xvdzogc3RyaW5nO1xuICBiZ1RpbnQ6IHN0cmluZztcbiAgc2hvcnRDb2RlOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBESVNDSVBMSU5FUzogUmVjb3JkPERpc2NpcGxpbmVJZCwgRGlzY2lwbGluZU1ldGE+ID0ge1xuICBsYXc6IHtcbiAgICBpZDogJ2xhdycsXG4gICAgbGFiZWw6ICdMYXcnLFxuICAgIGNvbG9yOiAnIzYwYTVmYScsXG4gICAgZ2xvdzogJ3JnYmEoOTYsIDE2NSwgMjUwLCAwLjcyKScsXG4gICAgYmdUaW50OiAncmdiYSgzNywgOTksIDIzNSwgMC4yMiknLFxuICAgIHNob3J0Q29kZTogJ0xBVycsXG4gIH0sXG4gIHNjaWVuY2U6IHtcbiAgICBpZDogJ3NjaWVuY2UnLFxuICAgIGxhYmVsOiAnU2NpZW5jZScsXG4gICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICBnbG93OiAncmdiYSg1MiwgMjExLCAxNTMsIDAuNzIpJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4yMiknLFxuICAgIHNob3J0Q29kZTogJ1NDSScsXG4gIH0sXG4gIGFydHM6IHtcbiAgICBpZDogJ2FydHMnLFxuICAgIGxhYmVsOiAnQXJ0cycsXG4gICAgY29sb3I6ICcjZjQ3MmI2JyxcbiAgICBnbG93OiAncmdiYSgyNDQsIDExNCwgMTgyLCAwLjcyKScsXG4gICAgYmdUaW50OiAncmdiYSgyMzYsIDcyLCAxNTMsIDAuMjIpJyxcbiAgICBzaG9ydENvZGU6ICdBUlQnLFxuICB9LFxuICBlY29ub21pY3M6IHtcbiAgICBpZDogJ2Vjb25vbWljcycsXG4gICAgbGFiZWw6ICdFY29ub21pY3MnLFxuICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgZ2xvdzogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjcyKScsXG4gICAgYmdUaW50OiAncmdiYSgyNDUsIDE1OCwgMTEsIDAuMjIpJyxcbiAgICBzaG9ydENvZGU6ICdFQ08nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IERJU0NJUExJTkVfT1JERVI6IERpc2NpcGxpbmVJZFtdID0gWydsYXcnLCAnc2NpZW5jZScsICdhcnRzJywgJ2Vjb25vbWljcyddO1xuXG5leHBvcnQgdHlwZSBUcmFwVHlwZSA9ICdleGFjdCcgfCAnZXZlcnlkYXknIHwgJ2Nyb3NzLWRvbWFpbicgfCAnZGlzdHJhY3Rvcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGVmaW5pdGlvbk9wdGlvbiB7XG4gIGlkOiBzdHJpbmc7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGRlZmluaXRpb246IHN0cmluZztcbiAgdHJhcFR5cGU6IFRyYXBUeXBlO1xuICBpc0NvcnJlY3Q6IGJvb2xlYW47XG4gIGZlZWRiYWNrOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2x1ZVRva2VuIHtcbiAgcGhyYXNlOiBzdHJpbmc7XG4gIGhpbnQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBMZXhpY29uQ2FzZSB7XG4gIGlkOiBzdHJpbmc7XG4gIGNhc2VDb2RlOiBzdHJpbmc7XG4gIHdvcmQ6IHN0cmluZztcbiAgZGlzcGxheVdvcmQ6IHN0cmluZztcbiAgZGlzY2lwbGluZTogRGlzY2lwbGluZUlkO1xuICBzdWJEaXNjaXBsaW5lOiBzdHJpbmc7XG4gIHNvdXJjZVRpdGxlOiBzdHJpbmc7XG4gIC8qKiBFeGNlcnB0IHdpdGgge3t0YXJnZXR9fSBmb3IgdGhlIHRhcmdldCB3b3JkIGFuZCBbW2NsdWUgcGhyYXNlXV0gZm9yIHN5bnRheCBjbHVlcyAqL1xuICBleGNlcnB0OiBzdHJpbmc7XG4gIGNsdWVOb3RlczogUmVjb3JkPHN0cmluZywgc3RyaW5nPjtcbiAgbGFtcEhpbnQ6IHN0cmluZztcbiAgZm9vdG5vdGU6IHN0cmluZztcbiAgbGlua0luc2lnaHQ6IHN0cmluZztcbiAgb3B0aW9uczogRGVmaW5pdGlvbk9wdGlvbltdO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEJyaWVmaW5nU2V0IHtcbiAgaWQ6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgc3VidGl0bGU6IHN0cmluZztcbiAgdGFyZ2V0V29yZHM6IHN0cmluZ1tdO1xuICBjYXNlczogTGV4aWNvbkNhc2VbXTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTb2x2ZWRSZWNvcmQge1xuICBjYXNlSWQ6IHN0cmluZztcbiAgd29yZDogc3RyaW5nO1xuICBkaXNjaXBsaW5lOiBEaXNjaXBsaW5lSWQ7XG4gIHN1YkRpc2NpcGxpbmU6IHN0cmluZztcbiAgZmlyc3RUcnk6IGJvb2xlYW47XG4gIHBvaW50c0Vhcm5lZDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIE5lb25UaHJlYWQge1xuICBpZDogc3RyaW5nO1xuICBmcm9tWDogbnVtYmVyO1xuICBmcm9tWTogbnVtYmVyO1xuICB0b1g6IG51bWJlcjtcbiAgdG9ZOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGdsb3c6IHN0cmluZztcbiAgcHJvZ3Jlc3M6IG51bWJlcjsgLy8gMC4uMSBzbmFwLWluIGFuaW1hdGlvblxuICBwdWxzZVBoYXNlOiBudW1iZXI7XG4gIGlzRXZpZGVuY2VMaW5rOiBib29sZWFuO1xuICBsYWJlbD86IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgc2NoZW1hVmVyc2lvbjogbnVtYmVyO1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgYmVzdFN0cmVhazogbnVtYmVyO1xuICB0b3RhbEV2aWRlbmNlTGlua3M6IG51bWJlcjtcbiAgY29tcGxldGVkQnJpZWZpbmdzOiBzdHJpbmdbXTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG4gIGJyaWVmaW5nSW5kZXg6IG51bWJlcjtcbiAgYnJpZWZpbmdUaXRsZTogc3RyaW5nO1xuICBjYXNlSW5kZXg6IG51bWJlcjtcbiAgdG90YWxDYXNlczogbnVtYmVyO1xuICBjdXJyZW50V29yZDogc3RyaW5nO1xuICBjdXJyZW50RGlzY2lwbGluZTogRGlzY2lwbGluZUlkO1xuICBzY29yZTogbnVtYmVyO1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgc3RyZWFrOiBudW1iZXI7XG4gIGJlc3RTdHJlYWs6IG51bWJlcjtcbiAgbXVsdGlwbGllcjogbnVtYmVyO1xuICBsaXZlczogbnVtYmVyO1xuICBldmlkZW5jZUxpbmtzOiBudW1iZXI7XG4gIGZpcnN0VHJ5Q29ycmVjdDogbnVtYmVyO1xuICBsYW1wT246IGJvb2xlYW47XG4gIGxlbnNPbjogYm9vbGVhbjtcbiAgZm9vdG5vdGVSZXZlYWxlZDogYm9vbGVhbjtcbiAgbXV0ZWQ6IGJvb2xlYW47XG4gIGNhc2VTb2x2ZWQ6IGJvb2xlYW47XG4gIHBsYXllcjogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3Q7XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgc3RhcnRCcmllZmluZyhpbmRleD86IG51bWJlcik6IHZvaWQ7XG4gIHRvZ2dsZUxhbXAoKTogdm9pZDtcbiAgdG9nZ2xlTGVucygpOiB2b2lkO1xuICBwaW5PcHRpb24ob3B0aW9uSW5kZXg6IG51bWJlcik6IHZvaWQ7XG4gIG5leHRDYXNlKCk6IHZvaWQ7XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQlJJRUZJTkdTIH0gZnJvbSAnLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IFN0dWRpb0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBEZXNrUmVuZGVyZXIgfSBmcm9tICcuL2NhbnZhcy9kZXNrUmVuZGVyZXInO1xuaW1wb3J0IHtcbiAgRElTQ0lQTElORVMsXG4gIERJU0NJUExJTkVfT1JERVIsXG4gIHR5cGUgRGVmaW5pdGlvbk9wdGlvbixcbiAgdHlwZSBEaXNjaXBsaW5lSWQsXG4gIHR5cGUgR2FtZVN0YXRlU25hcHNob3QsXG4gIHR5cGUgTGV4aWNvbkNhc2UsXG4gIHR5cGUgU2F2ZWRQcm9ncmVzcyxcbiAgdHlwZSBTb2x2ZWRSZWNvcmQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgdG90YWxFdmlkZW5jZUxpbmtzOiAwLFxuICBjb21wbGV0ZWRCcmllZmluZ3M6IFtdLFxufTtcblxuZnVuY3Rpb24gc2h1ZmZsZU9wdGlvbnMob3B0aW9uczogRGVmaW5pdGlvbk9wdGlvbltdLCBzZWVkOiBudW1iZXIpOiBEZWZpbml0aW9uT3B0aW9uW10ge1xuICBjb25zdCBhcnIgPSBbLi4ub3B0aW9uc107XG4gIGxldCBzID0gc2VlZCA+Pj4gMDtcbiAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIGNvbnN0IGogPSBzICUgKGkgKyAxKTtcbiAgICBbYXJyW2ldLCBhcnJbal1dID0gW2FycltqXSwgYXJyW2ldXTtcbiAgfVxuICByZXR1cm4gYXJyO1xufVxuXG5jbGFzcyBMZXhpY29uRXZpZGVuY2VEZXNrIHtcbiAgcHJpdmF0ZSByZW5kZXJlcjogRGVza1JlbmRlcmVyO1xuICBwcml2YXRlIGF1ZGlvOiBTdHVkaW9BdWRpbztcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIHVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmaW5nU2VsZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWZpbmctc2VsZWN0b3InKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5MYW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sYW1wJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTGVucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGVucycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1sYWJlbCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMaW5rcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGlua3MnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGRvc3NpZXJDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rvc3NpZXItY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhc2VDb2RlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1jb2RlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3ViZG9tYWluQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ViZG9tYWluLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc291cmNlQ2l0YXRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc291cmNlLWNpdGF0aW9uJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFyZ2V0V29yZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC13b3JkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXhjZXJwdEJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleGNlcnB0LWJveCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsdWVSZWFkb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsdWUtcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdvcmRNYXRyaXhTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3JkLW1hdHJpeC1zdHJpcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbkRyb3Bab25lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Bpbi1kcm9wLXpvbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaW5BbmNob3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluLWFuY2hvcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpblN0YXR1c1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluLXN0YXR1cy10ZXh0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dENhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtY2FzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGZvb3Rub3RlU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm9vdG5vdGUtc3RyaXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmb290bm90ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZm9vdG5vdGUtdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhcmRzR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkcy1ncmlkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3BlZWRCYXJGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWVkLWJhci1maWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXZpZGVuY2VCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZpZGVuY2UtYmFubmVyJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdWJ0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN1YnRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1MaW5rcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tbGlua3MnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5OZXh0QnJpZWZpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtYnJpZWZpbmcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzZWxlY3RlZEJyaWVmaW5nSWR4ID0gMDtcbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIGN1cnJlbnRPcHRpb25zOiBEZWZpbml0aW9uT3B0aW9uW10gPSBbXTtcbiAgcHJpdmF0ZSBlbGltaW5hdGVkSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgc29sdmVkUmVjb3JkczogU29sdmVkUmVjb3JkW10gPSBbXTtcbiAgcHJpdmF0ZSB3b3JkRGlzY2lwbGluZU1hcCA9IG5ldyBNYXA8c3RyaW5nLCBEaXNjaXBsaW5lSWRbXT4oKTtcbiAgcHJpdmF0ZSBkaXNjaXBsaW5lQ291bnRzOiBSZWNvcmQ8RGlzY2lwbGluZUlkLCBudW1iZXI+ID0ge1xuICAgIGxhdzogMCxcbiAgICBzY2llbmNlOiAwLFxuICAgIGFydHM6IDAsXG4gICAgZWNvbm9taWNzOiAwLFxuICB9O1xuXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgZXZpZGVuY2VMaW5rcyA9IDA7XG4gIHByaXZhdGUgZmlyc3RUcnlDb3JyZWN0ID0gMDtcbiAgcHJpdmF0ZSBoYWRNaXN0YWtlT25DYXNlID0gZmFsc2U7XG4gIHByaXZhdGUgY2FzZVNvbHZlZCA9IGZhbHNlO1xuICBwcml2YXRlIGNhc2VFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBsYW1wT24gPSB0cnVlO1xuICBwcml2YXRlIGxlbnNPbiA9IGZhbHNlO1xuICBwcml2YXRlIGZvb3Rub3RlUmV2ZWFsZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lciA9IDA7XG4gIHByaXZhdGUgZHJhZ2dpbmdPcHRpb25JZHg6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvaW50ZXJQb3MgPSB7IHg6IDY0MCwgeTogMzYwIH07XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVkUHJvZ3Jlc3MgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBiZ0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWJnLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIGNvbnN0IGZ4Q2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rlc2stZngtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBEZXNrUmVuZGVyZXIoYmdDYW52YXMsIGZ4Q2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IFN0dWRpb0F1ZGlvKCk7XG5cbiAgICB0aGlzLmJ1aWxkQnJpZWZpbmdTZWxlY3RvcigpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMubG9vcCh0aGlzLmxhc3RUcyk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZFByb2dyZXNzPj4oJ2xleGljb25fcHJvZ3Jlc3MnLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwLFxuICAgICAgICAgIGJlc3RTdHJlYWs6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFN0cmVhaykgPyBOdW1iZXIocmF3LmJlc3RTdHJlYWspIDogMCxcbiAgICAgICAgICB0b3RhbEV2aWRlbmNlTGlua3M6IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxFdmlkZW5jZUxpbmtzKSA/IE51bWJlcihyYXcudG90YWxFdmlkZW5jZUxpbmtzKSA6IDAsXG4gICAgICAgICAgY29tcGxldGVkQnJpZWZpbmdzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRCcmllZmluZ3MpID8gcmF3LmNvbXBsZXRlZEJyaWVmaW5ncyA6IFtdLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBsZXhpY29uX3Byb2dyZXNzOiB0aGlzLnNhdmVEYXRhIH0pLCB7IGludGVydmFsTXM6IDE1MDAwIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgdG8gZGVmYXVsdCBzYXZlXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrLCB0aGlzLmJlc3RTdHJlYWspO1xuICAgIHNhdmVTdGF0ZSgnbGV4aWNvbl9wcm9ncmVzcycsIHRoaXMuc2F2ZURhdGEpLmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRCcmllZmluZ1NlbGVjdG9yKCk6IHZvaWQge1xuICAgIHRoaXMuYnJpZWZpbmdTZWxlY3Rvci5pbm5lckhUTUwgPSAnJztcbiAgICBCUklFRklOR1MuZm9yRWFjaCgoYiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjaGlwLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gYGJyaWVmaW5nLWNoaXAke2lkeCA9PT0gdGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4ID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgY2hpcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJicmllZmluZy1jaGlwLXRpdGxlXCI+JHtiLnRpdGxlLnNwbGl0KCc6JylbMF19PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJicmllZmluZy1jaGlwLXdvcmRzXCI+JHtiLnRhcmdldFdvcmRzLmpvaW4oJywgJyl9PC9kaXY+XG4gICAgICBgO1xuICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsdWVfaG92ZXInKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4ID0gaWR4O1xuICAgICAgICB0aGlzLnVwZGF0ZUJyaWVmaW5nU2VsZWN0b3JVSSgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmJyaWVmaW5nU2VsZWN0b3IuYXBwZW5kQ2hpbGQoY2hpcCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJyaWVmaW5nU2VsZWN0b3JVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBjaGlwcyA9IHRoaXMuYnJpZWZpbmdTZWxlY3Rvci5xdWVyeVNlbGVjdG9yQWxsKCcuYnJpZWZpbmctY2hpcCcpO1xuICAgIGNoaXBzLmZvckVhY2goKGVsLCBpZHgpID0+IHtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaWR4ID09PSB0aGlzLnNlbGVjdGVkQnJpZWZpbmdJZHgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5yZWJ1aWxkVGhyZWFkc0Zyb21Tb2x2ZWQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Bpbl9zbmFwJyk7XG4gICAgICB0aGlzLnN0YXJ0QnJpZWZpbmcodGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTGFtcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudG9nZ2xlTGFtcCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5MZW5zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy50b2dnbGVMZW5zKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5tdXRlTGFiZWwudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnQXVkaW8gT24nO1xuICAgICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFtdXRlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRDYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbHVlX2hvdmVyJyk7XG4gICAgICB0aGlzLm5leHRDYXNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRCcmllZmluZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGluX3NuYXAnKTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4ICsgMSkgJSBCUklFRklOR1MubGVuZ3RoO1xuICAgICAgdGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4ID0gbmV4dElkeDtcbiAgICAgIHRoaXMudXBkYXRlQnJpZWZpbmdTZWxlY3RvclVJKCk7XG4gICAgICB0aGlzLnN0YXJ0QnJpZWZpbmcobmV4dElkeCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGluX3NuYXAnKTtcbiAgICAgIHRoaXMuc3RhcnRCcmllZmluZyh0aGlzLnNlbGVjdGVkQnJpZWZpbmdJZHgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2xpY2tpbmcgb3IgaG92ZXJpbmcgZm9vdG5vdGUgd2l0aCBsZW5zIHJldmVhbHMgaXRcbiAgICBjb25zdCBpbnNwZWN0Rm9vdG5vdGUgPSAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKCF0aGlzLmxlbnNPbikge1xuICAgICAgICB0aGlzLmxlbnNPbiA9IHRydWU7XG4gICAgICAgIHRoaXMucmVuZGVyZXIubGVuc09uID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5idG5MZW5zLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfVxuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuZm9vdG5vdGVTdHJpcC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHRoaXMucmVuZGVyZXIubGVuc1RhcmdldCA9IHsgeDogcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNSwgeTogcmVjdC50b3AgKyByZWN0LmhlaWdodCAqIDAuNSB9O1xuICAgICAgaWYgKCF0aGlzLmZvb3Rub3RlUmV2ZWFsZWQpIHtcbiAgICAgICAgdGhpcy5mb290bm90ZVJldmVhbGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5mb290bm90ZVN0cmlwLmNsYXNzTGlzdC5hZGQoJ3JldmVhbGVkJyk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnbGVuc19mb2N1cycpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLmZvb3Rub3RlU3RyaXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBpbnNwZWN0Rm9vdG5vdGUpO1xuICAgIHRoaXMuZm9vdG5vdGVTdHJpcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sZW5zT24gJiYgIXRoaXMuZm9vdG5vdGVSZXZlYWxlZCkge1xuICAgICAgICB0aGlzLmZvb3Rub3RlUmV2ZWFsZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmZvb3Rub3RlU3RyaXAuY2xhc3NMaXN0LmFkZCgncmV2ZWFsZWQnKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdsZW5zX2ZvY3VzJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBEcmFnLWFuZC1kcm9wIG9udG8gZG9zc2llciBwaW4gem9uZVxuICAgIHRoaXMucGluRHJvcFpvbmUuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ292ZXInLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuY2FzZVNvbHZlZCkgcmV0dXJuO1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5waW5Ecm9wWm9uZS5jbGFzc0xpc3QuYWRkKCdkcmFnLW92ZXInKTtcbiAgICB9KTtcbiAgICB0aGlzLnBpbkRyb3Bab25lLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMucGluRHJvcFpvbmUuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgfSk7XG4gICAgdGhpcy5waW5Ecm9wWm9uZS5hZGRFdmVudExpc3RlbmVyKCdkcm9wJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGluRHJvcFpvbmUuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICBpZiAodGhpcy5jYXNlU29sdmVkKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ09wdGlvbklkeCAhPT0gbnVsbCkge1xuICAgICAgICB0aGlzLnBpbk9wdGlvbih0aGlzLmRyYWdnaW5nT3B0aW9uSWR4KTtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ09wdGlvbklkeCA9IG51bGw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyIHRyYWNraW5nIGZvciBEZXNrIExhbXAgZ2VudGxlIGFpbSAmIE1hZ25pZnlpbmcgR2xhc3MgbGVuc1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJQb3MueCA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMucG9pbnRlclBvcy55ID0gZS5jbGllbnRZO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKHRoaXMubGFtcE9uKSB7XG4gICAgICAgICAgLy8gU3VidGxlIHdhcm0gZm9sbG93IGJpYXNlZCB0b3dhcmQgdGhlIGRvc3NpZXJcbiAgICAgICAgICBjb25zdCBkUmVjdCA9IHRoaXMuZG9zc2llckNhcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAgICAgY29uc3QgZGN4ID0gZFJlY3QubGVmdCArIGRSZWN0LndpZHRoICogMC41O1xuICAgICAgICAgIGNvbnN0IGRjeSA9IGRSZWN0LnRvcCArIGRSZWN0LmhlaWdodCAqIDAuNTtcbiAgICAgICAgICB0aGlzLnJlbmRlcmVyLmxhbXBUYXJnZXQgPSB7XG4gICAgICAgICAgICB4OiBkY3ggKiAwLjY1ICsgZS5jbGllbnRYICogMC4zNSxcbiAgICAgICAgICAgIHk6IGRjeSAqIDAuNjUgKyBlLmNsaWVudFkgKiAwLjM1LFxuICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMubGVuc09uKSB7XG4gICAgICAgICAgdGhpcy5yZW5kZXJlci5sZW5zVGFyZ2V0ID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0QnJpZWZpbmcodGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgY29uc3QgayA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoayA9PT0gJ2wnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTGFtcCgpO1xuICAgICAgfSBlbHNlIGlmIChrID09PSAnbScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVMZW5zKCk7XG4gICAgICB9IGVsc2UgaWYgKGsgPT09ICd1Jykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLm11dGVMYWJlbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdBdWRpbyBPbic7XG4gICAgICB9IGVsc2UgaWYgKChrID09PSAnZW50ZXInIHx8IGsgPT09ICcgJykgJiYgdGhpcy5jYXNlU29sdmVkKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5uZXh0Q2FzZSgpO1xuICAgICAgfSBlbHNlIGlmIChbJzEnLCAnMicsICczJywgJzQnXS5pbmNsdWRlcyhrKSAmJiAhdGhpcy5jYXNlU29sdmVkKSB7XG4gICAgICAgIHRoaXMucGluT3B0aW9uKE51bWJlcihrKSAtIDEpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0QnJpZWZpbmcoaW5kZXggPSB0aGlzLnNlbGVjdGVkQnJpZWZpbmdJZHgpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkQnJpZWZpbmdJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihCUklFRklOR1MubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmNhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5ldmlkZW5jZUxpbmtzID0gMDtcbiAgICB0aGlzLmZpcnN0VHJ5Q29ycmVjdCA9IDA7XG4gICAgdGhpcy5zb2x2ZWRSZWNvcmRzID0gW107XG4gICAgdGhpcy53b3JkRGlzY2lwbGluZU1hcC5jbGVhcigpO1xuICAgIHRoaXMuZGlzY2lwbGluZUNvdW50cyA9IHsgbGF3OiAwLCBzY2llbmNlOiAwLCBhcnRzOiAwLCBlY29ub21pY3M6IDAgfTtcbiAgICB0aGlzLnJlbmRlcmVyLmNsZWFyVGhyZWFkcygpO1xuICAgIHRoaXMucmVuZGVyZXIuaXNUaXRsZVNjcmVlbiA9IGZhbHNlO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuLXBsYXknKTtcblxuICAgIHRoaXMubG9hZENhc2UoMCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZURpc2NpcGxpbmVUYWJzKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRCcmllZmluZygpIHtcbiAgICByZXR1cm4gQlJJRUZJTkdTW3RoaXMuc2VsZWN0ZWRCcmllZmluZ0lkeF07XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRDYXNlKCk6IExleGljb25DYXNlIHtcbiAgICBjb25zdCBiID0gdGhpcy5nZXRDdXJyZW50QnJpZWZpbmcoKTtcbiAgICByZXR1cm4gYi5jYXNlc1tNYXRoLm1pbih0aGlzLmNhc2VJbmRleCwgYi5jYXNlcy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGdldE11bHRpcGxpZXIoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gOCkgcmV0dXJuIDU7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDYpIHJldHVybiA0O1xuICAgIGlmICh0aGlzLnN0cmVhayA+PSA0KSByZXR1cm4gMztcbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gMikgcmV0dXJuIDI7XG4gICAgcmV0dXJuIDE7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGl0ZW0gPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgbWV0YSA9IERJU0NJUExJTkVTW2l0ZW0uZGlzY2lwbGluZV07XG5cbiAgICB0aGlzLmVsaW1pbmF0ZWRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmhhZE1pc3Rha2VPbkNhc2UgPSBmYWxzZTtcbiAgICB0aGlzLmNhc2VTb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNhc2VFbGFwc2VkID0gMDtcbiAgICB0aGlzLmZvb3Rub3RlUmV2ZWFsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZvb3Rub3RlU3RyaXAuY2xhc3NMaXN0LnJlbW92ZSgncmV2ZWFsZWQnKTtcbiAgICB0aGlzLmJ0bk5leHRDYXNlLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG5cbiAgICB0aGlzLmNhc2VDb2RlRWwudGV4dENvbnRlbnQgPSBpdGVtLmNhc2VDb2RlO1xuICAgIHRoaXMuc3ViZG9tYWluQmFkZ2UudGV4dENvbnRlbnQgPSBgJHttZXRhLmxhYmVsfSBcdTAwQjcgJHtpdGVtLnN1YkRpc2NpcGxpbmV9YDtcbiAgICB0aGlzLnN1YmRvbWFpbkJhZGdlLnN0eWxlLmNvbG9yID0gbWV0YS5jb2xvcjtcbiAgICB0aGlzLnN1YmRvbWFpbkJhZGdlLnN0eWxlLmJhY2tncm91bmRDb2xvciA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuODgpJztcbiAgICB0aGlzLnNvdXJjZUNpdGF0aW9uLnRleHRDb250ZW50ID0gaXRlbS5zb3VyY2VUaXRsZTtcbiAgICB0aGlzLnRhcmdldFdvcmRFbC50ZXh0Q29udGVudCA9IGl0ZW0uZGlzcGxheVdvcmQ7XG4gICAgdGhpcy5kb3NzaWVyQ2FyZC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1hY3RpdmUtZGlzYy1jb2xvcicsIG1ldGEuY29sb3IpO1xuXG4gICAgLy8gUmVuZGVyIGV4Y2VycHQgd2l0aCB7e3RhcmdldH19IGFuZCBbW2NsdWVdXSB0b2tlbnNcbiAgICB0aGlzLmV4Y2VycHRCb3guaW5uZXJIVE1MID0gdGhpcy5mb3JtYXRFeGNlcnB0SHRtbChpdGVtKTtcbiAgICB0aGlzLmV4Y2VycHRCb3gucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5jbHVlLXRva2VuJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IHBocmFzZSA9IGVsLmRhdGFzZXQucGhyYXNlIHx8ICcnO1xuICAgICAgY29uc3Qgc2hvd05vdGUgPSAoKSA9PiB7XG4gICAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ2luc3BlY3RlZCcpO1xuICAgICAgICBjb25zdCBub3RlID0gaXRlbS5jbHVlTm90ZXNbcGhyYXNlXSB8fCBpdGVtLmxhbXBIaW50O1xuICAgICAgICB0aGlzLmNsdWVSZWFkb3V0LnRleHRDb250ZW50ID0gYFN5bnRheCBDbHVlIFwiJHtwaHJhc2V9XCI6ICR7bm90ZX1gO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsdWVfaG92ZXInLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgIH07XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZW50ZXInLCBzaG93Tm90ZSk7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHNob3dOb3RlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2x1ZVJlYWRvdXQudGV4dENvbnRlbnQgPSB0aGlzLmxhbXBPblxuICAgICAgPyBgRGVzayBMYW1wIFNwb3RsaWdodDogJHtpdGVtLmxhbXBIaW50fWBcbiAgICAgIDogJ1R1cm4gb24gdGhlIERlc2sgTGFtcCAoTCkgb3IgdGFwIHVuZGVybGluZWQgcGhyYXNlcyB0byBpbnNwZWN0IGNsdWUgc3ludGF4Lic7XG5cbiAgICB0aGlzLmZvb3Rub3RlVGV4dC50ZXh0Q29udGVudCA9IGl0ZW0uZm9vdG5vdGU7XG4gICAgdGhpcy5waW5Ecm9wWm9uZS5jbGFzc05hbWUgPSAncGluLWRyb3Atem9uZSc7XG4gICAgdGhpcy5waW5TdGF0dXNUZXh0LnRleHRDb250ZW50ID0gJ0NsaWNrIG9yIGRyYWcgdGhlIGV4YWN0IHRlY2huaWNhbCBkZWZpbml0aW9uIGNhcmQgaGVyZSB0byBwaW4gaXQuJztcblxuICAgIC8vIFNodWZmbGUgb3B0aW9ucyBkZXRlcm1pbmlzdGljYWxseSBwZXIgY2FzZSBzbyB0cmFwcyBhcmVuJ3QgYWx3YXlzIGluIHNsb3QgMVxuICAgIHRoaXMuY3VycmVudE9wdGlvbnMgPSBzaHVmZmxlT3B0aW9ucyhpdGVtLm9wdGlvbnMsICh0aGlzLnNlbGVjdGVkQnJpZWZpbmdJZHggKyAxKSAqIDk3ICsgaW5kZXggKiAzMSArIDE3KTtcbiAgICB0aGlzLnJlbmRlckNhcmRzKCk7XG5cbiAgICAvLyBIaWdobGlnaHQgYWN0aXZlIGRpc2NpcGxpbmUgdGFiIHN1YnRseVxuICAgIHRoaXMudXBkYXRlRGlzY2lwbGluZVRhYnMoaXRlbS5kaXNjaXBsaW5lKTtcblxuICAgIC8vIEZvY3VzIGxhbXAgb24gZG9zc2llciBjZW50ZXJcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuZG9zc2llckNhcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLmxhbXBUYXJnZXQgPSB7XG4gICAgICAgIHg6IHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUsXG4gICAgICAgIHk6IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjQ1LFxuICAgICAgfTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZm9ybWF0RXhjZXJwdEh0bWwoaXRlbTogTGV4aWNvbkNhc2UpOiBzdHJpbmcge1xuICAgIGNvbnN0IGVzY2FwZWQgPSBpdGVtLmV4Y2VycHRcbiAgICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpO1xuICAgIHJldHVybiBlc2NhcGVkXG4gICAgICAucmVwbGFjZSgvXFx7XFx7KFtefV0rKVxcfVxcfS9nLCAnPHNwYW4gY2xhc3M9XCJ0YXJnZXQtdG9rZW5cIj4kMTwvc3Bhbj4nKVxuICAgICAgLnJlcGxhY2UoL1xcW1xcWyhbXlxcXV0rKVxcXVxcXS9nLCAnPHNwYW4gY2xhc3M9XCJjbHVlLXRva2VuXCIgZGF0YS1waHJhc2U9XCIkMVwiPiQxPC9zcGFuPicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYXJkcygpOiB2b2lkIHtcbiAgICB0aGlzLmNhcmRzR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmN1cnJlbnRPcHRpb25zLmZvckVhY2goKG9wdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjYXJkLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2RlZi1jYXJkJztcbiAgICAgIGNhcmQuZHJhZ2dhYmxlID0gdHJ1ZTtcbiAgICAgIGNhcmQuZGF0YXNldC5vcHRpb25JbmRleCA9IFN0cmluZyhpZHgpO1xuXG4gICAgICBjb25zdCBpc0VsaW1pbmF0ZWQgPSB0aGlzLmVsaW1pbmF0ZWRJZHMuaGFzKG9wdC5pZCk7XG4gICAgICBpZiAoaXNFbGltaW5hdGVkKSB7XG4gICAgICAgIGNhcmQuY2xhc3NMaXN0LmFkZCgnd3JvbmctZWxpbWluYXRlZCcpO1xuICAgICAgICBjYXJkLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgdHJhcExhYmVsID1cbiAgICAgICAgaXNFbGltaW5hdGVkXG4gICAgICAgICAgPyBvcHQudHJhcFR5cGUgPT09ICdldmVyeWRheSdcbiAgICAgICAgICAgID8gJzxzcGFuIGNsYXNzPVwidHJhcC1zdGFtcFwiPkVWRVJZREFZIFRSQVA8L3NwYW4+J1xuICAgICAgICAgICAgOiAnPHNwYW4gY2xhc3M9XCJ0cmFwLXN0YW1wXCI+V1JPTkcgRE9NQUlOPC9zcGFuPidcbiAgICAgICAgICA6IGA8c3BhbiBjbGFzcz1cImRlZi1rZXktYmFkZ2VcIj5bJHtpZHggKyAxfV08L3NwYW4+YDtcblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZWYtY2FyZC10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImRlZi1jYXJkLXRpdGxlXCI+JHtvcHQubGFiZWx9PC9zcGFuPlxuICAgICAgICAgICR7dHJhcExhYmVsfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlZi1jYXJkLWJvZHlcIj4ke29wdC5kZWZpbml0aW9ufTwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnBpbk9wdGlvbihpZHgpO1xuICAgICAgfSk7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLmRyYWdnaW5nT3B0aW9uSWR4ID0gaWR4O1xuICAgICAgfSk7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2VuZCcsICgpID0+IHtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ09wdGlvbklkeCA9IG51bGw7XG4gICAgICAgIHRoaXMucGluRHJvcFpvbmUuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jYXJkc0dyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGluT3B0aW9uKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhc2VTb2x2ZWQpIHJldHVybjtcbiAgICBjb25zdCBvcHQgPSB0aGlzLmN1cnJlbnRPcHRpb25zW29wdGlvbkluZGV4XTtcbiAgICBpZiAoIW9wdCB8fCB0aGlzLmVsaW1pbmF0ZWRJZHMuaGFzKG9wdC5pZCkpIHJldHVybjtcblxuICAgIGNvbnN0IGl0ZW0gPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgbWV0YSA9IERJU0NJUExJTkVTW2l0ZW0uZGlzY2lwbGluZV07XG5cbiAgICBpZiAob3B0LmlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5jYXNlU29sdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcbiAgICAgIGlmICghdGhpcy5oYWRNaXN0YWtlT25DYXNlKSB7XG4gICAgICAgIHRoaXMuZmlyc3RUcnlDb3JyZWN0ICs9IDE7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IG11bHQgPSB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICAgIGNvbnN0IHNwZWVkUmF0aW8gPSBNYXRoLm1heCgwLCAxIC0gdGhpcy5jYXNlRWxhcHNlZCAvIDIyKTtcbiAgICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLnJvdW5kKHNwZWVkUmF0aW8gKiA1MCk7XG4gICAgICBsZXQgcG9pbnRzRWFybmVkID0gKDE1MCArIHNwZWVkQm9udXMpICogbXVsdDtcblxuICAgICAgLy8gVHJhY2sgZGlzY2lwbGluZSBjb3VudHMgJiBFdmlkZW5jZSBMaW5rcyBhY3Jvc3MgZGlzY2lwbGluZXNcbiAgICAgIHRoaXMuZGlzY2lwbGluZUNvdW50c1tpdGVtLmRpc2NpcGxpbmVdICs9IDE7XG4gICAgICBjb25zdCBwcmV2RGlzY2lwbGluZXMgPSB0aGlzLndvcmREaXNjaXBsaW5lTWFwLmdldChpdGVtLndvcmQpIHx8IFtdO1xuICAgICAgbGV0IHRyaWdnZXJlZEV2aWRlbmNlTGluayA9IGZhbHNlO1xuICAgICAgbGV0IGxpbmtlZEZyb21EaXNjaXBsaW5lOiBEaXNjaXBsaW5lSWQgfCBudWxsID0gbnVsbDtcblxuICAgICAgaWYgKHByZXZEaXNjaXBsaW5lcy5sZW5ndGggPiAwICYmICFwcmV2RGlzY2lwbGluZXMuaW5jbHVkZXMoaXRlbS5kaXNjaXBsaW5lKSkge1xuICAgICAgICB0cmlnZ2VyZWRFdmlkZW5jZUxpbmsgPSB0cnVlO1xuICAgICAgICBsaW5rZWRGcm9tRGlzY2lwbGluZSA9IHByZXZEaXNjaXBsaW5lc1swXTtcbiAgICAgICAgdGhpcy5ldmlkZW5jZUxpbmtzICs9IDE7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEudG90YWxFdmlkZW5jZUxpbmtzICs9IDE7XG4gICAgICAgIHBvaW50c0Vhcm5lZCArPSAyNTAgKiBtdWx0O1xuICAgICAgfVxuICAgICAgcHJldkRpc2NpcGxpbmVzLnB1c2goaXRlbS5kaXNjaXBsaW5lKTtcbiAgICAgIHRoaXMud29yZERpc2NpcGxpbmVNYXAuc2V0KGl0ZW0ud29yZCwgcHJldkRpc2NpcGxpbmVzKTtcblxuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHNFYXJuZWQ7XG4gICAgICB0aGlzLnNvbHZlZFJlY29yZHMucHVzaCh7XG4gICAgICAgIGNhc2VJZDogaXRlbS5pZCxcbiAgICAgICAgd29yZDogaXRlbS53b3JkLFxuICAgICAgICBkaXNjaXBsaW5lOiBpdGVtLmRpc2NpcGxpbmUsXG4gICAgICAgIHN1YkRpc2NpcGxpbmU6IGl0ZW0uc3ViRGlzY2lwbGluZSxcbiAgICAgICAgZmlyc3RUcnk6ICF0aGlzLmhhZE1pc3Rha2VPbkNhc2UsXG4gICAgICAgIHBvaW50c0Vhcm5lZCxcbiAgICAgIH0pO1xuXG4gICAgICAvLyBWaXN1YWwgJiBhdWRpbyBjZWxlYnJhdGlvblxuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwaW5fc25hcCcpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0aHJlYWRfY29ubmVjdCcsIHsgcmF0ZTogMC45NSArIE1hdGgubWluKHRoaXMuc3RyZWFrICogMC4wNSwgMC4zNSkgfSk7XG5cbiAgICAgIC8vIFNuYXAgZ2xvd2luZyBOZW9uIFRocmVhZCBmcm9tIGRvc3NpZXIgcGluIGFuY2hvciB0byBEaXNjaXBsaW5lIFRhYlxuICAgICAgY29uc3QgZnJvbVB0ID0gdGhpcy5nZXRFbGVtZW50Q2VudGVyKHRoaXMucGluQW5jaG9yKTtcbiAgICAgIGNvbnN0IHRvUHQgPSB0aGlzLmdldERpc2NpcGxpbmVUYWJDZW50ZXIoaXRlbS5kaXNjaXBsaW5lKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuYWRkVGhyZWFkKHtcbiAgICAgICAgaWQ6IGBjYXNlLSR7aXRlbS5pZH1gLFxuICAgICAgICBmcm9tWDogZnJvbVB0LngsXG4gICAgICAgIGZyb21ZOiBmcm9tUHQueSxcbiAgICAgICAgdG9YOiB0b1B0LngsXG4gICAgICAgIHRvWTogdG9QdC55LFxuICAgICAgICBjb2xvcjogbWV0YS5jb2xvcixcbiAgICAgICAgZ2xvdzogbWV0YS5nbG93LFxuICAgICAgICBpc0V2aWRlbmNlTGluazogZmFsc2UsXG4gICAgICB9KTtcblxuICAgICAgaWYgKHRyaWdnZXJlZEV2aWRlbmNlTGluayAmJiBsaW5rZWRGcm9tRGlzY2lwbGluZSkge1xuICAgICAgICBjb25zdCB0YWJBID0gdGhpcy5nZXREaXNjaXBsaW5lVGFiQ2VudGVyKGxpbmtlZEZyb21EaXNjaXBsaW5lKTtcbiAgICAgICAgY29uc3QgdGFiQiA9IHRvUHQ7XG4gICAgICAgIHRoaXMucmVuZGVyZXIuYWRkVGhyZWFkKHtcbiAgICAgICAgICBpZDogYGxpbmstJHtpdGVtLndvcmR9YCxcbiAgICAgICAgICBmcm9tWDogdGFiQS54LFxuICAgICAgICAgIGZyb21ZOiB0YWJBLnksXG4gICAgICAgICAgdG9YOiB0YWJCLngsXG4gICAgICAgICAgdG9ZOiB0YWJCLnksXG4gICAgICAgICAgY29sb3I6ICcjZmRlMDQ3JyxcbiAgICAgICAgICBnbG93OiAncmdiYSgyNTMsIDIyNCwgNzEsIDAuODUpJyxcbiAgICAgICAgICBpc0V2aWRlbmNlTGluazogdHJ1ZSxcbiAgICAgICAgICBsYWJlbDogaXRlbS53b3JkLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdldmlkZW5jZV9saW5rJyk7XG4gICAgICAgIGNvbnN0IGNsZWFuSW5zaWdodCA9IGl0ZW0ubGlua0luc2lnaHQucmVwbGFjZSgvXkVWSURFTkNFIExJTks6XFxzKi9pLCAnJyk7XG4gICAgICAgIHRoaXMuc2hvd0V2aWRlbmNlQmFubmVyKGBFVklERU5DRSBMSU5LICskezI1MCAqIG11bHR9ISAke2NsZWFuSW5zaWdodH1gKTtcbiAgICAgIH1cblxuICAgICAgLy8gSGlnaGxpZ2h0IHBpbm5lZCBjYXJkXG4gICAgICBjb25zdCBjYXJkRWxzID0gdGhpcy5jYXJkc0dyaWQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5kZWYtY2FyZCcpO1xuICAgICAgY2FyZEVscy5mb3JFYWNoKChjLCBpZHgpID0+IHtcbiAgICAgICAgYy5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgIGlmIChpZHggPT09IG9wdGlvbkluZGV4KSBjLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QtcGlubmVkJyk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5waW5Ecm9wWm9uZS5jbGFzc05hbWUgPSAncGluLWRyb3Atem9uZSBzb2x2ZWQtb2snO1xuICAgICAgdGhpcy5waW5TdGF0dXNUZXh0LnRleHRDb250ZW50ID0gYCske3BvaW50c0Vhcm5lZH0gcHRzICgke211bHR9eCkgXHUyMDE0ICR7b3B0LmZlZWRiYWNrfWA7XG4gICAgICB0aGlzLmJ0bk5leHRDYXNlLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWJsb2NrJztcbiAgICAgIHRoaXMuYnRuTmV4dENhc2UudGV4dENvbnRlbnQgPVxuICAgICAgICB0aGlzLmNhc2VJbmRleCArIDEgPj0gdGhpcy5nZXRDdXJyZW50QnJpZWZpbmcoKS5jYXNlcy5sZW5ndGggPyAnRmluaXNoIEJyaWVmaW5nIFx1MjE5MicgOiAnTmV4dCBDYXNlIFx1MjE5Mic7XG5cbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICB0aGlzLnVwZGF0ZURpc2NpcGxpbmVUYWJzKGl0ZW0uZGlzY2lwbGluZSk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNaXN0YWtlOiByZXNldCBzdHJlYWssIGVsaW1pbmF0ZSBjYXJkLCBleHBsYWluIHRyYXAgY2xlYXJseVxuICAgICAgdGhpcy5oYWRNaXN0YWtlT25DYXNlID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuZWxpbWluYXRlZElkcy5hZGQob3B0LmlkKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnd3JvbmdfYnV6eicpO1xuXG4gICAgICB0aGlzLnBpbkRyb3Bab25lLmNsYXNzTmFtZSA9ICdwaW4tZHJvcC16b25lIGZlZWRiYWNrLWVycic7XG4gICAgICB0aGlzLnBpblN0YXR1c1RleHQudGV4dENvbnRlbnQgPSBvcHQuZmVlZGJhY2s7XG4gICAgICB0aGlzLnJlbmRlckNhcmRzKCk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBuZXh0Q2FzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGJyaWVmaW5nID0gdGhpcy5nZXRDdXJyZW50QnJpZWZpbmcoKTtcbiAgICBpZiAodGhpcy5jYXNlSW5kZXggKyAxID49IGJyaWVmaW5nLmNhc2VzLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hCcmllZmluZygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoQnJpZWZpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIGNvbnN0IGJyaWVmaW5nID0gdGhpcy5nZXRDdXJyZW50QnJpZWZpbmcoKTtcbiAgICBpZiAoIXRoaXMuc2F2ZURhdGEuY29tcGxldGVkQnJpZWZpbmdzLmluY2x1ZGVzKGJyaWVmaW5nLmlkKSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRCcmllZmluZ3MucHVzaChicmllZmluZy5pZCk7XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdicmllZmluZ19jb21wbGV0ZScpO1xuXG4gICAgY29uc3QgdG90YWwgPSBicmllZmluZy5jYXNlcy5sZW5ndGg7XG4gICAgY29uc3QgYWNjdXJhY3kgPSBNYXRoLnJvdW5kKCh0aGlzLmZpcnN0VHJ5Q29ycmVjdCAvIE1hdGgubWF4KDEsIHRvdGFsKSkgKiAxMDApO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gYCR7YnJpZWZpbmcudGl0bGUuc3BsaXQoJzonKVswXX0gQXJjaGl2ZWRgO1xuICAgIHRoaXMuc3VtbWFyeVN1YnRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgIGFjY3VyYWN5ID49IDg4XG4gICAgICAgID8gJ091dHN0YW5kaW5nIGNyb3NzLWRpc2NpcGxpbmFyeSBwcmVjaXNpb24hIFlvdXIgbmVvbiBsZXhpY29uIG1hcCBpcyBjcnlzdGFsIGNsZWFyLidcbiAgICAgICAgOiAnU29saWQgYXJjaGl2YWwgd29yayEgUmVwbGF5IHRvIHNoYXJwZW4geW91ciBmaXJzdC10cnkgc3RyZWFrIG9yIGFkdmFuY2UgdG8gdGhlIG5leHQgYnJpZWZpbmcuJztcblxuICAgIHRoaXMuc3VtU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5zdW1BY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSVgO1xuICAgIHRoaXMuc3VtU3RyZWFrLnRleHRDb250ZW50ID0gYCR7dGhpcy5iZXN0U3RyZWFrfWA7XG4gICAgdGhpcy5zdW1MaW5rcy50ZXh0Q29udGVudCA9IGAke3RoaXMuZXZpZGVuY2VMaW5rc31gO1xuXG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVMYW1wKCk6IHZvaWQge1xuICAgIHRoaXMubGFtcE9uID0gIXRoaXMubGFtcE9uO1xuICAgIHRoaXMucmVuZGVyZXIubGFtcE9uID0gdGhpcy5sYW1wT247XG4gICAgdGhpcy5idG5MYW1wLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMubGFtcE9uKTtcbiAgICB0aGlzLmRvc3NpZXJDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2xhbXAtbGl0JywgdGhpcy5sYW1wT24pO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnbGFtcF9jbGljaycpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgICB0aGlzLmNsdWVSZWFkb3V0LnRleHRDb250ZW50ID0gdGhpcy5sYW1wT25cbiAgICAgICAgPyBgRGVzayBMYW1wIFNwb3RsaWdodDogJHtpdGVtLmxhbXBIaW50fWBcbiAgICAgICAgOiAnRGVzayBMYW1wIGRpbW1lZC4gVG9nZ2xlIExhbXAgKEwpIG9yIHRhcCB1bmRlcmxpbmVkIHBocmFzZXMgZm9yIHN5bnRheCBjbHVlcy4nO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVMZW5zKCk6IHZvaWQge1xuICAgIHRoaXMubGVuc09uID0gIXRoaXMubGVuc09uO1xuICAgIHRoaXMucmVuZGVyZXIubGVuc09uID0gdGhpcy5sZW5zT247XG4gICAgdGhpcy5idG5MZW5zLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMubGVuc09uKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2xlbnNfZm9jdXMnKTtcblxuICAgIGlmICh0aGlzLmxlbnNPbiAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5mb290bm90ZVN0cmlwLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgdGhpcy5yZW5kZXJlci5sZW5zVGFyZ2V0ID0geyB4OiByZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41LCB5OiByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41IH07XG4gICAgICBpZiAoIXRoaXMuZm9vdG5vdGVSZXZlYWxlZCkge1xuICAgICAgICB0aGlzLmZvb3Rub3RlUmV2ZWFsZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmZvb3Rub3RlU3RyaXAuY2xhc3NMaXN0LmFkZCgncmV2ZWFsZWQnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dFdmlkZW5jZUJhbm5lcihtc2c6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZXZpZGVuY2VCYW5uZXIudGV4dENvbnRlbnQgPSBtc2c7XG4gICAgdGhpcy5ldmlkZW5jZUJhbm5lci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5iYW5uZXJUaW1lciA9IDQuMjtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5nZXRDdXJyZW50QnJpZWZpbmcoKS5jYXNlcy5sZW5ndGg7XG4gICAgY29uc3QgbXVsdCA9IHRoaXMuZ2V0TXVsdGlwbGllcigpO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSB0aGlzLnN0cmVhayA+IDAgPyBgJHt0aGlzLnN0cmVha30gKCR7bXVsdH14KWAgOiAneDEnO1xuICAgIHRoaXMuaHVkU3RyZWFrLmNsYXNzTGlzdC50b2dnbGUoJ3N0cmVhay1ob3QnLCBtdWx0ID49IDIpO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHtNYXRoLm1pbih0aGlzLmNhc2VJbmRleCArIDEsIHRvdGFsKX0gLyAke3RvdGFsfWA7XG4gICAgdGhpcy5odWRMaW5rcy50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmV2aWRlbmNlTGlua3MpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEaXNjaXBsaW5lVGFicyhhY3RpdmVEaXNjPzogRGlzY2lwbGluZUlkKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBkIG9mIERJU0NJUExJTkVfT1JERVIpIHtcbiAgICAgIGNvbnN0IGNvdW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgY291bnQtJHtkfWApO1xuICAgICAgaWYgKGNvdW50RWwpIGNvdW50RWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5kaXNjaXBsaW5lQ291bnRzW2RdKTtcbiAgICAgIGNvbnN0IHRhYkVsID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYC5kaXNjLXRhYltkYXRhLWRpc2M9XCIke2R9XCJdYCk7XG4gICAgICBpZiAodGFiRWwpIHtcbiAgICAgICAgdGFiRWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLWRvbWFpbicsIGQgPT09IGFjdGl2ZURpc2MpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVdvcmRNYXRyaXgoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlV29yZE1hdHJpeCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMud29yZE1hdHJpeFN0cmlwKSByZXR1cm47XG4gICAgY29uc3QgYnJpZWZpbmcgPSB0aGlzLmdldEN1cnJlbnRCcmllZmluZygpO1xuICAgIGNvbnN0IGFjdGl2ZVdvcmQgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCkud29yZDtcbiAgICB0aGlzLndvcmRNYXRyaXhTdHJpcC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgdyBvZiBicmllZmluZy50YXJnZXRXb3Jkcykge1xuICAgICAgY29uc3Qgc29sdmVkRGlzY3MgPSB0aGlzLndvcmREaXNjaXBsaW5lTWFwLmdldCh3KSB8fCBbXTtcbiAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNvbnN0IGlzTGlua2VkID0gc29sdmVkRGlzY3MubGVuZ3RoID49IDI7XG4gICAgICBjaGlwLmNsYXNzTmFtZSA9IGBtYXRyaXgtY2hpcCR7dyA9PT0gYWN0aXZlV29yZCA/ICcgYWN0aXZlLXdvcmQnIDogJyd9JHtpc0xpbmtlZCA/ICcgbGlua2VkJyA6ICcnfWA7XG5cbiAgICAgIGNvbnN0IGRvdDBDb2xvciA9IHNvbHZlZERpc2NzWzBdID8gRElTQ0lQTElORVNbc29sdmVkRGlzY3NbMF1dLmNvbG9yIDogJyc7XG4gICAgICBjb25zdCBkb3QxQ29sb3IgPSBzb2x2ZWREaXNjc1sxXSA/IERJU0NJUExJTkVTW3NvbHZlZERpc2NzWzFdXS5jb2xvciA6ICcnO1xuXG4gICAgICBjaGlwLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4+JHt3fTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJtYXRyaXgtZG90c1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWF0cml4LWRvdFwiIHN0eWxlPVwiJHtkb3QwQ29sb3IgPyBgYmFja2dyb3VuZDoke2RvdDBDb2xvcn07Ym9yZGVyLWNvbG9yOiR7ZG90MENvbG9yfTtib3gtc2hhZG93OjAgMCA2cHggJHtkb3QwQ29sb3J9YCA6ICcnfVwiPjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1hdHJpeC1kb3RcIiBzdHlsZT1cIiR7ZG90MUNvbG9yID8gYGJhY2tncm91bmQ6JHtkb3QxQ29sb3J9O2JvcmRlci1jb2xvcjoke2RvdDFDb2xvcn07Ym94LXNoYWRvdzowIDAgNnB4ICR7ZG90MUNvbG9yfWAgOiAnJ31cIj48L3NwYW4+XG4gICAgICAgIDwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICB0aGlzLndvcmRNYXRyaXhTdHJpcC5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEVsZW1lbnRDZW50ZXIoZWw6IEhUTUxFbGVtZW50KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHsgeDogci5sZWZ0ICsgci53aWR0aCAqIDAuNSwgeTogci50b3AgKyByLmhlaWdodCAqIDAuNSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXREaXNjaXBsaW5lVGFiQ2VudGVyKGRpc2M6IERpc2NpcGxpbmVJZCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgdGFiID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYC5kaXNjLXRhYltkYXRhLWRpc2M9XCIke2Rpc2N9XCJdYCk7XG4gICAgaWYgKCF0YWIpIHJldHVybiB7IHg6IHdpbmRvdy5pbm5lcldpZHRoICogMC41LCB5OiA3MiB9O1xuICAgIGNvbnN0IHIgPSB0YWIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHsgeDogci5sZWZ0ICsgci53aWR0aCAqIDAuNSwgeTogci5ib3R0b20gLSA0IH07XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRUaHJlYWRzRnJvbVNvbHZlZCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLmNsZWFyVGhyZWFkcygpO1xuICAgIGNvbnN0IGZyb21QdCA9IHRoaXMuZ2V0RWxlbWVudENlbnRlcih0aGlzLnBpbkFuY2hvcik7XG4gICAgY29uc3Qgc2VlbldvcmQgPSBuZXcgTWFwPHN0cmluZywgRGlzY2lwbGluZUlkPigpO1xuXG4gICAgZm9yIChjb25zdCByZWMgb2YgdGhpcy5zb2x2ZWRSZWNvcmRzKSB7XG4gICAgICBjb25zdCBtZXRhID0gRElTQ0lQTElORVNbcmVjLmRpc2NpcGxpbmVdO1xuICAgICAgY29uc3QgdG9QdCA9IHRoaXMuZ2V0RGlzY2lwbGluZVRhYkNlbnRlcihyZWMuZGlzY2lwbGluZSk7XG4gICAgICB0aGlzLnJlbmRlcmVyLmFkZFRocmVhZCh7XG4gICAgICAgIGlkOiBgcmVidWlsZC0ke3JlYy5jYXNlSWR9YCxcbiAgICAgICAgZnJvbVg6IGZyb21QdC54LFxuICAgICAgICBmcm9tWTogZnJvbVB0LnksXG4gICAgICAgIHRvWDogdG9QdC54LFxuICAgICAgICB0b1k6IHRvUHQueSxcbiAgICAgICAgY29sb3I6IG1ldGEuY29sb3IsXG4gICAgICAgIGdsb3c6IG1ldGEuZ2xvdyxcbiAgICAgICAgaXNFdmlkZW5jZUxpbms6IGZhbHNlLFxuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IHByZXZEaXNjID0gc2VlbldvcmQuZ2V0KHJlYy53b3JkKTtcbiAgICAgIGlmIChwcmV2RGlzYyAmJiBwcmV2RGlzYyAhPT0gcmVjLmRpc2NpcGxpbmUpIHtcbiAgICAgICAgY29uc3QgdGFiQSA9IHRoaXMuZ2V0RGlzY2lwbGluZVRhYkNlbnRlcihwcmV2RGlzYyk7XG4gICAgICAgIHRoaXMucmVuZGVyZXIuYWRkVGhyZWFkKHtcbiAgICAgICAgICBpZDogYHJlYnVpbGQtbGluay0ke3JlYy53b3JkfWAsXG4gICAgICAgICAgZnJvbVg6IHRhYkEueCxcbiAgICAgICAgICBmcm9tWTogdGFiQS55LFxuICAgICAgICAgIHRvWDogdG9QdC54LFxuICAgICAgICAgIHRvWTogdG9QdC55LFxuICAgICAgICAgIGNvbG9yOiAnI2ZkZTA0NycsXG4gICAgICAgICAgZ2xvdzogJ3JnYmEoMjUzLCAyMjQsIDcxLCAwLjg1KScsXG4gICAgICAgICAgaXNFdmlkZW5jZUxpbms6IHRydWUsXG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VlbldvcmQuc2V0KHJlYy53b3JkLCByZWMuZGlzY2lwbGluZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICB0aGlzLnJlbmRlcmVyLnN0ZXAoZHQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuY2FzZVNvbHZlZCkge1xuICAgICAgdGhpcy5jYXNlRWxhcHNlZCArPSBkdDtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKDEgLSB0aGlzLmNhc2VFbGFwc2VkIC8gMjIpICogMTAwKSk7XG4gICAgICB0aGlzLnNwZWVkQmFyRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdC50b0ZpeGVkKDEpfSVgO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmJhbm5lclRpbWVyID4gMCkge1xuICAgICAgdGhpcy5iYW5uZXJUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmJhbm5lclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5ldmlkZW5jZUJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRzOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKCh0cyAtIHRoaXMubGFzdFRzKSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXJGeCgpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGJyaWVmaW5nID0gdGhpcy5nZXRDdXJyZW50QnJpZWZpbmcoKTtcbiAgICBjb25zdCBpdGVtID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgYnJpZWZpbmdJbmRleDogdGhpcy5zZWxlY3RlZEJyaWVmaW5nSWR4LFxuICAgICAgYnJpZWZpbmdUaXRsZTogYnJpZWZpbmcudGl0bGUsXG4gICAgICBjYXNlSW5kZXg6IHRoaXMuY2FzZUluZGV4LFxuICAgICAgdG90YWxDYXNlczogYnJpZWZpbmcuY2FzZXMubGVuZ3RoLFxuICAgICAgY3VycmVudFdvcmQ6IGl0ZW0ud29yZCxcbiAgICAgIGN1cnJlbnREaXNjaXBsaW5lOiBpdGVtLmRpc2NpcGxpbmUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIG11bHRpcGxpZXI6IHRoaXMuZ2V0TXVsdGlwbGllcigpLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBldmlkZW5jZUxpbmtzOiB0aGlzLmV2aWRlbmNlTGlua3MsXG4gICAgICBmaXJzdFRyeUNvcnJlY3Q6IHRoaXMuZmlyc3RUcnlDb3JyZWN0LFxuICAgICAgbGFtcE9uOiB0aGlzLmxhbXBPbixcbiAgICAgIGxlbnNPbjogdGhpcy5sZW5zT24sXG4gICAgICBmb290bm90ZVJldmVhbGVkOiB0aGlzLmZvb3Rub3RlUmV2ZWFsZWQsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBjYXNlU29sdmVkOiB0aGlzLmNhc2VTb2x2ZWQsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJQb3MueCksIHk6IE1hdGgucm91bmQodGhpcy5wb2ludGVyUG9zLnkpIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyZXIucmVuZGVyRngoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEJyaWVmaW5nKGluZGV4PzogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc3RhcnRCcmllZmluZyhpbmRleCk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlTGFtcCgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi50b2dnbGVMYW1wKCk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlTGVucygpOiB2b2lkIHtcbiAgICAgICAgc2VsZi50b2dnbGVMZW5zKCk7XG4gICAgICB9LFxuICAgICAgcGluT3B0aW9uKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5waW5PcHRpb24ob3B0aW9uSW5kZXgpO1xuICAgICAgfSxcbiAgICAgIG5leHRDYXNlKCk6IHZvaWQge1xuICAgICAgICBzZWxmLm5leHRDYXNlKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuZG9jdW1lbnQuZm9udHMucmVhZHkuZmluYWxseSgoKSA9PiB7XG4gIG5ldyBMZXhpY29uRXZpZGVuY2VEZXNrKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFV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
