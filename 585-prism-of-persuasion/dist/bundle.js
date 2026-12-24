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

  // ../tmp/pf-build-phaser-shim-IvM9Ov/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-IvM9Ov/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/cases.ts
  var VERDICT_OPTIONS = [
    {
      id: "balanced",
      title: "Ethically Balanced Persuasion",
      subtitle: "Combines credible voices, human stakes, and verifiable evidence.",
      tag: "APPROVED \xB7 ETHICAL"
    },
    {
      id: "fear_mongering",
      title: "Fear-Mongering Trap",
      subtitle: "Overloads panic and emotional dread with zero logical evidence.",
      tag: "FLAGGED \xB7 HIGH PATHOS"
    },
    {
      id: "hype_mirage",
      title: "Hype Mirage",
      subtitle: "Flashy buzzwords, celebrity glitz, and FOMO with no real data.",
      tag: "FLAGGED \xB7 ZERO LOGOS"
    },
    {
      id: "false_authority",
      title: "False Authority",
      subtitle: "Leans almost entirely on prestige and status titles without proof.",
      tag: "FLAGGED \xB7 ALL ETHOS"
    }
  ];
  var CAMPAIGN_CASES = [
    {
      id: "case-01-harborview",
      caseNumber: 1,
      title: "Harborview Clean Water Initiative",
      sourceType: "Civic Town Hall Speech",
      difficulty: "Tutorial",
      timeLimit: 75,
      briefing: "A municipal water proposal presented to city residents. Tag each excerpt into Ethos (Credibility), Pathos (Emotion), or Logos (Logic/Data), then advise the board.",
      segments: [
        {
          id: "c1-s1",
          text: "\u201CAs Harborview\u2019s chief hydrologist for 18 years, I have personally audited every watershed station in our district.\u201D",
          appeal: "ethos",
          cue: "Professional credentials & experience",
          explanation: "ETHOS \u2014 Establishes speaker credibility through 18 years of direct hydrological expertise."
        },
        {
          id: "c1-s2",
          text: "\u201CIndependent lab tests confirm permeable storm drains cut harbor runoff pollutants by 42% within two seasons.\u201D",
          appeal: "logos",
          cue: "Independent lab statistics",
          explanation: "LOGOS \u2014 Uses measurable, verifiable lab data (42% reduction) to support the claim."
        },
        {
          id: "c1-s3",
          text: "\u201COur children deserve to splash along a clear, safe shoreline just like the generations who grew up here before us.\u201D",
          appeal: "pathos",
          cue: "Shared community warmth & family values",
          explanation: "PATHOS \u2014 Connects emotionally to listeners\u2019 care for children and neighborhood heritage."
        },
        {
          id: "c1-s4",
          text: "\u201CAt $1.40 per household monthly, upgrading now prevents an estimated $11 million in emergency flood repairs.\u201D",
          appeal: "logos",
          cue: "Cost-benefit financial comparison",
          explanation: "LOGOS \u2014 Presents a logical cost-benefit calculation comparing monthly cost to long-term savings."
        }
      ],
      correctVerdict: "balanced",
      verdictExplanation: "This civic speech blends verified expert credibility (Ethos), authentic community care (Pathos), and concrete lab/budget evidence (Logos) \u2014 a model of ethical persuasion."
    },
    {
      id: "case-02-voltpulse",
      caseNumber: 2,
      title: "VoltPulse Ultra-Sleep Patch",
      sourceType: "Futuristic Tech Startup Ad",
      difficulty: "Standard",
      timeLimit: 70,
      briefing: "A glossy launch commercial for a wearable \u201Cinstant rest\u201D patch. Dissect the claims carefully\u2014look for whether any real testing backs up the buzz.",
      segments: [
        {
          id: "c2-s1",
          text: "\u201CDon\u2019t wake up groggy while your rivals sprint ahead\u2014feel superhuman energy from sunrise to midnight!\u201D",
          appeal: "pathos",
          cue: "FOMO & aspirational excitement",
          explanation: "PATHOS \u2014 Triggers fear of missing out and excitement without offering factual proof."
        },
        {
          id: "c2-s2",
          text: "\u201CEndorsed by viral lifestyle icon Kaelen Vance and featured backstage at the Neon Summit.\u201D",
          appeal: "ethos",
          cue: "Celebrity & event endorsement",
          explanation: "ETHOS \u2014 Borrows social credibility from a famous personality rather than scientific study."
        },
        {
          id: "c2-s3",
          text: "\u201CImagine tossing your alarm clock forever and floating through every morning like a champion!\u201D",
          appeal: "pathos",
          cue: "Vivid daydream imagery",
          explanation: "PATHOS \u2014 Paints an idealized emotional fantasy instead of explaining how the patch works."
        },
        {
          id: "c2-s4",
          text: "\u201CCreated by the visionary founders of NeoVibe Studios, winners of the Style Disruptor Trophy.\u201D",
          appeal: "ethos",
          cue: "Founder prestige & design awards",
          explanation: "ETHOS \u2014 Highlights glamorous startup awards unrelated to sleep medicine or health safety."
        },
        {
          id: "c2-s5",
          text: "\u201CExhausted nights are stealing your joy\u2014grab our limited-edition launch pack before tonight\u2019s countdown hits zero!\u201D",
          appeal: "pathos",
          cue: "Urgency & emotional guilt",
          explanation: "PATHOS \u2014 Uses artificial scarcity and emotional pressure to rush a purchase decision."
        }
      ],
      correctVerdict: "hype_mirage",
      verdictExplanation: "Classic Hype Mirage: VoltPulse combines flashy celebrity Ethos with heavy FOMO Pathos, but provides ZERO Logos\u2014no clinical trials, sleep metrics, or safety data."
    },
    {
      id: "case-03-shadowgrid",
      caseNumber: 3,
      title: "ShadowGrid Home Fortress",
      sourceType: "Late-Night Broadcast Ad",
      difficulty: "Standard",
      timeLimit: 65,
      briefing: "A high-volume security subscription ad airing during evening news breaks. Watch how the prism fulcrum tilts as you sort each line.",
      segments: [
        {
          id: "c3-s1",
          text: "\u201CEvery single unguarded second after sundown is an open invitation to unseen intruders.\u201D",
          appeal: "pathos",
          cue: "Dramatic threat & anxiety",
          explanation: "PATHOS \u2014 Amplifies nighttime dread using alarming language with no crime statistics."
        },
        {
          id: "c3-s2",
          text: "\u201CCould your quiet street be the next headline? Don\u2019t wait until a siren wakes your family.\u201D",
          appeal: "pathos",
          cue: "Panic about family safety",
          explanation: "PATHOS \u2014 Exploits parental fear with a terrifying hypothetical rather than real risk data."
        },
        {
          id: "c3-s3",
          text: "\u201CShadowGrid is recommended by the Concerned Neighbors Alliance of Westbridge.\u201D",
          appeal: "ethos",
          cue: "Community group endorsement",
          explanation: "ETHOS \u2014 Cites a named neighborhood group to project trustworthiness."
        },
        {
          id: "c3-s4",
          text: "\u201CShadows move faster than you think\u2014one careless night can shatter your peace forever.\u201D",
          appeal: "pathos",
          cue: "Catastrophic fear-mongering",
          explanation: "PATHOS \u2014 Uses ominous, catastrophic imagery designed to bypass calm logical evaluation."
        },
        {
          id: "c3-s5",
          text: "\u201CAct before midnight or lie awake wondering what is lurking beyond your porch light.\u201D",
          appeal: "pathos",
          cue: "Fear-driven deadline pressure",
          explanation: "PATHOS \u2014 Weaponizes insomnia and dread to force an immediate emotional reaction."
        }
      ],
      correctVerdict: "fear_mongering",
      verdictExplanation: "Fear-Mongering Trap: 4 out of 5 segments hammer anxiety and catastrophe (extreme Pathos) with zero Logos\u2014no actual burglary rates, response-time data, or independent testing."
    },
    {
      id: "case-04-solarrail",
      caseNumber: 4,
      title: "Metro Solar-Rail Corridor",
      sourceType: "Regional Civic Address",
      difficulty: "Advanced",
      timeLimit: 65,
      briefing: "A regional transit board speech advocating for an electric commuter rail line. Evaluate whether the persuasive streams stay in healthy equilibrium.",
      segments: [
        {
          id: "c4-s1",
          text: "\u201CPeer-reviewed traffic simulations show the corridor cuts average rush-hour commutes by 28 minutes each way.\u201D",
          appeal: "logos",
          cue: "Peer-reviewed traffic modeling",
          explanation: "LOGOS \u2014 Provides concrete, testable commute-time data from traffic simulations."
        },
        {
          id: "c4-s2",
          text: "\u201COur engineering consortium has delivered four zero-overrun public rail lines audited by the Civic Transit Commission.\u201D",
          appeal: "ethos",
          cue: "Verified track record & public audit",
          explanation: "ETHOS \u2014 Demonstrates competence and accountability through audited past performance."
        },
        {
          id: "c4-s3",
          text: "\u201CThat means parents sitting at dinner tables helping with homework instead of staring at brake lights.\u201D",
          appeal: "pathos",
          cue: "Relatable everyday family impact",
          explanation: "PATHOS \u2014 Translates time savings into meaningful human moments with family."
        },
        {
          id: "c4-s4",
          text: "\u201CSolar-powered trains will offset 14,000 metric tons of carbon annually\u2014equivalent to removing 3,100 cars.\u201D",
          appeal: "logos",
          cue: "Quantified environmental metrics",
          explanation: "LOGOS \u2014 Uses clear environmental math and an understandable unit comparison."
        },
        {
          id: "c4-s5",
          text: "\u201CEvery contract ledger and safety inspection report is published online for any resident to verify.\u201D",
          appeal: "ethos",
          cue: "Radical institutional transparency",
          explanation: "ETHOS \u2014 Builds earned trust by inviting open public verification."
        }
      ],
      correctVerdict: "balanced",
      verdictExplanation: "Ethically Balanced Persuasion: Audited credibility (Ethos), tangible commute & emissions data (Logos), and relatable daily life benefits (Pathos) reinforce each other responsibly."
    },
    {
      id: "case-05-apexbio",
      caseNumber: 5,
      title: "ApexBio Longevity Elixir",
      sourceType: "Executive Keynote Promo",
      difficulty: "Advanced",
      timeLimit: 60,
      briefing: "A sleek biotech promotional reel packed with impressive-sounding titles. Sort carefully\u2014prestigious credentials alone are not scientific proof!",
      segments: [
        {
          id: "c5-s1",
          text: "\u201CDeveloped under the personal direction of billionaire founder Marcus Sterling, named Innovator of the Decade.\u201D",
          appeal: "ethos",
          cue: "Founder wealth & prestige title",
          explanation: "ETHOS \u2014 Appeals to celebrity executive status rather than clinical evidence."
        },
        {
          id: "c5-s2",
          text: "\u201CEndorsed by our Exclusive Advisory Council of twelve luxury wellness ambassadors and keynote speakers.\u201D",
          appeal: "ethos",
          cue: "Prestigious-sounding council",
          explanation: "ETHOS \u2014 Uses impressive titles (\u201Cadvisory council\u201D) without independent medical verification."
        },
        {
          id: "c5-s3",
          text: "\u201CFeatured on the cover of three international luxury lifestyle magazines this quarter alone.\u201D",
          appeal: "ethos",
          cue: "Media prestige & social proof",
          explanation: "ETHOS \u2014 Confuses glossy magazine publicity with peer-reviewed scientific credibility."
        },
        {
          id: "c5-s4",
          text: "\u201CStep into an elite inner circle that refuses to settle for ordinary aging.\u201D",
          appeal: "pathos",
          cue: "Status aspiration & exclusivity",
          explanation: "PATHOS \u2014 Appeals to pride and the emotional desire to feel elite and ageless."
        },
        {
          id: "c5-s5",
          text: "\u201CBacked by the prestigious 20-year heritage of the Sterling Luxury Holdings brand.\u201D",
          appeal: "ethos",
          cue: "Corporate brand heritage",
          explanation: "ETHOS \u2014 Relies on brand age and prestige instead of ingredient data or trial results."
        }
      ],
      correctVerdict: "false_authority",
      verdictExplanation: "False Authority: The campaign piles on 4 status-heavy Ethos claims (founders, magazine covers, VIP councils) with ZERO Logos\u2014no clinical trials, dosage facts, or peer-reviewed results."
    },
    {
      id: "case-06-novamind",
      caseNumber: 6,
      title: "NovaMind AI Tutor Pro",
      sourceType: "Futuristic EdTech Launch Ad",
      difficulty: "Master",
      timeLimit: 60,
      briefing: "Final Board Showdown! A futuristic education startup promises miraculous grades. Separate authentic logic from buzzword hype and status drops.",
      segments: [
        {
          id: "c6-s1",
          text: "\u201CBuilt by Silicon Spire visionaries voted Most Exciting Future Brand at the Tech Gala.\u201D",
          appeal: "ethos",
          cue: "Industry gala popularity award",
          explanation: "ETHOS \u2014 Uses a flashy popularity trophy as a stand-in for educational credibility."
        },
        {
          id: "c6-s2",
          text: "\u201CDon\u2019t let your student get left behind while classmates rocket into the future without them!\u201D",
          appeal: "pathos",
          cue: "Parental anxiety & FOMO",
          explanation: "PATHOS \u2014 Pressures families with fear of falling behind rather than learning outcomes."
        },
        {
          id: "c6-s3",
          text: "\u201CTop gaming streamer NovaK calls it the ultimate brain-upgrade hack for busy students.\u201D",
          appeal: "ethos",
          cue: "Influencer endorsement",
          explanation: "ETHOS \u2014 Relies on an entertainer\u2019s popularity instead of educator or student-outcome evidence."
        },
        {
          id: "c6-s4",
          text: "\u201CPicture effortless straight-A report cards and stress-free nights filled with triumphant smiles.\u201D",
          appeal: "pathos",
          cue: "Idealized emotional promise",
          explanation: "PATHOS \u2014 Sells a dreamy emotional outcome without explaining how actual learning occurs."
        },
        {
          id: "c6-s5",
          text: "\u201CJoin the unstoppable wave of next-gen achievers before our founding-member doors close forever!\u201D",
          appeal: "pathos",
          cue: "Bandwagon hype & scarcity",
          explanation: "PATHOS \u2014 Combines bandwagon pressure and artificial scarcity to rush sign-ups."
        },
        {
          id: "c6-s6",
          text: "\u201CTrusted by over forty celebrity podcasters who talk about productivity every single week.\u201D",
          appeal: "ethos",
          cue: "Celebrity social proof",
          explanation: "ETHOS \u2014 Cites famous podcasters rather than classroom trials, test scores, or teacher reviews."
        }
      ],
      correctVerdict: "hype_mirage",
      verdictExplanation: "Hype Mirage Exposed! NovaMind stacks flashy influencer Ethos and FOMO-driven Pathos to sound futuristic, while offering ZERO Logos\u2014no independent learning gains, curriculum benchmarks, or classroom data."
    }
  ];

  // src/boardScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var APPEAL_COLORS = {
    ethos: { main: 16103470, light: 16770457, hex: "#f5b82e" },
    pathos: { main: 16007006, light: 16752304, hex: "#f43f5e" },
    logos: { main: 448214, light: 10090239, hex: "#06d6d6" }
  };
  var BoardScene = class extends import_phaser.default.Scene {
    callbacks;
    bgImage;
    fulcrumSprite;
    prismSprites;
    streamGfx;
    fulcrumGfx;
    fxGfx;
    meters = { ethos: 0, pathos: 0, logos: 0 };
    hoverAppeal = null;
    imbalanceActive = false;
    isBalanced = false;
    elapsed = 0;
    fulcrumX = 640;
    fulcrumY = 210;
    fulcrumRadius = 64;
    currentTilt = 0;
    targetTilt = 0;
    shakeTimer = 0;
    prismPositions = {
      ethos: { appeal: "ethos", x: 300, y: 340, radius: 48 },
      pathos: { appeal: "pathos", x: 640, y: 380, radius: 48 },
      logos: { appeal: "logos", x: 980, y: 340, radius: 48 }
    };
    prismPulse = { ethos: 0, pathos: 0, logos: 0 };
    beamParticles = [];
    burstParticles = [];
    resizeHandler;
    constructor(callbacks) {
      super({ key: "BoardScene" });
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("studio_board", "assets/backgrounds/studio_board.png");
      this.load.image("prism_ethos", "assets/sprites/prism_ethos.png");
      this.load.image("prism_pathos", "assets/sprites/prism_pathos.png");
      this.load.image("prism_logos", "assets/sprites/prism_logos.png");
      this.load.image("fulcrum_core", "assets/sprites/fulcrum_core.png");
    }
    create() {
      this.elapsed = 0;
      this.currentTilt = 0;
      this.targetTilt = 0;
      this.shakeTimer = 0;
      this.burstParticles = [];
      this.initBeamParticles();
      this.bgImage = this.add.image(0, 0, "studio_board").setOrigin(0.5, 0.5).setDepth(0);
      this.streamGfx = this.add.graphics().setDepth(2);
      this.fulcrumSprite = this.add.image(0, 0, "fulcrum_core").setOrigin(0.5, 0.5).setDepth(5);
      this.fulcrumGfx = this.add.graphics().setDepth(6);
      this.prismSprites = {
        ethos: this.add.image(0, 0, "prism_ethos").setOrigin(0.5, 0.5).setDepth(7),
        pathos: this.add.image(0, 0, "prism_pathos").setOrigin(0.5, 0.5).setDepth(7),
        logos: this.add.image(0, 0, "prism_logos").setOrigin(0.5, 0.5).setDepth(7)
      };
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        const sprite = this.prismSprites[appeal];
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerover", () => {
          this.hoverAppeal = appeal;
        });
        sprite.on("pointerout", () => {
          if (this.hoverAppeal === appeal) this.hoverAppeal = null;
        });
        sprite.on("pointerdown", () => {
          this.callbacks.onPrismClick(appeal);
        });
      });
      this.fxGfx = this.add.graphics().setDepth(10);
      this.layoutBoard(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutBoard(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.callbacks.onReady();
    }
    initBeamParticles() {
      this.beamParticles = [];
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        for (let i = 0; i < 6; i++) {
          this.beamParticles.push({
            appeal,
            t: i / 6,
            speed: 0.36 + i % 3 * 0.08,
            size: 3 + i % 2 * 1.5
          });
        }
      });
    }
    layoutBoard(width, height) {
      if (!this.bgImage || !this.fulcrumSprite || !this.prismSprites) return;
      const w = Math.max(width, 320);
      const h = Math.max(height, 300);
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const compact = h < 480;
      const topSafe = compact ? 46 : 64;
      const bottomDock = compact ? 132 : Math.min(228, Math.max(185, h * 0.31));
      const arenaTop = topSafe;
      const arenaH = Math.max(150, h - topSafe - bottomDock);
      this.fulcrumX = w * 0.5;
      this.fulcrumY = arenaTop + arenaH * (compact ? 0.34 : 0.35);
      const fulcrumDisplay = Math.min(compact ? 94 : 152, arenaH * 0.44, w * 0.16);
      this.fulcrumRadius = fulcrumDisplay * 0.5;
      this.fulcrumSprite.setPosition(this.fulcrumX, this.fulcrumY).setScale(fulcrumDisplay / 320);
      const prismDisplay = Math.min(compact ? 64 : 104, arenaH * 0.3, w * 0.12);
      const prismScale = prismDisplay / 248;
      const spreadX = Math.min(w * 0.3, compact ? 225 : 320);
      const sideY = arenaTop + arenaH * (compact ? 0.56 : 0.55);
      const centerY = arenaTop + arenaH * (compact ? 0.7 : 0.68);
      const coords = {
        ethos: { x: this.fulcrumX - spreadX, y: sideY },
        pathos: { x: this.fulcrumX, y: centerY },
        logos: { x: this.fulcrumX + spreadX, y: sideY }
      };
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        const { x, y } = coords[appeal];
        this.prismSprites[appeal].setPosition(x, y).setScale(prismScale);
        this.prismPositions[appeal] = {
          appeal,
          x,
          y,
          radius: prismDisplay * 0.55
        };
      });
      this.callbacks.onLayoutChange(this.prismPositions, {
        x: this.fulcrumX,
        y: this.fulcrumY,
        radius: this.fulcrumRadius
      });
    }
    setMeters(meters, imbalanceActive, isBalanced) {
      this.meters = { ...meters };
      this.imbalanceActive = imbalanceActive;
      this.isBalanced = isBalanced;
      const total = meters.ethos + meters.pathos + meters.logos;
      if (total === 0) {
        this.targetTilt = 0;
      } else {
        const lrDiff = (meters.logos - meters.ethos) / Math.max(2, total);
        const pathosBias = meters.pathos > 0 && meters.logos === 0 ? -0.22 : 0;
        this.targetTilt = import_phaser.default.Math.Clamp(lrDiff * 0.65 + pathosBias, -0.42, 0.42);
      }
    }
    setHoverAppeal(appeal) {
      this.hoverAppeal = appeal;
    }
    triggerTagFeedback(appeal, correct) {
      this.prismPulse[appeal] = 1;
      const pos = this.prismPositions[appeal];
      const col = correct ? APPEAL_COLORS[appeal].main : 16733525;
      const count = correct ? 22 : 12;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.35;
        const spd = correct ? 90 + Math.random() * 140 : 60 + Math.random() * 80;
        this.burstParticles.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          color: i % 3 === 0 ? 16777215 : col,
          size: correct ? 3 + Math.random() * 3 : 2.5
        });
      }
      if (correct) {
        for (let i = 0; i < 12; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 45 + Math.random() * 90;
          this.burstParticles.push({
            x: this.fulcrumX,
            y: this.fulcrumY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.4 + Math.random() * 0.2,
            color: APPEAL_COLORS[appeal].light,
            size: 2.5 + Math.random() * 2
          });
        }
      } else {
        this.shakeTimer = 0.28;
      }
    }
    triggerImbalanceShockwave() {
      this.shakeTimer = 0.38;
      for (let i = 0; i < 24; i++) {
        const ang = Math.PI * 2 * i / 24;
        const spd = 110 + Math.random() * 70;
        this.burstParticles.push({
          x: this.fulcrumX,
          y: this.fulcrumY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.55,
          color: 16007006,
          size: 3.5
        });
      }
    }
    stepVisuals(dt) {
      this.elapsed += dt;
      const wobble = this.imbalanceActive ? Math.sin(this.elapsed * 9) * 0.06 : Math.sin(this.elapsed * 1.8) * 0.015;
      this.currentTilt = import_phaser.default.Math.Linear(this.currentTilt, this.targetTilt + wobble, Math.min(1, dt * 6));
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        this.prismPulse[appeal] = Math.max(0, this.prismPulse[appeal] - dt * 2.4);
        const sprite = this.prismSprites[appeal];
        if (!sprite) return;
        const pos = this.prismPositions[appeal];
        const baseScale = pos.radius / 0.55 / 248;
        const hoverBoost = this.hoverAppeal === appeal ? 1.1 : 1;
        const pulseBoost = 1 + this.prismPulse[appeal] * 0.16;
        const breathe = 1 + Math.sin(this.elapsed * 2.4 + (appeal === "ethos" ? 0 : appeal === "pathos" ? 2 : 4)) * 0.02;
        sprite.setScale(baseScale * hoverBoost * pulseBoost * breathe);
      });
      if (this.fulcrumSprite) {
        const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 8 * (this.shakeTimer / 0.35) : 0;
        const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 6 * (this.shakeTimer / 0.35) : 0;
        this.fulcrumSprite.setPosition(this.fulcrumX + shakeX, this.fulcrumY + shakeY);
        this.fulcrumSprite.setRotation(this.currentTilt * 0.5);
      }
      for (const p of this.beamParticles) {
        const charge = this.meters[p.appeal];
        const speedMul = 0.55 + Math.min(charge, 4) * 0.35;
        p.t = (p.t + dt * p.speed * speedMul) % 1;
      }
      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const bp = this.burstParticles[i];
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          this.burstParticles.splice(i, 1);
        } else {
          bp.x += bp.vx * dt;
          bp.y += bp.vy * dt;
          bp.vx *= 0.94;
          bp.vy *= 0.94;
        }
      }
      this.drawStreamsAndRings();
      this.drawFulcrumOverlay();
      this.drawBurstParticles();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepVisuals(dt);
    }
    drawStreamsAndRings() {
      if (!this.streamGfx) return;
      const g = this.streamGfx;
      g.clear();
      const ringR = this.fulcrumRadius * 1.42;
      const ringColor = this.imbalanceActive ? 16007006 : this.isBalanced ? 3462041 : 16103470;
      const ringAlpha = this.imbalanceActive ? 0.35 + Math.sin(this.elapsed * 8) * 0.25 : this.isBalanced ? 0.42 + Math.sin(this.elapsed * 3) * 0.12 : 0.18;
      g.lineStyle(this.imbalanceActive ? 3 : 2, ringColor, ringAlpha);
      g.strokeCircle(this.fulcrumX, this.fulcrumY, ringR);
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        const pos = this.prismPositions[appeal];
        const charge = this.meters[appeal];
        const col = APPEAL_COLORS[appeal];
        const isHovered = this.hoverAppeal === appeal;
        const haloAlpha = isHovered ? 0.36 : 0.12 + Math.min(charge, 4) * 0.06 + this.prismPulse[appeal] * 0.25;
        g.fillStyle(col.main, haloAlpha);
        g.fillCircle(pos.x, pos.y, pos.radius * (isHovered ? 1.32 : 1.12));
        if (isHovered) {
          g.lineStyle(3, col.light, 0.9);
          g.strokeCircle(pos.x, pos.y, pos.radius * 1.18);
        }
        const midX = (pos.x + this.fulcrumX) * 0.5;
        const midY = (pos.y + this.fulcrumY) * 0.5 - (appeal === "pathos" ? 0 : 28);
        const baseWidth = 2.5 + Math.min(charge, 4) * 2.2 + this.prismPulse[appeal] * 4;
        const baseAlpha = charge > 0 ? 0.45 + Math.min(charge, 4) * 0.12 : 0.16;
        g.lineStyle(baseWidth * 2.6, col.main, baseAlpha * 0.32);
        this.strokeQuadCurve(g, pos.x, pos.y, midX, midY, this.fulcrumX, this.fulcrumY);
        g.lineStyle(baseWidth, col.light, baseAlpha * 0.9);
        this.strokeQuadCurve(g, pos.x, pos.y, midX, midY, this.fulcrumX, this.fulcrumY);
      });
      for (const p of this.beamParticles) {
        const charge = this.meters[p.appeal];
        const pos = this.prismPositions[p.appeal];
        const midX = (pos.x + this.fulcrumX) * 0.5;
        const midY = (pos.y + this.fulcrumY) * 0.5 - (p.appeal === "pathos" ? 0 : 28);
        const t = p.t;
        const inv = 1 - t;
        const x = inv * inv * pos.x + 2 * inv * t * midX + t * t * this.fulcrumX;
        const y = inv * inv * pos.y + 2 * inv * t * midY + t * t * this.fulcrumY;
        const alpha = charge > 0 ? 0.85 : 0.25;
        g.fillStyle(APPEAL_COLORS[p.appeal].light, alpha);
        g.fillCircle(x, y, p.size + Math.min(charge, 3) * 0.55);
      }
    }
    strokeQuadCurve(g, x0, y0, cx, cy, x1, y1) {
      const steps = 14;
      g.beginPath();
      g.moveTo(x0, y0);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const inv = 1 - t;
        const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
        const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
        g.lineTo(x, y);
      }
      g.strokePath();
    }
    drawFulcrumOverlay() {
      if (!this.fulcrumGfx) return;
      const g = this.fulcrumGfx;
      g.clear();
      const beamHalf = this.fulcrumRadius * 1.28;
      const cos = Math.cos(this.currentTilt);
      const sin = Math.sin(this.currentTilt);
      const lx = this.fulcrumX - cos * beamHalf;
      const ly = this.fulcrumY - sin * beamHalf;
      const rx = this.fulcrumX + cos * beamHalf;
      const ry = this.fulcrumY + sin * beamHalf;
      g.lineStyle(8, 725536, 0.75);
      g.lineBetween(lx, ly, rx, ry);
      const beamColor = this.imbalanceActive ? 16007006 : this.isBalanced ? 3462041 : 14860917;
      g.lineStyle(4, beamColor, 0.95);
      g.lineBetween(lx, ly, rx, ry);
      g.fillStyle(APPEAL_COLORS.ethos.main, 0.95);
      g.fillCircle(lx, ly, 6);
      g.fillStyle(APPEAL_COLORS.logos.main, 0.95);
      g.fillCircle(rx, ry, 6);
      g.fillStyle(beamColor, 1);
      g.fillCircle(this.fulcrumX, this.fulcrumY, 6);
    }
    drawBurstParticles() {
      if (!this.fxGfx) return;
      const g = this.fxGfx;
      g.clear();
      for (const bp of this.burstParticles) {
        const alpha = 1 - bp.life / bp.maxLife;
        g.fillStyle(bp.color, alpha);
        g.fillCircle(bp.x, bp.y, bp.size * (0.6 + alpha * 0.5));
      }
    }
    getPrismPositions() {
      return this.prismPositions;
    }
  };

  // src/uiManager.ts
  var APPEAL_META = {
    ethos: { label: "ETHOS", sub: "Credibility", key: "1", colorClass: "ethos" },
    pathos: { label: "PATHOS", sub: "Emotion", key: "2", colorClass: "pathos" },
    logos: { label: "LOGOS", sub: "Logic / Data", key: "3", colorClass: "logos" }
  };
  var UIManager = class {
    root;
    cb;
    titleOverlay;
    startBtn;
    timedToggle;
    timedMode = true;
    hudBar;
    hudCase;
    hudTitle;
    hudBalance;
    hudTimer;
    hudScore;
    hudAcc;
    pauseBtn;
    muteBtn;
    helpBtn;
    prismLabelsLayer;
    prismBadges;
    prismCounts;
    prismFills;
    feedbackToast;
    toastTimer = null;
    dock;
    dockBriefing;
    dockCards;
    pauseOverlay;
    helpOverlay;
    verdictOverlay;
    debriefOverlay;
    gameoverOverlay;
    prismPositions = null;
    draggingSegmentId = null;
    dragGhost = null;
    lastDragHover = null;
    isCoarsePointer = false;
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
      this.isCoarsePointer = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
      this.buildDOM();
      this.bindGlobalDrag();
    }
    buildDOM() {
      this.root.innerHTML = `
      <!-- Top Civic Studio HUD -->
      <header class="hud-bar hidden" id="hud-bar">
        <div class="hud-left">
          <span class="hud-pill" id="hud-case">CASE 01/06</span>
          <span class="hud-campaign-title" id="hud-title">Harborview Clean Water</span>
        </div>
        <div class="hud-center">
          <div class="balance-badge neutral" id="hud-balance">CALIBRATING PRISM</div>
          <div class="timer-pill" id="hud-timer">01:15</div>
        </div>
        <div class="hud-right">
          <div class="stat-chip"><span class="stat-lbl">SCORE</span><strong id="hud-score">0</strong></div>
          <div class="stat-chip"><span class="stat-lbl">ACC</span><strong id="hud-acc">100%</strong></div>
          <button class="icon-btn" id="btn-pause" title="Pause / Review (P)" aria-label="Pause">\u23F8</button>
          <button class="icon-btn" id="btn-mute" title="Toggle Audio" aria-label="Toggle Audio">\u{1F50A}</button>
          <button class="icon-btn" id="btn-help" title="Rhetorical Guide" aria-label="Rhetorical Guide">?</button>
        </div>
      </header>

      <!-- Synced Prism Badges positioned beneath each Phaser Prism -->
      <div class="prism-labels-layer hidden" id="prism-labels-layer">
        ${["ethos", "pathos", "logos"].map(
        (a) => `
          <button class="prism-badge ${a}" data-appeal="${a}" id="prism-badge-${a}">
            <div class="prism-badge-top">
              <span class="prism-name">${APPEAL_META[a].label}</span>
              <span class="prism-sub">${APPEAL_META[a].sub}</span>
              <span class="prism-key">${this.isCoarsePointer ? "TAP" : "[" + APPEAL_META[a].key + "]"}</span>
            </div>
            <div class="prism-meter-track">
              <div class="prism-meter-fill ${a}" id="prism-fill-${a}" style="width:0%"></div>
            </div>
            <div class="prism-count" id="prism-count-${a}">0 streams</div>
          </button>`
      ).join("")}
      </div>

      <!-- Immediate Feedback Toast -->
      <div class="feedback-toast hidden" id="feedback-toast"></div>

      <!-- Bottom Excerpt Sorting Dock -->
      <section class="excerpt-dock hidden" id="excerpt-dock">
        <div class="dock-header">
          <span class="dock-briefing" id="dock-briefing"></span>
          <span class="dock-hint" id="dock-hint">${this.isCoarsePointer ? "Drag or tap a card, then tap a Prism" : "Drag card to a Prism, or click card + press [1] Ethos \xB7 [2] Pathos \xB7 [3] Logos"}</span>
        </div>
        <div class="dock-cards" id="dock-cards"></div>
      </section>

      <!-- Title Overlay (transparent over live animated Phaser board) -->
      <div class="modal-backdrop title-backdrop" id="title-overlay">
        <div class="studio-panel title-panel">
          <div class="civic-eyebrow">CIVIC AD-REVIEW BOARD \xB7 ANALYST TERMINAL</div>
          <h1 class="game-title">PRISM OF PERSUASION</h1>
          <p class="title-sub">
            Dissect speeches and futuristic product ads into three glowing rhetorical streams\u2014spot ethical balance vs. manipulative extremes.
          </p>
          <div class="appeal-legend">
            <div class="legend-item ethos">
              <strong>ETHOS</strong>
              <span>Credibility, credentials &amp; authority</span>
            </div>
            <div class="legend-item pathos">
              <strong>PATHOS</strong>
              <span>Emotion, fear, pride &amp; urgency</span>
            </div>
            <div class="legend-item logos">
              <strong>LOGOS</strong>
              <span>Data, lab tests &amp; logical proof</span>
            </div>
          </div>
          <div class="title-controls">
            <button class="mode-toggle active" id="btn-timed-toggle">
              \u23F1 Timed Pressure: ON
            </button>
            <button class="primary-btn" id="btn-start" disabled>
              LOADING STUDIO...
            </button>
          </div>
        </div>
      </div>

      <!-- Pause / Review Overlay -->
      <div class="modal-backdrop hidden" id="pause-overlay">
        <div class="studio-panel compact-panel">
          <div class="civic-eyebrow">ANALYSIS PAUSED</div>
          <h2 class="panel-title">Review Mode</h2>
          <p class="panel-copy">Take a breather and review the three rhetorical pillars before resuming your live board audit.</p>
          <div class="appeal-legend compact">
            <div class="legend-item ethos"><strong>ETHOS</strong><span>Who is speaking &amp; why trust them?</span></div>
            <div class="legend-item pathos"><strong>PATHOS</strong><span>What emotion is being triggered?</span></div>
            <div class="legend-item logos"><strong>LOGOS</strong><span>What verifiable data or math is cited?</span></div>
          </div>
          <div class="panel-actions">
            <button class="primary-btn" id="btn-resume">RESUME ANALYSIS</button>
          </div>
        </div>
      </div>

      <!-- Quick Guide Overlay -->
      <div class="modal-backdrop hidden" id="help-overlay">
        <div class="studio-panel compact-panel">
          <div class="civic-eyebrow">ANALYST FIELD GUIDE</div>
          <h2 class="panel-title">Spotting Manipulative Extremes</h2>
          <ul class="guide-list">
            <li><strong class="txt-balanced">Ethically Balanced:</strong> Blends credible Ethos, human Pathos, and real Logos data.</li>
            <li><strong class="txt-pathos">Fear-Mongering Trap:</strong> Overloads panic and dread with zero Logos evidence.</li>
            <li><strong class="txt-logos">Hype Mirage:</strong> Flashy buzzwords, FOMO, and celebrity endorsements with no real data.</li>
            <li><strong class="txt-ethos">False Authority:</strong> Stacks prestigious titles and VIP status with zero proof.</li>
          </ul>
          <div class="panel-actions">
            <button class="primary-btn" id="btn-close-help">GOT IT</button>
          </div>
        </div>
      </div>

      <!-- Board Review Verdict Overlay -->
      <div class="modal-backdrop hidden" id="verdict-overlay"></div>

      <!-- Case Debrief Overlay -->
      <div class="modal-backdrop hidden" id="debrief-overlay"></div>

      <!-- Final Certification / Game Over Overlay -->
      <div class="modal-backdrop hidden" id="gameover-overlay"></div>
    `;
      this.titleOverlay = this.q("#title-overlay");
      this.startBtn = this.q("#btn-start");
      this.timedToggle = this.q("#btn-timed-toggle");
      this.hudBar = this.q("#hud-bar");
      this.hudCase = this.q("#hud-case");
      this.hudTitle = this.q("#hud-title");
      this.hudBalance = this.q("#hud-balance");
      this.hudTimer = this.q("#hud-timer");
      this.hudScore = this.q("#hud-score");
      this.hudAcc = this.q("#hud-acc");
      this.pauseBtn = this.q("#btn-pause");
      this.muteBtn = this.q("#btn-mute");
      this.helpBtn = this.q("#btn-help");
      this.prismLabelsLayer = this.q("#prism-labels-layer");
      this.prismBadges = {
        ethos: this.q("#prism-badge-ethos"),
        pathos: this.q("#prism-badge-pathos"),
        logos: this.q("#prism-badge-logos")
      };
      this.prismCounts = {
        ethos: this.q("#prism-count-ethos"),
        pathos: this.q("#prism-count-pathos"),
        logos: this.q("#prism-count-logos")
      };
      this.prismFills = {
        ethos: this.q("#prism-fill-ethos"),
        pathos: this.q("#prism-fill-pathos"),
        logos: this.q("#prism-fill-logos")
      };
      this.feedbackToast = this.q("#feedback-toast");
      this.dock = this.q("#excerpt-dock");
      this.dockBriefing = this.q("#dock-briefing");
      this.dockCards = this.q("#dock-cards");
      this.pauseOverlay = this.q("#pause-overlay");
      this.helpOverlay = this.q("#help-overlay");
      this.verdictOverlay = this.q("#verdict-overlay");
      this.debriefOverlay = this.q("#debrief-overlay");
      this.gameoverOverlay = this.q("#gameover-overlay");
      this.timedToggle.addEventListener("click", () => {
        this.timedMode = !this.timedMode;
        this.timedToggle.classList.toggle("active", this.timedMode);
        this.timedToggle.textContent = this.timedMode ? "\u23F1 Timed Pressure: ON" : "\u23F1 Timed Pressure: OFF (Relaxed)";
      });
      this.startBtn.addEventListener("click", () => {
        if (this.startBtn.disabled) return;
        this.cb.onStartGame(this.timedMode);
      });
      this.pauseBtn.addEventListener("click", () => this.cb.onTogglePause());
      this.q("#btn-resume").addEventListener("click", () => this.cb.onTogglePause());
      this.muteBtn.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMuteIcon(muted);
      });
      this.helpBtn.addEventListener("click", () => {
        this.helpOverlay.classList.remove("hidden");
      });
      this.q("#btn-close-help").addEventListener("click", () => {
        this.helpOverlay.classList.add("hidden");
      });
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        this.prismBadges[appeal].addEventListener("click", () => {
          const selectedCard = this.dockCards.querySelector(".excerpt-card.selected");
          if (selectedCard?.dataset.id) {
            this.cb.onTagSegment(selectedCard.dataset.id, appeal);
          }
        });
      });
    }
    q(selector) {
      const el = this.root.querySelector(selector);
      if (!el) throw new Error(`Missing UI element ${selector}`);
      return el;
    }
    setSceneReady() {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "START ANALYSIS";
    }
    setMuteIcon(muted) {
      this.muteBtn.innerHTML = muted ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>' : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';
    }
    updatePrismLayout(positions) {
      this.prismPositions = positions;
      const compact = window.innerHeight < 480;
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        const pos = positions[appeal];
        const badge = this.prismBadges[appeal];
        const offsetY = pos.radius + (compact ? 22 : 30);
        badge.style.left = `${Math.round(pos.x)}px`;
        badge.style.top = `${Math.round(pos.y + offsetY)}px`;
      });
    }
    renderState(state, currentCase, remainingSegments) {
      const playing = state.screen === "playing";
      const inGame = state.screen !== "title";
      this.titleOverlay.classList.toggle("hidden", state.screen !== "title");
      this.hudBar.classList.toggle("hidden", !playing);
      this.prismLabelsLayer.classList.toggle("hidden", !playing);
      this.dock.classList.toggle("hidden", !playing);
      this.pauseOverlay.classList.toggle("hidden", !(playing && state.paused));
      if (!playing) {
        this.feedbackToast.classList.add("hidden");
      }
      if (state.screen !== "verdict") this.verdictOverlay.classList.add("hidden");
      if (state.screen !== "debrief") this.debriefOverlay.classList.add("hidden");
      if (state.screen !== "gameover") this.gameoverOverlay.classList.add("hidden");
      if (!inGame) return;
      this.hudCase.textContent = `CASE 0${currentCase.caseNumber}/0${state.totalCases} \xB7 ${currentCase.difficulty.toUpperCase()}`;
      this.hudTitle.textContent = currentCase.title;
      this.hudScore.textContent = `${state.score}`;
      const acc = state.totalTags > 0 ? Math.round(state.correctTags / state.totalTags * 100) : 100;
      this.hudAcc.textContent = `${acc}%`;
      if (state.timedMode) {
        const secs = Math.max(0, Math.ceil(state.timeRemaining));
        const mm = String(Math.floor(secs / 60)).padStart(2, "0");
        const ss = String(secs % 60).padStart(2, "0");
        this.hudTimer.textContent = `\u23F1 ${mm}:${ss}`;
        this.hudTimer.classList.toggle("urgent", secs <= 15 && playing);
      } else {
        this.hudTimer.textContent = "\u23F1 RELAXED";
        this.hudTimer.classList.remove("urgent");
      }
      this.hudBalance.className = "balance-badge";
      if (state.imbalanceWarning) {
        this.hudBalance.classList.add("warning");
        this.hudBalance.textContent = `\u26A0 ${state.imbalanceWarning}`;
      } else if (state.meters.ethos > 0 && state.meters.pathos > 0 && state.meters.logos > 0) {
        this.hudBalance.classList.add("balanced");
        this.hudBalance.textContent = "\u2726 BALANCED SIGNAL";
      } else {
        this.hudBalance.classList.add("neutral");
        this.hudBalance.textContent = `SORTING (${state.remainingSegments} LEFT)`;
      }
      const maxMeter = Math.max(3, currentCase.segments.length - 1);
      ["ethos", "pathos", "logos"].forEach((appeal) => {
        const val = state.meters[appeal];
        const pct = Math.min(100, Math.round(val / maxMeter * 100));
        this.prismFills[appeal].style.width = `${pct}%`;
        this.prismCounts[appeal].textContent = `${val} ${val === 1 ? "stream" : "streams"}`;
      });
      if (playing) {
        this.dockBriefing.textContent = currentCase.briefing;
        this.renderCards(remainingSegments, state.player.selectedSegmentId);
      }
    }
    renderCards(segments, selectedId) {
      this.dockCards.innerHTML = "";
      for (const seg of segments) {
        const card = document.createElement("div");
        card.className = `excerpt-card${seg.id === selectedId ? " selected" : ""}`;
        card.dataset.id = seg.id;
        card.tabIndex = 0;
        card.innerHTML = `
        <div class="card-quote">${seg.text}</div>
        <div class="card-footer">
          <span class="card-action">${seg.id === selectedId ? "SELECTED \xB7 CHOOSE PRISM" : "TAP OR DRAG TO PRISM"}</span>
        </div>
      `;
        card.addEventListener("pointerdown", (ev) => {
          if (ev.button !== 0 && ev.pointerType === "mouse") return;
          this.cb.onSelectSegment(seg.id);
          this.startCardDrag(ev, seg, card);
        });
        this.dockCards.appendChild(card);
      }
    }
    startCardDrag(ev, seg, cardEl) {
      const startX = ev.clientX;
      const startY = ev.clientY;
      let moved = false;
      const onMove = (moveEv) => {
        const dx = moveEv.clientX - startX;
        const dy = moveEv.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 10) {
          moved = true;
          this.draggingSegmentId = seg.id;
          cardEl.classList.add("dragging");
          this.createDragGhost(seg.text, moveEv.clientX, moveEv.clientY);
        }
        if (moved && this.dragGhost) {
          this.dragGhost.style.left = `${moveEv.clientX}px`;
          this.dragGhost.style.top = `${moveEv.clientY}px`;
          const hit = this.hitTestPrism(moveEv.clientX, moveEv.clientY);
          if (hit !== this.lastDragHover) {
            this.lastDragHover = hit;
            this.cb.onDragHover(hit);
            ["ethos", "pathos", "logos"].forEach((a) => {
              this.prismBadges[a].classList.toggle("drop-hover", a === hit);
            });
          }
        }
      };
      const onUp = (upEv) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        cardEl.classList.remove("dragging");
        if (moved) {
          const hit = this.hitTestPrism(upEv.clientX, upEv.clientY);
          this.cleanupDrag();
          if (hit) {
            this.cb.onTagSegment(seg.id, hit);
          }
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    }
    createDragGhost(text, x, y) {
      this.removeDragGhost();
      const ghost = document.createElement("div");
      ghost.className = "drag-ghost";
      ghost.textContent = text;
      ghost.style.left = `${x}px`;
      ghost.style.top = `${y}px`;
      document.body.appendChild(ghost);
      this.dragGhost = ghost;
    }
    removeDragGhost() {
      if (this.dragGhost) {
        this.dragGhost.remove();
        this.dragGhost = null;
      }
    }
    cleanupDrag() {
      this.draggingSegmentId = null;
      this.lastDragHover = null;
      this.cb.onDragHover(null);
      ["ethos", "pathos", "logos"].forEach((a) => {
        this.prismBadges[a].classList.remove("drop-hover");
      });
      this.removeDragGhost();
    }
    bindGlobalDrag() {
      window.addEventListener("blur", () => {
        if (this.draggingSegmentId) this.cleanupDrag();
      });
    }
    hitTestPrism(clientX, clientY) {
      for (const appeal of ["ethos", "pathos", "logos"]) {
        const rect = this.prismBadges[appeal].getBoundingClientRect();
        const pad = 16;
        if (clientX >= rect.left - pad && clientX <= rect.right + pad && clientY >= rect.top - pad && clientY <= rect.bottom + pad) {
          return appeal;
        }
      }
      if (this.prismPositions) {
        for (const appeal of ["ethos", "pathos", "logos"]) {
          const p = this.prismPositions[appeal];
          if (Math.hypot(clientX - p.x, clientY - p.y) <= p.radius * 1.45) {
            return appeal;
          }
        }
      }
      return null;
    }
    showToast(message, kind) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.className = `feedback-toast ${kind}`;
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.add("hidden");
      }, 3200);
    }
    showVerdictModal(currentCase, state, timedOut) {
      const total = Math.max(1, state.meters.ethos + state.meters.pathos + state.meters.logos);
      const pct = (n) => Math.round(n / total * 100);
      this.verdictOverlay.innerHTML = `
      <div class="studio-panel verdict-panel">
        <div class="civic-eyebrow">BOARD REVIEW SHOWDOWN \xB7 CASE 0${currentCase.caseNumber}</div>
        <h2 class="panel-title">${timedOut ? "Time Expired \u2014 Deliver Your Verdict" : "Advise the Civic Ad-Review Board"}</h2>
        <p class="panel-copy">
          Based on the prism energy streams for <strong>${currentCase.title}</strong>, how should the board classify this campaign?
        </p>
        <div class="verdict-telemetry">
          <div class="vt-bar ethos"><span>ETHOS</span><strong>${state.meters.ethos} (${pct(state.meters.ethos)}%)</strong></div>
          <div class="vt-bar pathos"><span>PATHOS</span><strong>${state.meters.pathos} (${pct(state.meters.pathos)}%)</strong></div>
          <div class="vt-bar logos"><span>LOGOS</span><strong>${state.meters.logos} (${pct(state.meters.logos)}%)</strong></div>
        </div>
        <div class="verdict-grid">
          ${VERDICT_OPTIONS.map(
        (opt) => `
            <button class="verdict-btn ${opt.id}" data-verdict="${opt.id}">
              <span class="verdict-tag">${opt.tag}</span>
              <strong class="verdict-title">${opt.title}</strong>
              <span class="verdict-sub">${opt.subtitle}</span>
            </button>`
      ).join("")}
        </div>
      </div>
    `;
      this.verdictOverlay.querySelectorAll(".verdict-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const verdict = btn.dataset.verdict;
          this.cb.onSubmitVerdict(verdict);
        });
      });
      this.verdictOverlay.classList.remove("hidden");
    }
    showDebriefModal(currentCase, result, chosenVerdict, hasNext) {
      const chosenObj = VERDICT_OPTIONS.find((v) => v.id === chosenVerdict);
      const correctObj = VERDICT_OPTIONS.find((v) => v.id === currentCase.correctVerdict);
      const tagAcc = result.totalTags > 0 ? Math.round(result.correctTags / result.totalTags * 100) : 0;
      this.debriefOverlay.innerHTML = `
      <div class="studio-panel debrief-panel">
        <div class="civic-eyebrow">CASE 0${currentCase.caseNumber} BOARD DEBRIEF</div>
        <h2 class="panel-title ${result.verdictCorrect ? "txt-balanced" : "txt-pathos"}">
          ${result.verdictCorrect ? "\u2713 BOARD VERDICT CONFIRMED" : "\u2715 BOARD REVISED YOUR VERDICT"}
        </h2>
        <div class="debrief-verdict-box">
          <div><strong>Official Classification:</strong> ${correctObj?.title ?? ""}</div>
          ${!result.verdictCorrect ? `<div class="muted-line">Your Call: ${chosenObj?.title ?? ""}</div>` : ""}
          <p class="debrief-explain">${currentCase.verdictExplanation}</p>
        </div>
        <div class="score-breakdown">
          <div class="sb-cell"><span>TAG ACCURACY</span><strong>${result.correctTags}/${result.totalTags} (${tagAcc}%)</strong></div>
          <div class="sb-cell"><span>VERDICT BONUS</span><strong>${result.verdictCorrect ? "+300" : "+0"}</strong></div>
          <div class="sb-cell"><span>SPEED BONUS</span><strong>+${result.timeBonus}</strong></div>
          <div class="sb-cell highlight"><span>CASE SCORE</span><strong>+${result.caseScore}</strong></div>
        </div>
        <div class="panel-actions">
          <button class="primary-btn" id="btn-next-case">
            ${hasNext ? "NEXT CAMPAIGN \u2192" : "VIEW CERTIFICATION \u2192"}
          </button>
        </div>
      </div>
    `;
      this.debriefOverlay.querySelector("#btn-next-case")?.addEventListener("click", () => {
        this.cb.onNextCase();
      });
      this.debriefOverlay.classList.remove("hidden");
    }
    showGameOverModal(state, results) {
      const acc = state.totalTags > 0 ? Math.round(state.correctTags / state.totalTags * 100) : 0;
      const verdictsRight = results.filter((r) => r.verdictCorrect).length;
      const rank = acc >= 85 && verdictsRight >= 5 ? "Chief Media-Literacy Strategist" : acc >= 65 && verdictsRight >= 3 ? "Senior Civic Prism Analyst" : "Junior Ad-Review Fellow";
      this.gameoverOverlay.innerHTML = `
      <div class="studio-panel gameover-panel">
        <div class="civic-eyebrow">CIVIC AD-REVIEW BOARD \xB7 FINAL AUDIT COMPLETE</div>
        <h2 class="panel-title">${rank}</h2>
        <div class="score-breakdown">
          <div class="sb-cell highlight"><span>TOTAL SCORE</span><strong>${state.score}</strong></div>
          <div class="sb-cell"><span>BEST SCORE</span><strong>${state.highScore}</strong></div>
          <div class="sb-cell"><span>TAG ACCURACY</span><strong>${acc}%</strong></div>
          <div class="sb-cell"><span>VERDICTS</span><strong>${verdictsRight}/${results.length}</strong></div>
        </div>
        <div class="case-summary-list">
          ${results.map(
        (r, i) => `
            <div class="cs-row">
              <span>0${i + 1}. ${r.title}</span>
              <span class="${r.verdictCorrect ? "txt-balanced" : "txt-pathos"}">
                ${r.correctTags}/${r.totalTags} tags \xB7 ${r.verdictCorrect ? "Verdict \u2713" : "Verdict \u2715"}
              </span>
            </div>`
      ).join("")}
        </div>
        <div class="panel-actions">
          <button class="primary-btn" id="btn-play-again">PLAY AGAIN</button>
        </div>
      </div>
    `;
      this.gameoverOverlay.querySelector("#btn-play-again")?.addEventListener("click", () => {
        this.cb.onRestartAll();
      });
      this.gameoverOverlay.classList.remove("hidden");
    }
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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/civic_studio_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    tagCorrect: "assets/audio/sfx_tag_correct.wav",
    tagWrong: "assets/audio/sfx_tag_wrong.wav",
    prismSurge: "assets/audio/sfx_prism_surge.wav",
    warning: "assets/audio/sfx_warning.wav",
    tick: "assets/audio/sfx_tick.wav",
    verdictWin: "assets/audio/sfx_verdict_win.wav",
    verdictFail: "assets/audio/sfx_verdict_fail.wav"
  };
  var StudioAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "prism_persuasion_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      try {
        await this.mgr.load(TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      } else if (!this.bgmStarted) {
        this.init().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/main.ts
  var HIGH_SCORE_KEY = "prism_persuasion_highscore_v1";
  var PrismGameController = class {
    audio = new StudioAudio();
    ui;
    scene;
    phaserGame;
    remainingSegments = [];
    caseResults = [];
    caseCorrectTags = 0;
    caseTotalTags = 0;
    caseScoreAccum = 0;
    lastTickSecond = -1;
    lastWarning = null;
    timerHandle = null;
    lastFrameTs = 0;
    prevGamepadButtons = [];
    state = {
      screen: "title",
      score: 0,
      highScore: 0,
      lives: 3,
      caseIndex: 0,
      totalCases: CAMPAIGN_CASES.length,
      timeRemaining: CAMPAIGN_CASES[0].timeLimit,
      timedMode: true,
      paused: false,
      meters: { ethos: 1, pathos: 1, logos: 1 },
      remainingSegments: 0,
      taggedCount: 0,
      correctTags: 0,
      totalTags: 0,
      imbalanceWarning: null,
      player: {
        selectedSegmentId: null,
        streak: 0
      }
    };
    async boot() {
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => void 0);
      }
      const savedBest = await loadState(HIGH_SCORE_KEY, 0);
      this.state.highScore = typeof savedBest === "number" ? savedBest : 0;
      void this.audio.init();
      const uiRoot = document.getElementById("ui-root");
      if (!uiRoot) throw new Error("Missing #ui-root");
      this.ui = new UIManager(uiRoot, {
        onStartGame: (timedMode) => this.startNewRun(timedMode),
        onSelectSegment: (id) => this.selectSegment(id),
        onTagSegment: (segId, appeal) => this.handleTagSegment(segId, appeal),
        onDragHover: (appeal) => this.scene?.setHoverAppeal(appeal),
        onSubmitVerdict: (verdict) => this.handleSubmitVerdict(verdict),
        onNextCase: () => this.advanceToNextCase(),
        onRestartAll: () => this.startNewRun(this.state.timedMode),
        onTogglePause: () => this.togglePause(),
        onToggleMute: () => this.audio.toggleMute()
      });
      this.ui.setMuteIcon(this.audio.isMuted());
      this.scene = new BoardScene({
        onReady: () => {
          this.scene.setMeters({ ethos: 1, pathos: 1, logos: 1 }, false, true);
          this.ui.setSceneReady();
          this.registerCanvasContextLoss();
        },
        onPrismClick: (appeal) => {
          if (this.state.screen !== "playing" || this.state.paused) return;
          const targetId = this.state.player.selectedSegmentId ?? this.remainingSegments[0]?.id ?? null;
          if (targetId) {
            this.handleTagSegment(targetId, appeal);
          }
        },
        onLayoutChange: (positions) => {
          this.ui.updatePrismLayout(positions);
        }
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0d1424",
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
      this.bindKeyboard();
      this.registerWindowHandle();
      this.startLoop();
    }
    registerCanvasContextLoss() {
      const canvas = this.phaserGame.canvas;
      if (!canvas) return;
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    registerWindowHandle() {
      window.game = {
        state: this.state,
        sim: (seconds) => this.stepSimulation(seconds),
        pause: () => {
          if (this.state.screen === "playing" && !this.state.paused) {
            this.togglePause();
          }
        },
        resume: () => {
          if (this.state.screen === "playing" && this.state.paused) {
            this.togglePause();
          }
        },
        startCase: (index) => {
          const clamped = Math.max(0, Math.min(CAMPAIGN_CASES.length - 1, index));
          this.state.screen = "playing";
          this.loadCase(clamped);
        }
      };
    }
    currentCase() {
      return CAMPAIGN_CASES[this.state.caseIndex] ?? CAMPAIGN_CASES[0];
    }
    startNewRun(timedMode) {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.state.timedMode = timedMode;
      this.state.score = 0;
      this.state.lives = 3;
      this.state.correctTags = 0;
      this.state.totalTags = 0;
      this.state.taggedCount = 0;
      this.state.player.streak = 0;
      this.caseResults = [];
      this.loadCase(0);
    }
    loadCase(index) {
      this.state.caseIndex = index;
      const c = this.currentCase();
      this.state.screen = "playing";
      this.state.paused = false;
      this.state.timeRemaining = c.timeLimit;
      this.state.meters = { ethos: 0, pathos: 0, logos: 0 };
      this.state.imbalanceWarning = null;
      this.lastWarning = null;
      this.lastTickSecond = -1;
      this.caseCorrectTags = 0;
      this.caseTotalTags = c.segments.length;
      this.caseScoreAccum = 0;
      this.remainingSegments = [...c.segments];
      this.state.remainingSegments = this.remainingSegments.length;
      this.state.player.selectedSegmentId = this.remainingSegments[0]?.id ?? null;
      this.scene.setMeters(this.state.meters, false, false);
      this.ui.renderState(this.state, c, this.remainingSegments);
    }
    selectSegment(id) {
      if (this.state.screen !== "playing" || this.state.paused) return;
      if (this.state.player.selectedSegmentId === id) return;
      this.state.player.selectedSegmentId = id;
      this.audio.play("click", { volume: 0.45 });
      this.ui.renderState(this.state, this.currentCase(), this.remainingSegments);
    }
    handleTagSegment(segmentId, chosenAppeal) {
      if (this.state.screen !== "playing" || this.state.paused) return;
      const idx = this.remainingSegments.findIndex((s) => s.id === segmentId);
      if (idx === -1) return;
      const seg = this.remainingSegments[idx];
      this.remainingSegments.splice(idx, 1);
      const correct = seg.appeal === chosenAppeal;
      this.state.taggedCount += 1;
      this.state.totalTags += 1;
      this.state.meters[seg.appeal] += 1;
      if (correct) {
        this.caseCorrectTags += 1;
        this.state.correctTags += 1;
        this.state.player.streak += 1;
        const gain = 120 + Math.min(4, this.state.player.streak - 1) * 25;
        this.state.score += gain;
        this.caseScoreAccum += gain;
        this.audio.play("tagCorrect");
        this.scene.triggerTagFeedback(seg.appeal, true);
        this.ui.showToast(`\u2713 +${gain} \xB7 ${seg.explanation}`, "correct");
      } else {
        this.state.player.streak = 0;
        this.audio.play("tagWrong");
        this.scene.triggerTagFeedback(chosenAppeal, false);
        this.ui.showToast(
          `\u2715 Tagged ${chosenAppeal.toUpperCase()} \u2014 Actually ${seg.explanation}`,
          "wrong"
        );
      }
      const warning = this.detectImbalanceWarning();
      const isBalanced = !warning && this.state.meters.ethos > 0 && this.state.meters.pathos > 0 && this.state.meters.logos > 0;
      this.state.imbalanceWarning = warning;
      this.scene.setMeters(this.state.meters, Boolean(warning), isBalanced);
      if (warning && warning !== this.lastWarning) {
        this.lastWarning = warning;
        this.audio.play("warning");
        this.scene.triggerImbalanceShockwave();
      } else if (isBalanced && this.remainingSegments.length === 0) {
        this.audio.play("prismSurge");
      }
      this.state.remainingSegments = this.remainingSegments.length;
      this.state.player.selectedSegmentId = this.remainingSegments[0]?.id ?? null;
      this.ui.renderState(this.state, this.currentCase(), this.remainingSegments);
      if (this.remainingSegments.length === 0) {
        this.enterVerdictPhase(false);
      }
    }
    detectImbalanceWarning() {
      const { ethos, pathos, logos } = this.state.meters;
      const total = ethos + pathos + logos;
      if (total < 3) return null;
      if (pathos >= 3 && logos === 0) {
        return "EXTREME PATHOS \xB7 ZERO LOGOS";
      }
      if (ethos >= 3 && logos === 0) {
        return "AUTHORITY OVERLOAD \xB7 ZERO LOGOS";
      }
      if (ethos + pathos >= 4 && logos === 0) {
        return "NO LOGICAL DATA DETECTED";
      }
      return null;
    }
    enterVerdictPhase(timedOut) {
      this.state.screen = "verdict";
      this.state.paused = false;
      if (timedOut && this.remainingSegments.length > 0) {
        for (const seg of this.remainingSegments) {
          this.state.meters[seg.appeal] += 1;
          this.state.totalTags += 1;
        }
        this.remainingSegments = [];
        this.state.remainingSegments = 0;
        const warning = this.detectImbalanceWarning();
        this.state.imbalanceWarning = warning;
        this.scene.setMeters(
          this.state.meters,
          Boolean(warning),
          !warning && this.state.meters.ethos > 0 && this.state.meters.pathos > 0 && this.state.meters.logos > 0
        );
      }
      const c = this.currentCase();
      this.ui.renderState(this.state, c, []);
      this.ui.showVerdictModal(c, this.state, timedOut);
    }
    handleSubmitVerdict(verdict) {
      if (this.state.screen !== "verdict") return;
      const c = this.currentCase();
      const verdictCorrect = verdict === c.correctVerdict;
      const verdictBonus = verdictCorrect ? 300 : 0;
      const timeBonus = verdictCorrect && this.state.timedMode ? Math.max(0, Math.round(this.state.timeRemaining * 3)) : 0;
      this.state.score += verdictBonus + timeBonus;
      const caseTotalScore = this.caseScoreAccum + verdictBonus + timeBonus;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
        void saveState(HIGH_SCORE_KEY, this.state.highScore);
      }
      const result = {
        caseId: c.id,
        title: c.title,
        correctTags: this.caseCorrectTags,
        totalTags: this.caseTotalTags,
        verdictCorrect,
        timeBonus,
        caseScore: caseTotalScore
      };
      this.caseResults.push(result);
      if (verdictCorrect) {
        this.audio.play("verdictWin");
      } else {
        this.audio.play("verdictFail");
        this.state.lives = Math.max(1, this.state.lives - 1);
      }
      this.state.screen = "debrief";
      this.ui.renderState(this.state, c, []);
      this.ui.showDebriefModal(
        c,
        result,
        verdict,
        this.state.caseIndex < CAMPAIGN_CASES.length - 1
      );
    }
    advanceToNextCase() {
      this.audio.play("click");
      if (this.state.caseIndex + 1 < CAMPAIGN_CASES.length) {
        this.loadCase(this.state.caseIndex + 1);
      } else {
        this.state.screen = "gameover";
        this.ui.renderState(this.state, this.currentCase(), []);
        this.ui.showGameOverModal(this.state, this.caseResults);
      }
    }
    togglePause() {
      if (this.state.screen !== "playing") return;
      this.state.paused = !this.state.paused;
      this.audio.play("click");
      this.ui.renderState(this.state, this.currentCase(), this.remainingSegments);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.ui.setMuteIcon(muted);
          return;
        }
        if (this.state.screen !== "playing") return;
        if (e.key === "p" || e.key === "P" || e.key === "Escape") {
          this.togglePause();
          return;
        }
        if (this.state.paused) return;
        const selected = this.state.player.selectedSegmentId ?? this.remainingSegments[0]?.id ?? null;
        if (e.key === "1" && selected) {
          this.handleTagSegment(selected, "ethos");
        } else if (e.key === "2" && selected) {
          this.handleTagSegment(selected, "pathos");
        } else if (e.key === "3" && selected) {
          this.handleTagSegment(selected, "logos");
        } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Tab") && this.remainingSegments.length > 1) {
          e.preventDefault();
          const curIdx = this.remainingSegments.findIndex((s) => s.id === selected);
          const dir = e.key === "ArrowLeft" ? -1 : 1;
          const nextIdx = (curIdx + dir + this.remainingSegments.length) % this.remainingSegments.length;
          this.selectSegment(this.remainingSegments[nextIdx].id);
        }
      });
    }
    pollGamepad() {
      if (this.state.screen !== "playing" || this.state.paused) return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx) => pressed(idx) && !this.prevGamepadButtons[idx];
      const selected = this.state.player.selectedSegmentId ?? this.remainingSegments[0]?.id ?? null;
      if (justPressed(2) && selected) this.handleTagSegment(selected, "ethos");
      else if (justPressed(3) && selected) this.handleTagSegment(selected, "pathos");
      else if (justPressed(1) && selected) this.handleTagSegment(selected, "logos");
      else if ((justPressed(14) || justPressed(15)) && this.remainingSegments.length > 1) {
        const curIdx = this.remainingSegments.findIndex((s) => s.id === selected);
        const dir = justPressed(14) ? -1 : 1;
        const nextIdx = (curIdx + dir + this.remainingSegments.length) % this.remainingSegments.length;
        this.selectSegment(this.remainingSegments[nextIdx].id);
      }
      this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    stepSimulation(seconds) {
      const dt = Math.max(0, seconds);
      if (this.state.screen === "playing" && !this.state.paused && this.state.timedMode) {
        this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
        const secCeil = Math.ceil(this.state.timeRemaining);
        if (secCeil <= 10 && secCeil > 0 && secCeil !== this.lastTickSecond) {
          this.lastTickSecond = secCeil;
          this.audio.play("tick", { volume: 0.4 });
        }
        if (this.state.timeRemaining <= 0) {
          this.enterVerdictPhase(true);
        } else {
          const timerEl = document.getElementById("hud-timer");
          if (timerEl) {
            const mm = String(Math.floor(secCeil / 60)).padStart(2, "0");
            const ss = String(secCeil % 60).padStart(2, "0");
            timerEl.textContent = `\u23F1 ${mm}:${ss}`;
            timerEl.classList.toggle("urgent", secCeil <= 15);
          }
        }
      }
      this.scene?.stepVisuals(Math.min(dt, 0.05));
    }
    startLoop() {
      const tick = (ts) => {
        if (this.lastFrameTs === 0) this.lastFrameTs = ts;
        const dt = Math.min((ts - this.lastFrameTs) / 1e3, 0.1);
        this.lastFrameTs = ts;
        this.pollGamepad();
        if (this.state.screen === "playing" && !this.state.paused && this.state.timedMode) {
          this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
          const secCeil = Math.ceil(this.state.timeRemaining);
          if (secCeil <= 10 && secCeil > 0 && secCeil !== this.lastTickSecond) {
            this.lastTickSecond = secCeil;
            this.audio.play("tick", { volume: 0.4 });
          }
          const timerEl = document.getElementById("hud-timer");
          if (timerEl) {
            const mm = String(Math.floor(secCeil / 60)).padStart(2, "0");
            const ss = String(secCeil % 60).padStart(2, "0");
            timerEl.textContent = `\u23F1 ${mm}:${ss}`;
            timerEl.classList.toggle("urgent", secCeil <= 15);
          }
          if (this.state.timeRemaining <= 0) {
            this.enterVerdictPhase(true);
          }
        }
        this.timerHandle = requestAnimationFrame(tick);
      };
      this.timerHandle = requestAnimationFrame(tick);
    }
  };
  var controller = new PrismGameController();
  void controller.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUl2TTlPdi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvY2FzZXMudHMiLCAiLi4vc3JjL2JvYXJkU2NlbmUudHMiLCAiLi4vc3JjL3VpTWFuYWdlci50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ0FNUEFJR05fQ0FTRVMgfSBmcm9tICcuL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHsgQm9hcmRTY2VuZSB9IGZyb20gJy4vYm9hcmRTY2VuZSc7XG5pbXBvcnQgeyBVSU1hbmFnZXIgfSBmcm9tICcuL3VpTWFuYWdlcic7XG5pbXBvcnQgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUge1xuICBBcHBlYWxUeXBlLFxuICBDYW1wYWlnbkNhc2UsXG4gIENhc2VSZXN1bHQsXG4gIEV4Y2VycHRTZWdtZW50LFxuICBHYW1lUnVudGltZVN0YXRlLFxuICBWZXJkaWN0SWQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBISUdIX1NDT1JFX0tFWSA9ICdwcmlzbV9wZXJzdWFzaW9uX2hpZ2hzY29yZV92MSc7XG5cbmNsYXNzIFByaXNtR2FtZUNvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IFN0dWRpb0F1ZGlvKCk7XG4gIHByaXZhdGUgdWkhOiBVSU1hbmFnZXI7XG4gIHByaXZhdGUgc2NlbmUhOiBCb2FyZFNjZW5lO1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcblxuICBwcml2YXRlIHJlbWFpbmluZ1NlZ21lbnRzOiBFeGNlcnB0U2VnbWVudFtdID0gW107XG4gIHByaXZhdGUgY2FzZVJlc3VsdHM6IENhc2VSZXN1bHRbXSA9IFtdO1xuICBwcml2YXRlIGNhc2VDb3JyZWN0VGFncyA9IDA7XG4gIHByaXZhdGUgY2FzZVRvdGFsVGFncyA9IDA7XG4gIHByaXZhdGUgY2FzZVNjb3JlQWNjdW0gPSAwO1xuICBwcml2YXRlIGxhc3RUaWNrU2Vjb25kID0gLTE7XG4gIHByaXZhdGUgbGFzdFdhcm5pbmc6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRpbWVySGFuZGxlOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVUcyA9IDA7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICBzdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSA9IHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgc2NvcmU6IDAsXG4gICAgaGlnaFNjb3JlOiAwLFxuICAgIGxpdmVzOiAzLFxuICAgIGNhc2VJbmRleDogMCxcbiAgICB0b3RhbENhc2VzOiBDQU1QQUlHTl9DQVNFUy5sZW5ndGgsXG4gICAgdGltZVJlbWFpbmluZzogQ0FNUEFJR05fQ0FTRVNbMF0udGltZUxpbWl0LFxuICAgIHRpbWVkTW9kZTogdHJ1ZSxcbiAgICBwYXVzZWQ6IGZhbHNlLFxuICAgIG1ldGVyczogeyBldGhvczogMSwgcGF0aG9zOiAxLCBsb2dvczogMSB9LFxuICAgIHJlbWFpbmluZ1NlZ21lbnRzOiAwLFxuICAgIHRhZ2dlZENvdW50OiAwLFxuICAgIGNvcnJlY3RUYWdzOiAwLFxuICAgIHRvdGFsVGFnczogMCxcbiAgICBpbWJhbGFuY2VXYXJuaW5nOiBudWxsLFxuICAgIHBsYXllcjoge1xuICAgICAgc2VsZWN0ZWRTZWdtZW50SWQ6IG51bGwsXG4gICAgICBzdHJlYWs6IDAsXG4gICAgfSxcbiAgfTtcblxuICBhc3luYyBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2F2ZWRCZXN0ID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oSElHSF9TQ09SRV9LRVksIDApO1xuICAgIHRoaXMuc3RhdGUuaGlnaFNjb3JlID0gdHlwZW9mIHNhdmVkQmVzdCA9PT0gJ251bWJlcicgPyBzYXZlZEJlc3QgOiAwO1xuXG4gICAgLy8gUHJlbG9hZCBhdWRpbyBidWZmZXJzIGluIGJhY2tncm91bmRcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdCgpO1xuXG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBpZiAoIXVpUm9vdCkgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICN1aS1yb290Jyk7XG5cbiAgICB0aGlzLnVpID0gbmV3IFVJTWFuYWdlcih1aVJvb3QsIHtcbiAgICAgIG9uU3RhcnRHYW1lOiAodGltZWRNb2RlKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKHRpbWVkTW9kZSksXG4gICAgICBvblNlbGVjdFNlZ21lbnQ6IChpZCkgPT4gdGhpcy5zZWxlY3RTZWdtZW50KGlkKSxcbiAgICAgIG9uVGFnU2VnbWVudDogKHNlZ0lkLCBhcHBlYWwpID0+IHRoaXMuaGFuZGxlVGFnU2VnbWVudChzZWdJZCwgYXBwZWFsKSxcbiAgICAgIG9uRHJhZ0hvdmVyOiAoYXBwZWFsKSA9PiB0aGlzLnNjZW5lPy5zZXRIb3ZlckFwcGVhbChhcHBlYWwpLFxuICAgICAgb25TdWJtaXRWZXJkaWN0OiAodmVyZGljdCkgPT4gdGhpcy5oYW5kbGVTdWJtaXRWZXJkaWN0KHZlcmRpY3QpLFxuICAgICAgb25OZXh0Q2FzZTogKCkgPT4gdGhpcy5hZHZhbmNlVG9OZXh0Q2FzZSgpLFxuICAgICAgb25SZXN0YXJ0QWxsOiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKHRoaXMuc3RhdGUudGltZWRNb2RlKSxcbiAgICAgIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHRoaXMudG9nZ2xlUGF1c2UoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgfSk7XG4gICAgdGhpcy51aS5zZXRNdXRlSWNvbih0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IEJvYXJkU2NlbmUoe1xuICAgICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnNldE1ldGVycyh7IGV0aG9zOiAxLCBwYXRob3M6IDEsIGxvZ29zOiAxIH0sIGZhbHNlLCB0cnVlKTtcbiAgICAgICAgdGhpcy51aS5zZXRTY2VuZVJlYWR5KCk7XG4gICAgICAgIHRoaXMucmVnaXN0ZXJDYW52YXNDb250ZXh0TG9zcygpO1xuICAgICAgfSxcbiAgICAgIG9uUHJpc21DbGljazogKGFwcGVhbCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhdXNlZCkgcmV0dXJuO1xuICAgICAgICBjb25zdCB0YXJnZXRJZCA9XG4gICAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRTZWdtZW50SWQgPz8gdGhpcy5yZW1haW5pbmdTZWdtZW50c1swXT8uaWQgPz8gbnVsbDtcbiAgICAgICAgaWYgKHRhcmdldElkKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVUYWdTZWdtZW50KHRhcmdldElkLCBhcHBlYWwpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25MYXlvdXRDaGFuZ2U6IChwb3NpdGlvbnMpID0+IHtcbiAgICAgICAgdGhpcy51aS51cGRhdGVQcmlzbUxheW91dChwb3NpdGlvbnMpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzBkMTQyNCcsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuc2NlbmVdLFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJDYW52YXNDb250ZXh0TG9zcygpOiB2b2lkIHtcbiAgICBjb25zdCBjYW52YXMgPSB0aGlzLnBoYXNlckdhbWUuY2FudmFzO1xuICAgIGlmICghY2FudmFzKSByZXR1cm47XG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLnN0YXRlLFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB0aGlzLnN0ZXBTaW11bGF0aW9uKHNlY29uZHMpLFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuc3RhdGUucGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy50b2dnbGVQYXVzZSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc3RhdGUucGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy50b2dnbGVQYXVzZSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgc3RhcnRDYXNlOiAoaW5kZXg6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oQ0FNUEFJR05fQ0FTRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMubG9hZENhc2UoY2xhbXBlZCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGN1cnJlbnRDYXNlKCk6IENhbXBhaWduQ2FzZSB7XG4gICAgcmV0dXJuIENBTVBBSUdOX0NBU0VTW3RoaXMuc3RhdGUuY2FzZUluZGV4XSA/PyBDQU1QQUlHTl9DQVNFU1swXTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnROZXdSdW4odGltZWRNb2RlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcblxuICAgIHRoaXMuc3RhdGUudGltZWRNb2RlID0gdGltZWRNb2RlO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RhdGUubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RhdGUuY29ycmVjdFRhZ3MgPSAwO1xuICAgIHRoaXMuc3RhdGUudG90YWxUYWdzID0gMDtcbiAgICB0aGlzLnN0YXRlLnRhZ2dlZENvdW50ID0gMDtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5zdHJlYWsgPSAwO1xuICAgIHRoaXMuY2FzZVJlc3VsdHMgPSBbXTtcblxuICAgIHRoaXMubG9hZENhc2UoMCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG5cbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUudGltZVJlbWFpbmluZyA9IGMudGltZUxpbWl0O1xuICAgIHRoaXMuc3RhdGUubWV0ZXJzID0geyBldGhvczogMCwgcGF0aG9zOiAwLCBsb2dvczogMCB9O1xuICAgIHRoaXMuc3RhdGUuaW1iYWxhbmNlV2FybmluZyA9IG51bGw7XG4gICAgdGhpcy5sYXN0V2FybmluZyA9IG51bGw7XG4gICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IC0xO1xuICAgIHRoaXMuY2FzZUNvcnJlY3RUYWdzID0gMDtcbiAgICB0aGlzLmNhc2VUb3RhbFRhZ3MgPSBjLnNlZ21lbnRzLmxlbmd0aDtcbiAgICB0aGlzLmNhc2VTY29yZUFjY3VtID0gMDtcblxuICAgIHRoaXMucmVtYWluaW5nU2VnbWVudHMgPSBbLi4uYy5zZWdtZW50c107XG4gICAgdGhpcy5zdGF0ZS5yZW1haW5pbmdTZWdtZW50cyA9IHRoaXMucmVtYWluaW5nU2VnbWVudHMubGVuZ3RoO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkU2VnbWVudElkID0gdGhpcy5yZW1haW5pbmdTZWdtZW50c1swXT8uaWQgPz8gbnVsbDtcblxuICAgIHRoaXMuc2NlbmUuc2V0TWV0ZXJzKHRoaXMuc3RhdGUubWV0ZXJzLCBmYWxzZSwgZmFsc2UpO1xuICAgIHRoaXMudWkucmVuZGVyU3RhdGUodGhpcy5zdGF0ZSwgYywgdGhpcy5yZW1haW5pbmdTZWdtZW50cyk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdFNlZ21lbnQoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUucGF1c2VkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkU2VnbWVudElkID09PSBpZCkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkU2VnbWVudElkID0gaWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgIHRoaXMudWkucmVuZGVyU3RhdGUodGhpcy5zdGF0ZSwgdGhpcy5jdXJyZW50Q2FzZSgpLCB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVGFnU2VnbWVudChzZWdtZW50SWQ6IHN0cmluZywgY2hvc2VuQXBwZWFsOiBBcHBlYWxUeXBlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBpZHggPSB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzLmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gc2VnbWVudElkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2VnID0gdGhpcy5yZW1haW5pbmdTZWdtZW50c1tpZHhdO1xuICAgIHRoaXMucmVtYWluaW5nU2VnbWVudHMuc3BsaWNlKGlkeCwgMSk7XG5cbiAgICBjb25zdCBjb3JyZWN0ID0gc2VnLmFwcGVhbCA9PT0gY2hvc2VuQXBwZWFsO1xuICAgIHRoaXMuc3RhdGUudGFnZ2VkQ291bnQgKz0gMTtcbiAgICB0aGlzLnN0YXRlLnRvdGFsVGFncyArPSAxO1xuXG4gICAgLy8gQ2hhbm5lbCB0aGUgZXhjZXJwdCdzIHRydWUgcmhldG9yaWNhbCBhcHBlYWwgaW50byB0aGUgcHJpc20gbWV0ZXIgc28gdGhlIGJvYXJkIHZlcmRpY3Qgc3RheXMgYWNjdXJhdGVcbiAgICB0aGlzLnN0YXRlLm1ldGVyc1tzZWcuYXBwZWFsXSArPSAxO1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMuY2FzZUNvcnJlY3RUYWdzICs9IDE7XG4gICAgICB0aGlzLnN0YXRlLmNvcnJlY3RUYWdzICs9IDE7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci5zdHJlYWsgKz0gMTtcbiAgICAgIGNvbnN0IGdhaW4gPSAxMjAgKyBNYXRoLm1pbig0LCB0aGlzLnN0YXRlLnBsYXllci5zdHJlYWsgLSAxKSAqIDI1O1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSBnYWluO1xuICAgICAgdGhpcy5jYXNlU2NvcmVBY2N1bSArPSBnYWluO1xuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RhZ0NvcnJlY3QnKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclRhZ0ZlZWRiYWNrKHNlZy5hcHBlYWwsIHRydWUpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoYFx1MjcxMyArJHtnYWlufSBcdTAwQjcgJHtzZWcuZXhwbGFuYXRpb259YCwgJ2NvcnJlY3QnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndGFnV3JvbmcnKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclRhZ0ZlZWRiYWNrKGNob3NlbkFwcGVhbCwgZmFsc2UpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGBcdTI3MTUgVGFnZ2VkICR7Y2hvc2VuQXBwZWFsLnRvVXBwZXJDYXNlKCl9IFx1MjAxNCBBY3R1YWxseSAke3NlZy5leHBsYW5hdGlvbn1gLFxuICAgICAgICAnd3JvbmcnXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIEV2YWx1YXRlIGxpdmUgYmFsYW5jZSAvIGltYmFsYW5jZVxuICAgIGNvbnN0IHdhcm5pbmcgPSB0aGlzLmRldGVjdEltYmFsYW5jZVdhcm5pbmcoKTtcbiAgICBjb25zdCBpc0JhbGFuY2VkID1cbiAgICAgICF3YXJuaW5nICYmXG4gICAgICB0aGlzLnN0YXRlLm1ldGVycy5ldGhvcyA+IDAgJiZcbiAgICAgIHRoaXMuc3RhdGUubWV0ZXJzLnBhdGhvcyA+IDAgJiZcbiAgICAgIHRoaXMuc3RhdGUubWV0ZXJzLmxvZ29zID4gMDtcbiAgICB0aGlzLnN0YXRlLmltYmFsYW5jZVdhcm5pbmcgPSB3YXJuaW5nO1xuICAgIHRoaXMuc2NlbmUuc2V0TWV0ZXJzKHRoaXMuc3RhdGUubWV0ZXJzLCBCb29sZWFuKHdhcm5pbmcpLCBpc0JhbGFuY2VkKTtcblxuICAgIGlmICh3YXJuaW5nICYmIHdhcm5pbmcgIT09IHRoaXMubGFzdFdhcm5pbmcpIHtcbiAgICAgIHRoaXMubGFzdFdhcm5pbmcgPSB3YXJuaW5nO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd3YXJuaW5nJyk7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJJbWJhbGFuY2VTaG9ja3dhdmUoKTtcbiAgICB9IGVsc2UgaWYgKGlzQmFsYW5jZWQgJiYgdGhpcy5yZW1haW5pbmdTZWdtZW50cy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncHJpc21TdXJnZScpO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUucmVtYWluaW5nU2VnbWVudHMgPSB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzLmxlbmd0aDtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5zZWxlY3RlZFNlZ21lbnRJZCA9IHRoaXMucmVtYWluaW5nU2VnbWVudHNbMF0/LmlkID8/IG51bGw7XG5cbiAgICB0aGlzLnVpLnJlbmRlclN0YXRlKHRoaXMuc3RhdGUsIHRoaXMuY3VycmVudENhc2UoKSwgdGhpcy5yZW1haW5pbmdTZWdtZW50cyk7XG5cbiAgICBpZiAodGhpcy5yZW1haW5pbmdTZWdtZW50cy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuZW50ZXJWZXJkaWN0UGhhc2UoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZGV0ZWN0SW1iYWxhbmNlV2FybmluZygpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBjb25zdCB7IGV0aG9zLCBwYXRob3MsIGxvZ29zIH0gPSB0aGlzLnN0YXRlLm1ldGVycztcbiAgICBjb25zdCB0b3RhbCA9IGV0aG9zICsgcGF0aG9zICsgbG9nb3M7XG4gICAgaWYgKHRvdGFsIDwgMykgcmV0dXJuIG51bGw7XG5cbiAgICBpZiAocGF0aG9zID49IDMgJiYgbG9nb3MgPT09IDApIHtcbiAgICAgIHJldHVybiAnRVhUUkVNRSBQQVRIT1MgXHUwMEI3IFpFUk8gTE9HT1MnO1xuICAgIH1cbiAgICBpZiAoZXRob3MgPj0gMyAmJiBsb2dvcyA9PT0gMCkge1xuICAgICAgcmV0dXJuICdBVVRIT1JJVFkgT1ZFUkxPQUQgXHUwMEI3IFpFUk8gTE9HT1MnO1xuICAgIH1cbiAgICBpZiAoZXRob3MgKyBwYXRob3MgPj0gNCAmJiBsb2dvcyA9PT0gMCkge1xuICAgICAgcmV0dXJuICdOTyBMT0dJQ0FMIERBVEEgREVURUNURUQnO1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJWZXJkaWN0UGhhc2UodGltZWRPdXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd2ZXJkaWN0JztcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgLy8gSWYgdGltZWQgb3V0IHdpdGggdW5zb3J0ZWQgc2VnbWVudHMsIGF1dG8tcG9wdWxhdGUgcmVtYWluaW5nIG1ldGVycyBzbyB0ZWxlbWV0cnkgaXMgYWNjdXJhdGVcbiAgICBpZiAodGltZWRPdXQgJiYgdGhpcy5yZW1haW5pbmdTZWdtZW50cy5sZW5ndGggPiAwKSB7XG4gICAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzKSB7XG4gICAgICAgIHRoaXMuc3RhdGUubWV0ZXJzW3NlZy5hcHBlYWxdICs9IDE7XG4gICAgICAgIHRoaXMuc3RhdGUudG90YWxUYWdzICs9IDE7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzID0gW107XG4gICAgICB0aGlzLnN0YXRlLnJlbWFpbmluZ1NlZ21lbnRzID0gMDtcbiAgICAgIGNvbnN0IHdhcm5pbmcgPSB0aGlzLmRldGVjdEltYmFsYW5jZVdhcm5pbmcoKTtcbiAgICAgIHRoaXMuc3RhdGUuaW1iYWxhbmNlV2FybmluZyA9IHdhcm5pbmc7XG4gICAgICB0aGlzLnNjZW5lLnNldE1ldGVycyhcbiAgICAgICAgdGhpcy5zdGF0ZS5tZXRlcnMsXG4gICAgICAgIEJvb2xlYW4od2FybmluZyksXG4gICAgICAgICF3YXJuaW5nICYmIHRoaXMuc3RhdGUubWV0ZXJzLmV0aG9zID4gMCAmJiB0aGlzLnN0YXRlLm1ldGVycy5wYXRob3MgPiAwICYmIHRoaXMuc3RhdGUubWV0ZXJzLmxvZ29zID4gMFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMudWkucmVuZGVyU3RhdGUodGhpcy5zdGF0ZSwgYywgW10pO1xuICAgIHRoaXMudWkuc2hvd1ZlcmRpY3RNb2RhbChjLCB0aGlzLnN0YXRlLCB0aW1lZE91dCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN1Ym1pdFZlcmRpY3QodmVyZGljdDogVmVyZGljdElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAndmVyZGljdCcpIHJldHVybjtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IHZlcmRpY3RDb3JyZWN0ID0gdmVyZGljdCA9PT0gYy5jb3JyZWN0VmVyZGljdDtcbiAgICBjb25zdCB2ZXJkaWN0Qm9udXMgPSB2ZXJkaWN0Q29ycmVjdCA/IDMwMCA6IDA7XG4gICAgY29uc3QgdGltZUJvbnVzID1cbiAgICAgIHZlcmRpY3RDb3JyZWN0ICYmIHRoaXMuc3RhdGUudGltZWRNb2RlXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCh0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgKiAzKSlcbiAgICAgICAgOiAwO1xuXG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSB2ZXJkaWN0Qm9udXMgKyB0aW1lQm9udXM7XG4gICAgY29uc3QgY2FzZVRvdGFsU2NvcmUgPSB0aGlzLmNhc2VTY29yZUFjY3VtICsgdmVyZGljdEJvbnVzICsgdGltZUJvbnVzO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnN0YXRlLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoSElHSF9TQ09SRV9LRVksIHRoaXMuc3RhdGUuaGlnaFNjb3JlKTtcbiAgICB9XG5cbiAgICBjb25zdCByZXN1bHQ6IENhc2VSZXN1bHQgPSB7XG4gICAgICBjYXNlSWQ6IGMuaWQsXG4gICAgICB0aXRsZTogYy50aXRsZSxcbiAgICAgIGNvcnJlY3RUYWdzOiB0aGlzLmNhc2VDb3JyZWN0VGFncyxcbiAgICAgIHRvdGFsVGFnczogdGhpcy5jYXNlVG90YWxUYWdzLFxuICAgICAgdmVyZGljdENvcnJlY3QsXG4gICAgICB0aW1lQm9udXMsXG4gICAgICBjYXNlU2NvcmU6IGNhc2VUb3RhbFNjb3JlLFxuICAgIH07XG4gICAgdGhpcy5jYXNlUmVzdWx0cy5wdXNoKHJlc3VsdCk7XG5cbiAgICBpZiAodmVyZGljdENvcnJlY3QpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndmVyZGljdFdpbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3ZlcmRpY3RGYWlsJyk7XG4gICAgICB0aGlzLnN0YXRlLmxpdmVzID0gTWF0aC5tYXgoMSwgdGhpcy5zdGF0ZS5saXZlcyAtIDEpO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ2RlYnJpZWYnO1xuICAgIHRoaXMudWkucmVuZGVyU3RhdGUodGhpcy5zdGF0ZSwgYywgW10pO1xuICAgIHRoaXMudWkuc2hvd0RlYnJpZWZNb2RhbChcbiAgICAgIGMsXG4gICAgICByZXN1bHQsXG4gICAgICB2ZXJkaWN0LFxuICAgICAgdGhpcy5zdGF0ZS5jYXNlSW5kZXggPCBDQU1QQUlHTl9DQVNFUy5sZW5ndGggLSAxXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVRvTmV4dENhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgIGlmICh0aGlzLnN0YXRlLmNhc2VJbmRleCArIDEgPCBDQU1QQUlHTl9DQVNFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubG9hZENhc2UodGhpcy5zdGF0ZS5jYXNlSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy51aS5yZW5kZXJTdGF0ZSh0aGlzLnN0YXRlLCB0aGlzLmN1cnJlbnRDYXNlKCksIFtdKTtcbiAgICAgIHRoaXMudWkuc2hvd0dhbWVPdmVyTW9kYWwodGhpcy5zdGF0ZSwgdGhpcy5jYXNlUmVzdWx0cyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUucGF1c2VkID0gIXRoaXMuc3RhdGUucGF1c2VkO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLnVpLnJlbmRlclN0YXRlKHRoaXMuc3RhdGUsIHRoaXMuY3VycmVudENhc2UoKSwgdGhpcy5yZW1haW5pbmdTZWdtZW50cyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudWkuc2V0TXV0ZUljb24obXV0ZWQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ3AnIHx8IGUua2V5ID09PSAnUCcgfHwgZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUucGF1c2VkKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IHNlbGVjdGVkID1cbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRTZWdtZW50SWQgPz8gdGhpcy5yZW1haW5pbmdTZWdtZW50c1swXT8uaWQgPz8gbnVsbDtcblxuICAgICAgaWYgKGUua2V5ID09PSAnMScgJiYgc2VsZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVUYWdTZWdtZW50KHNlbGVjdGVkLCAnZXRob3MnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcyJyAmJiBzZWxlY3RlZCkge1xuICAgICAgICB0aGlzLmhhbmRsZVRhZ1NlZ21lbnQoc2VsZWN0ZWQsICdwYXRob3MnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICczJyAmJiBzZWxlY3RlZCkge1xuICAgICAgICB0aGlzLmhhbmRsZVRhZ1NlZ21lbnQoc2VsZWN0ZWQsICdsb2dvcycpO1xuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnVGFiJykgJiZcbiAgICAgICAgdGhpcy5yZW1haW5pbmdTZWdtZW50cy5sZW5ndGggPiAxXG4gICAgICApIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBjdXJJZHggPSB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzLmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gc2VsZWN0ZWQpO1xuICAgICAgICBjb25zdCBkaXIgPSBlLmtleSA9PT0gJ0Fycm93TGVmdCcgPyAtMSA6IDE7XG4gICAgICAgIGNvbnN0IG5leHRJZHggPVxuICAgICAgICAgIChjdXJJZHggKyBkaXIgKyB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzLmxlbmd0aCkgJSB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzLmxlbmd0aDtcbiAgICAgICAgdGhpcy5zZWxlY3RTZWdtZW50KHRoaXMucmVtYWluaW5nU2VnbWVudHNbbmV4dElkeF0uaWQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IHByZXNzZWQoaWR4KSAmJiAhdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnNbaWR4XTtcblxuICAgIGNvbnN0IHNlbGVjdGVkID1cbiAgICAgIHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkU2VnbWVudElkID8/IHRoaXMucmVtYWluaW5nU2VnbWVudHNbMF0/LmlkID8/IG51bGw7XG5cbiAgICBpZiAoanVzdFByZXNzZWQoMikgJiYgc2VsZWN0ZWQpIHRoaXMuaGFuZGxlVGFnU2VnbWVudChzZWxlY3RlZCwgJ2V0aG9zJyk7IC8vIFhcbiAgICBlbHNlIGlmIChqdXN0UHJlc3NlZCgzKSAmJiBzZWxlY3RlZCkgdGhpcy5oYW5kbGVUYWdTZWdtZW50KHNlbGVjdGVkLCAncGF0aG9zJyk7IC8vIFlcbiAgICBlbHNlIGlmIChqdXN0UHJlc3NlZCgxKSAmJiBzZWxlY3RlZCkgdGhpcy5oYW5kbGVUYWdTZWdtZW50KHNlbGVjdGVkLCAnbG9nb3MnKTsgLy8gQlxuICAgIGVsc2UgaWYgKChqdXN0UHJlc3NlZCgxNCkgfHwganVzdFByZXNzZWQoMTUpKSAmJiB0aGlzLnJlbWFpbmluZ1NlZ21lbnRzLmxlbmd0aCA+IDEpIHtcbiAgICAgIGNvbnN0IGN1cklkeCA9IHRoaXMucmVtYWluaW5nU2VnbWVudHMuZmluZEluZGV4KChzKSA9PiBzLmlkID09PSBzZWxlY3RlZCk7XG4gICAgICBjb25zdCBkaXIgPSBqdXN0UHJlc3NlZCgxNCkgPyAtMSA6IDE7XG4gICAgICBjb25zdCBuZXh0SWR4ID1cbiAgICAgICAgKGN1cklkeCArIGRpciArIHRoaXMucmVtYWluaW5nU2VnbWVudHMubGVuZ3RoKSAlIHRoaXMucmVtYWluaW5nU2VnbWVudHMubGVuZ3RoO1xuICAgICAgdGhpcy5zZWxlY3RTZWdtZW50KHRoaXMucmVtYWluaW5nU2VnbWVudHNbbmV4dElkeF0uaWQpO1xuICAgIH1cblxuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICB9XG5cbiAgc3RlcFNpbXVsYXRpb24oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zdGF0ZS5wYXVzZWQgJiYgdGhpcy5zdGF0ZS50aW1lZE1vZGUpIHtcbiAgICAgIHRoaXMuc3RhdGUudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGNvbnN0IHNlY0NlaWwgPSBNYXRoLmNlaWwodGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nKTtcbiAgICAgIGlmIChzZWNDZWlsIDw9IDEwICYmIHNlY0NlaWwgPiAwICYmIHNlY0NlaWwgIT09IHRoaXMubGFzdFRpY2tTZWNvbmQpIHtcbiAgICAgICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IHNlY0NlaWw7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjQgfSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5lbnRlclZlcmRpY3RQaGFzZSh0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIExpZ2h0d2VpZ2h0IHRpbWVyIHRleHQgdXBkYXRlIHdpdGhvdXQgcmVidWlsZGluZyBjYXJkc1xuICAgICAgICBjb25zdCB0aW1lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpO1xuICAgICAgICBpZiAodGltZXJFbCkge1xuICAgICAgICAgIGNvbnN0IG1tID0gU3RyaW5nKE1hdGguZmxvb3Ioc2VjQ2VpbCAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICAgICAgICBjb25zdCBzcyA9IFN0cmluZyhzZWNDZWlsICUgNjApLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgICAgICAgdGltZXJFbC50ZXh0Q29udGVudCA9IGBcdTIzRjEgJHttbX06JHtzc31gO1xuICAgICAgICAgIHRpbWVyRWwuY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50Jywgc2VjQ2VpbCA8PSAxNSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zY2VuZT8uc3RlcFZpc3VhbHMoTWF0aC5taW4oZHQsIDAuMDUpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2sgPSAodHM6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdEZyYW1lVHMgPT09IDApIHRoaXMubGFzdEZyYW1lVHMgPSB0cztcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKHRzIC0gdGhpcy5sYXN0RnJhbWVUcykgLyAxMDAwLCAwLjEpO1xuICAgICAgdGhpcy5sYXN0RnJhbWVUcyA9IHRzO1xuXG4gICAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG5cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnN0YXRlLnBhdXNlZCAmJiB0aGlzLnN0YXRlLnRpbWVkTW9kZSkge1xuICAgICAgICB0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgLSBkdCk7XG4gICAgICAgIGNvbnN0IHNlY0NlaWwgPSBNYXRoLmNlaWwodGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nKTtcbiAgICAgICAgaWYgKHNlY0NlaWwgPD0gMTAgJiYgc2VjQ2VpbCA+IDAgJiYgc2VjQ2VpbCAhPT0gdGhpcy5sYXN0VGlja1NlY29uZCkge1xuICAgICAgICAgIHRoaXMubGFzdFRpY2tTZWNvbmQgPSBzZWNDZWlsO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjQgfSk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdGltZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXInKTtcbiAgICAgICAgaWYgKHRpbWVyRWwpIHtcbiAgICAgICAgICBjb25zdCBtbSA9IFN0cmluZyhNYXRoLmZsb29yKHNlY0NlaWwgLyA2MCkpLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgICAgICAgY29uc3Qgc3MgPSBTdHJpbmcoc2VjQ2VpbCAlIDYwKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgICAgICAgIHRpbWVyRWwudGV4dENvbnRlbnQgPSBgXHUyM0YxICR7bW19OiR7c3N9YDtcbiAgICAgICAgICB0aW1lckVsLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHNlY0NlaWwgPD0gMTUpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMuZW50ZXJWZXJkaWN0UGhhc2UodHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy50aW1lckhhbmRsZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMudGltZXJIYW5kbGUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cbn1cblxuY29uc3QgY29udHJvbGxlciA9IG5ldyBQcmlzbUdhbWVDb250cm9sbGVyKCk7XG52b2lkIGNvbnRyb2xsZXIuYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2FtcGFpZ25DYXNlLCBWZXJkaWN0T3B0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVkVSRElDVF9PUFRJT05TOiBWZXJkaWN0T3B0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ2JhbGFuY2VkJyxcbiAgICB0aXRsZTogJ0V0aGljYWxseSBCYWxhbmNlZCBQZXJzdWFzaW9uJyxcbiAgICBzdWJ0aXRsZTogJ0NvbWJpbmVzIGNyZWRpYmxlIHZvaWNlcywgaHVtYW4gc3Rha2VzLCBhbmQgdmVyaWZpYWJsZSBldmlkZW5jZS4nLFxuICAgIHRhZzogJ0FQUFJPVkVEIFx1MDBCNyBFVEhJQ0FMJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZmVhcl9tb25nZXJpbmcnLFxuICAgIHRpdGxlOiAnRmVhci1Nb25nZXJpbmcgVHJhcCcsXG4gICAgc3VidGl0bGU6ICdPdmVybG9hZHMgcGFuaWMgYW5kIGVtb3Rpb25hbCBkcmVhZCB3aXRoIHplcm8gbG9naWNhbCBldmlkZW5jZS4nLFxuICAgIHRhZzogJ0ZMQUdHRUQgXHUwMEI3IEhJR0ggUEFUSE9TJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaHlwZV9taXJhZ2UnLFxuICAgIHRpdGxlOiAnSHlwZSBNaXJhZ2UnLFxuICAgIHN1YnRpdGxlOiAnRmxhc2h5IGJ1enp3b3JkcywgY2VsZWJyaXR5IGdsaXR6LCBhbmQgRk9NTyB3aXRoIG5vIHJlYWwgZGF0YS4nLFxuICAgIHRhZzogJ0ZMQUdHRUQgXHUwMEI3IFpFUk8gTE9HT1MnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmYWxzZV9hdXRob3JpdHknLFxuICAgIHRpdGxlOiAnRmFsc2UgQXV0aG9yaXR5JyxcbiAgICBzdWJ0aXRsZTogJ0xlYW5zIGFsbW9zdCBlbnRpcmVseSBvbiBwcmVzdGlnZSBhbmQgc3RhdHVzIHRpdGxlcyB3aXRob3V0IHByb29mLicsXG4gICAgdGFnOiAnRkxBR0dFRCBcdTAwQjcgQUxMIEVUSE9TJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDQU1QQUlHTl9DQVNFUzogQ2FtcGFpZ25DYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2Nhc2UtMDEtaGFyYm9ydmlldycsXG4gICAgY2FzZU51bWJlcjogMSxcbiAgICB0aXRsZTogJ0hhcmJvcnZpZXcgQ2xlYW4gV2F0ZXIgSW5pdGlhdGl2ZScsXG4gICAgc291cmNlVHlwZTogJ0NpdmljIFRvd24gSGFsbCBTcGVlY2gnLFxuICAgIGRpZmZpY3VsdHk6ICdUdXRvcmlhbCcsXG4gICAgdGltZUxpbWl0OiA3NSxcbiAgICBicmllZmluZzpcbiAgICAgICdBIG11bmljaXBhbCB3YXRlciBwcm9wb3NhbCBwcmVzZW50ZWQgdG8gY2l0eSByZXNpZGVudHMuIFRhZyBlYWNoIGV4Y2VycHQgaW50byBFdGhvcyAoQ3JlZGliaWxpdHkpLCBQYXRob3MgKEVtb3Rpb24pLCBvciBMb2dvcyAoTG9naWMvRGF0YSksIHRoZW4gYWR2aXNlIHRoZSBib2FyZC4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtczEnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDQXMgSGFyYm9ydmlld1x1MjAxOXMgY2hpZWYgaHlkcm9sb2dpc3QgZm9yIDE4IHllYXJzLCBJIGhhdmUgcGVyc29uYWxseSBhdWRpdGVkIGV2ZXJ5IHdhdGVyc2hlZCBzdGF0aW9uIGluIG91ciBkaXN0cmljdC5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ1Byb2Zlc3Npb25hbCBjcmVkZW50aWFscyAmIGV4cGVyaWVuY2UnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnRVRIT1MgXHUyMDE0IEVzdGFibGlzaGVzIHNwZWFrZXIgY3JlZGliaWxpdHkgdGhyb3VnaCAxOCB5ZWFycyBvZiBkaXJlY3QgaHlkcm9sb2dpY2FsIGV4cGVydGlzZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS1zMicsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNJbmRlcGVuZGVudCBsYWIgdGVzdHMgY29uZmlybSBwZXJtZWFibGUgc3Rvcm0gZHJhaW5zIGN1dCBoYXJib3IgcnVub2ZmIHBvbGx1dGFudHMgYnkgNDIlIHdpdGhpbiB0d28gc2Vhc29ucy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdsb2dvcycsXG4gICAgICAgIGN1ZTogJ0luZGVwZW5kZW50IGxhYiBzdGF0aXN0aWNzJyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0xPR09TIFx1MjAxNCBVc2VzIG1lYXN1cmFibGUsIHZlcmlmaWFibGUgbGFiIGRhdGEgKDQyJSByZWR1Y3Rpb24pIHRvIHN1cHBvcnQgdGhlIGNsYWltLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLXMzJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ091ciBjaGlsZHJlbiBkZXNlcnZlIHRvIHNwbGFzaCBhbG9uZyBhIGNsZWFyLCBzYWZlIHNob3JlbGluZSBqdXN0IGxpa2UgdGhlIGdlbmVyYXRpb25zIHdobyBncmV3IHVwIGhlcmUgYmVmb3JlIHVzLlx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ3BhdGhvcycsXG4gICAgICAgIGN1ZTogJ1NoYXJlZCBjb21tdW5pdHkgd2FybXRoICYgZmFtaWx5IHZhbHVlcycsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdQQVRIT1MgXHUyMDE0IENvbm5lY3RzIGVtb3Rpb25hbGx5IHRvIGxpc3RlbmVyc1x1MjAxOSBjYXJlIGZvciBjaGlsZHJlbiBhbmQgbmVpZ2hib3Job29kIGhlcml0YWdlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLXM0JyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0F0ICQxLjQwIHBlciBob3VzZWhvbGQgbW9udGhseSwgdXBncmFkaW5nIG5vdyBwcmV2ZW50cyBhbiBlc3RpbWF0ZWQgJDExIG1pbGxpb24gaW4gZW1lcmdlbmN5IGZsb29kIHJlcGFpcnMuXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAnbG9nb3MnLFxuICAgICAgICBjdWU6ICdDb3N0LWJlbmVmaXQgZmluYW5jaWFsIGNvbXBhcmlzb24nLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnTE9HT1MgXHUyMDE0IFByZXNlbnRzIGEgbG9naWNhbCBjb3N0LWJlbmVmaXQgY2FsY3VsYXRpb24gY29tcGFyaW5nIG1vbnRobHkgY29zdCB0byBsb25nLXRlcm0gc2F2aW5ncy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnYmFsYW5jZWQnLFxuICAgIHZlcmRpY3RFeHBsYW5hdGlvbjpcbiAgICAgICdUaGlzIGNpdmljIHNwZWVjaCBibGVuZHMgdmVyaWZpZWQgZXhwZXJ0IGNyZWRpYmlsaXR5IChFdGhvcyksIGF1dGhlbnRpYyBjb21tdW5pdHkgY2FyZSAoUGF0aG9zKSwgYW5kIGNvbmNyZXRlIGxhYi9idWRnZXQgZXZpZGVuY2UgKExvZ29zKSBcdTIwMTQgYSBtb2RlbCBvZiBldGhpY2FsIHBlcnN1YXNpb24uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wMi12b2x0cHVsc2UnLFxuICAgIGNhc2VOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdWb2x0UHVsc2UgVWx0cmEtU2xlZXAgUGF0Y2gnLFxuICAgIHNvdXJjZVR5cGU6ICdGdXR1cmlzdGljIFRlY2ggU3RhcnR1cCBBZCcsXG4gICAgZGlmZmljdWx0eTogJ1N0YW5kYXJkJyxcbiAgICB0aW1lTGltaXQ6IDcwLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0EgZ2xvc3N5IGxhdW5jaCBjb21tZXJjaWFsIGZvciBhIHdlYXJhYmxlIFx1MjAxQ2luc3RhbnQgcmVzdFx1MjAxRCBwYXRjaC4gRGlzc2VjdCB0aGUgY2xhaW1zIGNhcmVmdWxseVx1MjAxNGxvb2sgZm9yIHdoZXRoZXIgYW55IHJlYWwgdGVzdGluZyBiYWNrcyB1cCB0aGUgYnV6ei4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItczEnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDRG9uXHUyMDE5dCB3YWtlIHVwIGdyb2dneSB3aGlsZSB5b3VyIHJpdmFscyBzcHJpbnQgYWhlYWRcdTIwMTRmZWVsIHN1cGVyaHVtYW4gZW5lcmd5IGZyb20gc3VucmlzZSB0byBtaWRuaWdodCFcdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdGT01PICYgYXNwaXJhdGlvbmFsIGV4Y2l0ZW1lbnQnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnUEFUSE9TIFx1MjAxNCBUcmlnZ2VycyBmZWFyIG9mIG1pc3Npbmcgb3V0IGFuZCBleGNpdGVtZW50IHdpdGhvdXQgb2ZmZXJpbmcgZmFjdHVhbCBwcm9vZi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1zMicsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNFbmRvcnNlZCBieSB2aXJhbCBsaWZlc3R5bGUgaWNvbiBLYWVsZW4gVmFuY2UgYW5kIGZlYXR1cmVkIGJhY2tzdGFnZSBhdCB0aGUgTmVvbiBTdW1taXQuXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAnZXRob3MnLFxuICAgICAgICBjdWU6ICdDZWxlYnJpdHkgJiBldmVudCBlbmRvcnNlbWVudCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdFVEhPUyBcdTIwMTQgQm9ycm93cyBzb2NpYWwgY3JlZGliaWxpdHkgZnJvbSBhIGZhbW91cyBwZXJzb25hbGl0eSByYXRoZXIgdGhhbiBzY2llbnRpZmljIHN0dWR5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLXMzJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0ltYWdpbmUgdG9zc2luZyB5b3VyIGFsYXJtIGNsb2NrIGZvcmV2ZXIgYW5kIGZsb2F0aW5nIHRocm91Z2ggZXZlcnkgbW9ybmluZyBsaWtlIGEgY2hhbXBpb24hXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAncGF0aG9zJyxcbiAgICAgICAgY3VlOiAnVml2aWQgZGF5ZHJlYW0gaW1hZ2VyeScsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdQQVRIT1MgXHUyMDE0IFBhaW50cyBhbiBpZGVhbGl6ZWQgZW1vdGlvbmFsIGZhbnRhc3kgaW5zdGVhZCBvZiBleHBsYWluaW5nIGhvdyB0aGUgcGF0Y2ggd29ya3MuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItczQnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDQ3JlYXRlZCBieSB0aGUgdmlzaW9uYXJ5IGZvdW5kZXJzIG9mIE5lb1ZpYmUgU3R1ZGlvcywgd2lubmVycyBvZiB0aGUgU3R5bGUgRGlzcnVwdG9yIFRyb3BoeS5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ0ZvdW5kZXIgcHJlc3RpZ2UgJiBkZXNpZ24gYXdhcmRzJyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0VUSE9TIFx1MjAxNCBIaWdobGlnaHRzIGdsYW1vcm91cyBzdGFydHVwIGF3YXJkcyB1bnJlbGF0ZWQgdG8gc2xlZXAgbWVkaWNpbmUgb3IgaGVhbHRoIHNhZmV0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1zNScsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNFeGhhdXN0ZWQgbmlnaHRzIGFyZSBzdGVhbGluZyB5b3VyIGpveVx1MjAxNGdyYWIgb3VyIGxpbWl0ZWQtZWRpdGlvbiBsYXVuY2ggcGFjayBiZWZvcmUgdG9uaWdodFx1MjAxOXMgY291bnRkb3duIGhpdHMgemVybyFcdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdVcmdlbmN5ICYgZW1vdGlvbmFsIGd1aWx0JyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1BBVEhPUyBcdTIwMTQgVXNlcyBhcnRpZmljaWFsIHNjYXJjaXR5IGFuZCBlbW90aW9uYWwgcHJlc3N1cmUgdG8gcnVzaCBhIHB1cmNoYXNlIGRlY2lzaW9uLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdoeXBlX21pcmFnZScsXG4gICAgdmVyZGljdEV4cGxhbmF0aW9uOlxuICAgICAgJ0NsYXNzaWMgSHlwZSBNaXJhZ2U6IFZvbHRQdWxzZSBjb21iaW5lcyBmbGFzaHkgY2VsZWJyaXR5IEV0aG9zIHdpdGggaGVhdnkgRk9NTyBQYXRob3MsIGJ1dCBwcm92aWRlcyBaRVJPIExvZ29zXHUyMDE0bm8gY2xpbmljYWwgdHJpYWxzLCBzbGVlcCBtZXRyaWNzLCBvciBzYWZldHkgZGF0YS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTAzLXNoYWRvd2dyaWQnLFxuICAgIGNhc2VOdW1iZXI6IDMsXG4gICAgdGl0bGU6ICdTaGFkb3dHcmlkIEhvbWUgRm9ydHJlc3MnLFxuICAgIHNvdXJjZVR5cGU6ICdMYXRlLU5pZ2h0IEJyb2FkY2FzdCBBZCcsXG4gICAgZGlmZmljdWx0eTogJ1N0YW5kYXJkJyxcbiAgICB0aW1lTGltaXQ6IDY1LFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0EgaGlnaC12b2x1bWUgc2VjdXJpdHkgc3Vic2NyaXB0aW9uIGFkIGFpcmluZyBkdXJpbmcgZXZlbmluZyBuZXdzIGJyZWFrcy4gV2F0Y2ggaG93IHRoZSBwcmlzbSBmdWxjcnVtIHRpbHRzIGFzIHlvdSBzb3J0IGVhY2ggbGluZS4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtczEnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDRXZlcnkgc2luZ2xlIHVuZ3VhcmRlZCBzZWNvbmQgYWZ0ZXIgc3VuZG93biBpcyBhbiBvcGVuIGludml0YXRpb24gdG8gdW5zZWVuIGludHJ1ZGVycy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdEcmFtYXRpYyB0aHJlYXQgJiBhbnhpZXR5JyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1BBVEhPUyBcdTIwMTQgQW1wbGlmaWVzIG5pZ2h0dGltZSBkcmVhZCB1c2luZyBhbGFybWluZyBsYW5ndWFnZSB3aXRoIG5vIGNyaW1lIHN0YXRpc3RpY3MuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtczInLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDQ291bGQgeW91ciBxdWlldCBzdHJlZXQgYmUgdGhlIG5leHQgaGVhZGxpbmU/IERvblx1MjAxOXQgd2FpdCB1bnRpbCBhIHNpcmVuIHdha2VzIHlvdXIgZmFtaWx5Llx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ3BhdGhvcycsXG4gICAgICAgIGN1ZTogJ1BhbmljIGFib3V0IGZhbWlseSBzYWZldHknLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnUEFUSE9TIFx1MjAxNCBFeHBsb2l0cyBwYXJlbnRhbCBmZWFyIHdpdGggYSB0ZXJyaWZ5aW5nIGh5cG90aGV0aWNhbCByYXRoZXIgdGhhbiByZWFsIHJpc2sgZGF0YS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1zMycsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNTaGFkb3dHcmlkIGlzIHJlY29tbWVuZGVkIGJ5IHRoZSBDb25jZXJuZWQgTmVpZ2hib3JzIEFsbGlhbmNlIG9mIFdlc3RicmlkZ2UuXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAnZXRob3MnLFxuICAgICAgICBjdWU6ICdDb21tdW5pdHkgZ3JvdXAgZW5kb3JzZW1lbnQnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnRVRIT1MgXHUyMDE0IENpdGVzIGEgbmFtZWQgbmVpZ2hib3Job29kIGdyb3VwIHRvIHByb2plY3QgdHJ1c3R3b3J0aGluZXNzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLXM0JyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ1NoYWRvd3MgbW92ZSBmYXN0ZXIgdGhhbiB5b3UgdGhpbmtcdTIwMTRvbmUgY2FyZWxlc3MgbmlnaHQgY2FuIHNoYXR0ZXIgeW91ciBwZWFjZSBmb3JldmVyLlx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ3BhdGhvcycsXG4gICAgICAgIGN1ZTogJ0NhdGFzdHJvcGhpYyBmZWFyLW1vbmdlcmluZycsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdQQVRIT1MgXHUyMDE0IFVzZXMgb21pbm91cywgY2F0YXN0cm9waGljIGltYWdlcnkgZGVzaWduZWQgdG8gYnlwYXNzIGNhbG0gbG9naWNhbCBldmFsdWF0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLXM1JyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0FjdCBiZWZvcmUgbWlkbmlnaHQgb3IgbGllIGF3YWtlIHdvbmRlcmluZyB3aGF0IGlzIGx1cmtpbmcgYmV5b25kIHlvdXIgcG9yY2ggbGlnaHQuXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAncGF0aG9zJyxcbiAgICAgICAgY3VlOiAnRmVhci1kcml2ZW4gZGVhZGxpbmUgcHJlc3N1cmUnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnUEFUSE9TIFx1MjAxNCBXZWFwb25pemVzIGluc29tbmlhIGFuZCBkcmVhZCB0byBmb3JjZSBhbiBpbW1lZGlhdGUgZW1vdGlvbmFsIHJlYWN0aW9uLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdmZWFyX21vbmdlcmluZycsXG4gICAgdmVyZGljdEV4cGxhbmF0aW9uOlxuICAgICAgJ0ZlYXItTW9uZ2VyaW5nIFRyYXA6IDQgb3V0IG9mIDUgc2VnbWVudHMgaGFtbWVyIGFueGlldHkgYW5kIGNhdGFzdHJvcGhlIChleHRyZW1lIFBhdGhvcykgd2l0aCB6ZXJvIExvZ29zXHUyMDE0bm8gYWN0dWFsIGJ1cmdsYXJ5IHJhdGVzLCByZXNwb25zZS10aW1lIGRhdGEsIG9yIGluZGVwZW5kZW50IHRlc3RpbmcuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wNC1zb2xhcnJhaWwnLFxuICAgIGNhc2VOdW1iZXI6IDQsXG4gICAgdGl0bGU6ICdNZXRybyBTb2xhci1SYWlsIENvcnJpZG9yJyxcbiAgICBzb3VyY2VUeXBlOiAnUmVnaW9uYWwgQ2l2aWMgQWRkcmVzcycsXG4gICAgZGlmZmljdWx0eTogJ0FkdmFuY2VkJyxcbiAgICB0aW1lTGltaXQ6IDY1LFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0EgcmVnaW9uYWwgdHJhbnNpdCBib2FyZCBzcGVlY2ggYWR2b2NhdGluZyBmb3IgYW4gZWxlY3RyaWMgY29tbXV0ZXIgcmFpbCBsaW5lLiBFdmFsdWF0ZSB3aGV0aGVyIHRoZSBwZXJzdWFzaXZlIHN0cmVhbXMgc3RheSBpbiBoZWFsdGh5IGVxdWlsaWJyaXVtLicsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC1zMScsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNQZWVyLXJldmlld2VkIHRyYWZmaWMgc2ltdWxhdGlvbnMgc2hvdyB0aGUgY29ycmlkb3IgY3V0cyBhdmVyYWdlIHJ1c2gtaG91ciBjb21tdXRlcyBieSAyOCBtaW51dGVzIGVhY2ggd2F5Llx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ2xvZ29zJyxcbiAgICAgICAgY3VlOiAnUGVlci1yZXZpZXdlZCB0cmFmZmljIG1vZGVsaW5nJyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0xPR09TIFx1MjAxNCBQcm92aWRlcyBjb25jcmV0ZSwgdGVzdGFibGUgY29tbXV0ZS10aW1lIGRhdGEgZnJvbSB0cmFmZmljIHNpbXVsYXRpb25zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LXMyJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ091ciBlbmdpbmVlcmluZyBjb25zb3J0aXVtIGhhcyBkZWxpdmVyZWQgZm91ciB6ZXJvLW92ZXJydW4gcHVibGljIHJhaWwgbGluZXMgYXVkaXRlZCBieSB0aGUgQ2l2aWMgVHJhbnNpdCBDb21taXNzaW9uLlx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ2V0aG9zJyxcbiAgICAgICAgY3VlOiAnVmVyaWZpZWQgdHJhY2sgcmVjb3JkICYgcHVibGljIGF1ZGl0JyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0VUSE9TIFx1MjAxNCBEZW1vbnN0cmF0ZXMgY29tcGV0ZW5jZSBhbmQgYWNjb3VudGFiaWxpdHkgdGhyb3VnaCBhdWRpdGVkIHBhc3QgcGVyZm9ybWFuY2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtczMnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDVGhhdCBtZWFucyBwYXJlbnRzIHNpdHRpbmcgYXQgZGlubmVyIHRhYmxlcyBoZWxwaW5nIHdpdGggaG9tZXdvcmsgaW5zdGVhZCBvZiBzdGFyaW5nIGF0IGJyYWtlIGxpZ2h0cy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdSZWxhdGFibGUgZXZlcnlkYXkgZmFtaWx5IGltcGFjdCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdQQVRIT1MgXHUyMDE0IFRyYW5zbGF0ZXMgdGltZSBzYXZpbmdzIGludG8gbWVhbmluZ2Z1bCBodW1hbiBtb21lbnRzIHdpdGggZmFtaWx5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LXM0JyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ1NvbGFyLXBvd2VyZWQgdHJhaW5zIHdpbGwgb2Zmc2V0IDE0LDAwMCBtZXRyaWMgdG9ucyBvZiBjYXJib24gYW5udWFsbHlcdTIwMTRlcXVpdmFsZW50IHRvIHJlbW92aW5nIDMsMTAwIGNhcnMuXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAnbG9nb3MnLFxuICAgICAgICBjdWU6ICdRdWFudGlmaWVkIGVudmlyb25tZW50YWwgbWV0cmljcycsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdMT0dPUyBcdTIwMTQgVXNlcyBjbGVhciBlbnZpcm9ubWVudGFsIG1hdGggYW5kIGFuIHVuZGVyc3RhbmRhYmxlIHVuaXQgY29tcGFyaXNvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC1zNScsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNFdmVyeSBjb250cmFjdCBsZWRnZXIgYW5kIHNhZmV0eSBpbnNwZWN0aW9uIHJlcG9ydCBpcyBwdWJsaXNoZWQgb25saW5lIGZvciBhbnkgcmVzaWRlbnQgdG8gdmVyaWZ5Llx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ2V0aG9zJyxcbiAgICAgICAgY3VlOiAnUmFkaWNhbCBpbnN0aXR1dGlvbmFsIHRyYW5zcGFyZW5jeScsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdFVEhPUyBcdTIwMTQgQnVpbGRzIGVhcm5lZCB0cnVzdCBieSBpbnZpdGluZyBvcGVuIHB1YmxpYyB2ZXJpZmljYXRpb24uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ2JhbGFuY2VkJyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnRXRoaWNhbGx5IEJhbGFuY2VkIFBlcnN1YXNpb246IEF1ZGl0ZWQgY3JlZGliaWxpdHkgKEV0aG9zKSwgdGFuZ2libGUgY29tbXV0ZSAmIGVtaXNzaW9ucyBkYXRhIChMb2dvcyksIGFuZCByZWxhdGFibGUgZGFpbHkgbGlmZSBiZW5lZml0cyAoUGF0aG9zKSByZWluZm9yY2UgZWFjaCBvdGhlciByZXNwb25zaWJseS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTA1LWFwZXhiaW8nLFxuICAgIGNhc2VOdW1iZXI6IDUsXG4gICAgdGl0bGU6ICdBcGV4QmlvIExvbmdldml0eSBFbGl4aXInLFxuICAgIHNvdXJjZVR5cGU6ICdFeGVjdXRpdmUgS2V5bm90ZSBQcm9tbycsXG4gICAgZGlmZmljdWx0eTogJ0FkdmFuY2VkJyxcbiAgICB0aW1lTGltaXQ6IDYwLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0Egc2xlZWsgYmlvdGVjaCBwcm9tb3Rpb25hbCByZWVsIHBhY2tlZCB3aXRoIGltcHJlc3NpdmUtc291bmRpbmcgdGl0bGVzLiBTb3J0IGNhcmVmdWxseVx1MjAxNHByZXN0aWdpb3VzIGNyZWRlbnRpYWxzIGFsb25lIGFyZSBub3Qgc2NpZW50aWZpYyBwcm9vZiEnLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtczEnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDRGV2ZWxvcGVkIHVuZGVyIHRoZSBwZXJzb25hbCBkaXJlY3Rpb24gb2YgYmlsbGlvbmFpcmUgZm91bmRlciBNYXJjdXMgU3RlcmxpbmcsIG5hbWVkIElubm92YXRvciBvZiB0aGUgRGVjYWRlLlx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ2V0aG9zJyxcbiAgICAgICAgY3VlOiAnRm91bmRlciB3ZWFsdGggJiBwcmVzdGlnZSB0aXRsZScsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdFVEhPUyBcdTIwMTQgQXBwZWFscyB0byBjZWxlYnJpdHkgZXhlY3V0aXZlIHN0YXR1cyByYXRoZXIgdGhhbiBjbGluaWNhbCBldmlkZW5jZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1zMicsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNFbmRvcnNlZCBieSBvdXIgRXhjbHVzaXZlIEFkdmlzb3J5IENvdW5jaWwgb2YgdHdlbHZlIGx1eHVyeSB3ZWxsbmVzcyBhbWJhc3NhZG9ycyBhbmQga2V5bm90ZSBzcGVha2Vycy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ1ByZXN0aWdpb3VzLXNvdW5kaW5nIGNvdW5jaWwnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnRVRIT1MgXHUyMDE0IFVzZXMgaW1wcmVzc2l2ZSB0aXRsZXMgKFx1MjAxQ2Fkdmlzb3J5IGNvdW5jaWxcdTIwMUQpIHdpdGhvdXQgaW5kZXBlbmRlbnQgbWVkaWNhbCB2ZXJpZmljYXRpb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtczMnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDRmVhdHVyZWQgb24gdGhlIGNvdmVyIG9mIHRocmVlIGludGVybmF0aW9uYWwgbHV4dXJ5IGxpZmVzdHlsZSBtYWdhemluZXMgdGhpcyBxdWFydGVyIGFsb25lLlx1MjAxRCcsXG4gICAgICAgIGFwcGVhbDogJ2V0aG9zJyxcbiAgICAgICAgY3VlOiAnTWVkaWEgcHJlc3RpZ2UgJiBzb2NpYWwgcHJvb2YnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnRVRIT1MgXHUyMDE0IENvbmZ1c2VzIGdsb3NzeSBtYWdhemluZSBwdWJsaWNpdHkgd2l0aCBwZWVyLXJldmlld2VkIHNjaWVudGlmaWMgY3JlZGliaWxpdHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtczQnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDU3RlcCBpbnRvIGFuIGVsaXRlIGlubmVyIGNpcmNsZSB0aGF0IHJlZnVzZXMgdG8gc2V0dGxlIGZvciBvcmRpbmFyeSBhZ2luZy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdTdGF0dXMgYXNwaXJhdGlvbiAmIGV4Y2x1c2l2aXR5JyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1BBVEhPUyBcdTIwMTQgQXBwZWFscyB0byBwcmlkZSBhbmQgdGhlIGVtb3Rpb25hbCBkZXNpcmUgdG8gZmVlbCBlbGl0ZSBhbmQgYWdlbGVzcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1zNScsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNCYWNrZWQgYnkgdGhlIHByZXN0aWdpb3VzIDIwLXllYXIgaGVyaXRhZ2Ugb2YgdGhlIFN0ZXJsaW5nIEx1eHVyeSBIb2xkaW5ncyBicmFuZC5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ0NvcnBvcmF0ZSBicmFuZCBoZXJpdGFnZScsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdFVEhPUyBcdTIwMTQgUmVsaWVzIG9uIGJyYW5kIGFnZSBhbmQgcHJlc3RpZ2UgaW5zdGVhZCBvZiBpbmdyZWRpZW50IGRhdGEgb3IgdHJpYWwgcmVzdWx0cy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnZmFsc2VfYXV0aG9yaXR5JyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnRmFsc2UgQXV0aG9yaXR5OiBUaGUgY2FtcGFpZ24gcGlsZXMgb24gNCBzdGF0dXMtaGVhdnkgRXRob3MgY2xhaW1zIChmb3VuZGVycywgbWFnYXppbmUgY292ZXJzLCBWSVAgY291bmNpbHMpIHdpdGggWkVSTyBMb2dvc1x1MjAxNG5vIGNsaW5pY2FsIHRyaWFscywgZG9zYWdlIGZhY3RzLCBvciBwZWVyLXJldmlld2VkIHJlc3VsdHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wNi1ub3ZhbWluZCcsXG4gICAgY2FzZU51bWJlcjogNixcbiAgICB0aXRsZTogJ05vdmFNaW5kIEFJIFR1dG9yIFBybycsXG4gICAgc291cmNlVHlwZTogJ0Z1dHVyaXN0aWMgRWRUZWNoIExhdW5jaCBBZCcsXG4gICAgZGlmZmljdWx0eTogJ01hc3RlcicsXG4gICAgdGltZUxpbWl0OiA2MCxcbiAgICBicmllZmluZzpcbiAgICAgICdGaW5hbCBCb2FyZCBTaG93ZG93biEgQSBmdXR1cmlzdGljIGVkdWNhdGlvbiBzdGFydHVwIHByb21pc2VzIG1pcmFjdWxvdXMgZ3JhZGVzLiBTZXBhcmF0ZSBhdXRoZW50aWMgbG9naWMgZnJvbSBidXp6d29yZCBoeXBlIGFuZCBzdGF0dXMgZHJvcHMuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M2LXMxJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0J1aWx0IGJ5IFNpbGljb24gU3BpcmUgdmlzaW9uYXJpZXMgdm90ZWQgTW9zdCBFeGNpdGluZyBGdXR1cmUgQnJhbmQgYXQgdGhlIFRlY2ggR2FsYS5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ0luZHVzdHJ5IGdhbGEgcG9wdWxhcml0eSBhd2FyZCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdFVEhPUyBcdTIwMTQgVXNlcyBhIGZsYXNoeSBwb3B1bGFyaXR5IHRyb3BoeSBhcyBhIHN0YW5kLWluIGZvciBlZHVjYXRpb25hbCBjcmVkaWJpbGl0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNi1zMicsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNEb25cdTIwMTl0IGxldCB5b3VyIHN0dWRlbnQgZ2V0IGxlZnQgYmVoaW5kIHdoaWxlIGNsYXNzbWF0ZXMgcm9ja2V0IGludG8gdGhlIGZ1dHVyZSB3aXRob3V0IHRoZW0hXHUyMDFEJyxcbiAgICAgICAgYXBwZWFsOiAncGF0aG9zJyxcbiAgICAgICAgY3VlOiAnUGFyZW50YWwgYW54aWV0eSAmIEZPTU8nLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnUEFUSE9TIFx1MjAxNCBQcmVzc3VyZXMgZmFtaWxpZXMgd2l0aCBmZWFyIG9mIGZhbGxpbmcgYmVoaW5kIHJhdGhlciB0aGFuIGxlYXJuaW5nIG91dGNvbWVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M2LXMzJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ1RvcCBnYW1pbmcgc3RyZWFtZXIgTm92YUsgY2FsbHMgaXQgdGhlIHVsdGltYXRlIGJyYWluLXVwZ3JhZGUgaGFjayBmb3IgYnVzeSBzdHVkZW50cy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ0luZmx1ZW5jZXIgZW5kb3JzZW1lbnQnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnRVRIT1MgXHUyMDE0IFJlbGllcyBvbiBhbiBlbnRlcnRhaW5lclx1MjAxOXMgcG9wdWxhcml0eSBpbnN0ZWFkIG9mIGVkdWNhdG9yIG9yIHN0dWRlbnQtb3V0Y29tZSBldmlkZW5jZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNi1zNCcsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNQaWN0dXJlIGVmZm9ydGxlc3Mgc3RyYWlnaHQtQSByZXBvcnQgY2FyZHMgYW5kIHN0cmVzcy1mcmVlIG5pZ2h0cyBmaWxsZWQgd2l0aCB0cml1bXBoYW50IHNtaWxlcy5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdJZGVhbGl6ZWQgZW1vdGlvbmFsIHByb21pc2UnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnUEFUSE9TIFx1MjAxNCBTZWxscyBhIGRyZWFteSBlbW90aW9uYWwgb3V0Y29tZSB3aXRob3V0IGV4cGxhaW5pbmcgaG93IGFjdHVhbCBsZWFybmluZyBvY2N1cnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzYtczUnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDSm9pbiB0aGUgdW5zdG9wcGFibGUgd2F2ZSBvZiBuZXh0LWdlbiBhY2hpZXZlcnMgYmVmb3JlIG91ciBmb3VuZGluZy1tZW1iZXIgZG9vcnMgY2xvc2UgZm9yZXZlciFcdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdwYXRob3MnLFxuICAgICAgICBjdWU6ICdCYW5kd2Fnb24gaHlwZSAmIHNjYXJjaXR5JyxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ1BBVEhPUyBcdTIwMTQgQ29tYmluZXMgYmFuZHdhZ29uIHByZXNzdXJlIGFuZCBhcnRpZmljaWFsIHNjYXJjaXR5IHRvIHJ1c2ggc2lnbi11cHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzYtczYnLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDVHJ1c3RlZCBieSBvdmVyIGZvcnR5IGNlbGVicml0eSBwb2RjYXN0ZXJzIHdobyB0YWxrIGFib3V0IHByb2R1Y3Rpdml0eSBldmVyeSBzaW5nbGUgd2Vlay5cdTIwMUQnLFxuICAgICAgICBhcHBlYWw6ICdldGhvcycsXG4gICAgICAgIGN1ZTogJ0NlbGVicml0eSBzb2NpYWwgcHJvb2YnLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnRVRIT1MgXHUyMDE0IENpdGVzIGZhbW91cyBwb2RjYXN0ZXJzIHJhdGhlciB0aGFuIGNsYXNzcm9vbSB0cmlhbHMsIHRlc3Qgc2NvcmVzLCBvciB0ZWFjaGVyIHJldmlld3MuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ2h5cGVfbWlyYWdlJyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnSHlwZSBNaXJhZ2UgRXhwb3NlZCEgTm92YU1pbmQgc3RhY2tzIGZsYXNoeSBpbmZsdWVuY2VyIEV0aG9zIGFuZCBGT01PLWRyaXZlbiBQYXRob3MgdG8gc291bmQgZnV0dXJpc3RpYywgd2hpbGUgb2ZmZXJpbmcgWkVSTyBMb2dvc1x1MjAxNG5vIGluZGVwZW5kZW50IGxlYXJuaW5nIGdhaW5zLCBjdXJyaWN1bHVtIGJlbmNobWFya3MsIG9yIGNsYXNzcm9vbSBkYXRhLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgQXBwZWFsVHlwZSwgTWV0ZXJTdGF0ZSwgUHJpc21TY3JlZW5Qb3MgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIEJlYW1QYXJ0aWNsZSB7XG4gIGFwcGVhbDogQXBwZWFsVHlwZTtcbiAgdDogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCdXJzdFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmNvbnN0IEFQUEVBTF9DT0xPUlM6IFJlY29yZDxBcHBlYWxUeXBlLCB7IG1haW46IG51bWJlcjsgbGlnaHQ6IG51bWJlcjsgaGV4OiBzdHJpbmcgfT4gPSB7XG4gIGV0aG9zOiB7IG1haW46IDB4ZjViODJlLCBsaWdodDogMHhmZmU1OTksIGhleDogJyNmNWI4MmUnIH0sXG4gIHBhdGhvczogeyBtYWluOiAweGY0M2Y1ZSwgbGlnaHQ6IDB4ZmY5ZWIwLCBoZXg6ICcjZjQzZjVlJyB9LFxuICBsb2dvczogeyBtYWluOiAweDA2ZDZkNiwgbGlnaHQ6IDB4OTlmNmZmLCBoZXg6ICcjMDZkNmQ2JyB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBCb2FyZFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbiAgb25QcmlzbUNsaWNrOiAoYXBwZWFsOiBBcHBlYWxUeXBlKSA9PiB2b2lkO1xuICBvbkxheW91dENoYW5nZTogKHBvc2l0aW9uczogUmVjb3JkPEFwcGVhbFR5cGUsIFByaXNtU2NyZWVuUG9zPiwgZnVsY3J1bTogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcmFkaXVzOiBudW1iZXIgfSkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEJvYXJkU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrczogQm9hcmRTY2VuZUNhbGxiYWNrcztcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZ1bGNydW1TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcHJpc21TcHJpdGVzITogUmVjb3JkPEFwcGVhbFR5cGUsIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZT47XG4gIHByaXZhdGUgc3RyZWFtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ1bGNydW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBtZXRlcnM6IE1ldGVyU3RhdGUgPSB7IGV0aG9zOiAwLCBwYXRob3M6IDAsIGxvZ29zOiAwIH07XG4gIHByaXZhdGUgaG92ZXJBcHBlYWw6IEFwcGVhbFR5cGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpbWJhbGFuY2VBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0JhbGFuY2VkID0gZmFsc2U7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSBmdWxjcnVtWCA9IDY0MDtcbiAgcHJpdmF0ZSBmdWxjcnVtWSA9IDIxMDtcbiAgcHJpdmF0ZSBmdWxjcnVtUmFkaXVzID0gNjQ7XG4gIHByaXZhdGUgY3VycmVudFRpbHQgPSAwO1xuICBwcml2YXRlIHRhcmdldFRpbHQgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgcHJpc21Qb3NpdGlvbnM6IFJlY29yZDxBcHBlYWxUeXBlLCBQcmlzbVNjcmVlblBvcz4gPSB7XG4gICAgZXRob3M6IHsgYXBwZWFsOiAnZXRob3MnLCB4OiAzMDAsIHk6IDM0MCwgcmFkaXVzOiA0OCB9LFxuICAgIHBhdGhvczogeyBhcHBlYWw6ICdwYXRob3MnLCB4OiA2NDAsIHk6IDM4MCwgcmFkaXVzOiA0OCB9LFxuICAgIGxvZ29zOiB7IGFwcGVhbDogJ2xvZ29zJywgeDogOTgwLCB5OiAzNDAsIHJhZGl1czogNDggfSxcbiAgfTtcblxuICBwcml2YXRlIHByaXNtUHVsc2U6IFJlY29yZDxBcHBlYWxUeXBlLCBudW1iZXI+ID0geyBldGhvczogMCwgcGF0aG9zOiAwLCBsb2dvczogMCB9O1xuICBwcml2YXRlIGJlYW1QYXJ0aWNsZXM6IEJlYW1QYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYnVyc3RQYXJ0aWNsZXM6IEJ1cnN0UGFydGljbGVbXSA9IFtdO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEJvYXJkU2NlbmVDYWxsYmFja3MpIHtcbiAgICBzdXBlcih7IGtleTogJ0JvYXJkU2NlbmUnIH0pO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0dWRpb19ib2FyZCcsICdhc3NldHMvYmFja2dyb3VuZHMvc3R1ZGlvX2JvYXJkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncHJpc21fZXRob3MnLCAnYXNzZXRzL3Nwcml0ZXMvcHJpc21fZXRob3MucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwcmlzbV9wYXRob3MnLCAnYXNzZXRzL3Nwcml0ZXMvcHJpc21fcGF0aG9zLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncHJpc21fbG9nb3MnLCAnYXNzZXRzL3Nwcml0ZXMvcHJpc21fbG9nb3MucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmdWxjcnVtX2NvcmUnLCAnYXNzZXRzL3Nwcml0ZXMvZnVsY3J1bV9jb3JlLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5jdXJyZW50VGlsdCA9IDA7XG4gICAgdGhpcy50YXJnZXRUaWx0ID0gMDtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwO1xuICAgIHRoaXMuYnVyc3RQYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmluaXRCZWFtUGFydGljbGVzKCk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGRyYWZ0aW5nIHRhYmxlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0dWRpb19ib2FyZCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBHcmFwaGljcyBsYXllciBmb3IgZW5lcmd5IHN0cmVhbXMgJiBibHVlcHJpbnQgcmluZ3MgYmVoaW5kIHNwcml0ZXNcbiAgICB0aGlzLnN0cmVhbUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBDZW50cmFsIEJhbGFuY2UgRnVsY3J1bSBDb3JlXG4gICAgdGhpcy5mdWxjcnVtU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Z1bGNydW1fY29yZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyBCYWxhbmNlIFNjYWxlIEJlYW0gJiB3YXJuaW5nIG92ZXJsYXkgZHJhd24gYWJvdmUgZnVsY3J1bVxuICAgIHRoaXMuZnVsY3J1bUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBUaHJlZSBQcmlzbSBOb2Rlc1xuICAgIHRoaXMucHJpc21TcHJpdGVzID0ge1xuICAgICAgZXRob3M6IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwcmlzbV9ldGhvcycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNyksXG4gICAgICBwYXRob3M6IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwcmlzbV9wYXRob3MnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDcpLFxuICAgICAgbG9nb3M6IHRoaXMuYWRkLmltYWdlKDAsIDAsICdwcmlzbV9sb2dvcycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNyksXG4gICAgfTtcblxuICAgIChbJ2V0aG9zJywgJ3BhdGhvcycsICdsb2dvcyddIGFzIEFwcGVhbFR5cGVbXSkuZm9yRWFjaCgoYXBwZWFsKSA9PiB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLnByaXNtU3ByaXRlc1thcHBlYWxdO1xuICAgICAgc3ByaXRlLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICAgIHNwcml0ZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuaG92ZXJBcHBlYWwgPSBhcHBlYWw7XG4gICAgICB9KTtcbiAgICAgIHNwcml0ZS5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuaG92ZXJBcHBlYWwgPT09IGFwcGVhbCkgdGhpcy5ob3ZlckFwcGVhbCA9IG51bGw7XG4gICAgICB9KTtcbiAgICAgIHNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUHJpc21DbGljayhhcHBlYWwpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBQYXJ0aWNsZSBidXJzdCBmb3JlZ3JvdW5kIGxheWVyXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy5sYXlvdXRCb2FyZCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0Qm9hcmQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbGxiYWNrcy5vblJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRCZWFtUGFydGljbGVzKCk6IHZvaWQge1xuICAgIHRoaXMuYmVhbVBhcnRpY2xlcyA9IFtdO1xuICAgIChbJ2V0aG9zJywgJ3BhdGhvcycsICdsb2dvcyddIGFzIEFwcGVhbFR5cGVbXSkuZm9yRWFjaCgoYXBwZWFsKSA9PiB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgICB0aGlzLmJlYW1QYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgYXBwZWFsLFxuICAgICAgICAgIHQ6IGkgLyA2LFxuICAgICAgICAgIHNwZWVkOiAwLjM2ICsgKGkgJSAzKSAqIDAuMDgsXG4gICAgICAgICAgc2l6ZTogMyArIChpICUgMikgKiAxLjUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgbGF5b3V0Qm9hcmQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5mdWxjcnVtU3ByaXRlIHx8ICF0aGlzLnByaXNtU3ByaXRlcykgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCh3aWR0aCwgMzIwKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoaGVpZ2h0LCAzMDApO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSBoIDwgNDgwO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBjb21wYWN0ID8gNDYgOiA2NDtcbiAgICBjb25zdCBib3R0b21Eb2NrID0gY29tcGFjdCA/IDEzMiA6IE1hdGgubWluKDIyOCwgTWF0aC5tYXgoMTg1LCBoICogMC4zMSkpO1xuICAgIGNvbnN0IGFyZW5hVG9wID0gdG9wU2FmZTtcbiAgICBjb25zdCBhcmVuYUggPSBNYXRoLm1heCgxNTAsIGggLSB0b3BTYWZlIC0gYm90dG9tRG9jayk7XG5cbiAgICAvLyBQb3NpdGlvbiBDZW50cmFsIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBDb3JlXG4gICAgdGhpcy5mdWxjcnVtWCA9IHcgKiAwLjU7XG4gICAgdGhpcy5mdWxjcnVtWSA9IGFyZW5hVG9wICsgYXJlbmFIICogKGNvbXBhY3QgPyAwLjM0IDogMC4zNSk7XG5cbiAgICBjb25zdCBmdWxjcnVtRGlzcGxheSA9IE1hdGgubWluKGNvbXBhY3QgPyA5NCA6IDE1MiwgYXJlbmFIICogMC40NCwgdyAqIDAuMTYpO1xuICAgIHRoaXMuZnVsY3J1bVJhZGl1cyA9IGZ1bGNydW1EaXNwbGF5ICogMC41O1xuICAgIC8vIGZ1bGNydW1fY29yZS5wbmcgaGFzIDMyMHB4IGJvZHkgaW5zaWRlIDUxMnB4IGNhbnZhcyAtPiBzY2FsZSByZWxhdGl2ZSB0byAzMjBweCBjb3JlXG4gICAgdGhpcy5mdWxjcnVtU3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5mdWxjcnVtWCwgdGhpcy5mdWxjcnVtWSlcbiAgICAgIC5zZXRTY2FsZShmdWxjcnVtRGlzcGxheSAvIDMyMCk7XG5cbiAgICAvLyBQb3NpdGlvbiB0aGUgMyBQcmlzbXMgaW4gYSB3aWRlLCBjbGVhbiBjaXZpYy1zdHVkaW8gY3Jlc2NlbnQgYmVsb3cvZmxhbmtpbmcgdGhlIGZ1bGNydW1cbiAgICBjb25zdCBwcmlzbURpc3BsYXkgPSBNYXRoLm1pbihjb21wYWN0ID8gNjQgOiAxMDQsIGFyZW5hSCAqIDAuMzAsIHcgKiAwLjEyKTtcbiAgICBjb25zdCBwcmlzbVNjYWxlID0gcHJpc21EaXNwbGF5IC8gMjQ4O1xuICAgIGNvbnN0IHNwcmVhZFggPSBNYXRoLm1pbih3ICogMC4zMCwgY29tcGFjdCA/IDIyNSA6IDMyMCk7XG4gICAgY29uc3Qgc2lkZVkgPSBhcmVuYVRvcCArIGFyZW5hSCAqIChjb21wYWN0ID8gMC41NiA6IDAuNTUpO1xuICAgIGNvbnN0IGNlbnRlclkgPSBhcmVuYVRvcCArIGFyZW5hSCAqIChjb21wYWN0ID8gMC43MCA6IDAuNjgpO1xuXG4gICAgY29uc3QgY29vcmRzOiBSZWNvcmQ8QXBwZWFsVHlwZSwgeyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IHtcbiAgICAgIGV0aG9zOiB7IHg6IHRoaXMuZnVsY3J1bVggLSBzcHJlYWRYLCB5OiBzaWRlWSB9LFxuICAgICAgcGF0aG9zOiB7IHg6IHRoaXMuZnVsY3J1bVgsIHk6IGNlbnRlclkgfSxcbiAgICAgIGxvZ29zOiB7IHg6IHRoaXMuZnVsY3J1bVggKyBzcHJlYWRYLCB5OiBzaWRlWSB9LFxuICAgIH07XG5cbiAgICAoWydldGhvcycsICdwYXRob3MnLCAnbG9nb3MnXSBhcyBBcHBlYWxUeXBlW10pLmZvckVhY2goKGFwcGVhbCkgPT4ge1xuICAgICAgY29uc3QgeyB4LCB5IH0gPSBjb29yZHNbYXBwZWFsXTtcbiAgICAgIHRoaXMucHJpc21TcHJpdGVzW2FwcGVhbF0uc2V0UG9zaXRpb24oeCwgeSkuc2V0U2NhbGUocHJpc21TY2FsZSk7XG4gICAgICB0aGlzLnByaXNtUG9zaXRpb25zW2FwcGVhbF0gPSB7XG4gICAgICAgIGFwcGVhbCxcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgcmFkaXVzOiBwcmlzbURpc3BsYXkgKiAwLjU1LFxuICAgICAgfTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzLm9uTGF5b3V0Q2hhbmdlKHRoaXMucHJpc21Qb3NpdGlvbnMsIHtcbiAgICAgIHg6IHRoaXMuZnVsY3J1bVgsXG4gICAgICB5OiB0aGlzLmZ1bGNydW1ZLFxuICAgICAgcmFkaXVzOiB0aGlzLmZ1bGNydW1SYWRpdXMsXG4gICAgfSk7XG4gIH1cblxuICBzZXRNZXRlcnMobWV0ZXJzOiBNZXRlclN0YXRlLCBpbWJhbGFuY2VBY3RpdmU6IGJvb2xlYW4sIGlzQmFsYW5jZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1ldGVycyA9IHsgLi4ubWV0ZXJzIH07XG4gICAgdGhpcy5pbWJhbGFuY2VBY3RpdmUgPSBpbWJhbGFuY2VBY3RpdmU7XG4gICAgdGhpcy5pc0JhbGFuY2VkID0gaXNCYWxhbmNlZDtcblxuICAgIC8vIFRpbHQgYmFsYW5jZSBiZWFtIHRvd2FyZCBMb2dvcyAoK3JpZ2h0KSBvciBFdGhvcyAoLWxlZnQpLCB3aXRoIFBhdGhvcyBhZGRpbmcgd29iYmxlXG4gICAgY29uc3QgdG90YWwgPSBtZXRlcnMuZXRob3MgKyBtZXRlcnMucGF0aG9zICsgbWV0ZXJzLmxvZ29zO1xuICAgIGlmICh0b3RhbCA9PT0gMCkge1xuICAgICAgdGhpcy50YXJnZXRUaWx0ID0gMDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbHJEaWZmID0gKG1ldGVycy5sb2dvcyAtIG1ldGVycy5ldGhvcykgLyBNYXRoLm1heCgyLCB0b3RhbCk7XG4gICAgICBjb25zdCBwYXRob3NCaWFzID0gbWV0ZXJzLnBhdGhvcyA+IDAgJiYgbWV0ZXJzLmxvZ29zID09PSAwID8gLTAuMjIgOiAwO1xuICAgICAgdGhpcy50YXJnZXRUaWx0ID0gUGhhc2VyLk1hdGguQ2xhbXAobHJEaWZmICogMC42NSArIHBhdGhvc0JpYXMsIC0wLjQyLCAwLjQyKTtcbiAgICB9XG4gIH1cblxuICBzZXRIb3ZlckFwcGVhbChhcHBlYWw6IEFwcGVhbFR5cGUgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5ob3ZlckFwcGVhbCA9IGFwcGVhbDtcbiAgfVxuXG4gIHRyaWdnZXJUYWdGZWVkYmFjayhhcHBlYWw6IEFwcGVhbFR5cGUsIGNvcnJlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnByaXNtUHVsc2VbYXBwZWFsXSA9IDEuMDtcbiAgICBjb25zdCBwb3MgPSB0aGlzLnByaXNtUG9zaXRpb25zW2FwcGVhbF07XG4gICAgY29uc3QgY29sID0gY29ycmVjdCA/IEFQUEVBTF9DT0xPUlNbYXBwZWFsXS5tYWluIDogMHhmZjU1NTU7XG4gICAgY29uc3QgY291bnQgPSBjb3JyZWN0ID8gMjIgOiAxMjtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BkID0gY29ycmVjdCA/IDkwICsgTWF0aC5yYW5kb20oKSAqIDE0MCA6IDYwICsgTWF0aC5yYW5kb20oKSAqIDgwO1xuICAgICAgdGhpcy5idXJzdFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogcG9zLngsXG4gICAgICAgIHk6IHBvcy55LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gMHhmZmZmZmYgOiBjb2wsXG4gICAgICAgIHNpemU6IGNvcnJlY3QgPyAzICsgTWF0aC5yYW5kb20oKSAqIDMgOiAyLjUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAoY29ycmVjdCkge1xuICAgICAgLy8gQWxzbyBidXJzdCBhIGZldyBzcGFya3MgYXQgdGhlIGNlbnRyYWwgZnVsY3J1bSBjb3JlXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCBzcGQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiA5MDtcbiAgICAgICAgdGhpcy5idXJzdFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICB4OiB0aGlzLmZ1bGNydW1YLFxuICAgICAgICAgIHk6IHRoaXMuZnVsY3J1bVksXG4gICAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjQgKyBNYXRoLnJhbmRvbSgpICogMC4yLFxuICAgICAgICAgIGNvbG9yOiBBUFBFQUxfQ09MT1JTW2FwcGVhbF0ubGlnaHQsXG4gICAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDIsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjI4O1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJJbWJhbGFuY2VTaG9ja3dhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMC4zODtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gMjQ7XG4gICAgICBjb25zdCBzcGQgPSAxMTAgKyBNYXRoLnJhbmRvbSgpICogNzA7XG4gICAgICB0aGlzLmJ1cnN0UGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLmZ1bGNydW1YLFxuICAgICAgICB5OiB0aGlzLmZ1bGNydW1ZLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUsXG4gICAgICAgIGNvbG9yOiAweGY0M2Y1ZSxcbiAgICAgICAgc2l6ZTogMy41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc3RlcFZpc3VhbHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIFNtb290aGx5IGludGVycG9sYXRlIGJhbGFuY2UgZnVsY3J1bSB0aWx0XG4gICAgY29uc3Qgd29iYmxlID0gdGhpcy5pbWJhbGFuY2VBY3RpdmUgPyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA5KSAqIDAuMDYgOiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjgpICogMC4wMTU7XG4gICAgdGhpcy5jdXJyZW50VGlsdCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmN1cnJlbnRUaWx0LCB0aGlzLnRhcmdldFRpbHQgKyB3b2JibGUsIE1hdGgubWluKDEsIGR0ICogNikpO1xuXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBEZWNheSBwcmlzbSBwdWxzZXMgJiBhcHBseSBnZW50bGUgYnJlYXRoaW5nIHNjYWxlXG4gICAgKFsnZXRob3MnLCAncGF0aG9zJywgJ2xvZ29zJ10gYXMgQXBwZWFsVHlwZVtdKS5mb3JFYWNoKChhcHBlYWwpID0+IHtcbiAgICAgIHRoaXMucHJpc21QdWxzZVthcHBlYWxdID0gTWF0aC5tYXgoMCwgdGhpcy5wcmlzbVB1bHNlW2FwcGVhbF0gLSBkdCAqIDIuNCk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLnByaXNtU3ByaXRlc1thcHBlYWxdO1xuICAgICAgaWYgKCFzcHJpdGUpIHJldHVybjtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMucHJpc21Qb3NpdGlvbnNbYXBwZWFsXTtcbiAgICAgIGNvbnN0IGJhc2VTY2FsZSA9IChwb3MucmFkaXVzIC8gMC41NSkgLyAyNDg7XG4gICAgICBjb25zdCBob3ZlckJvb3N0ID0gdGhpcy5ob3ZlckFwcGVhbCA9PT0gYXBwZWFsID8gMS4xIDogMS4wO1xuICAgICAgY29uc3QgcHVsc2VCb29zdCA9IDEgKyB0aGlzLnByaXNtUHVsc2VbYXBwZWFsXSAqIDAuMTY7XG4gICAgICBjb25zdCBicmVhdGhlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuNCArIChhcHBlYWwgPT09ICdldGhvcycgPyAwIDogYXBwZWFsID09PSAncGF0aG9zJyA/IDIgOiA0KSkgKiAwLjAyO1xuICAgICAgc3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIGhvdmVyQm9vc3QgKiBwdWxzZUJvb3N0ICogYnJlYXRoZSk7XG4gICAgfSk7XG5cbiAgICAvLyBTdWJ0bGUgcm90YXRpb24gb24gZnVsY3J1bSBjb3JlXG4gICAgaWYgKHRoaXMuZnVsY3J1bVNwcml0ZSkge1xuICAgICAgY29uc3Qgc2hha2VYID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDggKiAodGhpcy5zaGFrZVRpbWVyIC8gMC4zNSkgOiAwO1xuICAgICAgY29uc3Qgc2hha2VZID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC4zNSkgOiAwO1xuICAgICAgdGhpcy5mdWxjcnVtU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuZnVsY3J1bVggKyBzaGFrZVgsIHRoaXMuZnVsY3J1bVkgKyBzaGFrZVkpO1xuICAgICAgdGhpcy5mdWxjcnVtU3ByaXRlLnNldFJvdGF0aW9uKHRoaXMuY3VycmVudFRpbHQgKiAwLjUpO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgYmVhbSBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5iZWFtUGFydGljbGVzKSB7XG4gICAgICBjb25zdCBjaGFyZ2UgPSB0aGlzLm1ldGVyc1twLmFwcGVhbF07XG4gICAgICBjb25zdCBzcGVlZE11bCA9IDAuNTUgKyBNYXRoLm1pbihjaGFyZ2UsIDQpICogMC4zNTtcbiAgICAgIHAudCA9IChwLnQgKyBkdCAqIHAuc3BlZWQgKiBzcGVlZE11bCkgJSAxO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgYnVyc3QgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYnVyc3RQYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGJwID0gdGhpcy5idXJzdFBhcnRpY2xlc1tpXTtcbiAgICAgIGJwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoYnAubGlmZSA+PSBicC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuYnVyc3RQYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnAueCArPSBicC52eCAqIGR0O1xuICAgICAgICBicC55ICs9IGJwLnZ5ICogZHQ7XG4gICAgICAgIGJwLnZ4ICo9IDAuOTQ7XG4gICAgICAgIGJwLnZ5ICo9IDAuOTQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3U3RyZWFtc0FuZFJpbmdzKCk7XG4gICAgdGhpcy5kcmF3RnVsY3J1bU92ZXJsYXkoKTtcbiAgICB0aGlzLmRyYXdCdXJzdFBhcnRpY2xlcygpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwVmlzdWFscyhkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdHJlYW1zQW5kUmluZ3MoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0cmVhbUdmeCkgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLnN0cmVhbUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgb3V0ZXIgdGVsZW1ldHJ5IHJpbmcgYXJvdW5kIGZ1bGNydW1cbiAgICBjb25zdCByaW5nUiA9IHRoaXMuZnVsY3J1bVJhZGl1cyAqIDEuNDI7XG4gICAgY29uc3QgcmluZ0NvbG9yID0gdGhpcy5pbWJhbGFuY2VBY3RpdmUgPyAweGY0M2Y1ZSA6IHRoaXMuaXNCYWxhbmNlZCA/IDB4MzRkMzk5IDogMHhmNWI4MmU7XG4gICAgY29uc3QgcmluZ0FscGhhID0gdGhpcy5pbWJhbGFuY2VBY3RpdmVcbiAgICAgID8gMC4zNSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDgpICogMC4yNVxuICAgICAgOiB0aGlzLmlzQmFsYW5jZWRcbiAgICAgICAgPyAwLjQyICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMykgKiAwLjEyXG4gICAgICAgIDogMC4xODtcblxuICAgIGcubGluZVN0eWxlKHRoaXMuaW1iYWxhbmNlQWN0aXZlID8gMyA6IDIsIHJpbmdDb2xvciwgcmluZ0FscGhhKTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmZ1bGNydW1YLCB0aGlzLmZ1bGNydW1ZLCByaW5nUik7XG5cbiAgICAvLyBEcmF3IGdsb3dpbmcgZW5lcmd5IHN0cmVhbXMgZnJvbSBlYWNoIHByaXNtIHRvIHRoZSBjZW50cmFsIGZ1bGNydW1cbiAgICAoWydldGhvcycsICdwYXRob3MnLCAnbG9nb3MnXSBhcyBBcHBlYWxUeXBlW10pLmZvckVhY2goKGFwcGVhbCkgPT4ge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5wcmlzbVBvc2l0aW9uc1thcHBlYWxdO1xuICAgICAgY29uc3QgY2hhcmdlID0gdGhpcy5tZXRlcnNbYXBwZWFsXTtcbiAgICAgIGNvbnN0IGNvbCA9IEFQUEVBTF9DT0xPUlNbYXBwZWFsXTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHRoaXMuaG92ZXJBcHBlYWwgPT09IGFwcGVhbDtcblxuICAgICAgLy8gSGFsbyBiZWhpbmQgcHJpc21cbiAgICAgIGNvbnN0IGhhbG9BbHBoYSA9IGlzSG92ZXJlZCA/IDAuMzYgOiAwLjEyICsgTWF0aC5taW4oY2hhcmdlLCA0KSAqIDAuMDYgKyB0aGlzLnByaXNtUHVsc2VbYXBwZWFsXSAqIDAuMjU7XG4gICAgICBnLmZpbGxTdHlsZShjb2wubWFpbiwgaGFsb0FscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShwb3MueCwgcG9zLnksIHBvcy5yYWRpdXMgKiAoaXNIb3ZlcmVkID8gMS4zMiA6IDEuMTIpKTtcblxuICAgICAgaWYgKGlzSG92ZXJlZCkge1xuICAgICAgICBnLmxpbmVTdHlsZSgzLCBjb2wubGlnaHQsIDAuOSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHBvcy54LCBwb3MueSwgcG9zLnJhZGl1cyAqIDEuMTgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDdXJ2ZWQgcXVhZHJhdGljLWxpa2UgZW5lcmd5IGJlYW0gKHNhbXBsZWQgcG9seWxpbmUpXG4gICAgICBjb25zdCBtaWRYID0gKHBvcy54ICsgdGhpcy5mdWxjcnVtWCkgKiAwLjU7XG4gICAgICBjb25zdCBtaWRZID0gKHBvcy55ICsgdGhpcy5mdWxjcnVtWSkgKiAwLjUgLSAoYXBwZWFsID09PSAncGF0aG9zJyA/IDAgOiAyOCk7XG5cbiAgICAgIGNvbnN0IGJhc2VXaWR0aCA9IDIuNSArIE1hdGgubWluKGNoYXJnZSwgNCkgKiAyLjIgKyB0aGlzLnByaXNtUHVsc2VbYXBwZWFsXSAqIDQ7XG4gICAgICBjb25zdCBiYXNlQWxwaGEgPSBjaGFyZ2UgPiAwID8gMC40NSArIE1hdGgubWluKGNoYXJnZSwgNCkgKiAwLjEyIDogMC4xNjtcblxuICAgICAgLy8gT3V0ZXIgZ2xvdyBiZWFtXG4gICAgICBnLmxpbmVTdHlsZShiYXNlV2lkdGggKiAyLjYsIGNvbC5tYWluLCBiYXNlQWxwaGEgKiAwLjMyKTtcbiAgICAgIHRoaXMuc3Ryb2tlUXVhZEN1cnZlKGcsIHBvcy54LCBwb3MueSwgbWlkWCwgbWlkWSwgdGhpcy5mdWxjcnVtWCwgdGhpcy5mdWxjcnVtWSk7XG5cbiAgICAgIC8vIENvcmUgbHVtaW5vdXMgYmVhbVxuICAgICAgZy5saW5lU3R5bGUoYmFzZVdpZHRoLCBjb2wubGlnaHQsIGJhc2VBbHBoYSAqIDAuOSk7XG4gICAgICB0aGlzLnN0cm9rZVF1YWRDdXJ2ZShnLCBwb3MueCwgcG9zLnksIG1pZFgsIG1pZFksIHRoaXMuZnVsY3J1bVgsIHRoaXMuZnVsY3J1bVkpO1xuICAgIH0pO1xuXG4gICAgLy8gRmxvd2luZyBsaWdodCBtb3RlcyBhbG9uZyBiZWFtc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmJlYW1QYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGNoYXJnZSA9IHRoaXMubWV0ZXJzW3AuYXBwZWFsXTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMucHJpc21Qb3NpdGlvbnNbcC5hcHBlYWxdO1xuICAgICAgY29uc3QgbWlkWCA9IChwb3MueCArIHRoaXMuZnVsY3J1bVgpICogMC41O1xuICAgICAgY29uc3QgbWlkWSA9IChwb3MueSArIHRoaXMuZnVsY3J1bVkpICogMC41IC0gKHAuYXBwZWFsID09PSAncGF0aG9zJyA/IDAgOiAyOCk7XG4gICAgICBjb25zdCB0ID0gcC50O1xuICAgICAgY29uc3QgaW52ID0gMSAtIHQ7XG4gICAgICBjb25zdCB4ID0gaW52ICogaW52ICogcG9zLnggKyAyICogaW52ICogdCAqIG1pZFggKyB0ICogdCAqIHRoaXMuZnVsY3J1bVg7XG4gICAgICBjb25zdCB5ID0gaW52ICogaW52ICogcG9zLnkgKyAyICogaW52ICogdCAqIG1pZFkgKyB0ICogdCAqIHRoaXMuZnVsY3J1bVk7XG5cbiAgICAgIGNvbnN0IGFscGhhID0gY2hhcmdlID4gMCA/IDAuODUgOiAwLjI1O1xuICAgICAgZy5maWxsU3R5bGUoQVBQRUFMX0NPTE9SU1twLmFwcGVhbF0ubGlnaHQsIGFscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCBwLnNpemUgKyBNYXRoLm1pbihjaGFyZ2UsIDMpICogMC41NSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdHJva2VRdWFkQ3VydmUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHgwOiBudW1iZXIsXG4gICAgeTA6IG51bWJlcixcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gMTQ7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh4MCwgeTApO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBpbnYgPSAxIC0gdDtcbiAgICAgIGNvbnN0IHggPSBpbnYgKiBpbnYgKiB4MCArIDIgKiBpbnYgKiB0ICogY3ggKyB0ICogdCAqIHgxO1xuICAgICAgY29uc3QgeSA9IGludiAqIGludiAqIHkwICsgMiAqIGludiAqIHQgKiBjeSArIHQgKiB0ICogeTE7XG4gICAgICBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGdWxjcnVtT3ZlcmxheSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZnVsY3J1bUdmeCkgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ1bGNydW1HZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gQmFsYW5jZSBTY2FsZSBGdWxjcnVtIEJlYW0gYWNyb3NzIHRoZSByZWFjdG9yIGNlbnRlclxuICAgIGNvbnN0IGJlYW1IYWxmID0gdGhpcy5mdWxjcnVtUmFkaXVzICogMS4yODtcbiAgICBjb25zdCBjb3MgPSBNYXRoLmNvcyh0aGlzLmN1cnJlbnRUaWx0KTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbih0aGlzLmN1cnJlbnRUaWx0KTtcbiAgICBjb25zdCBseCA9IHRoaXMuZnVsY3J1bVggLSBjb3MgKiBiZWFtSGFsZjtcbiAgICBjb25zdCBseSA9IHRoaXMuZnVsY3J1bVkgLSBzaW4gKiBiZWFtSGFsZjtcbiAgICBjb25zdCByeCA9IHRoaXMuZnVsY3J1bVggKyBjb3MgKiBiZWFtSGFsZjtcbiAgICBjb25zdCByeSA9IHRoaXMuZnVsY3J1bVkgKyBzaW4gKiBiZWFtSGFsZjtcblxuICAgIC8vIFN1YnRsZSBkYXJrIGJhY2tpbmcgdW5kZXIgYmVhbSBmb3IgY3Jpc3Agc2lsaG91ZXR0ZVxuICAgIGcubGluZVN0eWxlKDgsIDB4MGIxMjIwLCAwLjc1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGx4LCBseSwgcngsIHJ5KTtcblxuICAgIC8vIE1ldGFsbGljIGJyYXNzL2VtZXJhbGQvY3JpbXNvbiBiZWFtXG4gICAgY29uc3QgYmVhbUNvbG9yID0gdGhpcy5pbWJhbGFuY2VBY3RpdmUgPyAweGY0M2Y1ZSA6IHRoaXMuaXNCYWxhbmNlZCA/IDB4MzRkMzk5IDogMHhlMmMyNzU7XG4gICAgZy5saW5lU3R5bGUoNCwgYmVhbUNvbG9yLCAwLjk1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGx4LCBseSwgcngsIHJ5KTtcblxuICAgIC8vIEVuZGNhcHMgKEdvbGQgbGVmdCA9IEV0aG9zIHNpZGUsIEN5YW4gcmlnaHQgPSBMb2dvcyBzaWRlKVxuICAgIGcuZmlsbFN0eWxlKEFQUEVBTF9DT0xPUlMuZXRob3MubWFpbiwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKGx4LCBseSwgNik7XG4gICAgZy5maWxsU3R5bGUoQVBQRUFMX0NPTE9SUy5sb2dvcy5tYWluLCAwLjk1KTtcbiAgICBnLmZpbGxDaXJjbGUocngsIHJ5LCA2KTtcblxuICAgIC8vIENlbnRlciBlcXVpbGlicml1bSBkaWFtb25kXG4gICAgZy5maWxsU3R5bGUoYmVhbUNvbG9yLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUodGhpcy5mdWxjcnVtWCwgdGhpcy5mdWxjcnVtWSwgNik7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCdXJzdFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZnhHZngpIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBicCBvZiB0aGlzLmJ1cnN0UGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSBicC5saWZlIC8gYnAubWF4TGlmZTtcbiAgICAgIGcuZmlsbFN0eWxlKGJwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUoYnAueCwgYnAueSwgYnAuc2l6ZSAqICgwLjYgKyBhbHBoYSAqIDAuNSkpO1xuICAgIH1cbiAgfVxuXG4gIGdldFByaXNtUG9zaXRpb25zKCk6IFJlY29yZDxBcHBlYWxUeXBlLCBQcmlzbVNjcmVlblBvcz4ge1xuICAgIHJldHVybiB0aGlzLnByaXNtUG9zaXRpb25zO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBBcHBlYWxUeXBlLFxuICBDYW1wYWlnbkNhc2UsXG4gIENhc2VSZXN1bHQsXG4gIEV4Y2VycHRTZWdtZW50LFxuICBHYW1lUnVudGltZVN0YXRlLFxuICBQcmlzbVNjcmVlblBvcyxcbiAgVmVyZGljdElkLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFZFUkRJQ1RfT1BUSU9OUyB9IGZyb20gJy4vZGF0YS9jYXNlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKHRpbWVkTW9kZTogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25TZWxlY3RTZWdtZW50OiAoaWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25UYWdTZWdtZW50OiAoc2VnbWVudElkOiBzdHJpbmcsIGFwcGVhbDogQXBwZWFsVHlwZSkgPT4gdm9pZDtcbiAgb25EcmFnSG92ZXI6IChhcHBlYWw6IEFwcGVhbFR5cGUgfCBudWxsKSA9PiB2b2lkO1xuICBvblN1Ym1pdFZlcmRpY3Q6ICh2ZXJkaWN0OiBWZXJkaWN0SWQpID0+IHZvaWQ7XG4gIG9uTmV4dENhc2U6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydEFsbDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5jb25zdCBBUFBFQUxfTUVUQTogUmVjb3JkPEFwcGVhbFR5cGUsIHsgbGFiZWw6IHN0cmluZzsgc3ViOiBzdHJpbmc7IGtleTogc3RyaW5nOyBjb2xvckNsYXNzOiBzdHJpbmcgfT4gPSB7XG4gIGV0aG9zOiB7IGxhYmVsOiAnRVRIT1MnLCBzdWI6ICdDcmVkaWJpbGl0eScsIGtleTogJzEnLCBjb2xvckNsYXNzOiAnZXRob3MnIH0sXG4gIHBhdGhvczogeyBsYWJlbDogJ1BBVEhPUycsIHN1YjogJ0Vtb3Rpb24nLCBrZXk6ICcyJywgY29sb3JDbGFzczogJ3BhdGhvcycgfSxcbiAgbG9nb3M6IHsgbGFiZWw6ICdMT0dPUycsIHN1YjogJ0xvZ2ljIC8gRGF0YScsIGtleTogJzMnLCBjb2xvckNsYXNzOiAnbG9nb3MnIH0sXG59O1xuXG5leHBvcnQgY2xhc3MgVUlNYW5hZ2VyIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYjogVUlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpbWVkVG9nZ2xlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGltZWRNb2RlID0gdHJ1ZTtcblxuICBwcml2YXRlIGh1ZEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZENhc2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUaXRsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJhbGFuY2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUaW1lciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQWNjITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGF1c2VCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaGVscEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcHJpc21MYWJlbHNMYXllciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByaXNtQmFkZ2VzITogUmVjb3JkPEFwcGVhbFR5cGUsIEhUTUxFbGVtZW50PjtcbiAgcHJpdmF0ZSBwcmlzbUNvdW50cyE6IFJlY29yZDxBcHBlYWxUeXBlLCBIVE1MRWxlbWVudD47XG4gIHByaXZhdGUgcHJpc21GaWxscyE6IFJlY29yZDxBcHBlYWxUeXBlLCBIVE1MRWxlbWVudD47XG5cbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBkb2NrITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZG9ja0JyaWVmaW5nITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZG9ja0NhcmRzITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwYXVzZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWxwT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZlcmRpY3RPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGVicmllZk92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnYW1lb3Zlck92ZXJsYXkhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHByaXNtUG9zaXRpb25zOiBSZWNvcmQ8QXBwZWFsVHlwZSwgUHJpc21TY3JlZW5Qb3M+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ2dpbmdTZWdtZW50SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdHaG9zdDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RHJhZ0hvdmVyOiBBcHBlYWxUeXBlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNhbGxiYWNrczogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIHR5cGVvZiB3aW5kb3cubWF0Y2hNZWRpYSA9PT0gJ2Z1bmN0aW9uJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIHRoaXMuYnVpbGRET00oKTtcbiAgICB0aGlzLmJpbmRHbG9iYWxEcmFnKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkRE9NKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8IS0tIFRvcCBDaXZpYyBTdHVkaW8gSFVEIC0tPlxuICAgICAgPGhlYWRlciBjbGFzcz1cImh1ZC1iYXIgaGlkZGVuXCIgaWQ9XCJodWQtYmFyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbGVmdFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXBpbGxcIiBpZD1cImh1ZC1jYXNlXCI+Q0FTRSAwMS8wNjwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1jYW1wYWlnbi10aXRsZVwiIGlkPVwiaHVkLXRpdGxlXCI+SGFyYm9ydmlldyBDbGVhbiBXYXRlcjwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtY2VudGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhbGFuY2UtYmFkZ2UgbmV1dHJhbFwiIGlkPVwiaHVkLWJhbGFuY2VcIj5DQUxJQlJBVElORyBQUklTTTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aW1lci1waWxsXCIgaWQ9XCJodWQtdGltZXJcIj4wMToxNTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1yaWdodFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNoaXBcIj48c3BhbiBjbGFzcz1cInN0YXQtbGJsXCI+U0NPUkU8L3NwYW4+PHN0cm9uZyBpZD1cImh1ZC1zY29yZVwiPjA8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jaGlwXCI+PHNwYW4gY2xhc3M9XCJzdGF0LWxibFwiPkFDQzwvc3Bhbj48c3Ryb25nIGlkPVwiaHVkLWFjY1wiPjEwMCU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1wYXVzZVwiIHRpdGxlPVwiUGF1c2UgLyBSZXZpZXcgKFApXCIgYXJpYS1sYWJlbD1cIlBhdXNlXCI+XHUyM0Y4PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4tbXV0ZVwiIHRpdGxlPVwiVG9nZ2xlIEF1ZGlvXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBBdWRpb1wiPlx1RDgzRFx1REQwQTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIGlkPVwiYnRuLWhlbHBcIiB0aXRsZT1cIlJoZXRvcmljYWwgR3VpZGVcIiBhcmlhLWxhYmVsPVwiUmhldG9yaWNhbCBHdWlkZVwiPj88L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2hlYWRlcj5cblxuICAgICAgPCEtLSBTeW5jZWQgUHJpc20gQmFkZ2VzIHBvc2l0aW9uZWQgYmVuZWF0aCBlYWNoIFBoYXNlciBQcmlzbSAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJwcmlzbS1sYWJlbHMtbGF5ZXIgaGlkZGVuXCIgaWQ9XCJwcmlzbS1sYWJlbHMtbGF5ZXJcIj5cbiAgICAgICAgJHsoWydldGhvcycsICdwYXRob3MnLCAnbG9nb3MnXSBhcyBBcHBlYWxUeXBlW10pXG4gICAgICAgICAgLm1hcChcbiAgICAgICAgICAgIChhKSA9PiBgXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaXNtLWJhZGdlICR7YX1cIiBkYXRhLWFwcGVhbD1cIiR7YX1cIiBpZD1cInByaXNtLWJhZGdlLSR7YX1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcmlzbS1iYWRnZS10b3BcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwcmlzbS1uYW1lXCI+JHtBUFBFQUxfTUVUQVthXS5sYWJlbH08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicHJpc20tc3ViXCI+JHtBUFBFQUxfTUVUQVthXS5zdWJ9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInByaXNtLWtleVwiPiR7dGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAnVEFQJyA6ICdbJyArIEFQUEVBTF9NRVRBW2FdLmtleSArICddJ308L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcmlzbS1tZXRlci10cmFja1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJpc20tbWV0ZXItZmlsbCAke2F9XCIgaWQ9XCJwcmlzbS1maWxsLSR7YX1cIiBzdHlsZT1cIndpZHRoOjAlXCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcmlzbS1jb3VudFwiIGlkPVwicHJpc20tY291bnQtJHthfVwiPjAgc3RyZWFtczwvZGl2PlxuICAgICAgICAgIDwvYnV0dG9uPmBcbiAgICAgICAgICApXG4gICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgPC9kaXY+XG5cbiAgICAgIDwhLS0gSW1tZWRpYXRlIEZlZWRiYWNrIFRvYXN0IC0tPlxuICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXRvYXN0IGhpZGRlblwiIGlkPVwiZmVlZGJhY2stdG9hc3RcIj48L2Rpdj5cblxuICAgICAgPCEtLSBCb3R0b20gRXhjZXJwdCBTb3J0aW5nIERvY2sgLS0+XG4gICAgICA8c2VjdGlvbiBjbGFzcz1cImV4Y2VycHQtZG9jayBoaWRkZW5cIiBpZD1cImV4Y2VycHQtZG9ja1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9jay1oZWFkZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvY2stYnJpZWZpbmdcIiBpZD1cImRvY2stYnJpZWZpbmdcIj48L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJkb2NrLWhpbnRcIiBpZD1cImRvY2staGludFwiPiR7XG4gICAgICAgICAgICB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICAgICAgICA/ICdEcmFnIG9yIHRhcCBhIGNhcmQsIHRoZW4gdGFwIGEgUHJpc20nXG4gICAgICAgICAgICAgIDogJ0RyYWcgY2FyZCB0byBhIFByaXNtLCBvciBjbGljayBjYXJkICsgcHJlc3MgWzFdIEV0aG9zIFx1MDBCNyBbMl0gUGF0aG9zIFx1MDBCNyBbM10gTG9nb3MnXG4gICAgICAgICAgfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkb2NrLWNhcmRzXCIgaWQ9XCJkb2NrLWNhcmRzXCI+PC9kaXY+XG4gICAgICA8L3NlY3Rpb24+XG5cbiAgICAgIDwhLS0gVGl0bGUgT3ZlcmxheSAodHJhbnNwYXJlbnQgb3ZlciBsaXZlIGFuaW1hdGVkIFBoYXNlciBib2FyZCkgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgdGl0bGUtYmFja2Ryb3BcIiBpZD1cInRpdGxlLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0dWRpby1wYW5lbCB0aXRsZS1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaXZpYy1leWVicm93XCI+Q0lWSUMgQUQtUkVWSUVXIEJPQVJEIFx1MDBCNyBBTkFMWVNUIFRFUk1JTkFMPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwiZ2FtZS10aXRsZVwiPlBSSVNNIE9GIFBFUlNVQVNJT048L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICBEaXNzZWN0IHNwZWVjaGVzIGFuZCBmdXR1cmlzdGljIHByb2R1Y3QgYWRzIGludG8gdGhyZWUgZ2xvd2luZyByaGV0b3JpY2FsIHN0cmVhbXNcdTIwMTRzcG90IGV0aGljYWwgYmFsYW5jZSB2cy4gbWFuaXB1bGF0aXZlIGV4dHJlbWVzLlxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXBwZWFsLWxlZ2VuZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1pdGVtIGV0aG9zXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+RVRIT1M8L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4+Q3JlZGliaWxpdHksIGNyZWRlbnRpYWxzICZhbXA7IGF1dGhvcml0eTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1pdGVtIHBhdGhvc1wiPlxuICAgICAgICAgICAgICA8c3Ryb25nPlBBVEhPUzwvc3Ryb25nPlxuICAgICAgICAgICAgICA8c3Bhbj5FbW90aW9uLCBmZWFyLCBwcmlkZSAmYW1wOyB1cmdlbmN5PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVnZW5kLWl0ZW0gbG9nb3NcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5MT0dPUzwvc3Ryb25nPlxuICAgICAgICAgICAgICA8c3Bhbj5EYXRhLCBsYWIgdGVzdHMgJmFtcDsgbG9naWNhbCBwcm9vZjwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jb250cm9sc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1vZGUtdG9nZ2xlIGFjdGl2ZVwiIGlkPVwiYnRuLXRpbWVkLXRvZ2dsZVwiPlxuICAgICAgICAgICAgICBcdTIzRjEgVGltZWQgUHJlc3N1cmU6IE9OXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXN0YXJ0XCIgZGlzYWJsZWQ+XG4gICAgICAgICAgICAgIExPQURJTkcgU1RVRElPLi4uXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBQYXVzZSAvIFJldmlldyBPdmVybGF5IC0tPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGhpZGRlblwiIGlkPVwicGF1c2Utb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3R1ZGlvLXBhbmVsIGNvbXBhY3QtcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2l2aWMtZXllYnJvd1wiPkFOQUxZU0lTIFBBVVNFRDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cInBhbmVsLXRpdGxlXCI+UmV2aWV3IE1vZGU8L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwicGFuZWwtY29weVwiPlRha2UgYSBicmVhdGhlciBhbmQgcmV2aWV3IHRoZSB0aHJlZSByaGV0b3JpY2FsIHBpbGxhcnMgYmVmb3JlIHJlc3VtaW5nIHlvdXIgbGl2ZSBib2FyZCBhdWRpdC48L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImFwcGVhbC1sZWdlbmQgY29tcGFjdFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1pdGVtIGV0aG9zXCI+PHN0cm9uZz5FVEhPUzwvc3Ryb25nPjxzcGFuPldobyBpcyBzcGVha2luZyAmYW1wOyB3aHkgdHJ1c3QgdGhlbT88L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVnZW5kLWl0ZW0gcGF0aG9zXCI+PHN0cm9uZz5QQVRIT1M8L3N0cm9uZz48c3Bhbj5XaGF0IGVtb3Rpb24gaXMgYmVpbmcgdHJpZ2dlcmVkPzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZWdlbmQtaXRlbSBsb2dvc1wiPjxzdHJvbmc+TE9HT1M8L3N0cm9uZz48c3Bhbj5XaGF0IHZlcmlmaWFibGUgZGF0YSBvciBtYXRoIGlzIGNpdGVkPzwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tcmVzdW1lXCI+UkVTVU1FIEFOQUxZU0lTPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDwhLS0gUXVpY2sgR3VpZGUgT3ZlcmxheSAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcCBoaWRkZW5cIiBpZD1cImhlbHAtb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3R1ZGlvLXBhbmVsIGNvbXBhY3QtcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2l2aWMtZXllYnJvd1wiPkFOQUxZU1QgRklFTEQgR1VJREU8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJwYW5lbC10aXRsZVwiPlNwb3R0aW5nIE1hbmlwdWxhdGl2ZSBFeHRyZW1lczwvaDI+XG4gICAgICAgICAgPHVsIGNsYXNzPVwiZ3VpZGUtbGlzdFwiPlxuICAgICAgICAgICAgPGxpPjxzdHJvbmcgY2xhc3M9XCJ0eHQtYmFsYW5jZWRcIj5FdGhpY2FsbHkgQmFsYW5jZWQ6PC9zdHJvbmc+IEJsZW5kcyBjcmVkaWJsZSBFdGhvcywgaHVtYW4gUGF0aG9zLCBhbmQgcmVhbCBMb2dvcyBkYXRhLjwvbGk+XG4gICAgICAgICAgICA8bGk+PHN0cm9uZyBjbGFzcz1cInR4dC1wYXRob3NcIj5GZWFyLU1vbmdlcmluZyBUcmFwOjwvc3Ryb25nPiBPdmVybG9hZHMgcGFuaWMgYW5kIGRyZWFkIHdpdGggemVybyBMb2dvcyBldmlkZW5jZS48L2xpPlxuICAgICAgICAgICAgPGxpPjxzdHJvbmcgY2xhc3M9XCJ0eHQtbG9nb3NcIj5IeXBlIE1pcmFnZTo8L3N0cm9uZz4gRmxhc2h5IGJ1enp3b3JkcywgRk9NTywgYW5kIGNlbGVicml0eSBlbmRvcnNlbWVudHMgd2l0aCBubyByZWFsIGRhdGEuPC9saT5cbiAgICAgICAgICAgIDxsaT48c3Ryb25nIGNsYXNzPVwidHh0LWV0aG9zXCI+RmFsc2UgQXV0aG9yaXR5Ojwvc3Ryb25nPiBTdGFja3MgcHJlc3RpZ2lvdXMgdGl0bGVzIGFuZCBWSVAgc3RhdHVzIHdpdGggemVybyBwcm9vZi48L2xpPlxuICAgICAgICAgIDwvdWw+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLWNsb3NlLWhlbHBcIj5HT1QgSVQ8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBCb2FyZCBSZXZpZXcgVmVyZGljdCBPdmVybGF5IC0tPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGhpZGRlblwiIGlkPVwidmVyZGljdC1vdmVybGF5XCI+PC9kaXY+XG5cbiAgICAgIDwhLS0gQ2FzZSBEZWJyaWVmIE92ZXJsYXkgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgaGlkZGVuXCIgaWQ9XCJkZWJyaWVmLW92ZXJsYXlcIj48L2Rpdj5cblxuICAgICAgPCEtLSBGaW5hbCBDZXJ0aWZpY2F0aW9uIC8gR2FtZSBPdmVyIE92ZXJsYXkgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgaGlkZGVuXCIgaWQ9XCJnYW1lb3Zlci1vdmVybGF5XCI+PC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5xKCcjdGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuc3RhcnRCdG4gPSB0aGlzLnEoJyNidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpbWVkVG9nZ2xlID0gdGhpcy5xKCcjYnRuLXRpbWVkLXRvZ2dsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5odWRCYXIgPSB0aGlzLnEoJyNodWQtYmFyJyk7XG4gICAgdGhpcy5odWRDYXNlID0gdGhpcy5xKCcjaHVkLWNhc2UnKTtcbiAgICB0aGlzLmh1ZFRpdGxlID0gdGhpcy5xKCcjaHVkLXRpdGxlJyk7XG4gICAgdGhpcy5odWRCYWxhbmNlID0gdGhpcy5xKCcjaHVkLWJhbGFuY2UnKTtcbiAgICB0aGlzLmh1ZFRpbWVyID0gdGhpcy5xKCcjaHVkLXRpbWVyJyk7XG4gICAgdGhpcy5odWRTY29yZSA9IHRoaXMucSgnI2h1ZC1zY29yZScpO1xuICAgIHRoaXMuaHVkQWNjID0gdGhpcy5xKCcjaHVkLWFjYycpO1xuICAgIHRoaXMucGF1c2VCdG4gPSB0aGlzLnEoJyNidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLnEoJyNidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaGVscEJ0biA9IHRoaXMucSgnI2J0bi1oZWxwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnByaXNtTGFiZWxzTGF5ZXIgPSB0aGlzLnEoJyNwcmlzbS1sYWJlbHMtbGF5ZXInKTtcbiAgICB0aGlzLnByaXNtQmFkZ2VzID0ge1xuICAgICAgZXRob3M6IHRoaXMucSgnI3ByaXNtLWJhZGdlLWV0aG9zJyksXG4gICAgICBwYXRob3M6IHRoaXMucSgnI3ByaXNtLWJhZGdlLXBhdGhvcycpLFxuICAgICAgbG9nb3M6IHRoaXMucSgnI3ByaXNtLWJhZGdlLWxvZ29zJyksXG4gICAgfTtcbiAgICB0aGlzLnByaXNtQ291bnRzID0ge1xuICAgICAgZXRob3M6IHRoaXMucSgnI3ByaXNtLWNvdW50LWV0aG9zJyksXG4gICAgICBwYXRob3M6IHRoaXMucSgnI3ByaXNtLWNvdW50LXBhdGhvcycpLFxuICAgICAgbG9nb3M6IHRoaXMucSgnI3ByaXNtLWNvdW50LWxvZ29zJyksXG4gICAgfTtcbiAgICB0aGlzLnByaXNtRmlsbHMgPSB7XG4gICAgICBldGhvczogdGhpcy5xKCcjcHJpc20tZmlsbC1ldGhvcycpLFxuICAgICAgcGF0aG9zOiB0aGlzLnEoJyNwcmlzbS1maWxsLXBhdGhvcycpLFxuICAgICAgbG9nb3M6IHRoaXMucSgnI3ByaXNtLWZpbGwtbG9nb3MnKSxcbiAgICB9O1xuXG4gICAgdGhpcy5mZWVkYmFja1RvYXN0ID0gdGhpcy5xKCcjZmVlZGJhY2stdG9hc3QnKTtcbiAgICB0aGlzLmRvY2sgPSB0aGlzLnEoJyNleGNlcnB0LWRvY2snKTtcbiAgICB0aGlzLmRvY2tCcmllZmluZyA9IHRoaXMucSgnI2RvY2stYnJpZWZpbmcnKTtcbiAgICB0aGlzLmRvY2tDYXJkcyA9IHRoaXMucSgnI2RvY2stY2FyZHMnKTtcblxuICAgIHRoaXMucGF1c2VPdmVybGF5ID0gdGhpcy5xKCcjcGF1c2Utb3ZlcmxheScpO1xuICAgIHRoaXMuaGVscE92ZXJsYXkgPSB0aGlzLnEoJyNoZWxwLW92ZXJsYXknKTtcbiAgICB0aGlzLnZlcmRpY3RPdmVybGF5ID0gdGhpcy5xKCcjdmVyZGljdC1vdmVybGF5Jyk7XG4gICAgdGhpcy5kZWJyaWVmT3ZlcmxheSA9IHRoaXMucSgnI2RlYnJpZWYtb3ZlcmxheScpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5ID0gdGhpcy5xKCcjZ2FtZW92ZXItb3ZlcmxheScpO1xuXG4gICAgLy8gV2lyZSBzdGF0aWMgY29udHJvbHNcbiAgICB0aGlzLnRpbWVkVG9nZ2xlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50aW1lZE1vZGUgPSAhdGhpcy50aW1lZE1vZGU7XG4gICAgICB0aGlzLnRpbWVkVG9nZ2xlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMudGltZWRNb2RlKTtcbiAgICAgIHRoaXMudGltZWRUb2dnbGUudGV4dENvbnRlbnQgPSB0aGlzLnRpbWVkTW9kZVxuICAgICAgICA/ICdcdTIzRjEgVGltZWQgUHJlc3N1cmU6IE9OJ1xuICAgICAgICA6ICdcdTIzRjEgVGltZWQgUHJlc3N1cmU6IE9GRiAoUmVsYXhlZCknO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXJ0QnRuLmRpc2FibGVkKSByZXR1cm47XG4gICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKHRoaXMudGltZWRNb2RlKTtcbiAgICB9KTtcblxuICAgIHRoaXMucGF1c2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlUGF1c2UoKSk7XG4gICAgdGhpcy5xKCcjYnRuLXJlc3VtZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVBhdXNlKCkpO1xuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYi5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZUljb24obXV0ZWQpO1xuICAgIH0pO1xuICAgIHRoaXMuaGVscEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGVscE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5xKCcjYnRuLWNsb3NlLWhlbHAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGVscE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAoWydldGhvcycsICdwYXRob3MnLCAnbG9nb3MnXSBhcyBBcHBlYWxUeXBlW10pLmZvckVhY2goKGFwcGVhbCkgPT4ge1xuICAgICAgdGhpcy5wcmlzbUJhZGdlc1thcHBlYWxdLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBzZWxlY3RlZENhcmQgPSB0aGlzLmRvY2tDYXJkcy5xdWVyeVNlbGVjdG9yKCcuZXhjZXJwdC1jYXJkLnNlbGVjdGVkJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgICBpZiAoc2VsZWN0ZWRDYXJkPy5kYXRhc2V0LmlkKSB7XG4gICAgICAgICAgdGhpcy5jYi5vblRhZ1NlZ21lbnQoc2VsZWN0ZWRDYXJkLmRhdGFzZXQuaWQsIGFwcGVhbCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBxKHNlbGVjdG9yOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcihzZWxlY3Rvcik7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIFVJIGVsZW1lbnQgJHtzZWxlY3Rvcn1gKTtcbiAgICByZXR1cm4gZWwgYXMgSFRNTEVsZW1lbnQ7XG4gIH1cblxuICBzZXRTY2VuZVJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJ0QnRuLnRleHRDb250ZW50ID0gJ1NUQVJUIEFOQUxZU0lTJztcbiAgfVxuXG4gIHNldE11dGVJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlQnRuLmlubmVySFRNTCA9IG11dGVkXG4gICAgICA/ICc8c3ZnIHdpZHRoPVwiMTVcIiBoZWlnaHQ9XCIxNVwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiIGZpbGw9XCJjdXJyZW50Q29sb3JcIi8+PGxpbmUgeDE9XCIyMlwiIHkxPVwiOVwiIHgyPVwiMTZcIiB5Mj1cIjE1XCIvPjxsaW5lIHgxPVwiMTZcIiB5MT1cIjlcIiB4Mj1cIjIyXCIgeTI9XCIxNVwiLz48L3N2Zz4nXG4gICAgICA6ICc8c3ZnIHdpZHRoPVwiMTVcIiBoZWlnaHQ9XCIxNVwiIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiIGZpbGw9XCJjdXJyZW50Q29sb3JcIi8+PHBhdGggZD1cIk0xNS41IDguNWE1IDUgMCAwIDEgMCA3XCIvPjxwYXRoIGQ9XCJNMTkgNWE5IDkgMCAwIDEgMCAxNFwiLz48L3N2Zz4nO1xuICB9XG5cbiAgdXBkYXRlUHJpc21MYXlvdXQocG9zaXRpb25zOiBSZWNvcmQ8QXBwZWFsVHlwZSwgUHJpc21TY3JlZW5Qb3M+KTogdm9pZCB7XG4gICAgdGhpcy5wcmlzbVBvc2l0aW9ucyA9IHBvc2l0aW9ucztcbiAgICBjb25zdCBjb21wYWN0ID0gd2luZG93LmlubmVySGVpZ2h0IDwgNDgwO1xuICAgIChbJ2V0aG9zJywgJ3BhdGhvcycsICdsb2dvcyddIGFzIEFwcGVhbFR5cGVbXSkuZm9yRWFjaCgoYXBwZWFsKSA9PiB7XG4gICAgICBjb25zdCBwb3MgPSBwb3NpdGlvbnNbYXBwZWFsXTtcbiAgICAgIGNvbnN0IGJhZGdlID0gdGhpcy5wcmlzbUJhZGdlc1thcHBlYWxdO1xuICAgICAgY29uc3Qgb2Zmc2V0WSA9IHBvcy5yYWRpdXMgKyAoY29tcGFjdCA/IDIyIDogMzApO1xuICAgICAgYmFkZ2Uuc3R5bGUubGVmdCA9IGAke01hdGgucm91bmQocG9zLngpfXB4YDtcbiAgICAgIGJhZGdlLnN0eWxlLnRvcCA9IGAke01hdGgucm91bmQocG9zLnkgKyBvZmZzZXRZKX1weGA7XG4gICAgfSk7XG4gIH1cblxuICByZW5kZXJTdGF0ZShcbiAgICBzdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSxcbiAgICBjdXJyZW50Q2FzZTogQ2FtcGFpZ25DYXNlLFxuICAgIHJlbWFpbmluZ1NlZ21lbnRzOiBFeGNlcnB0U2VnbWVudFtdXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXlpbmcgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpbkdhbWUgPSBzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZSc7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFwbGF5aW5nKTtcbiAgICB0aGlzLnByaXNtTGFiZWxzTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXBsYXlpbmcpO1xuICAgIHRoaXMuZG9jay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcGxheWluZyk7XG4gICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIShwbGF5aW5nICYmIHN0YXRlLnBhdXNlZCkpO1xuICAgIGlmICghcGxheWluZykge1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gIT09ICd2ZXJkaWN0JykgdGhpcy52ZXJkaWN0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSAnZGVicmllZicpIHRoaXMuZGVicmllZk92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHN0YXRlLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJykgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICBpZiAoIWluR2FtZSkgcmV0dXJuO1xuXG4gICAgLy8gSFVEIGZpZWxkc1xuICAgIHRoaXMuaHVkQ2FzZS50ZXh0Q29udGVudCA9IGBDQVNFIDAke2N1cnJlbnRDYXNlLmNhc2VOdW1iZXJ9LzAke3N0YXRlLnRvdGFsQ2FzZXN9IFx1MDBCNyAke2N1cnJlbnRDYXNlLmRpZmZpY3VsdHkudG9VcHBlckNhc2UoKX1gO1xuICAgIHRoaXMuaHVkVGl0bGUudGV4dENvbnRlbnQgPSBjdXJyZW50Q2FzZS50aXRsZTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYCR7c3RhdGUuc2NvcmV9YDtcbiAgICBjb25zdCBhY2MgPVxuICAgICAgc3RhdGUudG90YWxUYWdzID4gMCA/IE1hdGgucm91bmQoKHN0YXRlLmNvcnJlY3RUYWdzIC8gc3RhdGUudG90YWxUYWdzKSAqIDEwMCkgOiAxMDA7XG4gICAgdGhpcy5odWRBY2MudGV4dENvbnRlbnQgPSBgJHthY2N9JWA7XG5cbiAgICAvLyBUaW1lclxuICAgIGlmIChzdGF0ZS50aW1lZE1vZGUpIHtcbiAgICAgIGNvbnN0IHNlY3MgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc3RhdGUudGltZVJlbWFpbmluZykpO1xuICAgICAgY29uc3QgbW0gPSBTdHJpbmcoTWF0aC5mbG9vcihzZWNzIC8gNjApKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgICAgY29uc3Qgc3MgPSBTdHJpbmcoc2VjcyAlIDYwKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IGBcdTIzRjEgJHttbX06JHtzc31gO1xuICAgICAgdGhpcy5odWRUaW1lci5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBzZWNzIDw9IDE1ICYmIHBsYXlpbmcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gJ1x1MjNGMSBSRUxBWEVEJztcbiAgICAgIHRoaXMuaHVkVGltZXIuY2xhc3NMaXN0LnJlbW92ZSgndXJnZW50Jyk7XG4gICAgfVxuXG4gICAgLy8gQmFsYW5jZSByZWFkb3V0XG4gICAgdGhpcy5odWRCYWxhbmNlLmNsYXNzTmFtZSA9ICdiYWxhbmNlLWJhZGdlJztcbiAgICBpZiAoc3RhdGUuaW1iYWxhbmNlV2FybmluZykge1xuICAgICAgdGhpcy5odWRCYWxhbmNlLmNsYXNzTGlzdC5hZGQoJ3dhcm5pbmcnKTtcbiAgICAgIHRoaXMuaHVkQmFsYW5jZS50ZXh0Q29udGVudCA9IGBcdTI2QTAgJHtzdGF0ZS5pbWJhbGFuY2VXYXJuaW5nfWA7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5tZXRlcnMuZXRob3MgPiAwICYmIHN0YXRlLm1ldGVycy5wYXRob3MgPiAwICYmIHN0YXRlLm1ldGVycy5sb2dvcyA+IDApIHtcbiAgICAgIHRoaXMuaHVkQmFsYW5jZS5jbGFzc0xpc3QuYWRkKCdiYWxhbmNlZCcpO1xuICAgICAgdGhpcy5odWRCYWxhbmNlLnRleHRDb250ZW50ID0gJ1x1MjcyNiBCQUxBTkNFRCBTSUdOQUwnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZEJhbGFuY2UuY2xhc3NMaXN0LmFkZCgnbmV1dHJhbCcpO1xuICAgICAgdGhpcy5odWRCYWxhbmNlLnRleHRDb250ZW50ID0gYFNPUlRJTkcgKCR7c3RhdGUucmVtYWluaW5nU2VnbWVudHN9IExFRlQpYDtcbiAgICB9XG5cbiAgICAvLyBQcmlzbSBtZXRlcnNcbiAgICBjb25zdCBtYXhNZXRlciA9IE1hdGgubWF4KDMsIGN1cnJlbnRDYXNlLnNlZ21lbnRzLmxlbmd0aCAtIDEpO1xuICAgIChbJ2V0aG9zJywgJ3BhdGhvcycsICdsb2dvcyddIGFzIEFwcGVhbFR5cGVbXSkuZm9yRWFjaCgoYXBwZWFsKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBzdGF0ZS5tZXRlcnNbYXBwZWFsXTtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgodmFsIC8gbWF4TWV0ZXIpICogMTAwKSk7XG4gICAgICB0aGlzLnByaXNtRmlsbHNbYXBwZWFsXS5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICAgIHRoaXMucHJpc21Db3VudHNbYXBwZWFsXS50ZXh0Q29udGVudCA9IGAke3ZhbH0gJHt2YWwgPT09IDEgPyAnc3RyZWFtJyA6ICdzdHJlYW1zJ31gO1xuICAgIH0pO1xuXG4gICAgLy8gRXhjZXJwdCBkb2NrXG4gICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgIHRoaXMuZG9ja0JyaWVmaW5nLnRleHRDb250ZW50ID0gY3VycmVudENhc2UuYnJpZWZpbmc7XG4gICAgICB0aGlzLnJlbmRlckNhcmRzKHJlbWFpbmluZ1NlZ21lbnRzLCBzdGF0ZS5wbGF5ZXIuc2VsZWN0ZWRTZWdtZW50SWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FyZHMoc2VnbWVudHM6IEV4Y2VycHRTZWdtZW50W10sIHNlbGVjdGVkSWQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmRvY2tDYXJkcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBzZWdtZW50cykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgZXhjZXJwdC1jYXJkJHtzZWcuaWQgPT09IHNlbGVjdGVkSWQgPyAnIHNlbGVjdGVkJyA6ICcnfWA7XG4gICAgICBjYXJkLmRhdGFzZXQuaWQgPSBzZWcuaWQ7XG4gICAgICBjYXJkLnRhYkluZGV4ID0gMDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1xdW90ZVwiPiR7c2VnLnRleHR9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWZvb3RlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC1hY3Rpb25cIj4ke3NlZy5pZCA9PT0gc2VsZWN0ZWRJZCA/ICdTRUxFQ1RFRCBcdTAwQjcgQ0hPT1NFIFBSSVNNJyA6ICdUQVAgT1IgRFJBRyBUTyBQUklTTSd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZXYpID0+IHtcbiAgICAgICAgaWYgKGV2LmJ1dHRvbiAhPT0gMCAmJiBldi5wb2ludGVyVHlwZSA9PT0gJ21vdXNlJykgcmV0dXJuO1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0U2VnbWVudChzZWcuaWQpO1xuICAgICAgICB0aGlzLnN0YXJ0Q2FyZERyYWcoZXYsIHNlZywgY2FyZCk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5kb2NrQ2FyZHMuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGFydENhcmREcmFnKGV2OiBQb2ludGVyRXZlbnQsIHNlZzogRXhjZXJwdFNlZ21lbnQsIGNhcmRFbDogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFggPSBldi5jbGllbnRYO1xuICAgIGNvbnN0IHN0YXJ0WSA9IGV2LmNsaWVudFk7XG4gICAgbGV0IG1vdmVkID0gZmFsc2U7XG5cbiAgICBjb25zdCBvbk1vdmUgPSAobW92ZUV2OiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGNvbnN0IGR4ID0gbW92ZUV2LmNsaWVudFggLSBzdGFydFg7XG4gICAgICBjb25zdCBkeSA9IG1vdmVFdi5jbGllbnRZIC0gc3RhcnRZO1xuICAgICAgaWYgKCFtb3ZlZCAmJiBNYXRoLmh5cG90KGR4LCBkeSkgPiAxMCkge1xuICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdTZWdtZW50SWQgPSBzZWcuaWQ7XG4gICAgICAgIGNhcmRFbC5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZycpO1xuICAgICAgICB0aGlzLmNyZWF0ZURyYWdHaG9zdChzZWcudGV4dCwgbW92ZUV2LmNsaWVudFgsIG1vdmVFdi5jbGllbnRZKTtcbiAgICAgIH1cbiAgICAgIGlmIChtb3ZlZCAmJiB0aGlzLmRyYWdHaG9zdCkge1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS5sZWZ0ID0gYCR7bW92ZUV2LmNsaWVudFh9cHhgO1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHttb3ZlRXYuY2xpZW50WX1weGA7XG4gICAgICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdFByaXNtKG1vdmVFdi5jbGllbnRYLCBtb3ZlRXYuY2xpZW50WSk7XG4gICAgICAgIGlmIChoaXQgIT09IHRoaXMubGFzdERyYWdIb3Zlcikge1xuICAgICAgICAgIHRoaXMubGFzdERyYWdIb3ZlciA9IGhpdDtcbiAgICAgICAgICB0aGlzLmNiLm9uRHJhZ0hvdmVyKGhpdCk7XG4gICAgICAgICAgKFsnZXRob3MnLCAncGF0aG9zJywgJ2xvZ29zJ10gYXMgQXBwZWFsVHlwZVtdKS5mb3JFYWNoKChhKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnByaXNtQmFkZ2VzW2FdLmNsYXNzTGlzdC50b2dnbGUoJ2Ryb3AtaG92ZXInLCBhID09PSBoaXQpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcblxuICAgIGNvbnN0IG9uVXAgPSAodXBFdjogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCBvbk1vdmUpO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIG9uVXApO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBvblVwKTtcblxuICAgICAgY2FyZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWdnaW5nJyk7XG4gICAgICBpZiAobW92ZWQpIHtcbiAgICAgICAgY29uc3QgaGl0ID0gdGhpcy5oaXRUZXN0UHJpc20odXBFdi5jbGllbnRYLCB1cEV2LmNsaWVudFkpO1xuICAgICAgICB0aGlzLmNsZWFudXBEcmFnKCk7XG4gICAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgICB0aGlzLmNiLm9uVGFnU2VnbWVudChzZWcuaWQsIGhpdCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgb25Nb3ZlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgb25VcCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBvblVwKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlRHJhZ0dob3N0KHRleHQ6IHN0cmluZywgeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnJlbW92ZURyYWdHaG9zdCgpO1xuICAgIGNvbnN0IGdob3N0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZ2hvc3QuY2xhc3NOYW1lID0gJ2RyYWctZ2hvc3QnO1xuICAgIGdob3N0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICBnaG9zdC5zdHlsZS5sZWZ0ID0gYCR7eH1weGA7XG4gICAgZ2hvc3Quc3R5bGUudG9wID0gYCR7eX1weGA7XG4gICAgZG9jdW1lbnQuYm9keS5hcHBlbmRDaGlsZChnaG9zdCk7XG4gICAgdGhpcy5kcmFnR2hvc3QgPSBnaG9zdDtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlRHJhZ0dob3N0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRyYWdHaG9zdCkge1xuICAgICAgdGhpcy5kcmFnR2hvc3QucmVtb3ZlKCk7XG4gICAgICB0aGlzLmRyYWdHaG9zdCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhbnVwRHJhZygpOiB2b2lkIHtcbiAgICB0aGlzLmRyYWdnaW5nU2VnbWVudElkID0gbnVsbDtcbiAgICB0aGlzLmxhc3REcmFnSG92ZXIgPSBudWxsO1xuICAgIHRoaXMuY2Iub25EcmFnSG92ZXIobnVsbCk7XG4gICAgKFsnZXRob3MnLCAncGF0aG9zJywgJ2xvZ29zJ10gYXMgQXBwZWFsVHlwZVtdKS5mb3JFYWNoKChhKSA9PiB7XG4gICAgICB0aGlzLnByaXNtQmFkZ2VzW2FdLmNsYXNzTGlzdC5yZW1vdmUoJ2Ryb3AtaG92ZXInKTtcbiAgICB9KTtcbiAgICB0aGlzLnJlbW92ZURyYWdHaG9zdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kR2xvYmFsRHJhZygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignYmx1cicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmRyYWdnaW5nU2VnbWVudElkKSB0aGlzLmNsZWFudXBEcmFnKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhpdFRlc3RQcmlzbShjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IEFwcGVhbFR5cGUgfCBudWxsIHtcbiAgICAvLyBGaXJzdCBjaGVjayBET00gcHJpc20gYmFkZ2VzXG4gICAgZm9yIChjb25zdCBhcHBlYWwgb2YgWydldGhvcycsICdwYXRob3MnLCAnbG9nb3MnXSBhcyBBcHBlYWxUeXBlW10pIHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLnByaXNtQmFkZ2VzW2FwcGVhbF0uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBwYWQgPSAxNjtcbiAgICAgIGlmIChcbiAgICAgICAgY2xpZW50WCA+PSByZWN0LmxlZnQgLSBwYWQgJiZcbiAgICAgICAgY2xpZW50WCA8PSByZWN0LnJpZ2h0ICsgcGFkICYmXG4gICAgICAgIGNsaWVudFkgPj0gcmVjdC50b3AgLSBwYWQgJiZcbiAgICAgICAgY2xpZW50WSA8PSByZWN0LmJvdHRvbSArIHBhZFxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiBhcHBlYWw7XG4gICAgICB9XG4gICAgfVxuICAgIC8vIFRoZW4gY2hlY2sgUGhhc2VyIHByaXNtIGNpcmNsZSBjb29yZGluYXRlc1xuICAgIGlmICh0aGlzLnByaXNtUG9zaXRpb25zKSB7XG4gICAgICBmb3IgKGNvbnN0IGFwcGVhbCBvZiBbJ2V0aG9zJywgJ3BhdGhvcycsICdsb2dvcyddIGFzIEFwcGVhbFR5cGVbXSkge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5wcmlzbVBvc2l0aW9uc1thcHBlYWxdO1xuICAgICAgICBpZiAoTWF0aC5oeXBvdChjbGllbnRYIC0gcC54LCBjbGllbnRZIC0gcC55KSA8PSBwLnJhZGl1cyAqIDEuNDUpIHtcbiAgICAgICAgICByZXR1cm4gYXBwZWFsO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywga2luZDogJ2NvcnJlY3QnIHwgJ3dyb25nJyB8ICd3YXJuaW5nJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTmFtZSA9IGBmZWVkYmFjay10b2FzdCAke2tpbmR9YDtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0sIDMyMDApO1xuICB9XG5cbiAgc2hvd1ZlcmRpY3RNb2RhbChjdXJyZW50Q2FzZTogQ2FtcGFpZ25DYXNlLCBzdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSwgdGltZWRPdXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB0b3RhbCA9IE1hdGgubWF4KDEsIHN0YXRlLm1ldGVycy5ldGhvcyArIHN0YXRlLm1ldGVycy5wYXRob3MgKyBzdGF0ZS5tZXRlcnMubG9nb3MpO1xuICAgIGNvbnN0IHBjdCA9IChuOiBudW1iZXIpID0+IE1hdGgucm91bmQoKG4gLyB0b3RhbCkgKiAxMDApO1xuXG4gICAgdGhpcy52ZXJkaWN0T3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3R1ZGlvLXBhbmVsIHZlcmRpY3QtcGFuZWxcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNpdmljLWV5ZWJyb3dcIj5CT0FSRCBSRVZJRVcgU0hPV0RPV04gXHUwMEI3IENBU0UgMCR7Y3VycmVudENhc2UuY2FzZU51bWJlcn08L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwicGFuZWwtdGl0bGVcIj4ke3RpbWVkT3V0ID8gJ1RpbWUgRXhwaXJlZCBcdTIwMTQgRGVsaXZlciBZb3VyIFZlcmRpY3QnIDogJ0FkdmlzZSB0aGUgQ2l2aWMgQWQtUmV2aWV3IEJvYXJkJ308L2gyPlxuICAgICAgICA8cCBjbGFzcz1cInBhbmVsLWNvcHlcIj5cbiAgICAgICAgICBCYXNlZCBvbiB0aGUgcHJpc20gZW5lcmd5IHN0cmVhbXMgZm9yIDxzdHJvbmc+JHtjdXJyZW50Q2FzZS50aXRsZX08L3N0cm9uZz4sIGhvdyBzaG91bGQgdGhlIGJvYXJkIGNsYXNzaWZ5IHRoaXMgY2FtcGFpZ24/XG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZlcmRpY3QtdGVsZW1ldHJ5XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZ0LWJhciBldGhvc1wiPjxzcGFuPkVUSE9TPC9zcGFuPjxzdHJvbmc+JHtzdGF0ZS5tZXRlcnMuZXRob3N9ICgke3BjdChzdGF0ZS5tZXRlcnMuZXRob3MpfSUpPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZ0LWJhciBwYXRob3NcIj48c3Bhbj5QQVRIT1M8L3NwYW4+PHN0cm9uZz4ke3N0YXRlLm1ldGVycy5wYXRob3N9ICgke3BjdChzdGF0ZS5tZXRlcnMucGF0aG9zKX0lKTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2dC1iYXIgbG9nb3NcIj48c3Bhbj5MT0dPUzwvc3Bhbj48c3Ryb25nPiR7c3RhdGUubWV0ZXJzLmxvZ29zfSAoJHtwY3Qoc3RhdGUubWV0ZXJzLmxvZ29zKX0lKTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZlcmRpY3QtZ3JpZFwiPlxuICAgICAgICAgICR7VkVSRElDVF9PUFRJT05TLm1hcChcbiAgICAgICAgICAgIChvcHQpID0+IGBcbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJ2ZXJkaWN0LWJ0biAke29wdC5pZH1cIiBkYXRhLXZlcmRpY3Q9XCIke29wdC5pZH1cIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2ZXJkaWN0LXRhZ1wiPiR7b3B0LnRhZ308L3NwYW4+XG4gICAgICAgICAgICAgIDxzdHJvbmcgY2xhc3M9XCJ2ZXJkaWN0LXRpdGxlXCI+JHtvcHQudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidmVyZGljdC1zdWJcIj4ke29wdC5zdWJ0aXRsZX08L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy52ZXJkaWN0T3ZlcmxheS5xdWVyeVNlbGVjdG9yQWxsKCcudmVyZGljdC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdmVyZGljdCA9IChidG4gYXMgSFRNTEVsZW1lbnQpLmRhdGFzZXQudmVyZGljdCBhcyBWZXJkaWN0SWQ7XG4gICAgICAgIHRoaXMuY2Iub25TdWJtaXRWZXJkaWN0KHZlcmRpY3QpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnZlcmRpY3RPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0RlYnJpZWZNb2RhbChcbiAgICBjdXJyZW50Q2FzZTogQ2FtcGFpZ25DYXNlLFxuICAgIHJlc3VsdDogQ2FzZVJlc3VsdCxcbiAgICBjaG9zZW5WZXJkaWN0OiBWZXJkaWN0SWQsXG4gICAgaGFzTmV4dDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjaG9zZW5PYmogPSBWRVJESUNUX09QVElPTlMuZmluZCgodikgPT4gdi5pZCA9PT0gY2hvc2VuVmVyZGljdCk7XG4gICAgY29uc3QgY29ycmVjdE9iaiA9IFZFUkRJQ1RfT1BUSU9OUy5maW5kKCh2KSA9PiB2LmlkID09PSBjdXJyZW50Q2FzZS5jb3JyZWN0VmVyZGljdCk7XG4gICAgY29uc3QgdGFnQWNjID1cbiAgICAgIHJlc3VsdC50b3RhbFRhZ3MgPiAwID8gTWF0aC5yb3VuZCgocmVzdWx0LmNvcnJlY3RUYWdzIC8gcmVzdWx0LnRvdGFsVGFncykgKiAxMDApIDogMDtcblxuICAgIHRoaXMuZGVicmllZk92ZXJsYXkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0dWRpby1wYW5lbCBkZWJyaWVmLXBhbmVsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaXZpYy1leWVicm93XCI+Q0FTRSAwJHtjdXJyZW50Q2FzZS5jYXNlTnVtYmVyfSBCT0FSRCBERUJSSUVGPC9kaXY+XG4gICAgICAgIDxoMiBjbGFzcz1cInBhbmVsLXRpdGxlICR7cmVzdWx0LnZlcmRpY3RDb3JyZWN0ID8gJ3R4dC1iYWxhbmNlZCcgOiAndHh0LXBhdGhvcyd9XCI+XG4gICAgICAgICAgJHtyZXN1bHQudmVyZGljdENvcnJlY3QgPyAnXHUyNzEzIEJPQVJEIFZFUkRJQ1QgQ09ORklSTUVEJyA6ICdcdTI3MTUgQk9BUkQgUkVWSVNFRCBZT1VSIFZFUkRJQ1QnfVxuICAgICAgICA8L2gyPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVicmllZi12ZXJkaWN0LWJveFwiPlxuICAgICAgICAgIDxkaXY+PHN0cm9uZz5PZmZpY2lhbCBDbGFzc2lmaWNhdGlvbjo8L3N0cm9uZz4gJHtjb3JyZWN0T2JqPy50aXRsZSA/PyAnJ308L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgIXJlc3VsdC52ZXJkaWN0Q29ycmVjdFxuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwibXV0ZWQtbGluZVwiPllvdXIgQ2FsbDogJHtjaG9zZW5PYmo/LnRpdGxlID8/ICcnfTwvZGl2PmBcbiAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgIH1cbiAgICAgICAgICA8cCBjbGFzcz1cImRlYnJpZWYtZXhwbGFpblwiPiR7Y3VycmVudENhc2UudmVyZGljdEV4cGxhbmF0aW9ufTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS1icmVha2Rvd25cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2ItY2VsbFwiPjxzcGFuPlRBRyBBQ0NVUkFDWTwvc3Bhbj48c3Ryb25nPiR7cmVzdWx0LmNvcnJlY3RUYWdzfS8ke3Jlc3VsdC50b3RhbFRhZ3N9ICgke3RhZ0FjY30lKTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzYi1jZWxsXCI+PHNwYW4+VkVSRElDVCBCT05VUzwvc3Bhbj48c3Ryb25nPiR7cmVzdWx0LnZlcmRpY3RDb3JyZWN0ID8gJyszMDAnIDogJyswJ308L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2ItY2VsbFwiPjxzcGFuPlNQRUVEIEJPTlVTPC9zcGFuPjxzdHJvbmc+KyR7cmVzdWx0LnRpbWVCb251c308L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2ItY2VsbCBoaWdobGlnaHRcIj48c3Bhbj5DQVNFIFNDT1JFPC9zcGFuPjxzdHJvbmc+KyR7cmVzdWx0LmNhc2VTY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tbmV4dC1jYXNlXCI+XG4gICAgICAgICAgICAke2hhc05leHQgPyAnTkVYVCBDQU1QQUlHTiBcdTIxOTInIDogJ1ZJRVcgQ0VSVElGSUNBVElPTiBcdTIxOTInfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmRlYnJpZWZPdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV4dC1jYXNlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbk5leHRDYXNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRlYnJpZWZPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0dhbWVPdmVyTW9kYWwoXG4gICAgc3RhdGU6IEdhbWVSdW50aW1lU3RhdGUsXG4gICAgcmVzdWx0czogQ2FzZVJlc3VsdFtdXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGFjYyA9XG4gICAgICBzdGF0ZS50b3RhbFRhZ3MgPiAwID8gTWF0aC5yb3VuZCgoc3RhdGUuY29ycmVjdFRhZ3MgLyBzdGF0ZS50b3RhbFRhZ3MpICogMTAwKSA6IDA7XG4gICAgY29uc3QgdmVyZGljdHNSaWdodCA9IHJlc3VsdHMuZmlsdGVyKChyKSA9PiByLnZlcmRpY3RDb3JyZWN0KS5sZW5ndGg7XG4gICAgY29uc3QgcmFuayA9XG4gICAgICBhY2MgPj0gODUgJiYgdmVyZGljdHNSaWdodCA+PSA1XG4gICAgICAgID8gJ0NoaWVmIE1lZGlhLUxpdGVyYWN5IFN0cmF0ZWdpc3QnXG4gICAgICAgIDogYWNjID49IDY1ICYmIHZlcmRpY3RzUmlnaHQgPj0gM1xuICAgICAgICAgID8gJ1NlbmlvciBDaXZpYyBQcmlzbSBBbmFseXN0J1xuICAgICAgICAgIDogJ0p1bmlvciBBZC1SZXZpZXcgRmVsbG93JztcblxuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdHVkaW8tcGFuZWwgZ2FtZW92ZXItcGFuZWxcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNpdmljLWV5ZWJyb3dcIj5DSVZJQyBBRC1SRVZJRVcgQk9BUkQgXHUwMEI3IEZJTkFMIEFVRElUIENPTVBMRVRFPC9kaXY+XG4gICAgICAgIDxoMiBjbGFzcz1cInBhbmVsLXRpdGxlXCI+JHtyYW5rfTwvaDI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS1icmVha2Rvd25cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2ItY2VsbCBoaWdobGlnaHRcIj48c3Bhbj5UT1RBTCBTQ09SRTwvc3Bhbj48c3Ryb25nPiR7c3RhdGUuc2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNiLWNlbGxcIj48c3Bhbj5CRVNUIFNDT1JFPC9zcGFuPjxzdHJvbmc+JHtzdGF0ZS5oaWdoU2NvcmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNiLWNlbGxcIj48c3Bhbj5UQUcgQUNDVVJBQ1k8L3NwYW4+PHN0cm9uZz4ke2FjY30lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNiLWNlbGxcIj48c3Bhbj5WRVJESUNUUzwvc3Bhbj48c3Ryb25nPiR7dmVyZGljdHNSaWdodH0vJHtyZXN1bHRzLmxlbmd0aH08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLXN1bW1hcnktbGlzdFwiPlxuICAgICAgICAgICR7cmVzdWx0c1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKHIsIGkpID0+IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjcy1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4+MCR7aSArIDF9LiAke3IudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIiR7ci52ZXJkaWN0Q29ycmVjdCA/ICd0eHQtYmFsYW5jZWQnIDogJ3R4dC1wYXRob3MnfVwiPlxuICAgICAgICAgICAgICAgICR7ci5jb3JyZWN0VGFnc30vJHtyLnRvdGFsVGFnc30gdGFncyBcdTAwQjcgJHtyLnZlcmRpY3RDb3JyZWN0ID8gJ1ZlcmRpY3QgXHUyNzEzJyA6ICdWZXJkaWN0IFx1MjcxNSd9XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tcGxheS1hZ2FpblwiPlBMQVkgQUdBSU48L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkucXVlcnlTZWxlY3RvcignI2J0bi1wbGF5LWFnYWluJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblJlc3RhcnRBbGwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjbGljaydcbiAgfCAndGFnQ29ycmVjdCdcbiAgfCAndGFnV3JvbmcnXG4gIHwgJ3ByaXNtU3VyZ2UnXG4gIHwgJ3dhcm5pbmcnXG4gIHwgJ3RpY2snXG4gIHwgJ3ZlcmRpY3RXaW4nXG4gIHwgJ3ZlcmRpY3RGYWlsJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY2l2aWNfc3R1ZGlvX2JnbS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgdGFnQ29ycmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfdGFnX2NvcnJlY3Qud2F2JyxcbiAgdGFnV3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3RhZ193cm9uZy53YXYnLFxuICBwcmlzbVN1cmdlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wcmlzbV9zdXJnZS53YXYnLFxuICB3YXJuaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuaW5nLndhdicsXG4gIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgdmVyZGljdFdpbjogJ2Fzc2V0cy9hdWRpby9zZnhfdmVyZGljdF93aW4ud2F2JyxcbiAgdmVyZGljdEZhaWw6ICdhc3NldHMvYXVkaW8vc2Z4X3ZlcmRpY3RfZmFpbC53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFN0dWRpb0F1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3ByaXNtX3BlcnN1YXNpb25fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoVFJBQ0tTKTtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyAvIG9mZmxpbmUgdGVzdCBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuaW5pdCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA0LFxuICAgIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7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LFNBQVM7QUFDWCxrQkFBTSxLQUFLLE9BQU8sS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDLEVBQUUsU0FBUyxHQUFHLEdBQUc7QUFDM0Qsa0JBQU0sS0FBSyxPQUFPLFVBQVUsRUFBRSxFQUFFLFNBQVMsR0FBRyxHQUFHO0FBQy9DLG9CQUFRLGNBQWMsVUFBSyxFQUFFLElBQUksRUFBRTtBQUNuQyxvQkFBUSxVQUFVLE9BQU8sVUFBVSxXQUFXLEVBQUU7QUFBQSxVQUNsRDtBQUNBLGNBQUksS0FBSyxNQUFNLGlCQUFpQixHQUFHO0FBQ2pDLGlCQUFLLGtCQUFrQixJQUFJO0FBQUEsVUFDN0I7QUFBQSxRQUNGO0FBRUEsYUFBSyxjQUFjLHNCQUFzQixJQUFJO0FBQUEsTUFDL0M7QUFDQSxXQUFLLGNBQWMsc0JBQXNCLElBQUk7QUFBQSxJQUMvQztBQUFBLEVBQ0Y7QUFFQSxNQUFNLGFBQWEsSUFBSSxvQkFBb0I7QUFDM0MsT0FBSyxXQUFXLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
