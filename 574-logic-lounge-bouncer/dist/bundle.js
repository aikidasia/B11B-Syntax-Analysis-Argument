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

  // ../tmp/pf-build-phaser-shim-NW6peP/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-NW6peP/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/LoungeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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

  // src/data/quotes.ts
  var QUOTES = [
    // ==================== SOUND ARGUMENTS (VALID) ====================
    {
      id: "v1",
      speaker: "Maya Chen",
      role: "Robotics Captain",
      text: "\u201CAdding bike racks at the station makes sense\u2014our survey showed 40% of commuters live within two miles.\u201D",
      verdict: "valid",
      explanation: "Sound argument! It backs up a reasonable proposal with relevant survey data.",
      preferredCustomer: "regular"
    },
    {
      id: "v2",
      speaker: "Prof. Sterling",
      role: "Master Debater",
      text: "\u201CStarting school 30 minutes later improved attendance in three nearby districts, so a pilot program is worth testing here.\u201D",
      verdict: "valid",
      explanation: "Sound argument! It cites comparable evidence and proposes a measured test.",
      preferredCustomer: "master"
    },
    {
      id: "v3",
      speaker: "Devon Cruz",
      role: "Library Volunteer",
      text: "\u201CKeeping the library open until 8 PM on exam weeks helps students without quiet study space at home.\u201D",
      verdict: "valid",
      explanation: "Sound argument! It connects a specific solution directly to a clear need.",
      preferredCustomer: "regular"
    },
    {
      id: "v4",
      speaker: "Dr. Vance",
      role: "Master Debater",
      text: "\u201CLED streetlights use half the electricity of older bulbs and last twice as long, which will cut city energy costs.\u201D",
      verdict: "valid",
      explanation: "Sound argument! Clear, factual premises logically support the cost-saving conclusion.",
      preferredCustomer: "master"
    },
    {
      id: "v5",
      speaker: "Sora Patel",
      role: "Track Runner",
      text: "\u201CDrinking water before and during practice prevents dehydration, so coaches should schedule brief water breaks.\u201D",
      verdict: "valid",
      explanation: "Sound argument! A well-established health fact directly supports the recommendation.",
      preferredCustomer: "regular"
    },
    {
      id: "v6",
      speaker: "Judge Monroe",
      role: "Master Debater",
      text: "\u201CWhile online textbooks save backpack weight, some families lack Wi-Fi, so schools should offer print copies too.\u201D",
      verdict: "valid",
      explanation: "Sound argument! It weighs tradeoffs fairly and suggests a balanced solution.",
      preferredCustomer: "master"
    },
    {
      id: "v7",
      speaker: "Leo Park",
      role: "Eco Club",
      text: "\u201CComposting cafeteria scraps reduced our school\u2019s landfill trash by 25% last semester.\u201D",
      verdict: "valid",
      explanation: "Sound argument! Concrete measured results support the benefit of composting.",
      preferredCustomer: "regular"
    },
    // ==================== STRAWMAN ====================
    {
      id: "sm1",
      speaker: "Zane Hype",
      role: "Neon Influencer",
      text: "\u201CShe wants more veggie options in the cafeteria? Wow, so she basically wants to outlaw pizza forever!\u201D",
      verdict: "strawman",
      explanation: "Strawman! Distorting \u201Cmore veggie options\u201D into \u201Coutlawing pizza forever.\u201D",
      preferredCustomer: "influencer"
    },
    {
      id: "sm2",
      speaker: "Kira Glow",
      role: "Neon Influencer",
      text: "\u201CYou said we should limit screen time before bed? So you think technology is evil and we should live in caves!\u201D",
      verdict: "strawman",
      explanation: "Strawman! Exaggerating a modest bedtime tip into rejecting all technology.",
      preferredCustomer: "influencer"
    },
    {
      id: "sm3",
      speaker: "Brad Vance",
      role: "Debate Heckler",
      text: "\u201CMy opponent wants to fund the art program, which proves he doesn\u2019t care if students fail math!\u201D",
      verdict: "strawman",
      explanation: "Strawman! Twisting support for art into an invented hatred of math.",
      preferredCustomer: "regular"
    },
    {
      id: "sm4",
      speaker: "Lady Evelyn",
      role: "Master Debater",
      text: "\u201CBy asking for leash rules in the park, you\u2019re clearly claiming dogs shouldn\u2019t be allowed outdoors at all.\u201D",
      verdict: "strawman",
      explanation: "Strawman! Replacing a reasonable leash rule with an extreme, distorted claim.",
      preferredCustomer: "master"
    },
    {
      id: "sm5",
      speaker: "Toby Sparks",
      role: "Skate Blogger",
      text: "\u201CCoach suggested an earlier curfew before finals\u2014guess he wants us locked in our rooms with zero fun!\u201D",
      verdict: "strawman",
      explanation: "Strawman! Exaggerating a finals-week curfew into banning all fun.",
      preferredCustomer: "regular"
    },
    // ==================== AD HOMINEM ====================
    {
      id: "ah1",
      speaker: "Rex Flex",
      role: "Neon Influencer",
      text: "\u201CIgnore her budget proposal\u2014she still uses a five-year-old phone and has terrible fashion sense!\u201D",
      verdict: "ad_hominem",
      explanation: "Ad Hominem! Attacking her phone and style instead of her budget numbers.",
      preferredCustomer: "influencer"
    },
    {
      id: "ah2",
      speaker: "Chloe Vex",
      role: "Club Regular",
      text: "\u201CWe can\u2019t trust Jordan\u2019s science report on solar panels because he\u2019s always super awkward in hallway chats.\u201D",
      verdict: "ad_hominem",
      explanation: "Ad Hominem! Insulting Jordan\u2019s personality instead of checking his science data.",
      preferredCustomer: "regular"
    },
    {
      id: "ah3",
      speaker: "Baron Quip",
      role: "Master Debater",
      text: "\u201CWhy consider your traffic plan when you failed your very first parallel-parking test ten years ago?\u201D",
      verdict: "ad_hominem",
      explanation: "Ad Hominem! Digging up a personal embarrassment instead of evaluating the plan.",
      preferredCustomer: "master"
    },
    {
      id: "ah4",
      speaker: "Milo Snark",
      role: "Podcast Host",
      text: "\u201COf course Sam\u2019s essay about fair grading is wrong\u2014he\u2019s just a boring nerd who never goes to parties.\u201D",
      verdict: "ad_hominem",
      explanation: "Ad Hominem! Name-calling Sam rather than addressing his grading points.",
      preferredCustomer: "regular"
    },
    {
      id: "ah5",
      speaker: "Vivi Flash",
      role: "Neon Influencer",
      text: "\u201CDon\u2019t believe Dr. Lin\u2019s nutrition advice\u2014have you seen his goofy haircut? Totally untrustworthy!\u201D",
      verdict: "ad_hominem",
      explanation: "Ad Hominem! Mocking Dr. Lin\u2019s haircut instead of critiquing the advice.",
      preferredCustomer: "influencer"
    },
    // ==================== SLIPPERY SLOPE ====================
    {
      id: "ss1",
      speaker: "Gabe Panic",
      role: "Hall Monitor",
      text: "\u201CIf we let students wear hats in class, soon they\u2019ll stop doing homework, drop out, and society will collapse!\u201D",
      verdict: "slippery_slope",
      explanation: "Slippery Slope! Jumping from wearing hats to the total collapse of society.",
      preferredCustomer: "regular"
    },
    {
      id: "ss2",
      speaker: "Nora Doom",
      role: "HOA Critic",
      text: "\u201CAllow one food truck on Friday and by next month the whole park will turn into a chaotic carnival!\u201D",
      verdict: "slippery_slope",
      explanation: "Slippery Slope! Assuming one food truck inevitably spirals into total chaos.",
      preferredCustomer: "regular"
    },
    {
      id: "ss3",
      speaker: "Lord Pendulum",
      role: "Master Debater",
      text: "\u201CExtend the library loan period by two days and nobody will ever return a book, bankrupting every library!\u201D",
      verdict: "slippery_slope",
      explanation: "Slippery Slope! Claiming a tiny policy tweak guarantees an extreme disaster.",
      preferredCustomer: "master"
    },
    {
      id: "ss4",
      speaker: "Derek Drama",
      role: "Club Regular",
      text: "\u201CIf you skip one piano practice today, you\u2019ll quit music forever and regret it for the rest of your life!\u201D",
      verdict: "slippery_slope",
      explanation: "Slippery Slope! Treating one missed practice as an unstoppable chain of doom.",
      preferredCustomer: "regular"
    },
    {
      id: "ss5",
      speaker: "Pixie Trend",
      role: "Neon Influencer",
      text: "\u201CIf they add one pop quiz this week, pretty soon we\u2019ll have 24-hour exams and zero sleep forever!\u201D",
      verdict: "slippery_slope",
      explanation: "Slippery Slope! Escalating a single quiz into an absurd nonstop nightmare.",
      preferredCustomer: "influencer"
    },
    // ==================== BANDWAGON ====================
    {
      id: "bw1",
      speaker: "Jaxx Viral",
      role: "Neon Influencer",
      text: "\u201CFive million followers drink NeonFizz before tests, so it obviously makes you way smarter!\u201D",
      verdict: "bandwagon",
      explanation: "Bandwagon! Popularity with millions of fans doesn\u2019t prove a drink boosts smarts.",
      preferredCustomer: "influencer"
    },
    {
      id: "bw2",
      speaker: "Skye Clout",
      role: "Neon Influencer",
      text: "\u201CEveryone on my feed switched to square sneakers\u2014you\u2019d be crazy not to buy them too!\u201D",
      verdict: "bandwagon",
      explanation: "Bandwagon! Pressuring you solely because \u201Ceveryone\u201D is following the trend.",
      preferredCustomer: "influencer"
    },
    {
      id: "bw3",
      speaker: "Rico Wave",
      role: "Trend Chaser",
      text: "\u201CThis horror movie topped the box office all month, so it must be the most well-written film of the decade.\u201D",
      verdict: "bandwagon",
      explanation: "Bandwagon! High ticket sales show popularity, not necessarily the best writing.",
      preferredCustomer: "regular"
    },
    {
      id: "bw4",
      speaker: "Duchess Aura",
      role: "Master Debater",
      text: "\u201CNearly every guest at the gala agrees this rumor is true, which makes checking the facts unnecessary.\u201D",
      verdict: "bandwagon",
      explanation: "Bandwagon! A crowd agreeing on a rumor doesn\u2019t make it factually true.",
      preferredCustomer: "master"
    },
    {
      id: "bw5",
      speaker: "Bree Pop",
      role: "Neon Influencer",
      text: "\u201CEight out of ten teens in my poll love midnight homework sessions\u2014clearly that\u2019s the healthiest schedule!\u201D",
      verdict: "bandwagon",
      explanation: "Bandwagon! Treating a popular preference as proof that something is healthy.",
      preferredCustomer: "influencer"
    },
    // ==================== FALSE DILEMMA ====================
    {
      id: "fd1",
      speaker: "Victor Binary",
      role: "Club Regular",
      text: "\u201CEither we build a giant new stadium right now or we admit we hate school spirit completely!\u201D",
      verdict: "false_dilemma",
      explanation: "False Dilemma! Ignores many other ways to show school spirit without a giant stadium.",
      preferredCustomer: "regular"
    },
    {
      id: "fd2",
      speaker: "Nova Blitz",
      role: "Neon Influencer",
      text: "\u201CYou\u2019re either buying my $200 Pro Hoodie today or you\u2019re choosing to look totally uncool all year!\u201D",
      verdict: "false_dilemma",
      explanation: "False Dilemma! Forces two extremes while ignoring affordable, stylish options.",
      preferredCustomer: "influencer"
    },
    {
      id: "fd3",
      speaker: "Dean Cross",
      role: "Master Debater",
      text: "\u201CWe must either ban smartphones from campus entirely or accept that no student will ever focus again.\u201D",
      verdict: "false_dilemma",
      explanation: "False Dilemma! Skips middle-ground solutions like classroom phone caddies.",
      preferredCustomer: "master"
    },
    {
      id: "fd4",
      speaker: "Tessa Stark",
      role: "Debate Rival",
      text: "\u201CEither you join the chess club with me this semester or we aren\u2019t really friends anymore.\u201D",
      verdict: "false_dilemma",
      explanation: "False Dilemma! Presents only two extreme choices when friends can have different hobbies.",
      preferredCustomer: "regular"
    },
    {
      id: "fd5",
      speaker: "Coach Grit",
      role: "Gym Regular",
      text: "\u201CEither you wake up at 4 AM to train every single day or you have zero dedication to winning.\u201D",
      verdict: "false_dilemma",
      explanation: "False Dilemma! Dedicated athletes can train hard at other reasonable hours.",
      preferredCustomer: "regular"
    },
    // ==================== CIRCULAR REASONING ====================
    {
      id: "cr1",
      speaker: "Dante Loop",
      role: "Ad Copywriter",
      text: "\u201CTurboGlow toothpaste is the most effective brand because no other toothpaste works as effectively as TurboGlow.\u201D",
      verdict: "circular_reasoning",
      explanation: "Circular Reasoning! It just repeats the claim in different words with zero evidence.",
      preferredCustomer: "regular"
    },
    {
      id: "cr2",
      speaker: "Sienna Spin",
      role: "Neon Influencer",
      text: "\u201CYou can totally trust my product reviews because I\u2019m the most trustworthy reviewer on the internet!\u201D",
      verdict: "circular_reasoning",
      explanation: "Circular Reasoning! Using \u201CI\u2019m trustworthy\u201D as proof that you should trust her.",
      preferredCustomer: "influencer"
    },
    {
      id: "cr3",
      speaker: "Archivist Lux",
      role: "Master Debater",
      text: "\u201CThis club rule is completely fair because every rule written in our handbook is guaranteed to be fair.\u201D",
      verdict: "circular_reasoning",
      explanation: "Circular Reasoning! Assumes the handbook is fair to prove its own rule is fair.",
      preferredCustomer: "master"
    },
    {
      id: "cr4",
      speaker: "Owen Echo",
      role: "Movie Fan",
      text: "\u201CSpace Laser 4 is a masterpiece because only a true masterpiece could be as masterfully made as Space Laser 4.\u201D",
      verdict: "circular_reasoning",
      explanation: "Circular Reasoning! Loops back to its own conclusion without citing any reasons.",
      preferredCustomer: "regular"
    },
    {
      id: "cr5",
      speaker: "Mina Cycle",
      role: "Club Regular",
      text: "\u201CAlgebra is the hardest subject since it\u2019s more difficult than every other subject you can take.\u201D",
      verdict: "circular_reasoning",
      explanation: "Circular Reasoning! Saying \u201Chardest\u201D means \u201Cmore difficult\u201D doesn\u2019t explain why.",
      preferredCustomer: "regular"
    }
  ];

  // src/data/fallacies.ts
  var FALLACIES = [
    {
      id: "strawman",
      name: "Strawman",
      shortName: "Strawman",
      keyHint: "1",
      color: "#ff9f43",
      bgTint: "rgba(255, 159, 67, 0.16)",
      tagline: "Twists & exaggerates the claim",
      definition: "Misrepresenting or exaggerating someone\u2019s actual argument to make it easier to attack.",
      example: "\u201CYou want shorter homework? So you think kids should never learn anything!\u201D",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="3"/><path d="M5 12h14"/><path d="M12 9v11"/><path d="M8 20l4-4 4 4"/><path d="M9 5l-2-2m8 2l2-2"/></svg>`
    },
    {
      id: "ad_hominem",
      name: "Ad Hominem",
      shortName: "Ad Hominem",
      keyHint: "2",
      color: "#ff4d8d",
      bgTint: "rgba(255, 77, 141, 0.16)",
      tagline: "Attacks the person, not the idea",
      definition: "Dismissing an argument by insulting or attacking the speaker\u2019s character, looks, or traits.",
      example: "\u201CDon\u2019t listen to his recycling plan\u2014he wears mismatched socks!\u201D",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M18 4l3 3m0-3l-3 3"/></svg>`
    },
    {
      id: "slippery_slope",
      name: "Slippery Slope",
      shortName: "Slippery Slope",
      keyHint: "3",
      color: "#a855f7",
      bgTint: "rgba(168, 85, 247, 0.16)",
      tagline: "Small step \u2192 total disaster",
      definition: "Claiming one minor action will inevitably trigger a wild chain reaction of extreme disasters.",
      example: "\u201CIf we let students chew gum, next they\u2019ll ignore all rules and the school will collapse!\u201D",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l18 14"/><circle cx="7" cy="5" r="2"/><path d="M14 19h7v-5"/></svg>`
    },
    {
      id: "bandwagon",
      name: "Bandwagon",
      shortName: "Bandwagon",
      keyHint: "4",
      color: "#38bdf8",
      bgTint: "rgba(56, 189, 248, 0.16)",
      tagline: "\u201CEveryone\u2019s doing it!\u201D",
      definition: "Arguing that an idea must be true, right, or best simply because it is popular.",
      example: "\u201CTwo million people bought this energy mist, so it obviously boosts your IQ!\u201D",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="2.5"/><circle cx="16" cy="9" r="2"/><path d="M4 18a5 5 0 0 1 10 0"/><path d="M14 18a4 4 0 0 1 6 0"/><path d="M17 4l3 1-1 3"/></svg>`
    },
    {
      id: "false_dilemma",
      name: "False Dilemma",
      shortName: "False Dilemma",
      keyHint: "5",
      color: "#facc15",
      bgTint: "rgba(250, 204, 21, 0.16)",
      tagline: "Only two extreme choices",
      definition: "Presenting only two extreme options as if no middle ground or other choices exist.",
      example: "\u201CEither we ban video games forever or teenagers will forget how to read!\u201D",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20v-7"/><path d="M12 13L5 6"/><path d="M12 13l7-7"/><path d="M5 10V6h4"/><path d="M19 10V6h-4"/></svg>`
    },
    {
      id: "circular_reasoning",
      name: "Circular Reasoning",
      shortName: "Circular",
      keyHint: "6",
      color: "#2dd4bf",
      bgTint: "rgba(45, 212, 191, 0.16)",
      tagline: "Proves a claim with itself",
      definition: "Using the conclusion itself as its own proof instead of offering real evidence.",
      example: "\u201CThis smoothie is the healthiest drink because no other drink is as healthy as it is.\u201D",
      iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg>`
    }
  ];
  var FALLACY_MAP = FALLACIES.reduce(
    (acc, f) => {
      acc[f.id] = f;
      return acc;
    },
    {}
  );
  var VERDICT_LABELS = {
    valid: "SOUND ARGUMENT",
    strawman: "STRAWMAN",
    ad_hominem: "AD HOMINEM",
    slippery_slope: "SLIPPERY SLOPE",
    bandwagon: "BANDWAGON",
    false_dilemma: "FALSE DILEMMA",
    circular_reasoning: "CIRCULAR REASONING"
  };

  // src/scenes/LoungeScene.ts
  var gameEvents = new eventemitter3_default();
  var MAX_STRIKES = 3;
  var LoungeScene = class extends import_phaser.default.Scene {
    soundCtrl;
    screen = "title";
    paused = false;
    // Run state
    score = 0;
    highScore = 0;
    strikesLeft = MAX_STRIKES;
    streak = 0;
    bestStreak = 0;
    sortedCount = 0;
    correctCount = 0;
    wrongCount = 0;
    masterSorted = 0;
    wave = 1;
    nextUid = 1;
    // Deck of shuffled quotes so players see variety without immediate repeats
    quoteQueue = [];
    activeCustomer = null;
    spawnCooldown = 0;
    // Attract mode timer (runs on title screen)
    attractTimer = 0;
    attractGuest = null;
    // World layout & display objects
    world = { x: 0, y: 0, w: 1280, h: 720, scale: 1 };
    bgImage;
    bouncerSprite;
    ropeSprite;
    conveyorChevrons = [];
    chevronPhase = 0;
    ropeGlow;
    chuteGlow;
    vipLabel;
    chuteLabel;
    // Active customer visuals
    guestSprite = null;
    guestAura = null;
    guestBobPhase = 0;
    // Transient FX
    ejectingGuests = [];
    floatingStamps = [];
    particles = [];
    ropeOpenTimer = 0;
    bouncerPunchTimer = 0;
    chuteFlashTimer = 0;
    resizeHandler;
    constructor() {
      super({ key: "LoungeScene" });
    }
    init(data) {
      if (data?.soundCtrl) {
        this.soundCtrl = data.soundCtrl;
      }
      this.screen = "title";
      this.paused = false;
      this.score = 0;
      this.strikesLeft = MAX_STRIKES;
      this.streak = 0;
      this.bestStreak = 0;
      this.sortedCount = 0;
      this.correctCount = 0;
      this.wrongCount = 0;
      this.masterSorted = 0;
      this.wave = 1;
      this.spawnCooldown = 0;
      this.quoteQueue = [];
      this.activeCustomer = null;
      this.ejectingGuests = [];
      this.floatingStamps = [];
      this.particles = [];
      this.attractGuest = null;
    }
    preload() {
      this.load.image("lounge_floor", "assets/backgrounds/lounge_floor.png");
      this.load.image("bouncer", "assets/sprites/bouncer.png");
      this.load.image("guest_regular", "assets/sprites/guest_regular.png");
      this.load.image("guest_influencer", "assets/sprites/guest_influencer.png");
      this.load.image("guest_master", "assets/sprites/guest_master.png");
      this.load.image("velvet_rope", "assets/sprites/velvet_rope.png");
    }
    create() {
      loadState("high_score", 0).then((val) => {
        if (Number.isFinite(val) && val > this.highScore) {
          this.highScore = val;
          gameEvents.emit("highscore", this.highScore);
        }
      });
      this.bgImage = this.add.image(0, 0, "lounge_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.conveyorChevrons = [];
      for (let i = 0; i < 6; i++) {
        const tri = this.add.triangle(0, 0, 0, -10, 14, 0, 0, 10, 3718648, 0.35).setDepth(2);
        this.conveyorChevrons.push(tri);
      }
      this.ropeGlow = this.add.rectangle(0, 0, 14, 150, 3003583, 0.22).setDepth(3);
      this.chuteGlow = this.add.rectangle(0, 0, 180, 90, 16722565, 0.12).setDepth(3);
      this.vipLabel = this.add.text(0, 0, "VIP LOGIC\nLOUNGE", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#facc15",
        align: "center",
        stroke: "#120826",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(4);
      this.chuteLabel = this.add.text(0, 0, "REJECTION CHUTE", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ff6bb5",
        stroke: "#120826",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(4);
      this.ropeSprite = this.add.image(0, 0, "velvet_rope").setOrigin(0.5, 0.5).setDepth(12);
      this.bouncerSprite = this.add.image(0, 0, "bouncer").setOrigin(0.5, 0.5).setDepth(15);
      this.layoutScene(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      gameEvents.emit("ready", this.getExposedState());
    }
    nx(normX) {
      return this.world.x + normX * this.world.w;
    }
    ny(normY) {
      return this.world.y + normY * this.world.h;
    }
    layoutScene(viewW, viewH) {
      const bgW = 2048;
      const bgH = 1024;
      const coverScale = Math.max(viewW / bgW, viewH / bgH);
      const drawW = bgW * coverScale;
      const drawH = bgH * coverScale;
      this.world = {
        x: (viewW - drawW) * 0.5,
        y: (viewH - drawH) * 0.5,
        w: drawW,
        h: drawH,
        scale: coverScale
      };
      if (this.bgImage) {
        this.bgImage.setPosition(viewW * 0.5, viewH * 0.5);
        this.bgImage.setDisplaySize(drawW, drawH);
      }
      const spriteScale = Math.max(0.28, Math.min(0.68, viewH / 720 * 0.46));
      if (this.bouncerSprite) {
        this.bouncerSprite.setPosition(this.nx(0.66), this.ny(0.32));
        this.bouncerSprite.setScale(spriteScale * 1.08);
      }
      if (this.ropeSprite) {
        this.ropeSprite.setPosition(this.nx(0.74), this.ny(0.5));
        this.ropeSprite.setScale(spriteScale * 1.12);
      }
      if (this.ropeGlow) {
        this.ropeGlow.setPosition(this.nx(0.74), this.ny(0.5));
        this.ropeGlow.setSize(16 * spriteScale * 2, 220 * spriteScale);
      }
      if (this.chuteGlow) {
        this.chuteGlow.setPosition(this.nx(0.55), this.ny(0.86));
        this.chuteGlow.setSize(this.world.w * 0.18, this.world.h * 0.16);
      }
      if (this.vipLabel) {
        this.vipLabel.setPosition(this.nx(0.9), this.ny(0.27));
        this.vipLabel.setFontSize(Math.max(13, Math.round(20 * (viewH / 720))));
      }
      if (this.chuteLabel) {
        this.chuteLabel.setPosition(this.nx(0.55), this.ny(0.73));
        this.chuteLabel.setFontSize(Math.max(11, Math.round(14 * (viewH / 720))));
      }
      if (this.guestSprite && this.activeCustomer) {
        this.guestSprite.setScale(this.getGuestScale(this.activeCustomer.type));
        this.updateActiveGuestTransform();
      }
    }
    getGuestScale(type) {
      const viewH = this.scale.height || 720;
      const base = Math.max(0.28, Math.min(0.66, viewH / 720 * 0.45));
      if (type === "master") return base * 1.08;
      if (type === "influencer") return base * 1.02;
      return base;
    }
    startNewShift() {
      this.soundCtrl?.unlockAndStartBgm();
      this.soundCtrl?.playClick();
      if (this.attractGuest) {
        this.attractGuest.sprite.destroy();
        this.attractGuest = null;
      }
      this.clearActiveGuestVisuals();
      this.clearTransients();
      this.screen = "playing";
      this.paused = false;
      this.score = 0;
      this.strikesLeft = MAX_STRIKES;
      this.streak = 0;
      this.bestStreak = 0;
      this.sortedCount = 0;
      this.correctCount = 0;
      this.wrongCount = 0;
      this.masterSorted = 0;
      this.wave = 1;
      this.spawnCooldown = 0.25;
      this.refillQuoteQueue();
      gameEvents.emit("shiftStart", this.getExposedState());
      this.spawnNextCustomer();
    }
    setPaused(p) {
      if (this.screen !== "playing") return;
      this.paused = p;
      gameEvents.emit("pauseChange", this.paused);
    }
    isPaused() {
      return this.paused;
    }
    refillQuoteQueue() {
      const pool = [...QUOTES];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      this.quoteQueue = pool;
    }
    spawnNextCustomer() {
      if (this.screen !== "playing") return;
      if (this.quoteQueue.length === 0) {
        this.refillQuoteQueue();
      }
      const quote = this.quoteQueue.pop();
      const type = quote.preferredCustomer;
      const baseSpeed = Math.min(0.088, 0.046 + (this.wave - 1) * 65e-4);
      const speedMult = type === "influencer" ? 1.24 : type === "master" ? 0.94 : 1;
      this.activeCustomer = {
        uid: this.nextUid++,
        type,
        quote,
        progress: 0.02,
        speed: baseSpeed * speedMult
      };
      const textureKey = type === "influencer" ? "guest_influencer" : type === "master" ? "guest_master" : "guest_regular";
      const auraColor = type === "master" ? 16436245 : type === "influencer" ? 3718648 : 11032055;
      const auraAlpha = type === "regular" ? 0.16 : 0.34;
      this.guestAura = this.add.circle(0, 0, 56, auraColor, auraAlpha).setDepth(9);
      this.guestSprite = this.add.image(0, 0, textureKey).setOrigin(0.5, 0.5).setScale(this.getGuestScale(type)).setDepth(10);
      this.updateActiveGuestTransform();
      gameEvents.emit("customerSpawn", this.activeCustomer);
    }
    clearActiveGuestVisuals() {
      if (this.guestSprite) {
        this.guestSprite.destroy();
        this.guestSprite = null;
      }
      if (this.guestAura) {
        this.guestAura.destroy();
        this.guestAura = null;
      }
    }
    clearTransients() {
      for (const g of this.ejectingGuests) {
        g.sprite.destroy();
        g.aura?.destroy();
      }
      this.ejectingGuests = [];
      for (const s of this.floatingStamps) {
        s.container.destroy();
      }
      this.floatingStamps = [];
      for (const p of this.particles) {
        p.dot.destroy();
      }
      this.particles = [];
    }
    submitVerdict(chosen, timedOut = false) {
      if (this.screen !== "playing" || this.paused || !this.activeCustomer) return;
      this.soundCtrl?.unlockAndStartBgm();
      const customer = this.activeCustomer;
      const expected = customer.quote.verdict;
      const correct = !timedOut && chosen === expected;
      this.sortedCount++;
      let pointsAwarded = 0;
      if (correct) {
        this.correctCount++;
        this.streak++;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        if (customer.type === "master") this.masterSorted++;
        const multiplier2 = Math.min(4, 1 + Math.floor(this.streak / 3));
        const basePts = customer.type === "master" ? 250 : customer.type === "influencer" ? 150 : 100;
        const speedBonus = Math.round((1 - customer.progress) * 50);
        pointsAwarded = (basePts + speedBonus) * multiplier2;
        this.score += pointsAwarded;
        if (this.score > this.highScore) {
          this.highScore = this.score;
          saveState("high_score", this.highScore);
          gameEvents.emit("highscore", this.highScore);
        }
        const newWave = 1 + Math.floor(this.correctCount / 5);
        if (newWave > this.wave) {
          this.wave = newWave;
          this.soundCtrl?.playCombo();
        } else if (this.streak > 0 && this.streak % 3 === 0) {
          this.soundCtrl?.playCombo();
        }
      } else {
        this.wrongCount++;
        this.streak = 0;
        this.strikesLeft = Math.max(0, this.strikesLeft - 1);
        this.soundCtrl?.playError();
        this.cameras.main.shake(180, 8e-3);
      }
      this.bouncerPunchTimer = 0.24;
      const guestX = this.guestSprite?.x ?? this.nx(0.5);
      const guestY = this.guestSprite?.y ?? this.ny(0.5);
      if (chosen === "valid") {
        if (correct) {
          this.soundCtrl?.playAdmit();
          this.spawnFloatingStamp(guestX, guestY - 26, "VIP VALID \u2713", "#2dd4bf");
          this.spawnBurst(guestX, guestY, 3003583, 14);
        } else {
          this.spawnFloatingStamp(
            guestX,
            guestY - 26,
            timedOut ? "BARGED IN!" : "WRONG CALL!",
            "#ff4d6d"
          );
          this.spawnBurst(guestX, guestY, 16731501, 14);
        }
        this.ropeOpenTimer = 0.55;
        this.launchGuestTransition("admit");
      } else {
        this.soundCtrl?.playStamp();
        if (correct) {
          this.soundCtrl?.playEject();
          const def = FALLACY_MAP[chosen];
          this.spawnFloatingStamp(guestX, guestY - 26, `${VERDICT_LABELS[chosen]}!`, def.color);
          this.spawnBurst(guestX, guestY, import_phaser.default.Display.Color.HexStringToColor(def.color).color, 16);
        } else {
          this.spawnFloatingStamp(guestX, guestY - 26, "MISSTAMPED!", "#ff4d6d");
          this.spawnBurst(guestX, guestY, 16731501, 16);
        }
        this.chuteFlashTimer = 0.5;
        this.launchGuestTransition("eject");
      }
      const multiplier = Math.min(4, 1 + Math.floor(this.streak / 3));
      const result = {
        correct,
        chosen,
        expected,
        customerType: customer.type,
        quote: customer.quote,
        pointsAwarded,
        streak: this.streak,
        multiplier,
        strikesLeft: this.strikesLeft,
        timedOut
      };
      this.activeCustomer = null;
      this.spawnCooldown = 0.65;
      gameEvents.emit("judgment", result, this.getExposedState());
      if (this.strikesLeft <= 0) {
        this.endShift("strikes");
      }
    }
    launchGuestTransition(mode) {
      if (!this.guestSprite) return;
      const sprite = this.guestSprite;
      const aura = this.guestAura ?? void 0;
      this.guestSprite = null;
      this.guestAura = null;
      const targetX = mode === "admit" ? this.nx(0.95) : this.nx(0.55);
      const targetY = mode === "admit" ? this.ny(0.5) : this.ny(0.89);
      const dur = mode === "admit" ? 0.55 : 0.48;
      this.ejectingGuests.push({
        sprite,
        aura,
        vx: (targetX - sprite.x) / dur,
        vy: (targetY - sprite.y) / dur,
        rotSpeed: mode === "eject" ? 9.5 : 0,
        life: 0,
        maxLife: dur,
        mode
      });
    }
    spawnFloatingStamp(x, y, label, hexColor) {
      const stampW = label.length * 12 + 28;
      const minX = stampW * 0.5 + 24;
      const maxX = Math.max(minX, this.scale.width - stampW * 0.5 - 24);
      const clampedX = import_phaser.default.Math.Clamp(x, minX, maxX);
      const bg = this.add.rectangle(0, 0, stampW, 34, 1050660, 0.92);
      bg.setStrokeStyle(3, import_phaser.default.Display.Color.HexStringToColor(hexColor).color, 1);
      const txt = this.add.text(0, 0, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: hexColor
      }).setOrigin(0.5);
      const container = this.add.container(clampedX, y, [bg, txt]).setDepth(30);
      container.setAngle(import_phaser.default.Math.Between(-10, 10));
      container.setScale(1.45);
      this.floatingStamps.push({
        container,
        life: 0,
        maxLife: 0.95
      });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 80 + Math.random() * 170;
        const dot = this.add.circle(x, y, 3 + Math.random() * 3.5, color, 1).setDepth(25);
        this.particles.push({
          dot,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25
        });
      }
    }
    endShift(reason) {
      this.screen = "gameover";
      this.paused = false;
      this.activeCustomer = null;
      const isNewHigh = this.score > 0 && this.score >= this.highScore;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        saveState("high_score", this.highScore);
      }
      const accuracy = this.sortedCount > 0 ? Math.round(this.correctCount / this.sortedCount * 100) : 0;
      const stats = {
        score: this.score,
        highScore: this.highScore,
        isNewHighScore: isNewHigh,
        sortedCount: this.sortedCount,
        correctCount: this.correctCount,
        wrongCount: this.wrongCount,
        bestStreak: this.bestStreak,
        wave: this.wave,
        masterSorted: this.masterSorted,
        accuracy,
        endedReason: reason
      };
      gameEvents.emit("gameover", stats, this.getExposedState());
    }
    updateActiveGuestTransform() {
      if (!this.activeCustomer || !this.guestSprite) return;
      const gx = this.nx(0.05 + this.activeCustomer.progress * 0.59);
      const bob = Math.sin(this.guestBobPhase * 7) * 4;
      const gy = this.ny(0.5) + bob;
      this.guestSprite.setPosition(gx, gy);
      if (this.guestAura) {
        this.guestAura.setPosition(gx, gy);
        const pulse = 1 + Math.sin(this.guestBobPhase * 5) * 0.1;
        this.guestAura.setScale(pulse);
      }
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSim(dt);
    }
    stepSim(dt) {
      if (dt <= 0) return;
      if (!this.paused) {
        this.chevronPhase = (this.chevronPhase + dt * 0.65) % 1;
        for (let i = 0; i < this.conveyorChevrons.length; i++) {
          const t = (i / this.conveyorChevrons.length + this.chevronPhase) % 1;
          const cx = this.nx(0.04 + t * 0.4);
          const cy = this.ny(0.5);
          this.conveyorChevrons[i].setPosition(cx, cy);
          this.conveyorChevrons[i].setAlpha(Math.sin(t * Math.PI) * 0.42);
        }
        if (this.bouncerSprite) {
          const baseY = this.ny(0.32);
          if (this.bouncerPunchTimer > 0) {
            this.bouncerPunchTimer = Math.max(0, this.bouncerPunchTimer - dt);
            const punch = Math.sin(this.bouncerPunchTimer / 0.24 * Math.PI) * 14;
            this.bouncerSprite.setY(baseY + punch);
          } else {
            this.bouncerSprite.setY(baseY + Math.sin(this.guestBobPhase * 2.4) * 2.5);
          }
        }
        if (this.ropeSprite && this.ropeGlow) {
          if (this.ropeOpenTimer > 0) {
            this.ropeOpenTimer = Math.max(0, this.ropeOpenTimer - dt);
            const openRatio = Math.sin(this.ropeOpenTimer / 0.55 * Math.PI);
            this.ropeSprite.setAngle(-38 * openRatio);
            this.ropeSprite.setY(this.ny(0.5) - 24 * openRatio);
            this.ropeGlow.setFillStyle(3003583, 0.22 + 0.45 * openRatio);
          } else {
            this.ropeSprite.setAngle(0);
            this.ropeSprite.setY(this.ny(0.5));
            this.ropeGlow.setFillStyle(3003583, 0.16);
          }
        }
        if (this.chuteGlow) {
          if (this.chuteFlashTimer > 0) {
            this.chuteFlashTimer = Math.max(0, this.chuteFlashTimer - dt);
            const flash = this.chuteFlashTimer / 0.5;
            this.chuteGlow.setFillStyle(16722565, 0.14 + 0.55 * flash);
          } else {
            this.chuteGlow.setFillStyle(16722565, 0.12);
          }
        }
        this.guestBobPhase += dt;
      }
      for (let i = this.ejectingGuests.length - 1; i >= 0; i--) {
        const g = this.ejectingGuests[i];
        g.life += dt;
        g.sprite.x += g.vx * dt;
        g.sprite.y += g.vy * dt;
        g.sprite.rotation += g.rotSpeed * dt;
        const frac = Math.min(1, g.life / g.maxLife);
        if (g.mode === "eject") {
          g.sprite.setScale(g.sprite.scaleX * (1 - dt * 1.4));
          g.sprite.setAlpha(1 - frac * 0.85);
        } else {
          g.sprite.setAlpha(1 - frac * 0.9);
        }
        if (g.aura) {
          g.aura.setPosition(g.sprite.x, g.sprite.y);
          g.aura.setAlpha((1 - frac) * 0.3);
        }
        if (g.life >= g.maxLife) {
          g.sprite.destroy();
          g.aura?.destroy();
          this.ejectingGuests.splice(i, 1);
        }
      }
      for (let i = this.floatingStamps.length - 1; i >= 0; i--) {
        const s = this.floatingStamps[i];
        s.life += dt;
        const frac = Math.min(1, s.life / s.maxLife);
        const pop = frac < 0.14 ? 1.45 - frac / 0.14 * 0.45 : 1;
        s.container.setScale(pop);
        s.container.y -= dt * 24;
        s.container.setAlpha(frac > 0.6 ? 1 - (frac - 0.6) / 0.4 : 1);
        if (s.life >= s.maxLife) {
          s.container.destroy();
          this.floatingStamps.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.dot.x += p.vx * dt;
        p.dot.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.dot.setAlpha(Math.max(0, 1 - p.life / p.maxLife));
        if (p.life >= p.maxLife) {
          p.dot.destroy();
          this.particles.splice(i, 1);
        }
      }
      if (this.screen === "title") {
        this.updateAttractMode(dt);
        return;
      }
      if (this.screen !== "playing" || this.paused) return;
      if (this.activeCustomer) {
        this.activeCustomer.progress += this.activeCustomer.speed * dt;
        this.updateActiveGuestTransform();
        gameEvents.emit("progress", this.activeCustomer.progress);
        if (this.activeCustomer.progress >= 1) {
          this.submitVerdict("valid", true);
        }
      } else if (this.spawnCooldown > 0) {
        this.spawnCooldown -= dt;
        if (this.spawnCooldown <= 0) {
          this.spawnNextCustomer();
        }
      }
    }
    updateAttractMode(dt) {
      if (!this.attractGuest) {
        this.attractTimer -= dt;
        if (this.attractTimer <= 0) {
          const types = ["regular", "influencer", "master"];
          const pick = types[Math.floor(Math.random() * types.length)];
          const key = pick === "influencer" ? "guest_influencer" : pick === "master" ? "guest_master" : "guest_regular";
          const spr = this.add.image(this.nx(0.04), this.ny(0.5), key).setScale(this.getGuestScale(pick)).setDepth(10);
          this.attractGuest = {
            sprite: spr,
            progress: 0,
            admit: Math.random() > 0.5
          };
        }
      } else {
        this.attractGuest.progress += dt * 0.28;
        this.attractGuest.sprite.setPosition(
          this.nx(0.04 + this.attractGuest.progress * 0.58),
          this.ny(0.5) + Math.sin(this.guestBobPhase * 7) * 4
        );
        if (this.attractGuest.progress >= 1) {
          const g = this.attractGuest;
          this.attractGuest = null;
          this.attractTimer = 0.8;
          const targetX = g.admit ? this.nx(0.95) : this.nx(0.55);
          const targetY = g.admit ? this.ny(0.5) : this.ny(0.89);
          if (g.admit) this.ropeOpenTimer = 0.5;
          else this.chuteFlashTimer = 0.45;
          this.bouncerPunchTimer = 0.22;
          this.ejectingGuests.push({
            sprite: g.sprite,
            vx: (targetX - g.sprite.x) / 0.52,
            vy: (targetY - g.sprite.y) / 0.52,
            rotSpeed: g.admit ? 0 : 8,
            life: 0,
            maxLife: 0.52,
            mode: g.admit ? "admit" : "eject"
          });
        }
      }
    }
    getExposedState() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.strikesLeft,
        streak: this.streak,
        wave: this.wave,
        paused: this.paused,
        activeCustomer: this.activeCustomer ? {
          type: this.activeCustomer.type,
          verdict: this.activeCustomer.quote.verdict,
          speaker: this.activeCustomer.quote.speaker,
          progress: Math.round(this.activeCustomer.progress * 1e3) / 1e3
        } : null,
        player: {
          x: Math.round(this.bouncerSprite?.x ?? 0),
          y: Math.round(this.bouncerSprite?.y ?? 0)
        }
      };
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    soundCtrl;
    // DOM elements
    titleOverlay;
    startBtn;
    titleHighScore;
    hudLayer;
    scoreVal;
    streakPill;
    waveVal;
    strikesBox;
    guideBtn;
    muteBtn;
    ticketCard;
    customerBadge;
    speakerName;
    quoteText;
    urgencyFill;
    feedbackToast;
    stampGrid;
    admitBtn;
    guideModal;
    guideCloseBtn;
    guideList;
    gameoverOverlay;
    goScore;
    goBest;
    goAccuracy;
    goStreak;
    goSorted;
    goMasters;
    goNewRecord;
    playAgainBtn;
    toastTimer = null;
    guideOpen = false;
    isTouchDevice = false;
    constructor(scene, soundCtrl) {
      this.scene = scene;
      this.soundCtrl = soundCtrl;
      this.isTouchDevice = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.titleOverlay = document.getElementById("title-overlay");
      this.startBtn = document.getElementById("btn-start");
      this.titleHighScore = document.getElementById("title-high-score");
      this.hudLayer = document.getElementById("hud-layer");
      this.scoreVal = document.getElementById("hud-score");
      this.streakPill = document.getElementById("hud-streak");
      this.waveVal = document.getElementById("hud-wave");
      this.strikesBox = document.getElementById("hud-strikes");
      this.guideBtn = document.getElementById("btn-guide");
      this.muteBtn = document.getElementById("btn-mute");
      this.ticketCard = document.getElementById("ticket-card");
      this.customerBadge = document.getElementById("customer-badge");
      this.speakerName = document.getElementById("speaker-name");
      this.quoteText = document.getElementById("quote-text");
      this.urgencyFill = document.getElementById("urgency-fill");
      this.feedbackToast = document.getElementById("feedback-toast");
      this.stampGrid = document.getElementById("stamp-grid");
      this.admitBtn = document.getElementById("btn-admit");
      this.guideModal = document.getElementById("guide-modal");
      this.guideCloseBtn = document.getElementById("btn-guide-close");
      this.guideList = document.getElementById("guide-list");
      this.gameoverOverlay = document.getElementById("gameover-overlay");
      this.goScore = document.getElementById("go-score");
      this.goBest = document.getElementById("go-best");
      this.goAccuracy = document.getElementById("go-accuracy");
      this.goStreak = document.getElementById("go-streak");
      this.goSorted = document.getElementById("go-sorted");
      this.goMasters = document.getElementById("go-masters");
      this.goNewRecord = document.getElementById("go-new-record");
      this.playAgainBtn = document.getElementById("btn-play-again");
      this.buildStampButtons();
      this.buildGuideList();
      this.bindEvents();
      this.updateMuteLabel();
    }
    buildStampButtons() {
      this.stampGrid.innerHTML = "";
      for (const f of FALLACIES) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "stamp-btn";
        btn.dataset.verdict = f.id;
        btn.style.setProperty("--stamp-color", f.color);
        btn.style.setProperty("--stamp-tint", f.bgTint);
        btn.title = `${f.name}: ${f.tagline}`;
        const keyBadge = this.isTouchDevice ? "" : `<span class="key-hint">${f.keyHint}</span>`;
        btn.innerHTML = `
        <span class="stamp-icon">${f.iconSvg}</span>
        <span class="stamp-text">
          <span class="stamp-head">
            <span class="stamp-name">${f.shortName}</span>
            ${keyBadge}
          </span>
          <span class="stamp-sub">${f.tagline}</span>
        </span>
      `;
        btn.addEventListener("click", () => this.handleVerdictClick(f.id));
        this.stampGrid.appendChild(btn);
      }
      const admitHint = this.isTouchDevice ? "" : '<span class="key-hint">SPACE</span>';
      this.admitBtn.innerHTML = `
      <span class="admit-check">\u2713</span>
      <span class="admit-label">
        <span class="admit-head"><span>ADMIT</span>${admitHint}</span>
        <small>Sound Logic</small>
      </span>
    `;
    }
    buildGuideList() {
      this.guideList.innerHTML = "";
      for (const f of FALLACIES) {
        const item = document.createElement("div");
        item.className = "guide-item";
        item.style.setProperty("--stamp-color", f.color);
        item.innerHTML = `
        <div class="guide-item-head">
          <span class="guide-icon">${f.iconSvg}</span>
          <strong>${f.name}</strong>
          <span class="guide-key">Key ${f.keyHint}</span>
        </div>
        <p class="guide-def">${f.definition}</p>
        <p class="guide-ex">${f.example}</p>
      `;
        this.guideList.appendChild(item);
      }
    }
    bindEvents() {
      this.startBtn.disabled = false;
      this.startBtn.addEventListener("click", () => {
        this.scene.startNewShift();
      });
      this.playAgainBtn.addEventListener("click", () => {
        this.scene.startNewShift();
      });
      this.admitBtn.addEventListener("click", () => {
        this.handleVerdictClick("valid");
      });
      this.guideBtn.addEventListener("click", () => {
        this.soundCtrl.playClick();
        this.toggleGuide(!this.guideOpen);
      });
      this.guideCloseBtn.addEventListener("click", () => {
        this.soundCtrl.playClick();
        this.toggleGuide(false);
      });
      this.muteBtn.addEventListener("click", () => {
        this.soundCtrl.toggleMute();
        this.updateMuteLabel();
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key;
        const state = this.scene.getExposedState();
        if (key === "m" || key === "M") {
          this.soundCtrl.toggleMute();
          this.updateMuteLabel();
          return;
        }
        if (state.screen === "title") {
          if (key === " " || key === "Enter") {
            e.preventDefault();
            this.scene.startNewShift();
          }
          return;
        }
        if (state.screen === "gameover") {
          if (key === " " || key === "Enter") {
            e.preventDefault();
            this.scene.startNewShift();
          }
          return;
        }
        if (key === "Escape" && this.guideOpen) {
          this.toggleGuide(false);
          return;
        }
        if (key === "?" || key === "g" || key === "G" || key === "h" || key === "H") {
          this.toggleGuide(!this.guideOpen);
          return;
        }
        if (this.guideOpen) return;
        if (key === " " || key === "Enter") {
          e.preventDefault();
          this.handleVerdictClick("valid");
        } else if (key >= "1" && key <= "6") {
          const idx = parseInt(key, 10) - 1;
          if (FALLACIES[idx]) {
            this.handleVerdictClick(FALLACIES[idx].id);
          }
        }
      });
      gameEvents.on("ready", (state) => {
        this.startBtn.disabled = false;
        this.updateHighScoreDisplay(state.highScore);
      });
      gameEvents.on("highscore", (hs) => {
        this.updateHighScoreDisplay(hs);
      });
      gameEvents.on("shiftStart", (state) => {
        this.titleOverlay.classList.add("hidden");
        this.gameoverOverlay.classList.add("hidden");
        this.hudLayer.classList.remove("hidden");
        this.toggleGuide(false);
        this.hideFeedbackToast();
        this.syncHud(state);
      });
      gameEvents.on("customerSpawn", (customer) => {
        this.renderCustomerTicket(customer);
      });
      gameEvents.on("progress", (progress) => {
        const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
        this.urgencyFill.style.width = `${pct}%`;
        this.urgencyFill.classList.toggle("urgent", progress > 0.72);
      });
      gameEvents.on("judgment", (result, state) => {
        this.syncHud(state);
        this.showFeedbackToast(result);
        this.ticketCard.classList.add("ticket-leaving");
        window.setTimeout(() => {
          this.ticketCard.classList.remove("ticket-leaving");
        }, 220);
      });
      gameEvents.on("gameover", (stats) => {
        this.toggleGuide(false);
        this.hudLayer.classList.add("hidden");
        this.showGameOver(stats);
      });
    }
    handleVerdictClick(verdict) {
      if (this.guideOpen) return;
      this.scene.submitVerdict(verdict);
    }
    toggleGuide(open) {
      this.guideOpen = open;
      this.guideModal.classList.toggle("hidden", !open);
      this.scene.setPaused(open);
    }
    updateMuteLabel() {
      const muted = this.soundCtrl.isMuted();
      this.muteBtn.textContent = muted ? "\u{1F507} OFF" : "\u{1F50A} ON";
      this.muteBtn.setAttribute("aria-pressed", String(muted));
    }
    updateHighScoreDisplay(hs) {
      if (hs > 0) {
        this.titleHighScore.textContent = `BEST SHIFT: ${hs.toLocaleString()} PTS`;
        this.titleHighScore.classList.remove("hidden");
      } else {
        this.titleHighScore.classList.add("hidden");
      }
    }
    syncHud(state) {
      this.scoreVal.textContent = state.score.toLocaleString();
      this.waveVal.textContent = `WAVE ${state.wave}`;
      const mult = Math.min(4, 1 + Math.floor(state.streak / 3));
      if (state.streak >= 2) {
        this.streakPill.textContent = `${state.streak} STREAK \xB7 ${mult}x`;
        this.streakPill.classList.remove("hidden");
      } else {
        this.streakPill.classList.add("hidden");
      }
      this.strikesBox.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const pip = document.createElement("span");
        pip.className = i < state.lives ? "strike-pip alive" : "strike-pip lost";
        pip.textContent = i < state.lives ? "\u2605" : "\u2715";
        this.strikesBox.appendChild(pip);
      }
    }
    renderCustomerTicket(customer) {
      this.ticketCard.classList.remove("type-regular", "type-influencer", "type-master");
      this.ticketCard.classList.add(`type-${customer.type}`);
      if (customer.type === "influencer") {
        this.customerBadge.textContent = "\u26A1 INFLUENCER \xB7 FAST";
      } else if (customer.type === "master") {
        this.customerBadge.textContent = "\u2605 MASTER DEBATER \xB7 2.5x PTS";
      } else {
        this.customerBadge.textContent = "CLUB PATRON";
      }
      this.speakerName.textContent = `${customer.quote.speaker} \xB7 ${customer.quote.role}`;
      this.quoteText.textContent = customer.quote.text;
      this.urgencyFill.style.width = "2%";
      this.urgencyFill.classList.remove("urgent");
    }
    showFeedbackToast(result) {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.feedbackToast.classList.remove("hidden", "ok", "err");
      this.feedbackToast.classList.add(result.correct ? "ok" : "err");
      if (result.correct) {
        const label = VERDICT_LABELS[result.expected];
        this.feedbackToast.innerHTML = `
        <strong>\u2713 ${label}! +${result.pointsAwarded}</strong>
        <span>${result.quote.explanation}</span>
      `;
      } else {
        const expectedLabel = VERDICT_LABELS[result.expected];
        const prefix = result.timedOut ? "\u2717 TOO SLOW! They slipped past the rope." : `\u2717 OOPS! That was ${expectedLabel}.`;
        this.feedbackToast.innerHTML = `
        <strong>${prefix}</strong>
        <span>${result.quote.explanation}</span>
      `;
      }
      const duration = result.correct ? 2200 : 3800;
      this.toastTimer = window.setTimeout(() => {
        this.hideFeedbackToast();
      }, duration);
    }
    hideFeedbackToast() {
      this.feedbackToast.classList.add("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
    }
    showGameOver(stats) {
      this.goScore.textContent = stats.score.toLocaleString();
      this.goBest.textContent = stats.highScore.toLocaleString();
      this.goAccuracy.textContent = `${stats.accuracy}%`;
      this.goStreak.textContent = String(stats.bestStreak);
      this.goSorted.textContent = `${stats.correctCount} / ${stats.sortedCount}`;
      this.goMasters.textContent = String(stats.masterSorted);
      this.goNewRecord.classList.toggle("hidden", !stats.isNewHighScore);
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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "logic_lounge_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/lounge_bgm.mp3",
        stamp: "assets/audio/sfx_stamp.wav",
        admit: "assets/audio/sfx_admit.wav",
        eject: "assets/audio/sfx_eject.wav",
        error: "assets/audio/sfx_error.wav",
        combo: "assets/audio/sfx_combo.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playStamp() {
      this.audio.playSfx("stamp", { volume: 0.85, jitter: 0.06 });
    }
    playAdmit() {
      this.audio.playSfx("admit", { volume: 0.72, jitter: 0.04 });
    }
    playEject() {
      this.audio.playSfx("eject", { volume: 0.7, jitter: 0.05 });
    }
    playError() {
      this.audio.playSfx("error", { volume: 0.75, jitter: 0.03 });
    }
    playCombo() {
      this.audio.playSfx("combo", { volume: 0.75, jitter: 0.03 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.05 });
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

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const soundCtrl = new SoundController();
    soundCtrl.preload();
    const loungeScene = new LoungeScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0b081b",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [loungeScene]
    });
    game.scene.start("LoungeScene", { soundCtrl });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    new HudController(loungeScene, soundCtrl);
    window.game = {
      get state() {
        return loungeScene.getExposedState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          loungeScene.stepSim(dt);
        }
      },
      pause() {
        loungeScene.setPaused(true);
      },
      resume() {
        loungeScene.setPaused(false);
      },
      startGame() {
        loungeScene.startNewShift();
      },
      submitVerdict(verdict) {
        loungeScene.submitVerdict(verdict);
      }
    };
    const prevButtons = [];
    const pollGamepad = () => {
      const pads = navigator.getGamepads?.();
      const pad = pads?.[0];
      if (pad) {
        const map = {
          0: "valid",
          // A -> Admit / Start
          1: "strawman",
          // B
          2: "ad_hominem",
          // X
          3: "slippery_slope",
          // Y
          4: "bandwagon",
          // LB
          5: "false_dilemma",
          // RB
          6: "circular_reasoning"
          // LT
        };
        for (const [idxStr, action] of Object.entries(map)) {
          const idx = Number(idxStr);
          const pressed = Boolean(pad.buttons[idx]?.pressed);
          if (pressed && !prevButtons[idx]) {
            const st = loungeScene.getExposedState();
            if (st.screen === "title" || st.screen === "gameover") {
              if (idx === 0) loungeScene.startNewShift();
            } else if (action !== "start") {
              loungeScene.submitVerdict(action);
            }
          }
          prevButtons[idx] = pressed;
        }
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU5XNnBlUC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0xvdW5nZVNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9xdW90ZXMudHMiLCAiLi4vc3JjL2RhdGEvZmFsbGFjaWVzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBMb3VuZ2VTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xvdW5nZVNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBWZXJkaWN0SWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGZvbnRzIHRvIGZpbmlzaCBsb2FkaW5nIHNvIENhbnZhcyB0ZXh0IHJlbmRlcnMgY2xlYW5seVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBzb3VuZEN0cmwgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHNvdW5kQ3RybC5wcmVsb2FkKCk7XG5cbiAgY29uc3QgbG91bmdlU2NlbmUgPSBuZXcgTG91bmdlU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBiMDgxYicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHJvdW5kUGl4ZWxzOiBmYWxzZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbbG91bmdlU2NlbmVdLFxuICB9KTtcblxuICAvLyBQYXNzIHNvdW5kQ3RybCBvbmNlIHNjZW5lIHN0YXJ0c1xuICBnYW1lLnNjZW5lLnN0YXJ0KCdMb3VuZ2VTY2VuZScsIHsgc291bmRDdHJsIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBJbml0aWFsaXplIGRpZWdldGljIEhUTUwvQ1NTIEhVRCBjb250cm9sbGVyXG4gIG5ldyBIdWRDb250cm9sbGVyKGxvdW5nZVNjZW5lLCBzb3VuZEN0cmwpO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGxvdW5nZVNjZW5lLmdldEV4cG9zZWRTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBsb3VuZ2VTY2VuZS5zdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgbG91bmdlU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgbG91bmdlU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGxvdW5nZVNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgICB9LFxuICAgIHN1Ym1pdFZlcmRpY3QodmVyZGljdDogVmVyZGljdElkKSB7XG4gICAgICBsb3VuZ2VTY2VuZS5zdWJtaXRWZXJkaWN0KHZlcmRpY3QpO1xuICAgIH0sXG4gIH07XG5cbiAgLy8gT3B0aW9uYWwgaGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0IChBID0gQWRtaXQsIEIvWC9ZL0xCL1JCL0xUID0gNiBGYWxsYWNpZXMpXG4gIGNvbnN0IHByZXZCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGNvbnN0IG1hcDogUmVjb3JkPG51bWJlciwgVmVyZGljdElkIHwgJ3N0YXJ0Jz4gPSB7XG4gICAgICAgIDA6ICd2YWxpZCcsIC8vIEEgLT4gQWRtaXQgLyBTdGFydFxuICAgICAgICAxOiAnc3RyYXdtYW4nLCAvLyBCXG4gICAgICAgIDI6ICdhZF9ob21pbmVtJywgLy8gWFxuICAgICAgICAzOiAnc2xpcHBlcnlfc2xvcGUnLCAvLyBZXG4gICAgICAgIDQ6ICdiYW5kd2Fnb24nLCAvLyBMQlxuICAgICAgICA1OiAnZmFsc2VfZGlsZW1tYScsIC8vIFJCXG4gICAgICAgIDY6ICdjaXJjdWxhcl9yZWFzb25pbmcnLCAvLyBMVFxuICAgICAgfTtcbiAgICAgIGZvciAoY29uc3QgW2lkeFN0ciwgYWN0aW9uXSBvZiBPYmplY3QuZW50cmllcyhtYXApKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihpZHhTdHIpO1xuICAgICAgICBjb25zdCBwcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICAgICAgaWYgKHByZXNzZWQgJiYgIXByZXZCdXR0b25zW2lkeF0pIHtcbiAgICAgICAgICBjb25zdCBzdCA9IGxvdW5nZVNjZW5lLmdldEV4cG9zZWRTdGF0ZSgpO1xuICAgICAgICAgIGlmIChzdC5zY3JlZW4gPT09ICd0aXRsZScgfHwgc3Quc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgICAgICBpZiAoaWR4ID09PSAwKSBsb3VuZ2VTY2VuZS5zdGFydE5ld1NoaWZ0KCk7XG4gICAgICAgICAgfSBlbHNlIGlmIChhY3Rpb24gIT09ICdzdGFydCcpIHtcbiAgICAgICAgICAgIGxvdW5nZVNjZW5lLnN1Ym1pdFZlcmRpY3QoYWN0aW9uKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgcHJldkJ1dHRvbnNbaWR4XSA9IHByZXNzZWQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsR2FtZXBhZCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsR2FtZXBhZCk7XG59XG5cbmJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIEFjdGl2ZUN1c3RvbWVyRGF0YSxcbiAgQ3VzdG9tZXJUeXBlLFxuICBFeHBvc2VkR2FtZVN0YXRlLFxuICBGYWxsYWN5SWQsXG4gIEdhbWVTY3JlZW4sXG4gIEp1ZGdtZW50UmVzdWx0LFxuICBRdW90ZUl0ZW0sXG4gIFNoaWZ0U3RhdHMsXG4gIFZlcmRpY3RJZCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgUVVPVEVTIH0gZnJvbSAnLi4vZGF0YS9xdW90ZXMnO1xuaW1wb3J0IHsgRkFMTEFDWV9NQVAsIFZFUkRJQ1RfTEFCRUxTIH0gZnJvbSAnLi4vZGF0YS9mYWxsYWNpZXMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcblxuaW50ZXJmYWNlIFdvcmxkUmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgc2NhbGU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEVqZWN0aW5nR3Vlc3Qge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYXVyYT86IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJvdFNwZWVkOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBtb2RlOiAnYWRtaXQnIHwgJ2VqZWN0Jztcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nU3RhbXAge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5jb25zdCBNQVhfU1RSSUtFUyA9IDM7XG5jb25zdCBTSElGVF9HT0FMX1dBVkVTID0gNDsgLy8gZW5kbGVzcyBhZnRlciB3YXZlIDQsIG9yIGNvbnRpbnVvdXMgc2hpZnQgd2l0aCB3YXZlLXVwcyBldmVyeSA1IHNvcnRlZFxuXG5leHBvcnQgY2xhc3MgTG91bmdlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNvdW5kQ3RybCE6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIFJ1biBzdGF0ZVxuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmlrZXNMZWZ0ID0gTUFYX1NUUklLRVM7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBzb3J0ZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgY29ycmVjdENvdW50ID0gMDtcbiAgcHJpdmF0ZSB3cm9uZ0NvdW50ID0gMDtcbiAgcHJpdmF0ZSBtYXN0ZXJTb3J0ZWQgPSAwO1xuICBwcml2YXRlIHdhdmUgPSAxO1xuICBwcml2YXRlIG5leHRVaWQgPSAxO1xuXG4gIC8vIERlY2sgb2Ygc2h1ZmZsZWQgcXVvdGVzIHNvIHBsYXllcnMgc2VlIHZhcmlldHkgd2l0aG91dCBpbW1lZGlhdGUgcmVwZWF0c1xuICBwcml2YXRlIHF1b3RlUXVldWU6IFF1b3RlSXRlbVtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlQ3VzdG9tZXI6IEFjdGl2ZUN1c3RvbWVyRGF0YSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNwYXduQ29vbGRvd24gPSAwO1xuXG4gIC8vIEF0dHJhY3QgbW9kZSB0aW1lciAocnVucyBvbiB0aXRsZSBzY3JlZW4pXG4gIHByaXZhdGUgYXR0cmFjdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhdHRyYWN0R3Vlc3Q6IHtcbiAgICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgICBwcm9ncmVzczogbnVtYmVyO1xuICAgIGFkbWl0OiBib29sZWFuO1xuICB9IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gV29ybGQgbGF5b3V0ICYgZGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgd29ybGQ6IFdvcmxkUmVjdCA9IHsgeDogMCwgeTogMCwgdzogMTI4MCwgaDogNzIwLCBzY2FsZTogMSB9O1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYm91bmNlclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSByb3BlU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbnZleW9yQ2hldnJvbnM6IFBoYXNlci5HYW1lT2JqZWN0cy5UcmlhbmdsZVtdID0gW107XG4gIHByaXZhdGUgY2hldnJvblBoYXNlID0gMDtcbiAgcHJpdmF0ZSByb3BlR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgY2h1dGVHbG93ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSB2aXBMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNodXRlTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBBY3RpdmUgY3VzdG9tZXIgdmlzdWFsc1xuICBwcml2YXRlIGd1ZXN0U3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBndWVzdEF1cmE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmMgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBndWVzdEJvYlBoYXNlID0gMDtcblxuICAvLyBUcmFuc2llbnQgRlhcbiAgcHJpdmF0ZSBlamVjdGluZ0d1ZXN0czogRWplY3RpbmdHdWVzdFtdID0gW107XG4gIHByaXZhdGUgZmxvYXRpbmdTdGFtcHM6IEZsb2F0aW5nU3RhbXBbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczoge1xuICAgIGRvdDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgICB2eDogbnVtYmVyO1xuICAgIHZ5OiBudW1iZXI7XG4gICAgbGlmZTogbnVtYmVyO1xuICAgIG1heExpZmU6IG51bWJlcjtcbiAgfVtdID0gW107XG5cbiAgcHJpdmF0ZSByb3BlT3BlblRpbWVyID0gMDtcbiAgcHJpdmF0ZSBib3VuY2VyUHVuY2hUaW1lciA9IDA7XG4gIHByaXZhdGUgY2h1dGVGbGFzaFRpbWVyID0gMDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnTG91bmdlU2NlbmUnIH0pO1xuICB9XG5cbiAgaW5pdChkYXRhPzogeyBzb3VuZEN0cmw/OiBTb3VuZENvbnRyb2xsZXIgfSk6IHZvaWQge1xuICAgIGlmIChkYXRhPy5zb3VuZEN0cmwpIHtcbiAgICAgIHRoaXMuc291bmRDdHJsID0gZGF0YS5zb3VuZEN0cmw7XG4gICAgfVxuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyaWtlc0xlZnQgPSBNQVhfU1RSSUtFUztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLnNvcnRlZENvdW50ID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy53cm9uZ0NvdW50ID0gMDtcbiAgICB0aGlzLm1hc3RlclNvcnRlZCA9IDA7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLnNwYXduQ29vbGRvd24gPSAwO1xuICAgIHRoaXMucXVvdGVRdWV1ZSA9IFtdO1xuICAgIHRoaXMuYWN0aXZlQ3VzdG9tZXIgPSBudWxsO1xuICAgIHRoaXMuZWplY3RpbmdHdWVzdHMgPSBbXTtcbiAgICB0aGlzLmZsb2F0aW5nU3RhbXBzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmF0dHJhY3RHdWVzdCA9IG51bGw7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbG91bmdlX2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sb3VuZ2VfZmxvb3IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdib3VuY2VyJywgJ2Fzc2V0cy9zcHJpdGVzL2JvdW5jZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdndWVzdF9yZWd1bGFyJywgJ2Fzc2V0cy9zcHJpdGVzL2d1ZXN0X3JlZ3VsYXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdndWVzdF9pbmZsdWVuY2VyJywgJ2Fzc2V0cy9zcHJpdGVzL2d1ZXN0X2luZmx1ZW5jZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdndWVzdF9tYXN0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvZ3Vlc3RfbWFzdGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmVsdmV0X3JvcGUnLCAnYXNzZXRzL3Nwcml0ZXMvdmVsdmV0X3JvcGUucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gTG9hZCBwZXJzaXN0ZWQgaGlnaCBzY29yZSBzYWZlbHlcbiAgICBsb2FkU3RhdGU8bnVtYmVyPignaGlnaF9zY29yZScsIDApLnRoZW4oKHZhbCkgPT4ge1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZSh2YWwpICYmIHZhbCA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gdmFsO1xuICAgICAgICBnYW1lRXZlbnRzLmVtaXQoJ2hpZ2hzY29yZScsIHRoaXMuaGlnaFNjb3JlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEJhY2tncm91bmQgZmxvb3JcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbG91bmdlX2Zsb29yJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSBhbmltYXRlZCBjb252ZXlvciBjaGV2cm9ucyBhbG9uZyB0aGUgcmVkIGNhcnBldCBsYW5lXG4gICAgdGhpcy5jb252ZXlvckNoZXZyb25zID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IHRyaSA9IHRoaXMuYWRkXG4gICAgICAgIC50cmlhbmdsZSgwLCAwLCAwLCAtMTAsIDE0LCAwLCAwLCAxMCwgMHgzOGJkZjgsIDAuMzUpXG4gICAgICAgIC5zZXREZXB0aCgyKTtcbiAgICAgIHRoaXMuY29udmV5b3JDaGV2cm9ucy5wdXNoKHRyaSk7XG4gICAgfVxuXG4gICAgLy8gTmVvbiBmbG9vciBnbG93cyBmb3Igcm9wZSBnYXRlICYgcmVqZWN0aW9uIGNodXRlXG4gICAgdGhpcy5yb3BlR2xvdyA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDE0LCAxNTAsIDB4MmRkNGJmLCAwLjIyKVxuICAgICAgLnNldERlcHRoKDMpO1xuICAgIHRoaXMuY2h1dGVHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTgwLCA5MCwgMHhmZjJhODUsIDAuMTIpXG4gICAgICAuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyBEaWVnZXRpYyBmbG9vciBsYWJlbHNcbiAgICB0aGlzLnZpcExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdWSVAgTE9HSUNcXG5MT1VOR0UnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZhY2MxNScsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgc3Ryb2tlOiAnIzEyMDgyNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIHRoaXMuY2h1dGVMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnUkVKRUNUSU9OIENIVVRFJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZjZiYjUnLFxuICAgICAgICBzdHJva2U6ICcjMTIwODI2JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDQpO1xuXG4gICAgLy8gVmVsdmV0IHJvcGUgc3RhbmNoaW9uXG4gICAgdGhpcy5yb3BlU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZlbHZldF9yb3BlJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMik7XG5cbiAgICAvLyBCb3VuY2VyIHN0YW5kaW5nIGF0IHRoZSBWSVAgdGhyZXNob2xkXG4gICAgdGhpcy5ib3VuY2VyU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JvdW5jZXInKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDE1KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gTm90aWZ5IFVJIHRoYXQgc2NlbmUgaXMgcmVhZHlcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3JlYWR5JywgdGhpcy5nZXRFeHBvc2VkU3RhdGUoKSk7XG4gIH1cblxuICBwcml2YXRlIG54KG5vcm1YOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLndvcmxkLnggKyBub3JtWCAqIHRoaXMud29ybGQudztcbiAgfVxuXG4gIHByaXZhdGUgbnkobm9ybVk6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMud29ybGQueSArIG5vcm1ZICogdGhpcy53b3JsZC5oO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh2aWV3VzogbnVtYmVyLCB2aWV3SDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmdXID0gMjA0ODtcbiAgICBjb25zdCBiZ0ggPSAxMDI0O1xuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdoaWxlIGtlZXBpbmcgdGhlIGNlbnRyYWwgYWN0aW9uIGJhbmQgd2VsbC1mcmFtZWRcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgodmlld1cgLyBiZ1csIHZpZXdIIC8gYmdIKTtcbiAgICBjb25zdCBkcmF3VyA9IGJnVyAqIGNvdmVyU2NhbGU7XG4gICAgY29uc3QgZHJhd0ggPSBiZ0ggKiBjb3ZlclNjYWxlO1xuXG4gICAgdGhpcy53b3JsZCA9IHtcbiAgICAgIHg6ICh2aWV3VyAtIGRyYXdXKSAqIDAuNSxcbiAgICAgIHk6ICh2aWV3SCAtIGRyYXdIKSAqIDAuNSxcbiAgICAgIHc6IGRyYXdXLFxuICAgICAgaDogZHJhd0gsXG4gICAgICBzY2FsZTogY292ZXJTY2FsZSxcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHZpZXdXICogMC41LCB2aWV3SCAqIDAuNSk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0RGlzcGxheVNpemUoZHJhd1csIGRyYXdIKTtcbiAgICB9XG5cbiAgICBjb25zdCBzcHJpdGVTY2FsZSA9IE1hdGgubWF4KDAuMjgsIE1hdGgubWluKDAuNjgsICh2aWV3SCAvIDcyMCkgKiAwLjQ2KSk7XG5cbiAgICBpZiAodGhpcy5ib3VuY2VyU3ByaXRlKSB7XG4gICAgICB0aGlzLmJvdW5jZXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ueCgwLjY2KSwgdGhpcy5ueSgwLjMyKSk7XG4gICAgICB0aGlzLmJvdW5jZXJTcHJpdGUuc2V0U2NhbGUoc3ByaXRlU2NhbGUgKiAxLjA4KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yb3BlU3ByaXRlKSB7XG4gICAgICB0aGlzLnJvcGVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5ueCgwLjc0KSwgdGhpcy5ueSgwLjUwKSk7XG4gICAgICB0aGlzLnJvcGVTcHJpdGUuc2V0U2NhbGUoc3ByaXRlU2NhbGUgKiAxLjEyKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yb3BlR2xvdykge1xuICAgICAgdGhpcy5yb3BlR2xvdy5zZXRQb3NpdGlvbih0aGlzLm54KDAuNzQpLCB0aGlzLm55KDAuNTApKTtcbiAgICAgIHRoaXMucm9wZUdsb3cuc2V0U2l6ZSgxNiAqIHNwcml0ZVNjYWxlICogMiwgMjIwICogc3ByaXRlU2NhbGUpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNodXRlR2xvdykge1xuICAgICAgdGhpcy5jaHV0ZUdsb3cuc2V0UG9zaXRpb24odGhpcy5ueCgwLjU1KSwgdGhpcy5ueSgwLjg2KSk7XG4gICAgICB0aGlzLmNodXRlR2xvdy5zZXRTaXplKHRoaXMud29ybGQudyAqIDAuMTgsIHRoaXMud29ybGQuaCAqIDAuMTYpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnZpcExhYmVsKSB7XG4gICAgICB0aGlzLnZpcExhYmVsLnNldFBvc2l0aW9uKHRoaXMubngoMC45MCksIHRoaXMubnkoMC4yNykpO1xuICAgICAgdGhpcy52aXBMYWJlbC5zZXRGb250U2l6ZShNYXRoLm1heCgxMywgTWF0aC5yb3VuZCgyMCAqICh2aWV3SCAvIDcyMCkpKSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY2h1dGVMYWJlbCkge1xuICAgICAgdGhpcy5jaHV0ZUxhYmVsLnNldFBvc2l0aW9uKHRoaXMubngoMC41NSksIHRoaXMubnkoMC43MykpO1xuICAgICAgdGhpcy5jaHV0ZUxhYmVsLnNldEZvbnRTaXplKE1hdGgubWF4KDExLCBNYXRoLnJvdW5kKDE0ICogKHZpZXdIIC8gNzIwKSkpKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5ndWVzdFNwcml0ZSAmJiB0aGlzLmFjdGl2ZUN1c3RvbWVyKSB7XG4gICAgICB0aGlzLmd1ZXN0U3ByaXRlLnNldFNjYWxlKHRoaXMuZ2V0R3Vlc3RTY2FsZSh0aGlzLmFjdGl2ZUN1c3RvbWVyLnR5cGUpKTtcbiAgICAgIHRoaXMudXBkYXRlQWN0aXZlR3Vlc3RUcmFuc2Zvcm0oKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEd1ZXN0U2NhbGUodHlwZTogQ3VzdG9tZXJUeXBlKTogbnVtYmVyIHtcbiAgICBjb25zdCB2aWV3SCA9IHRoaXMuc2NhbGUuaGVpZ2h0IHx8IDcyMDtcbiAgICBjb25zdCBiYXNlID0gTWF0aC5tYXgoMC4yOCwgTWF0aC5taW4oMC42NiwgKHZpZXdIIC8gNzIwKSAqIDAuNDUpKTtcbiAgICBpZiAodHlwZSA9PT0gJ21hc3RlcicpIHJldHVybiBiYXNlICogMS4wODtcbiAgICBpZiAodHlwZSA9PT0gJ2luZmx1ZW5jZXInKSByZXR1cm4gYmFzZSAqIDEuMDI7XG4gICAgcmV0dXJuIGJhc2U7XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kQ3RybD8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kQ3RybD8ucGxheUNsaWNrKCk7XG5cbiAgICAvLyBDbGVhciBhdHRyYWN0IGd1ZXN0XG4gICAgaWYgKHRoaXMuYXR0cmFjdEd1ZXN0KSB7XG4gICAgICB0aGlzLmF0dHJhY3RHdWVzdC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgdGhpcy5hdHRyYWN0R3Vlc3QgPSBudWxsO1xuICAgIH1cblxuICAgIHRoaXMuY2xlYXJBY3RpdmVHdWVzdFZpc3VhbHMoKTtcbiAgICB0aGlzLmNsZWFyVHJhbnNpZW50cygpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmlrZXNMZWZ0ID0gTUFYX1NUUklLRVM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5zb3J0ZWRDb3VudCA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMud3JvbmdDb3VudCA9IDA7XG4gICAgdGhpcy5tYXN0ZXJTb3J0ZWQgPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5zcGF3bkNvb2xkb3duID0gMC4yNTtcbiAgICB0aGlzLnJlZmlsbFF1b3RlUXVldWUoKTtcblxuICAgIGdhbWVFdmVudHMuZW1pdCgnc2hpZnRTdGFydCcsIHRoaXMuZ2V0RXhwb3NlZFN0YXRlKCkpO1xuICAgIHRoaXMuc3Bhd25OZXh0Q3VzdG9tZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICAgIGdhbWVFdmVudHMuZW1pdCgncGF1c2VDaGFuZ2UnLCB0aGlzLnBhdXNlZCk7XG4gIH1cblxuICBwdWJsaWMgaXNQYXVzZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMucGF1c2VkO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZpbGxRdW90ZVF1ZXVlKCk6IHZvaWQge1xuICAgIGNvbnN0IHBvb2wgPSBbLi4uUVVPVEVTXTtcbiAgICAvLyBGaXNoZXItWWF0ZXMgc2h1ZmZsZVxuICAgIGZvciAobGV0IGkgPSBwb29sLmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICAgIFtwb29sW2ldLCBwb29sW2pdXSA9IFtwb29sW2pdLCBwb29sW2ldXTtcbiAgICB9XG4gICAgdGhpcy5xdW90ZVF1ZXVlID0gcG9vbDtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25OZXh0Q3VzdG9tZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5xdW90ZVF1ZXVlLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5yZWZpbGxRdW90ZVF1ZXVlKCk7XG4gICAgfVxuXG4gICAgY29uc3QgcXVvdGUgPSB0aGlzLnF1b3RlUXVldWUucG9wKCkhO1xuICAgIGNvbnN0IHR5cGU6IEN1c3RvbWVyVHlwZSA9IHF1b3RlLnByZWZlcnJlZEN1c3RvbWVyO1xuXG4gICAgLy8gU3BlZWQgc2NhbGVzIGdlbnRseSB3aXRoIHdhdmU7IGluZmx1ZW5jZXJzIG1vdmUgfjIyJSBmYXN0ZXIhXG4gICAgY29uc3QgYmFzZVNwZWVkID0gTWF0aC5taW4oMC4wODgsIDAuMDQ2ICsgKHRoaXMud2F2ZSAtIDEpICogMC4wMDY1KTtcbiAgICBjb25zdCBzcGVlZE11bHQgPSB0eXBlID09PSAnaW5mbHVlbmNlcicgPyAxLjI0IDogdHlwZSA9PT0gJ21hc3RlcicgPyAwLjk0IDogMS4wO1xuXG4gICAgdGhpcy5hY3RpdmVDdXN0b21lciA9IHtcbiAgICAgIHVpZDogdGhpcy5uZXh0VWlkKyssXG4gICAgICB0eXBlLFxuICAgICAgcXVvdGUsXG4gICAgICBwcm9ncmVzczogMC4wMixcbiAgICAgIHNwZWVkOiBiYXNlU3BlZWQgKiBzcGVlZE11bHQsXG4gICAgfTtcblxuICAgIGNvbnN0IHRleHR1cmVLZXkgPVxuICAgICAgdHlwZSA9PT0gJ2luZmx1ZW5jZXInXG4gICAgICAgID8gJ2d1ZXN0X2luZmx1ZW5jZXInXG4gICAgICAgIDogdHlwZSA9PT0gJ21hc3RlcidcbiAgICAgICAgICA/ICdndWVzdF9tYXN0ZXInXG4gICAgICAgICAgOiAnZ3Vlc3RfcmVndWxhcic7XG5cbiAgICBjb25zdCBhdXJhQ29sb3IgPVxuICAgICAgdHlwZSA9PT0gJ21hc3RlcicgPyAweGZhY2MxNSA6IHR5cGUgPT09ICdpbmZsdWVuY2VyJyA/IDB4MzhiZGY4IDogMHhhODU1Zjc7XG4gICAgY29uc3QgYXVyYUFscGhhID0gdHlwZSA9PT0gJ3JlZ3VsYXInID8gMC4xNiA6IDAuMzQ7XG5cbiAgICB0aGlzLmd1ZXN0QXVyYSA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA1NiwgYXVyYUNvbG9yLCBhdXJhQWxwaGEpLnNldERlcHRoKDkpO1xuICAgIHRoaXMuZ3Vlc3RTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsIHRleHR1cmVLZXkpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldFNjYWxlKHRoaXMuZ2V0R3Vlc3RTY2FsZSh0eXBlKSlcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLnVwZGF0ZUFjdGl2ZUd1ZXN0VHJhbnNmb3JtKCk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdjdXN0b21lclNwYXduJywgdGhpcy5hY3RpdmVDdXN0b21lcik7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQWN0aXZlR3Vlc3RWaXN1YWxzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmd1ZXN0U3ByaXRlKSB7XG4gICAgICB0aGlzLmd1ZXN0U3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuZ3Vlc3RTcHJpdGUgPSBudWxsO1xuICAgIH1cbiAgICBpZiAodGhpcy5ndWVzdEF1cmEpIHtcbiAgICAgIHRoaXMuZ3Vlc3RBdXJhLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuZ3Vlc3RBdXJhID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVHJhbnNpZW50cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5lamVjdGluZ0d1ZXN0cykge1xuICAgICAgZy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgZy5hdXJhPy5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuZWplY3RpbmdHdWVzdHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5mbG9hdGluZ1N0YW1wcykge1xuICAgICAgcy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmZsb2F0aW5nU3RhbXBzID0gW107XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBwLmRvdC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gIH1cblxuICBwdWJsaWMgc3VibWl0VmVyZGljdChjaG9zZW46IFZlcmRpY3RJZCwgdGltZWRPdXQgPSBmYWxzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkIHx8ICF0aGlzLmFjdGl2ZUN1c3RvbWVyKSByZXR1cm47XG5cbiAgICB0aGlzLnNvdW5kQ3RybD8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IGN1c3RvbWVyID0gdGhpcy5hY3RpdmVDdXN0b21lcjtcbiAgICBjb25zdCBleHBlY3RlZCA9IGN1c3RvbWVyLnF1b3RlLnZlcmRpY3Q7XG4gICAgY29uc3QgY29ycmVjdCA9ICF0aW1lZE91dCAmJiBjaG9zZW4gPT09IGV4cGVjdGVkO1xuXG4gICAgdGhpcy5zb3J0ZWRDb3VudCsrO1xuICAgIGxldCBwb2ludHNBd2FyZGVkID0gMDtcblxuICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICB0aGlzLmNvcnJlY3RDb3VudCsrO1xuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIGlmICh0aGlzLnN0cmVhayA+IHRoaXMuYmVzdFN0cmVhaykgdGhpcy5iZXN0U3RyZWFrID0gdGhpcy5zdHJlYWs7XG4gICAgICBpZiAoY3VzdG9tZXIudHlwZSA9PT0gJ21hc3RlcicpIHRoaXMubWFzdGVyU29ydGVkKys7XG5cbiAgICAgIGNvbnN0IG11bHRpcGxpZXIgPSBNYXRoLm1pbig0LCAxICsgTWF0aC5mbG9vcih0aGlzLnN0cmVhayAvIDMpKTtcbiAgICAgIGNvbnN0IGJhc2VQdHMgPSBjdXN0b21lci50eXBlID09PSAnbWFzdGVyJyA/IDI1MCA6IGN1c3RvbWVyLnR5cGUgPT09ICdpbmZsdWVuY2VyJyA/IDE1MCA6IDEwMDtcbiAgICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLnJvdW5kKCgxIC0gY3VzdG9tZXIucHJvZ3Jlc3MpICogNTApO1xuICAgICAgcG9pbnRzQXdhcmRlZCA9IChiYXNlUHRzICsgc3BlZWRCb251cykgKiBtdWx0aXBsaWVyO1xuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHNBd2FyZGVkO1xuXG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgICAgc2F2ZVN0YXRlKCdoaWdoX3Njb3JlJywgdGhpcy5oaWdoU2NvcmUpO1xuICAgICAgICBnYW1lRXZlbnRzLmVtaXQoJ2hpZ2hzY29yZScsIHRoaXMuaGlnaFNjb3JlKTtcbiAgICAgIH1cblxuICAgICAgLy8gTGV2ZWwgdXAgd2F2ZSBldmVyeSA1IGNvcnJlY3Qgc29ydHNcbiAgICAgIGNvbnN0IG5ld1dhdmUgPSAxICsgTWF0aC5mbG9vcih0aGlzLmNvcnJlY3RDb3VudCAvIDUpO1xuICAgICAgaWYgKG5ld1dhdmUgPiB0aGlzLndhdmUpIHtcbiAgICAgICAgdGhpcy53YXZlID0gbmV3V2F2ZTtcbiAgICAgICAgdGhpcy5zb3VuZEN0cmw/LnBsYXlDb21ibygpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0cmVhayA+IDAgJiYgdGhpcy5zdHJlYWsgJSAzID09PSAwKSB7XG4gICAgICAgIHRoaXMuc291bmRDdHJsPy5wbGF5Q29tYm8oKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ0NvdW50Kys7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0cmlrZXNMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy5zdHJpa2VzTGVmdCAtIDEpO1xuICAgICAgdGhpcy5zb3VuZEN0cmw/LnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwOCk7XG4gICAgfVxuXG4gICAgLy8gVHJpZ2dlciBib3VuY2VyIHN0YW1wIHB1bmNoICYgdmlzdWFsIGFuaW1hdGlvblxuICAgIHRoaXMuYm91bmNlclB1bmNoVGltZXIgPSAwLjI0O1xuXG4gICAgY29uc3QgZ3Vlc3RYID0gdGhpcy5ndWVzdFNwcml0ZT8ueCA/PyB0aGlzLm54KDAuNSk7XG4gICAgY29uc3QgZ3Vlc3RZID0gdGhpcy5ndWVzdFNwcml0ZT8ueSA/PyB0aGlzLm55KDAuNSk7XG5cbiAgICBpZiAoY2hvc2VuID09PSAndmFsaWQnKSB7XG4gICAgICAvLyBBZG1pdCBndWVzdCBpbnRvIFZJUCBMb3VuZ2VcbiAgICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICAgIHRoaXMuc291bmRDdHJsPy5wbGF5QWRtaXQoKTtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nU3RhbXAoZ3Vlc3RYLCBndWVzdFkgLSAyNiwgJ1ZJUCBWQUxJRCBcdTI3MTMnLCAnIzJkZDRiZicpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QoZ3Vlc3RYLCBndWVzdFksIDB4MmRkNGJmLCAxNCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdTdGFtcChcbiAgICAgICAgICBndWVzdFgsXG4gICAgICAgICAgZ3Vlc3RZIC0gMjYsXG4gICAgICAgICAgdGltZWRPdXQgPyAnQkFSR0VEIElOIScgOiAnV1JPTkcgQ0FMTCEnLFxuICAgICAgICAgICcjZmY0ZDZkJyxcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGd1ZXN0WCwgZ3Vlc3RZLCAweGZmNGQ2ZCwgMTQpO1xuICAgICAgfVxuICAgICAgdGhpcy5yb3BlT3BlblRpbWVyID0gMC41NTtcbiAgICAgIHRoaXMubGF1bmNoR3Vlc3RUcmFuc2l0aW9uKCdhZG1pdCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTdGFtcCBmYWxsYWN5ICYgZWplY3QgaW50byByZWplY3Rpb24gY2h1dGVcbiAgICAgIHRoaXMuc291bmRDdHJsPy5wbGF5U3RhbXAoKTtcbiAgICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICAgIHRoaXMuc291bmRDdHJsPy5wbGF5RWplY3QoKTtcbiAgICAgICAgY29uc3QgZGVmID0gRkFMTEFDWV9NQVBbY2hvc2VuIGFzIEZhbGxhY3lJZF07XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1N0YW1wKGd1ZXN0WCwgZ3Vlc3RZIC0gMjYsIGAke1ZFUkRJQ1RfTEFCRUxTW2Nob3Nlbl19IWAsIGRlZi5jb2xvcik7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChndWVzdFgsIGd1ZXN0WSwgUGhhc2VyLkRpc3BsYXkuQ29sb3IuSGV4U3RyaW5nVG9Db2xvcihkZWYuY29sb3IpLmNvbG9yLCAxNik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdTdGFtcChndWVzdFgsIGd1ZXN0WSAtIDI2LCAnTUlTU1RBTVBFRCEnLCAnI2ZmNGQ2ZCcpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QoZ3Vlc3RYLCBndWVzdFksIDB4ZmY0ZDZkLCAxNik7XG4gICAgICB9XG4gICAgICB0aGlzLmNodXRlRmxhc2hUaW1lciA9IDAuNTtcbiAgICAgIHRoaXMubGF1bmNoR3Vlc3RUcmFuc2l0aW9uKCdlamVjdCcpO1xuICAgIH1cblxuICAgIGNvbnN0IG11bHRpcGxpZXIgPSBNYXRoLm1pbig0LCAxICsgTWF0aC5mbG9vcih0aGlzLnN0cmVhayAvIDMpKTtcbiAgICBjb25zdCByZXN1bHQ6IEp1ZGdtZW50UmVzdWx0ID0ge1xuICAgICAgY29ycmVjdCxcbiAgICAgIGNob3NlbixcbiAgICAgIGV4cGVjdGVkLFxuICAgICAgY3VzdG9tZXJUeXBlOiBjdXN0b21lci50eXBlLFxuICAgICAgcXVvdGU6IGN1c3RvbWVyLnF1b3RlLFxuICAgICAgcG9pbnRzQXdhcmRlZCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBtdWx0aXBsaWVyLFxuICAgICAgc3RyaWtlc0xlZnQ6IHRoaXMuc3RyaWtlc0xlZnQsXG4gICAgICB0aW1lZE91dCxcbiAgICB9O1xuXG4gICAgdGhpcy5hY3RpdmVDdXN0b21lciA9IG51bGw7XG4gICAgdGhpcy5zcGF3bkNvb2xkb3duID0gMC42NTtcblxuICAgIGdhbWVFdmVudHMuZW1pdCgnanVkZ21lbnQnLCByZXN1bHQsIHRoaXMuZ2V0RXhwb3NlZFN0YXRlKCkpO1xuXG4gICAgaWYgKHRoaXMuc3RyaWtlc0xlZnQgPD0gMCkge1xuICAgICAgdGhpcy5lbmRTaGlmdCgnc3RyaWtlcycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF1bmNoR3Vlc3RUcmFuc2l0aW9uKG1vZGU6ICdhZG1pdCcgfCAnZWplY3QnKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmd1ZXN0U3ByaXRlKSByZXR1cm47XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5ndWVzdFNwcml0ZTtcbiAgICBjb25zdCBhdXJhID0gdGhpcy5ndWVzdEF1cmEgPz8gdW5kZWZpbmVkO1xuICAgIHRoaXMuZ3Vlc3RTcHJpdGUgPSBudWxsO1xuICAgIHRoaXMuZ3Vlc3RBdXJhID0gbnVsbDtcblxuICAgIGNvbnN0IHRhcmdldFggPSBtb2RlID09PSAnYWRtaXQnID8gdGhpcy5ueCgwLjk1KSA6IHRoaXMubngoMC41NSk7XG4gICAgY29uc3QgdGFyZ2V0WSA9IG1vZGUgPT09ICdhZG1pdCcgPyB0aGlzLm55KDAuNTApIDogdGhpcy5ueSgwLjg5KTtcbiAgICBjb25zdCBkdXIgPSBtb2RlID09PSAnYWRtaXQnID8gMC41NSA6IDAuNDg7XG5cbiAgICB0aGlzLmVqZWN0aW5nR3Vlc3RzLnB1c2goe1xuICAgICAgc3ByaXRlLFxuICAgICAgYXVyYSxcbiAgICAgIHZ4OiAodGFyZ2V0WCAtIHNwcml0ZS54KSAvIGR1cixcbiAgICAgIHZ5OiAodGFyZ2V0WSAtIHNwcml0ZS55KSAvIGR1cixcbiAgICAgIHJvdFNwZWVkOiBtb2RlID09PSAnZWplY3QnID8gOS41IDogMCxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiBkdXIsXG4gICAgICBtb2RlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nU3RhbXAoeDogbnVtYmVyLCB5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcsIGhleENvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFtcFcgPSBsYWJlbC5sZW5ndGggKiAxMiArIDI4O1xuICAgIGNvbnN0IG1pblggPSBzdGFtcFcgKiAwLjUgKyAyNDtcbiAgICBjb25zdCBtYXhYID0gTWF0aC5tYXgobWluWCwgdGhpcy5zY2FsZS53aWR0aCAtIHN0YW1wVyAqIDAuNSAtIDI0KTtcbiAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKHgsIG1pblgsIG1heFgpO1xuXG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgc3RhbXBXLCAzNCwgMHgxMDA4MjQsIDAuOTIpO1xuICAgIGJnLnNldFN0cm9rZVN0eWxlKDMsIFBoYXNlci5EaXNwbGF5LkNvbG9yLkhleFN0cmluZ1RvQ29sb3IoaGV4Q29sb3IpLmNvbG9yLCAxKTtcblxuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogaGV4Q29sb3IsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKGNsYW1wZWRYLCB5LCBbYmcsIHR4dF0pLnNldERlcHRoKDMwKTtcbiAgICBjb250YWluZXIuc2V0QW5nbGUoUGhhc2VyLk1hdGguQmV0d2VlbigtMTAsIDEwKSk7XG4gICAgY29udGFpbmVyLnNldFNjYWxlKDEuNDUpO1xuXG4gICAgdGhpcy5mbG9hdGluZ1N0YW1wcy5wdXNoKHtcbiAgICAgIGNvbnRhaW5lcixcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAwLjk1LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSA4MCArIE1hdGgucmFuZG9tKCkgKiAxNzA7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMyArIE1hdGgucmFuZG9tKCkgKiAzLjUsIGNvbG9yLCAxKS5zZXREZXB0aCgyNSk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgZG90LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVuZFNoaWZ0KHJlYXNvbjogJ3N0cmlrZXMnIHwgJ2NvbXBsZXRlZCcpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZUN1c3RvbWVyID0gbnVsbDtcblxuICAgIGNvbnN0IGlzTmV3SGlnaCA9IHRoaXMuc2NvcmUgPiAwICYmIHRoaXMuc2NvcmUgPj0gdGhpcy5oaWdoU2NvcmU7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgc2F2ZVN0YXRlKCdoaWdoX3Njb3JlJywgdGhpcy5oaWdoU2NvcmUpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjY3VyYWN5ID1cbiAgICAgIHRoaXMuc29ydGVkQ291bnQgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5jb3JyZWN0Q291bnQgLyB0aGlzLnNvcnRlZENvdW50KSAqIDEwMCkgOiAwO1xuXG4gICAgY29uc3Qgc3RhdHM6IFNoaWZ0U3RhdHMgPSB7XG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBpc05ld0hpZ2hTY29yZTogaXNOZXdIaWdoLFxuICAgICAgc29ydGVkQ291bnQ6IHRoaXMuc29ydGVkQ291bnQsXG4gICAgICBjb3JyZWN0Q291bnQ6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgd3JvbmdDb3VudDogdGhpcy53cm9uZ0NvdW50LFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgd2F2ZTogdGhpcy53YXZlLFxuICAgICAgbWFzdGVyU29ydGVkOiB0aGlzLm1hc3RlclNvcnRlZCxcbiAgICAgIGFjY3VyYWN5LFxuICAgICAgZW5kZWRSZWFzb246IHJlYXNvbixcbiAgICB9O1xuXG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdnYW1lb3ZlcicsIHN0YXRzLCB0aGlzLmdldEV4cG9zZWRTdGF0ZSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQWN0aXZlR3Vlc3RUcmFuc2Zvcm0oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUN1c3RvbWVyIHx8ICF0aGlzLmd1ZXN0U3ByaXRlKSByZXR1cm47XG4gICAgY29uc3QgZ3ggPSB0aGlzLm54KDAuMDUgKyB0aGlzLmFjdGl2ZUN1c3RvbWVyLnByb2dyZXNzICogMC41OSk7XG4gICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5ndWVzdEJvYlBoYXNlICogNykgKiA0O1xuICAgIGNvbnN0IGd5ID0gdGhpcy5ueSgwLjUwKSArIGJvYjtcbiAgICB0aGlzLmd1ZXN0U3ByaXRlLnNldFBvc2l0aW9uKGd4LCBneSk7XG4gICAgaWYgKHRoaXMuZ3Vlc3RBdXJhKSB7XG4gICAgICB0aGlzLmd1ZXN0QXVyYS5zZXRQb3NpdGlvbihneCwgZ3kpO1xuICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5ndWVzdEJvYlBoYXNlICogNSkgKiAwLjE7XG4gICAgICB0aGlzLmd1ZXN0QXVyYS5zZXRTY2FsZShwdWxzZSk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGFNcyAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbShkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGR0IDw9IDApIHJldHVybjtcblxuICAgIC8vIEFsd2F5cyBhbmltYXRlIGNvbnZleW9yIGNoZXZyb25zICYgYW1iaWVudCBjbHViIHB1bHNlICh1bmxlc3MgcGF1c2VkKVxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuY2hldnJvblBoYXNlID0gKHRoaXMuY2hldnJvblBoYXNlICsgZHQgKiAwLjY1KSAlIDE7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY29udmV5b3JDaGV2cm9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gKGkgLyB0aGlzLmNvbnZleW9yQ2hldnJvbnMubGVuZ3RoICsgdGhpcy5jaGV2cm9uUGhhc2UpICUgMTtcbiAgICAgICAgY29uc3QgY3ggPSB0aGlzLm54KDAuMDQgKyB0ICogMC40MCk7XG4gICAgICAgIGNvbnN0IGN5ID0gdGhpcy5ueSgwLjUwKTtcbiAgICAgICAgdGhpcy5jb252ZXlvckNoZXZyb25zW2ldLnNldFBvc2l0aW9uKGN4LCBjeSk7XG4gICAgICAgIHRoaXMuY29udmV5b3JDaGV2cm9uc1tpXS5zZXRBbHBoYShNYXRoLnNpbih0ICogTWF0aC5QSSkgKiAwLjQyKTtcbiAgICAgIH1cblxuICAgICAgLy8gQm91bmNlciBzdGFtcCBwdW5jaCAmIGlkbGUgYnJlYXRoaW5nXG4gICAgICBpZiAodGhpcy5ib3VuY2VyU3ByaXRlKSB7XG4gICAgICAgIGNvbnN0IGJhc2VZID0gdGhpcy5ueSgwLjMyKTtcbiAgICAgICAgaWYgKHRoaXMuYm91bmNlclB1bmNoVGltZXIgPiAwKSB7XG4gICAgICAgICAgdGhpcy5ib3VuY2VyUHVuY2hUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuYm91bmNlclB1bmNoVGltZXIgLSBkdCk7XG4gICAgICAgICAgY29uc3QgcHVuY2ggPSBNYXRoLnNpbigodGhpcy5ib3VuY2VyUHVuY2hUaW1lciAvIDAuMjQpICogTWF0aC5QSSkgKiAxNDtcbiAgICAgICAgICB0aGlzLmJvdW5jZXJTcHJpdGUuc2V0WShiYXNlWSArIHB1bmNoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmJvdW5jZXJTcHJpdGUuc2V0WShiYXNlWSArIE1hdGguc2luKHRoaXMuZ3Vlc3RCb2JQaGFzZSAqIDIuNCkgKiAyLjUpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFZlbHZldCByb3BlIHN3aW5nIG9wZW4gYW5pbWF0aW9uXG4gICAgICBpZiAodGhpcy5yb3BlU3ByaXRlICYmIHRoaXMucm9wZUdsb3cpIHtcbiAgICAgICAgaWYgKHRoaXMucm9wZU9wZW5UaW1lciA+IDApIHtcbiAgICAgICAgICB0aGlzLnJvcGVPcGVuVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnJvcGVPcGVuVGltZXIgLSBkdCk7XG4gICAgICAgICAgY29uc3Qgb3BlblJhdGlvID0gTWF0aC5zaW4oKHRoaXMucm9wZU9wZW5UaW1lciAvIDAuNTUpICogTWF0aC5QSSk7XG4gICAgICAgICAgdGhpcy5yb3BlU3ByaXRlLnNldEFuZ2xlKC0zOCAqIG9wZW5SYXRpbyk7XG4gICAgICAgICAgdGhpcy5yb3BlU3ByaXRlLnNldFkodGhpcy5ueSgwLjUwKSAtIDI0ICogb3BlblJhdGlvKTtcbiAgICAgICAgICB0aGlzLnJvcGVHbG93LnNldEZpbGxTdHlsZSgweDJkZDRiZiwgMC4yMiArIDAuNDUgKiBvcGVuUmF0aW8pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMucm9wZVNwcml0ZS5zZXRBbmdsZSgwKTtcbiAgICAgICAgICB0aGlzLnJvcGVTcHJpdGUuc2V0WSh0aGlzLm55KDAuNTApKTtcbiAgICAgICAgICB0aGlzLnJvcGVHbG93LnNldEZpbGxTdHlsZSgweDJkZDRiZiwgMC4xNik7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUmVqZWN0aW9uIGNodXRlIGZsYXNoXG4gICAgICBpZiAodGhpcy5jaHV0ZUdsb3cpIHtcbiAgICAgICAgaWYgKHRoaXMuY2h1dGVGbGFzaFRpbWVyID4gMCkge1xuICAgICAgICAgIHRoaXMuY2h1dGVGbGFzaFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5jaHV0ZUZsYXNoVGltZXIgLSBkdCk7XG4gICAgICAgICAgY29uc3QgZmxhc2ggPSB0aGlzLmNodXRlRmxhc2hUaW1lciAvIDAuNTtcbiAgICAgICAgICB0aGlzLmNodXRlR2xvdy5zZXRGaWxsU3R5bGUoMHhmZjJhODUsIDAuMTQgKyAwLjU1ICogZmxhc2gpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuY2h1dGVHbG93LnNldEZpbGxTdHlsZSgweGZmMmE4NSwgMC4xMik7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5ndWVzdEJvYlBoYXNlICs9IGR0O1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBlamVjdGluZyAvIGFkbWl0dGVkIGd1ZXN0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmVqZWN0aW5nR3Vlc3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5lamVjdGluZ0d1ZXN0c1tpXTtcbiAgICAgIGcubGlmZSArPSBkdDtcbiAgICAgIGcuc3ByaXRlLnggKz0gZy52eCAqIGR0O1xuICAgICAgZy5zcHJpdGUueSArPSBnLnZ5ICogZHQ7XG4gICAgICBnLnNwcml0ZS5yb3RhdGlvbiArPSBnLnJvdFNwZWVkICogZHQ7XG4gICAgICBjb25zdCBmcmFjID0gTWF0aC5taW4oMSwgZy5saWZlIC8gZy5tYXhMaWZlKTtcbiAgICAgIGlmIChnLm1vZGUgPT09ICdlamVjdCcpIHtcbiAgICAgICAgZy5zcHJpdGUuc2V0U2NhbGUoZy5zcHJpdGUuc2NhbGVYICogKDEgLSBkdCAqIDEuNCkpO1xuICAgICAgICBnLnNwcml0ZS5zZXRBbHBoYSgxIC0gZnJhYyAqIDAuODUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZy5zcHJpdGUuc2V0QWxwaGEoMSAtIGZyYWMgKiAwLjkpO1xuICAgICAgfVxuICAgICAgaWYgKGcuYXVyYSkge1xuICAgICAgICBnLmF1cmEuc2V0UG9zaXRpb24oZy5zcHJpdGUueCwgZy5zcHJpdGUueSk7XG4gICAgICAgIGcuYXVyYS5zZXRBbHBoYSgoMSAtIGZyYWMpICogMC4zKTtcbiAgICAgIH1cbiAgICAgIGlmIChnLmxpZmUgPj0gZy5tYXhMaWZlKSB7XG4gICAgICAgIGcuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgZy5hdXJhPy5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZWplY3RpbmdHdWVzdHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBzdGFtcCBpbmsgbGFiZWxzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRpbmdTdGFtcHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLmZsb2F0aW5nU3RhbXBzW2ldO1xuICAgICAgcy5saWZlICs9IGR0O1xuICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWluKDEsIHMubGlmZSAvIHMubWF4TGlmZSk7XG4gICAgICBjb25zdCBwb3AgPSBmcmFjIDwgMC4xNCA/IDEuNDUgLSAoZnJhYyAvIDAuMTQpICogMC40NSA6IDEuMDtcbiAgICAgIHMuY29udGFpbmVyLnNldFNjYWxlKHBvcCk7XG4gICAgICBzLmNvbnRhaW5lci55IC09IGR0ICogMjQ7XG4gICAgICBzLmNvbnRhaW5lci5zZXRBbHBoYShmcmFjID4gMC42ID8gMSAtIChmcmFjIC0gMC42KSAvIDAuNCA6IDEpO1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgcy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmZsb2F0aW5nU3RhbXBzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLmRvdC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAuZG90LnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk1O1xuICAgICAgcC52eSAqPSAwLjk1O1xuICAgICAgcC5kb3Quc2V0QWxwaGEoTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSkpO1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgcC5kb3QuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGF0dHJhY3QgbW9kZSBhbmltYXRpb25cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudXBkYXRlQXR0cmFjdE1vZGUoZHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICAvLyBBY3RpdmUgZ2FtZXBsYXkgY3VzdG9tZXIgcHJvZ3Jlc3Npb25cbiAgICBpZiAodGhpcy5hY3RpdmVDdXN0b21lcikge1xuICAgICAgdGhpcy5hY3RpdmVDdXN0b21lci5wcm9ncmVzcyArPSB0aGlzLmFjdGl2ZUN1c3RvbWVyLnNwZWVkICogZHQ7XG4gICAgICB0aGlzLnVwZGF0ZUFjdGl2ZUd1ZXN0VHJhbnNmb3JtKCk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3Byb2dyZXNzJywgdGhpcy5hY3RpdmVDdXN0b21lci5wcm9ncmVzcyk7XG5cbiAgICAgIGlmICh0aGlzLmFjdGl2ZUN1c3RvbWVyLnByb2dyZXNzID49IDEuMCkge1xuICAgICAgICAvLyBDdXN0b21lciBiYXJnZWQgcGFzdCB0aGUgcm9wZSB3aXRob3V0IGJlaW5nIGNoZWNrZWQgLT4gc3RyaWtlIVxuICAgICAgICB0aGlzLnN1Ym1pdFZlcmRpY3QoJ3ZhbGlkJywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnNwYXduQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLnNwYXduQ29vbGRvd24gLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zcGF3bkNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGF3bk5leHRDdXN0b21lcigpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQXR0cmFjdE1vZGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5hdHRyYWN0R3Vlc3QpIHtcbiAgICAgIHRoaXMuYXR0cmFjdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuYXR0cmFjdFRpbWVyIDw9IDApIHtcbiAgICAgICAgY29uc3QgdHlwZXM6IEN1c3RvbWVyVHlwZVtdID0gWydyZWd1bGFyJywgJ2luZmx1ZW5jZXInLCAnbWFzdGVyJ107XG4gICAgICAgIGNvbnN0IHBpY2sgPSB0eXBlc1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB0eXBlcy5sZW5ndGgpXTtcbiAgICAgICAgY29uc3Qga2V5ID1cbiAgICAgICAgICBwaWNrID09PSAnaW5mbHVlbmNlcidcbiAgICAgICAgICAgID8gJ2d1ZXN0X2luZmx1ZW5jZXInXG4gICAgICAgICAgICA6IHBpY2sgPT09ICdtYXN0ZXInXG4gICAgICAgICAgICAgID8gJ2d1ZXN0X21hc3RlcidcbiAgICAgICAgICAgICAgOiAnZ3Vlc3RfcmVndWxhcic7XG4gICAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKHRoaXMubngoMC4wNCksIHRoaXMubnkoMC41MCksIGtleSlcbiAgICAgICAgICAuc2V0U2NhbGUodGhpcy5nZXRHdWVzdFNjYWxlKHBpY2spKVxuICAgICAgICAgIC5zZXREZXB0aCgxMCk7XG4gICAgICAgIHRoaXMuYXR0cmFjdEd1ZXN0ID0ge1xuICAgICAgICAgIHNwcml0ZTogc3ByLFxuICAgICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICAgIGFkbWl0OiBNYXRoLnJhbmRvbSgpID4gMC41LFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF0dHJhY3RHdWVzdC5wcm9ncmVzcyArPSBkdCAqIDAuMjg7XG4gICAgICB0aGlzLmF0dHJhY3RHdWVzdC5zcHJpdGUuc2V0UG9zaXRpb24oXG4gICAgICAgIHRoaXMubngoMC4wNCArIHRoaXMuYXR0cmFjdEd1ZXN0LnByb2dyZXNzICogMC41OCksXG4gICAgICAgIHRoaXMubnkoMC41MCkgKyBNYXRoLnNpbih0aGlzLmd1ZXN0Qm9iUGhhc2UgKiA3KSAqIDQsXG4gICAgICApO1xuICAgICAgaWYgKHRoaXMuYXR0cmFjdEd1ZXN0LnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgY29uc3QgZyA9IHRoaXMuYXR0cmFjdEd1ZXN0O1xuICAgICAgICB0aGlzLmF0dHJhY3RHdWVzdCA9IG51bGw7XG4gICAgICAgIHRoaXMuYXR0cmFjdFRpbWVyID0gMC44O1xuICAgICAgICBjb25zdCB0YXJnZXRYID0gZy5hZG1pdCA/IHRoaXMubngoMC45NSkgOiB0aGlzLm54KDAuNTUpO1xuICAgICAgICBjb25zdCB0YXJnZXRZID0gZy5hZG1pdCA/IHRoaXMubnkoMC41MCkgOiB0aGlzLm55KDAuODkpO1xuICAgICAgICBpZiAoZy5hZG1pdCkgdGhpcy5yb3BlT3BlblRpbWVyID0gMC41O1xuICAgICAgICBlbHNlIHRoaXMuY2h1dGVGbGFzaFRpbWVyID0gMC40NTtcbiAgICAgICAgdGhpcy5ib3VuY2VyUHVuY2hUaW1lciA9IDAuMjI7XG4gICAgICAgIHRoaXMuZWplY3RpbmdHdWVzdHMucHVzaCh7XG4gICAgICAgICAgc3ByaXRlOiBnLnNwcml0ZSxcbiAgICAgICAgICB2eDogKHRhcmdldFggLSBnLnNwcml0ZS54KSAvIDAuNTIsXG4gICAgICAgICAgdnk6ICh0YXJnZXRZIC0gZy5zcHJpdGUueSkgLyAwLjUyLFxuICAgICAgICAgIHJvdFNwZWVkOiBnLmFkbWl0ID8gMCA6IDgsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjUyLFxuICAgICAgICAgIG1vZGU6IGcuYWRtaXQgPyAnYWRtaXQnIDogJ2VqZWN0JyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldEV4cG9zZWRTdGF0ZSgpOiBFeHBvc2VkR2FtZVN0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLnN0cmlrZXNMZWZ0LFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICBhY3RpdmVDdXN0b21lcjogdGhpcy5hY3RpdmVDdXN0b21lclxuICAgICAgICA/IHtcbiAgICAgICAgICAgIHR5cGU6IHRoaXMuYWN0aXZlQ3VzdG9tZXIudHlwZSxcbiAgICAgICAgICAgIHZlcmRpY3Q6IHRoaXMuYWN0aXZlQ3VzdG9tZXIucXVvdGUudmVyZGljdCxcbiAgICAgICAgICAgIHNwZWFrZXI6IHRoaXMuYWN0aXZlQ3VzdG9tZXIucXVvdGUuc3BlYWtlcixcbiAgICAgICAgICAgIHByb2dyZXNzOiBNYXRoLnJvdW5kKHRoaXMuYWN0aXZlQ3VzdG9tZXIucHJvZ3Jlc3MgKiAxMDAwKSAvIDEwMDAsXG4gICAgICAgICAgfVxuICAgICAgICA6IG51bGwsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmJvdW5jZXJTcHJpdGU/LnggPz8gMCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5ib3VuY2VyU3ByaXRlPy55ID8/IDApLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHsgUXVvdGVJdGVtIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUVVPVEVTOiBRdW90ZUl0ZW1bXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gU09VTkQgQVJHVU1FTlRTIChWQUxJRCkgPT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAndjEnLFxuICAgIHNwZWFrZXI6ICdNYXlhIENoZW4nLFxuICAgIHJvbGU6ICdSb2JvdGljcyBDYXB0YWluJyxcbiAgICB0ZXh0OiAnXHUyMDFDQWRkaW5nIGJpa2UgcmFja3MgYXQgdGhlIHN0YXRpb24gbWFrZXMgc2Vuc2VcdTIwMTRvdXIgc3VydmV5IHNob3dlZCA0MCUgb2YgY29tbXV0ZXJzIGxpdmUgd2l0aGluIHR3byBtaWxlcy5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICd2YWxpZCcsXG4gICAgZXhwbGFuYXRpb246ICdTb3VuZCBhcmd1bWVudCEgSXQgYmFja3MgdXAgYSByZWFzb25hYmxlIHByb3Bvc2FsIHdpdGggcmVsZXZhbnQgc3VydmV5IGRhdGEuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ3JlZ3VsYXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2MicsXG4gICAgc3BlYWtlcjogJ1Byb2YuIFN0ZXJsaW5nJyxcbiAgICByb2xlOiAnTWFzdGVyIERlYmF0ZXInLFxuICAgIHRleHQ6ICdcdTIwMUNTdGFydGluZyBzY2hvb2wgMzAgbWludXRlcyBsYXRlciBpbXByb3ZlZCBhdHRlbmRhbmNlIGluIHRocmVlIG5lYXJieSBkaXN0cmljdHMsIHNvIGEgcGlsb3QgcHJvZ3JhbSBpcyB3b3J0aCB0ZXN0aW5nIGhlcmUuXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAndmFsaWQnLFxuICAgIGV4cGxhbmF0aW9uOiAnU291bmQgYXJndW1lbnQhIEl0IGNpdGVzIGNvbXBhcmFibGUgZXZpZGVuY2UgYW5kIHByb3Bvc2VzIGEgbWVhc3VyZWQgdGVzdC4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnbWFzdGVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndjMnLFxuICAgIHNwZWFrZXI6ICdEZXZvbiBDcnV6JyxcbiAgICByb2xlOiAnTGlicmFyeSBWb2x1bnRlZXInLFxuICAgIHRleHQ6ICdcdTIwMUNLZWVwaW5nIHRoZSBsaWJyYXJ5IG9wZW4gdW50aWwgOCBQTSBvbiBleGFtIHdlZWtzIGhlbHBzIHN0dWRlbnRzIHdpdGhvdXQgcXVpZXQgc3R1ZHkgc3BhY2UgYXQgaG9tZS5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICd2YWxpZCcsXG4gICAgZXhwbGFuYXRpb246ICdTb3VuZCBhcmd1bWVudCEgSXQgY29ubmVjdHMgYSBzcGVjaWZpYyBzb2x1dGlvbiBkaXJlY3RseSB0byBhIGNsZWFyIG5lZWQuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ3JlZ3VsYXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2NCcsXG4gICAgc3BlYWtlcjogJ0RyLiBWYW5jZScsXG4gICAgcm9sZTogJ01hc3RlciBEZWJhdGVyJyxcbiAgICB0ZXh0OiAnXHUyMDFDTEVEIHN0cmVldGxpZ2h0cyB1c2UgaGFsZiB0aGUgZWxlY3RyaWNpdHkgb2Ygb2xkZXIgYnVsYnMgYW5kIGxhc3QgdHdpY2UgYXMgbG9uZywgd2hpY2ggd2lsbCBjdXQgY2l0eSBlbmVyZ3kgY29zdHMuXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAndmFsaWQnLFxuICAgIGV4cGxhbmF0aW9uOiAnU291bmQgYXJndW1lbnQhIENsZWFyLCBmYWN0dWFsIHByZW1pc2VzIGxvZ2ljYWxseSBzdXBwb3J0IHRoZSBjb3N0LXNhdmluZyBjb25jbHVzaW9uLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdtYXN0ZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2NScsXG4gICAgc3BlYWtlcjogJ1NvcmEgUGF0ZWwnLFxuICAgIHJvbGU6ICdUcmFjayBSdW5uZXInLFxuICAgIHRleHQ6ICdcdTIwMUNEcmlua2luZyB3YXRlciBiZWZvcmUgYW5kIGR1cmluZyBwcmFjdGljZSBwcmV2ZW50cyBkZWh5ZHJhdGlvbiwgc28gY29hY2hlcyBzaG91bGQgc2NoZWR1bGUgYnJpZWYgd2F0ZXIgYnJlYWtzLlx1MjAxRCcsXG4gICAgdmVyZGljdDogJ3ZhbGlkJyxcbiAgICBleHBsYW5hdGlvbjogJ1NvdW5kIGFyZ3VtZW50ISBBIHdlbGwtZXN0YWJsaXNoZWQgaGVhbHRoIGZhY3QgZGlyZWN0bHkgc3VwcG9ydHMgdGhlIHJlY29tbWVuZGF0aW9uLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdyZWd1bGFyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndjYnLFxuICAgIHNwZWFrZXI6ICdKdWRnZSBNb25yb2UnLFxuICAgIHJvbGU6ICdNYXN0ZXIgRGViYXRlcicsXG4gICAgdGV4dDogJ1x1MjAxQ1doaWxlIG9ubGluZSB0ZXh0Ym9va3Mgc2F2ZSBiYWNrcGFjayB3ZWlnaHQsIHNvbWUgZmFtaWxpZXMgbGFjayBXaS1GaSwgc28gc2Nob29scyBzaG91bGQgb2ZmZXIgcHJpbnQgY29waWVzIHRvby5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICd2YWxpZCcsXG4gICAgZXhwbGFuYXRpb246ICdTb3VuZCBhcmd1bWVudCEgSXQgd2VpZ2hzIHRyYWRlb2ZmcyBmYWlybHkgYW5kIHN1Z2dlc3RzIGEgYmFsYW5jZWQgc29sdXRpb24uJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ21hc3RlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Y3JyxcbiAgICBzcGVha2VyOiAnTGVvIFBhcmsnLFxuICAgIHJvbGU6ICdFY28gQ2x1YicsXG4gICAgdGV4dDogJ1x1MjAxQ0NvbXBvc3RpbmcgY2FmZXRlcmlhIHNjcmFwcyByZWR1Y2VkIG91ciBzY2hvb2xcdTIwMTlzIGxhbmRmaWxsIHRyYXNoIGJ5IDI1JSBsYXN0IHNlbWVzdGVyLlx1MjAxRCcsXG4gICAgdmVyZGljdDogJ3ZhbGlkJyxcbiAgICBleHBsYW5hdGlvbjogJ1NvdW5kIGFyZ3VtZW50ISBDb25jcmV0ZSBtZWFzdXJlZCByZXN1bHRzIHN1cHBvcnQgdGhlIGJlbmVmaXQgb2YgY29tcG9zdGluZy4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gU1RSQVdNQU4gPT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnc20xJyxcbiAgICBzcGVha2VyOiAnWmFuZSBIeXBlJyxcbiAgICByb2xlOiAnTmVvbiBJbmZsdWVuY2VyJyxcbiAgICB0ZXh0OiAnXHUyMDFDU2hlIHdhbnRzIG1vcmUgdmVnZ2llIG9wdGlvbnMgaW4gdGhlIGNhZmV0ZXJpYT8gV293LCBzbyBzaGUgYmFzaWNhbGx5IHdhbnRzIHRvIG91dGxhdyBwaXp6YSBmb3JldmVyIVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ3N0cmF3bWFuJyxcbiAgICBleHBsYW5hdGlvbjogJ1N0cmF3bWFuISBEaXN0b3J0aW5nIFx1MjAxQ21vcmUgdmVnZ2llIG9wdGlvbnNcdTIwMUQgaW50byBcdTIwMUNvdXRsYXdpbmcgcGl6emEgZm9yZXZlci5cdTIwMUQnLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnaW5mbHVlbmNlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NtMicsXG4gICAgc3BlYWtlcjogJ0tpcmEgR2xvdycsXG4gICAgcm9sZTogJ05lb24gSW5mbHVlbmNlcicsXG4gICAgdGV4dDogJ1x1MjAxQ1lvdSBzYWlkIHdlIHNob3VsZCBsaW1pdCBzY3JlZW4gdGltZSBiZWZvcmUgYmVkPyBTbyB5b3UgdGhpbmsgdGVjaG5vbG9neSBpcyBldmlsIGFuZCB3ZSBzaG91bGQgbGl2ZSBpbiBjYXZlcyFcdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdzdHJhd21hbicsXG4gICAgZXhwbGFuYXRpb246ICdTdHJhd21hbiEgRXhhZ2dlcmF0aW5nIGEgbW9kZXN0IGJlZHRpbWUgdGlwIGludG8gcmVqZWN0aW5nIGFsbCB0ZWNobm9sb2d5LicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdpbmZsdWVuY2VyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc20zJyxcbiAgICBzcGVha2VyOiAnQnJhZCBWYW5jZScsXG4gICAgcm9sZTogJ0RlYmF0ZSBIZWNrbGVyJyxcbiAgICB0ZXh0OiAnXHUyMDFDTXkgb3Bwb25lbnQgd2FudHMgdG8gZnVuZCB0aGUgYXJ0IHByb2dyYW0sIHdoaWNoIHByb3ZlcyBoZSBkb2Vzblx1MjAxOXQgY2FyZSBpZiBzdHVkZW50cyBmYWlsIG1hdGghXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnc3RyYXdtYW4nLFxuICAgIGV4cGxhbmF0aW9uOiAnU3RyYXdtYW4hIFR3aXN0aW5nIHN1cHBvcnQgZm9yIGFydCBpbnRvIGFuIGludmVudGVkIGhhdHJlZCBvZiBtYXRoLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdyZWd1bGFyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc200JyxcbiAgICBzcGVha2VyOiAnTGFkeSBFdmVseW4nLFxuICAgIHJvbGU6ICdNYXN0ZXIgRGViYXRlcicsXG4gICAgdGV4dDogJ1x1MjAxQ0J5IGFza2luZyBmb3IgbGVhc2ggcnVsZXMgaW4gdGhlIHBhcmssIHlvdVx1MjAxOXJlIGNsZWFybHkgY2xhaW1pbmcgZG9ncyBzaG91bGRuXHUyMDE5dCBiZSBhbGxvd2VkIG91dGRvb3JzIGF0IGFsbC5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdzdHJhd21hbicsXG4gICAgZXhwbGFuYXRpb246ICdTdHJhd21hbiEgUmVwbGFjaW5nIGEgcmVhc29uYWJsZSBsZWFzaCBydWxlIHdpdGggYW4gZXh0cmVtZSwgZGlzdG9ydGVkIGNsYWltLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdtYXN0ZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzbTUnLFxuICAgIHNwZWFrZXI6ICdUb2J5IFNwYXJrcycsXG4gICAgcm9sZTogJ1NrYXRlIEJsb2dnZXInLFxuICAgIHRleHQ6ICdcdTIwMUNDb2FjaCBzdWdnZXN0ZWQgYW4gZWFybGllciBjdXJmZXcgYmVmb3JlIGZpbmFsc1x1MjAxNGd1ZXNzIGhlIHdhbnRzIHVzIGxvY2tlZCBpbiBvdXIgcm9vbXMgd2l0aCB6ZXJvIGZ1biFcdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdzdHJhd21hbicsXG4gICAgZXhwbGFuYXRpb246ICdTdHJhd21hbiEgRXhhZ2dlcmF0aW5nIGEgZmluYWxzLXdlZWsgY3VyZmV3IGludG8gYmFubmluZyBhbGwgZnVuLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdyZWd1bGFyJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBBRCBIT01JTkVNID09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2FoMScsXG4gICAgc3BlYWtlcjogJ1JleCBGbGV4JyxcbiAgICByb2xlOiAnTmVvbiBJbmZsdWVuY2VyJyxcbiAgICB0ZXh0OiAnXHUyMDFDSWdub3JlIGhlciBidWRnZXQgcHJvcG9zYWxcdTIwMTRzaGUgc3RpbGwgdXNlcyBhIGZpdmUteWVhci1vbGQgcGhvbmUgYW5kIGhhcyB0ZXJyaWJsZSBmYXNoaW9uIHNlbnNlIVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2FkX2hvbWluZW0nLFxuICAgIGV4cGxhbmF0aW9uOiAnQWQgSG9taW5lbSEgQXR0YWNraW5nIGhlciBwaG9uZSBhbmQgc3R5bGUgaW5zdGVhZCBvZiBoZXIgYnVkZ2V0IG51bWJlcnMuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ2luZmx1ZW5jZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhaDInLFxuICAgIHNwZWFrZXI6ICdDaGxvZSBWZXgnLFxuICAgIHJvbGU6ICdDbHViIFJlZ3VsYXInLFxuICAgIHRleHQ6ICdcdTIwMUNXZSBjYW5cdTIwMTl0IHRydXN0IEpvcmRhblx1MjAxOXMgc2NpZW5jZSByZXBvcnQgb24gc29sYXIgcGFuZWxzIGJlY2F1c2UgaGVcdTIwMTlzIGFsd2F5cyBzdXBlciBhd2t3YXJkIGluIGhhbGx3YXkgY2hhdHMuXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnYWRfaG9taW5lbScsXG4gICAgZXhwbGFuYXRpb246ICdBZCBIb21pbmVtISBJbnN1bHRpbmcgSm9yZGFuXHUyMDE5cyBwZXJzb25hbGl0eSBpbnN0ZWFkIG9mIGNoZWNraW5nIGhpcyBzY2llbmNlIGRhdGEuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ3JlZ3VsYXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhaDMnLFxuICAgIHNwZWFrZXI6ICdCYXJvbiBRdWlwJyxcbiAgICByb2xlOiAnTWFzdGVyIERlYmF0ZXInLFxuICAgIHRleHQ6ICdcdTIwMUNXaHkgY29uc2lkZXIgeW91ciB0cmFmZmljIHBsYW4gd2hlbiB5b3UgZmFpbGVkIHlvdXIgdmVyeSBmaXJzdCBwYXJhbGxlbC1wYXJraW5nIHRlc3QgdGVuIHllYXJzIGFnbz9cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdhZF9ob21pbmVtJyxcbiAgICBleHBsYW5hdGlvbjogJ0FkIEhvbWluZW0hIERpZ2dpbmcgdXAgYSBwZXJzb25hbCBlbWJhcnJhc3NtZW50IGluc3RlYWQgb2YgZXZhbHVhdGluZyB0aGUgcGxhbi4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnbWFzdGVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWg0JyxcbiAgICBzcGVha2VyOiAnTWlsbyBTbmFyaycsXG4gICAgcm9sZTogJ1BvZGNhc3QgSG9zdCcsXG4gICAgdGV4dDogJ1x1MjAxQ09mIGNvdXJzZSBTYW1cdTIwMTlzIGVzc2F5IGFib3V0IGZhaXIgZ3JhZGluZyBpcyB3cm9uZ1x1MjAxNGhlXHUyMDE5cyBqdXN0IGEgYm9yaW5nIG5lcmQgd2hvIG5ldmVyIGdvZXMgdG8gcGFydGllcy5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdhZF9ob21pbmVtJyxcbiAgICBleHBsYW5hdGlvbjogJ0FkIEhvbWluZW0hIE5hbWUtY2FsbGluZyBTYW0gcmF0aGVyIHRoYW4gYWRkcmVzc2luZyBoaXMgZ3JhZGluZyBwb2ludHMuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ3JlZ3VsYXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhaDUnLFxuICAgIHNwZWFrZXI6ICdWaXZpIEZsYXNoJyxcbiAgICByb2xlOiAnTmVvbiBJbmZsdWVuY2VyJyxcbiAgICB0ZXh0OiAnXHUyMDFDRG9uXHUyMDE5dCBiZWxpZXZlIERyLiBMaW5cdTIwMTlzIG51dHJpdGlvbiBhZHZpY2VcdTIwMTRoYXZlIHlvdSBzZWVuIGhpcyBnb29meSBoYWlyY3V0PyBUb3RhbGx5IHVudHJ1c3R3b3J0aHkhXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnYWRfaG9taW5lbScsXG4gICAgZXhwbGFuYXRpb246ICdBZCBIb21pbmVtISBNb2NraW5nIERyLiBMaW5cdTIwMTlzIGhhaXJjdXQgaW5zdGVhZCBvZiBjcml0aXF1aW5nIHRoZSBhZHZpY2UuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ2luZmx1ZW5jZXInLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFNMSVBQRVJZIFNMT1BFID09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3NzMScsXG4gICAgc3BlYWtlcjogJ0dhYmUgUGFuaWMnLFxuICAgIHJvbGU6ICdIYWxsIE1vbml0b3InLFxuICAgIHRleHQ6ICdcdTIwMUNJZiB3ZSBsZXQgc3R1ZGVudHMgd2VhciBoYXRzIGluIGNsYXNzLCBzb29uIHRoZXlcdTIwMTlsbCBzdG9wIGRvaW5nIGhvbWV3b3JrLCBkcm9wIG91dCwgYW5kIHNvY2lldHkgd2lsbCBjb2xsYXBzZSFcdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdzbGlwcGVyeV9zbG9wZScsXG4gICAgZXhwbGFuYXRpb246ICdTbGlwcGVyeSBTbG9wZSEgSnVtcGluZyBmcm9tIHdlYXJpbmcgaGF0cyB0byB0aGUgdG90YWwgY29sbGFwc2Ugb2Ygc29jaWV0eS4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NzMicsXG4gICAgc3BlYWtlcjogJ05vcmEgRG9vbScsXG4gICAgcm9sZTogJ0hPQSBDcml0aWMnLFxuICAgIHRleHQ6ICdcdTIwMUNBbGxvdyBvbmUgZm9vZCB0cnVjayBvbiBGcmlkYXkgYW5kIGJ5IG5leHQgbW9udGggdGhlIHdob2xlIHBhcmsgd2lsbCB0dXJuIGludG8gYSBjaGFvdGljIGNhcm5pdmFsIVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ3NsaXBwZXJ5X3Nsb3BlJyxcbiAgICBleHBsYW5hdGlvbjogJ1NsaXBwZXJ5IFNsb3BlISBBc3N1bWluZyBvbmUgZm9vZCB0cnVjayBpbmV2aXRhYmx5IHNwaXJhbHMgaW50byB0b3RhbCBjaGFvcy4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NzMycsXG4gICAgc3BlYWtlcjogJ0xvcmQgUGVuZHVsdW0nLFxuICAgIHJvbGU6ICdNYXN0ZXIgRGViYXRlcicsXG4gICAgdGV4dDogJ1x1MjAxQ0V4dGVuZCB0aGUgbGlicmFyeSBsb2FuIHBlcmlvZCBieSB0d28gZGF5cyBhbmQgbm9ib2R5IHdpbGwgZXZlciByZXR1cm4gYSBib29rLCBiYW5rcnVwdGluZyBldmVyeSBsaWJyYXJ5IVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ3NsaXBwZXJ5X3Nsb3BlJyxcbiAgICBleHBsYW5hdGlvbjogJ1NsaXBwZXJ5IFNsb3BlISBDbGFpbWluZyBhIHRpbnkgcG9saWN5IHR3ZWFrIGd1YXJhbnRlZXMgYW4gZXh0cmVtZSBkaXNhc3Rlci4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnbWFzdGVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3M0JyxcbiAgICBzcGVha2VyOiAnRGVyZWsgRHJhbWEnLFxuICAgIHJvbGU6ICdDbHViIFJlZ3VsYXInLFxuICAgIHRleHQ6ICdcdTIwMUNJZiB5b3Ugc2tpcCBvbmUgcGlhbm8gcHJhY3RpY2UgdG9kYXksIHlvdVx1MjAxOWxsIHF1aXQgbXVzaWMgZm9yZXZlciBhbmQgcmVncmV0IGl0IGZvciB0aGUgcmVzdCBvZiB5b3VyIGxpZmUhXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnc2xpcHBlcnlfc2xvcGUnLFxuICAgIGV4cGxhbmF0aW9uOiAnU2xpcHBlcnkgU2xvcGUhIFRyZWF0aW5nIG9uZSBtaXNzZWQgcHJhY3RpY2UgYXMgYW4gdW5zdG9wcGFibGUgY2hhaW4gb2YgZG9vbS4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NzNScsXG4gICAgc3BlYWtlcjogJ1BpeGllIFRyZW5kJyxcbiAgICByb2xlOiAnTmVvbiBJbmZsdWVuY2VyJyxcbiAgICB0ZXh0OiAnXHUyMDFDSWYgdGhleSBhZGQgb25lIHBvcCBxdWl6IHRoaXMgd2VlaywgcHJldHR5IHNvb24gd2VcdTIwMTlsbCBoYXZlIDI0LWhvdXIgZXhhbXMgYW5kIHplcm8gc2xlZXAgZm9yZXZlciFcdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdzbGlwcGVyeV9zbG9wZScsXG4gICAgZXhwbGFuYXRpb246ICdTbGlwcGVyeSBTbG9wZSEgRXNjYWxhdGluZyBhIHNpbmdsZSBxdWl6IGludG8gYW4gYWJzdXJkIG5vbnN0b3AgbmlnaHRtYXJlLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdpbmZsdWVuY2VyJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBCQU5EV0FHT04gPT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnYncxJyxcbiAgICBzcGVha2VyOiAnSmF4eCBWaXJhbCcsXG4gICAgcm9sZTogJ05lb24gSW5mbHVlbmNlcicsXG4gICAgdGV4dDogJ1x1MjAxQ0ZpdmUgbWlsbGlvbiBmb2xsb3dlcnMgZHJpbmsgTmVvbkZpenogYmVmb3JlIHRlc3RzLCBzbyBpdCBvYnZpb3VzbHkgbWFrZXMgeW91IHdheSBzbWFydGVyIVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2JhbmR3YWdvbicsXG4gICAgZXhwbGFuYXRpb246ICdCYW5kd2Fnb24hIFBvcHVsYXJpdHkgd2l0aCBtaWxsaW9ucyBvZiBmYW5zIGRvZXNuXHUyMDE5dCBwcm92ZSBhIGRyaW5rIGJvb3N0cyBzbWFydHMuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ2luZmx1ZW5jZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdidzInLFxuICAgIHNwZWFrZXI6ICdTa3llIENsb3V0JyxcbiAgICByb2xlOiAnTmVvbiBJbmZsdWVuY2VyJyxcbiAgICB0ZXh0OiAnXHUyMDFDRXZlcnlvbmUgb24gbXkgZmVlZCBzd2l0Y2hlZCB0byBzcXVhcmUgc25lYWtlcnNcdTIwMTR5b3VcdTIwMTlkIGJlIGNyYXp5IG5vdCB0byBidXkgdGhlbSB0b28hXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnYmFuZHdhZ29uJyxcbiAgICBleHBsYW5hdGlvbjogJ0JhbmR3YWdvbiEgUHJlc3N1cmluZyB5b3Ugc29sZWx5IGJlY2F1c2UgXHUyMDFDZXZlcnlvbmVcdTIwMUQgaXMgZm9sbG93aW5nIHRoZSB0cmVuZC4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnaW5mbHVlbmNlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2J3MycsXG4gICAgc3BlYWtlcjogJ1JpY28gV2F2ZScsXG4gICAgcm9sZTogJ1RyZW5kIENoYXNlcicsXG4gICAgdGV4dDogJ1x1MjAxQ1RoaXMgaG9ycm9yIG1vdmllIHRvcHBlZCB0aGUgYm94IG9mZmljZSBhbGwgbW9udGgsIHNvIGl0IG11c3QgYmUgdGhlIG1vc3Qgd2VsbC13cml0dGVuIGZpbG0gb2YgdGhlIGRlY2FkZS5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdiYW5kd2Fnb24nLFxuICAgIGV4cGxhbmF0aW9uOiAnQmFuZHdhZ29uISBIaWdoIHRpY2tldCBzYWxlcyBzaG93IHBvcHVsYXJpdHksIG5vdCBuZWNlc3NhcmlseSB0aGUgYmVzdCB3cml0aW5nLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdyZWd1bGFyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnc0JyxcbiAgICBzcGVha2VyOiAnRHVjaGVzcyBBdXJhJyxcbiAgICByb2xlOiAnTWFzdGVyIERlYmF0ZXInLFxuICAgIHRleHQ6ICdcdTIwMUNOZWFybHkgZXZlcnkgZ3Vlc3QgYXQgdGhlIGdhbGEgYWdyZWVzIHRoaXMgcnVtb3IgaXMgdHJ1ZSwgd2hpY2ggbWFrZXMgY2hlY2tpbmcgdGhlIGZhY3RzIHVubmVjZXNzYXJ5Llx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2JhbmR3YWdvbicsXG4gICAgZXhwbGFuYXRpb246ICdCYW5kd2Fnb24hIEEgY3Jvd2QgYWdyZWVpbmcgb24gYSBydW1vciBkb2Vzblx1MjAxOXQgbWFrZSBpdCBmYWN0dWFsbHkgdHJ1ZS4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnbWFzdGVyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnc1JyxcbiAgICBzcGVha2VyOiAnQnJlZSBQb3AnLFxuICAgIHJvbGU6ICdOZW9uIEluZmx1ZW5jZXInLFxuICAgIHRleHQ6ICdcdTIwMUNFaWdodCBvdXQgb2YgdGVuIHRlZW5zIGluIG15IHBvbGwgbG92ZSBtaWRuaWdodCBob21ld29yayBzZXNzaW9uc1x1MjAxNGNsZWFybHkgdGhhdFx1MjAxOXMgdGhlIGhlYWx0aGllc3Qgc2NoZWR1bGUhXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnYmFuZHdhZ29uJyxcbiAgICBleHBsYW5hdGlvbjogJ0JhbmR3YWdvbiEgVHJlYXRpbmcgYSBwb3B1bGFyIHByZWZlcmVuY2UgYXMgcHJvb2YgdGhhdCBzb21ldGhpbmcgaXMgaGVhbHRoeS4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnaW5mbHVlbmNlcicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gRkFMU0UgRElMRU1NQSA9PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdmZDEnLFxuICAgIHNwZWFrZXI6ICdWaWN0b3IgQmluYXJ5JyxcbiAgICByb2xlOiAnQ2x1YiBSZWd1bGFyJyxcbiAgICB0ZXh0OiAnXHUyMDFDRWl0aGVyIHdlIGJ1aWxkIGEgZ2lhbnQgbmV3IHN0YWRpdW0gcmlnaHQgbm93IG9yIHdlIGFkbWl0IHdlIGhhdGUgc2Nob29sIHNwaXJpdCBjb21wbGV0ZWx5IVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2ZhbHNlX2RpbGVtbWEnLFxuICAgIGV4cGxhbmF0aW9uOiAnRmFsc2UgRGlsZW1tYSEgSWdub3JlcyBtYW55IG90aGVyIHdheXMgdG8gc2hvdyBzY2hvb2wgc3Bpcml0IHdpdGhvdXQgYSBnaWFudCBzdGFkaXVtLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdyZWd1bGFyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZmQyJyxcbiAgICBzcGVha2VyOiAnTm92YSBCbGl0eicsXG4gICAgcm9sZTogJ05lb24gSW5mbHVlbmNlcicsXG4gICAgdGV4dDogJ1x1MjAxQ1lvdVx1MjAxOXJlIGVpdGhlciBidXlpbmcgbXkgJDIwMCBQcm8gSG9vZGllIHRvZGF5IG9yIHlvdVx1MjAxOXJlIGNob29zaW5nIHRvIGxvb2sgdG90YWxseSB1bmNvb2wgYWxsIHllYXIhXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnZmFsc2VfZGlsZW1tYScsXG4gICAgZXhwbGFuYXRpb246ICdGYWxzZSBEaWxlbW1hISBGb3JjZXMgdHdvIGV4dHJlbWVzIHdoaWxlIGlnbm9yaW5nIGFmZm9yZGFibGUsIHN0eWxpc2ggb3B0aW9ucy4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAnaW5mbHVlbmNlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZkMycsXG4gICAgc3BlYWtlcjogJ0RlYW4gQ3Jvc3MnLFxuICAgIHJvbGU6ICdNYXN0ZXIgRGViYXRlcicsXG4gICAgdGV4dDogJ1x1MjAxQ1dlIG11c3QgZWl0aGVyIGJhbiBzbWFydHBob25lcyBmcm9tIGNhbXB1cyBlbnRpcmVseSBvciBhY2NlcHQgdGhhdCBubyBzdHVkZW50IHdpbGwgZXZlciBmb2N1cyBhZ2Fpbi5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdmYWxzZV9kaWxlbW1hJyxcbiAgICBleHBsYW5hdGlvbjogJ0ZhbHNlIERpbGVtbWEhIFNraXBzIG1pZGRsZS1ncm91bmQgc29sdXRpb25zIGxpa2UgY2xhc3Nyb29tIHBob25lIGNhZGRpZXMuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ21hc3RlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZkNCcsXG4gICAgc3BlYWtlcjogJ1Rlc3NhIFN0YXJrJyxcbiAgICByb2xlOiAnRGViYXRlIFJpdmFsJyxcbiAgICB0ZXh0OiAnXHUyMDFDRWl0aGVyIHlvdSBqb2luIHRoZSBjaGVzcyBjbHViIHdpdGggbWUgdGhpcyBzZW1lc3RlciBvciB3ZSBhcmVuXHUyMDE5dCByZWFsbHkgZnJpZW5kcyBhbnltb3JlLlx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2ZhbHNlX2RpbGVtbWEnLFxuICAgIGV4cGxhbmF0aW9uOiAnRmFsc2UgRGlsZW1tYSEgUHJlc2VudHMgb25seSB0d28gZXh0cmVtZSBjaG9pY2VzIHdoZW4gZnJpZW5kcyBjYW4gaGF2ZSBkaWZmZXJlbnQgaG9iYmllcy4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZkNScsXG4gICAgc3BlYWtlcjogJ0NvYWNoIEdyaXQnLFxuICAgIHJvbGU6ICdHeW0gUmVndWxhcicsXG4gICAgdGV4dDogJ1x1MjAxQ0VpdGhlciB5b3Ugd2FrZSB1cCBhdCA0IEFNIHRvIHRyYWluIGV2ZXJ5IHNpbmdsZSBkYXkgb3IgeW91IGhhdmUgemVybyBkZWRpY2F0aW9uIHRvIHdpbm5pbmcuXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnZmFsc2VfZGlsZW1tYScsXG4gICAgZXhwbGFuYXRpb246ICdGYWxzZSBEaWxlbW1hISBEZWRpY2F0ZWQgYXRobGV0ZXMgY2FuIHRyYWluIGhhcmQgYXQgb3RoZXIgcmVhc29uYWJsZSBob3Vycy4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gQ0lSQ1VMQVIgUkVBU09OSU5HID09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2NyMScsXG4gICAgc3BlYWtlcjogJ0RhbnRlIExvb3AnLFxuICAgIHJvbGU6ICdBZCBDb3B5d3JpdGVyJyxcbiAgICB0ZXh0OiAnXHUyMDFDVHVyYm9HbG93IHRvb3RocGFzdGUgaXMgdGhlIG1vc3QgZWZmZWN0aXZlIGJyYW5kIGJlY2F1c2Ugbm8gb3RoZXIgdG9vdGhwYXN0ZSB3b3JrcyBhcyBlZmZlY3RpdmVseSBhcyBUdXJib0dsb3cuXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnY2lyY3VsYXJfcmVhc29uaW5nJyxcbiAgICBleHBsYW5hdGlvbjogJ0NpcmN1bGFyIFJlYXNvbmluZyEgSXQganVzdCByZXBlYXRzIHRoZSBjbGFpbSBpbiBkaWZmZXJlbnQgd29yZHMgd2l0aCB6ZXJvIGV2aWRlbmNlLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdyZWd1bGFyJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY3IyJyxcbiAgICBzcGVha2VyOiAnU2llbm5hIFNwaW4nLFxuICAgIHJvbGU6ICdOZW9uIEluZmx1ZW5jZXInLFxuICAgIHRleHQ6ICdcdTIwMUNZb3UgY2FuIHRvdGFsbHkgdHJ1c3QgbXkgcHJvZHVjdCByZXZpZXdzIGJlY2F1c2UgSVx1MjAxOW0gdGhlIG1vc3QgdHJ1c3R3b3J0aHkgcmV2aWV3ZXIgb24gdGhlIGludGVybmV0IVx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2NpcmN1bGFyX3JlYXNvbmluZycsXG4gICAgZXhwbGFuYXRpb246ICdDaXJjdWxhciBSZWFzb25pbmchIFVzaW5nIFx1MjAxQ0lcdTIwMTltIHRydXN0d29ydGh5XHUyMDFEIGFzIHByb29mIHRoYXQgeW91IHNob3VsZCB0cnVzdCBoZXIuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ2luZmx1ZW5jZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjcjMnLFxuICAgIHNwZWFrZXI6ICdBcmNoaXZpc3QgTHV4JyxcbiAgICByb2xlOiAnTWFzdGVyIERlYmF0ZXInLFxuICAgIHRleHQ6ICdcdTIwMUNUaGlzIGNsdWIgcnVsZSBpcyBjb21wbGV0ZWx5IGZhaXIgYmVjYXVzZSBldmVyeSBydWxlIHdyaXR0ZW4gaW4gb3VyIGhhbmRib29rIGlzIGd1YXJhbnRlZWQgdG8gYmUgZmFpci5cdTIwMUQnLFxuICAgIHZlcmRpY3Q6ICdjaXJjdWxhcl9yZWFzb25pbmcnLFxuICAgIGV4cGxhbmF0aW9uOiAnQ2lyY3VsYXIgUmVhc29uaW5nISBBc3N1bWVzIHRoZSBoYW5kYm9vayBpcyBmYWlyIHRvIHByb3ZlIGl0cyBvd24gcnVsZSBpcyBmYWlyLicsXG4gICAgcHJlZmVycmVkQ3VzdG9tZXI6ICdtYXN0ZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjcjQnLFxuICAgIHNwZWFrZXI6ICdPd2VuIEVjaG8nLFxuICAgIHJvbGU6ICdNb3ZpZSBGYW4nLFxuICAgIHRleHQ6ICdcdTIwMUNTcGFjZSBMYXNlciA0IGlzIGEgbWFzdGVycGllY2UgYmVjYXVzZSBvbmx5IGEgdHJ1ZSBtYXN0ZXJwaWVjZSBjb3VsZCBiZSBhcyBtYXN0ZXJmdWxseSBtYWRlIGFzIFNwYWNlIExhc2VyIDQuXHUyMDFEJyxcbiAgICB2ZXJkaWN0OiAnY2lyY3VsYXJfcmVhc29uaW5nJyxcbiAgICBleHBsYW5hdGlvbjogJ0NpcmN1bGFyIFJlYXNvbmluZyEgTG9vcHMgYmFjayB0byBpdHMgb3duIGNvbmNsdXNpb24gd2l0aG91dCBjaXRpbmcgYW55IHJlYXNvbnMuJyxcbiAgICBwcmVmZXJyZWRDdXN0b21lcjogJ3JlZ3VsYXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjcjUnLFxuICAgIHNwZWFrZXI6ICdNaW5hIEN5Y2xlJyxcbiAgICByb2xlOiAnQ2x1YiBSZWd1bGFyJyxcbiAgICB0ZXh0OiAnXHUyMDFDQWxnZWJyYSBpcyB0aGUgaGFyZGVzdCBzdWJqZWN0IHNpbmNlIGl0XHUyMDE5cyBtb3JlIGRpZmZpY3VsdCB0aGFuIGV2ZXJ5IG90aGVyIHN1YmplY3QgeW91IGNhbiB0YWtlLlx1MjAxRCcsXG4gICAgdmVyZGljdDogJ2NpcmN1bGFyX3JlYXNvbmluZycsXG4gICAgZXhwbGFuYXRpb246ICdDaXJjdWxhciBSZWFzb25pbmchIFNheWluZyBcdTIwMUNoYXJkZXN0XHUyMDFEIG1lYW5zIFx1MjAxQ21vcmUgZGlmZmljdWx0XHUyMDFEIGRvZXNuXHUyMDE5dCBleHBsYWluIHdoeS4nLFxuICAgIHByZWZlcnJlZEN1c3RvbWVyOiAncmVndWxhcicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IEZhbGxhY3lEZWZpbml0aW9uLCBGYWxsYWN5SWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBGQUxMQUNJRVM6IEZhbGxhY3lEZWZpbml0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ3N0cmF3bWFuJyxcbiAgICBuYW1lOiAnU3RyYXdtYW4nLFxuICAgIHNob3J0TmFtZTogJ1N0cmF3bWFuJyxcbiAgICBrZXlIaW50OiAnMScsXG4gICAgY29sb3I6ICcjZmY5ZjQzJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDI1NSwgMTU5LCA2NywgMC4xNiknLFxuICAgIHRhZ2xpbmU6ICdUd2lzdHMgJiBleGFnZ2VyYXRlcyB0aGUgY2xhaW0nLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnTWlzcmVwcmVzZW50aW5nIG9yIGV4YWdnZXJhdGluZyBzb21lb25lXHUyMDE5cyBhY3R1YWwgYXJndW1lbnQgdG8gbWFrZSBpdCBlYXNpZXIgdG8gYXR0YWNrLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdcdTIwMUNZb3Ugd2FudCBzaG9ydGVyIGhvbWV3b3JrPyBTbyB5b3UgdGhpbmsga2lkcyBzaG91bGQgbmV2ZXIgbGVhcm4gYW55dGhpbmchXHUyMDFEJyxcbiAgICBpY29uU3ZnOiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PGNpcmNsZSBjeD1cIjEyXCIgY3k9XCI2XCIgcj1cIjNcIi8+PHBhdGggZD1cIk01IDEyaDE0XCIvPjxwYXRoIGQ9XCJNMTIgOXYxMVwiLz48cGF0aCBkPVwiTTggMjBsNC00IDQgNFwiLz48cGF0aCBkPVwiTTkgNWwtMi0ybTggMmwyLTJcIi8+PC9zdmc+YCxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWRfaG9taW5lbScsXG4gICAgbmFtZTogJ0FkIEhvbWluZW0nLFxuICAgIHNob3J0TmFtZTogJ0FkIEhvbWluZW0nLFxuICAgIGtleUhpbnQ6ICcyJyxcbiAgICBjb2xvcjogJyNmZjRkOGQnLFxuICAgIGJnVGludDogJ3JnYmEoMjU1LCA3NywgMTQxLCAwLjE2KScsXG4gICAgdGFnbGluZTogJ0F0dGFja3MgdGhlIHBlcnNvbiwgbm90IHRoZSBpZGVhJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Rpc21pc3NpbmcgYW4gYXJndW1lbnQgYnkgaW5zdWx0aW5nIG9yIGF0dGFja2luZyB0aGUgc3BlYWtlclx1MjAxOXMgY2hhcmFjdGVyLCBsb29rcywgb3IgdHJhaXRzLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdcdTIwMUNEb25cdTIwMTl0IGxpc3RlbiB0byBoaXMgcmVjeWNsaW5nIHBsYW5cdTIwMTRoZSB3ZWFycyBtaXNtYXRjaGVkIHNvY2tzIVx1MjAxRCcsXG4gICAgaWNvblN2ZzogYDxzdmcgdmlld0JveD1cIjAgMCAyNCAyNFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiPjxjaXJjbGUgY3g9XCIxMlwiIGN5PVwiOFwiIHI9XCI0XCIvPjxwYXRoIGQ9XCJNNSAyMGE3IDcgMCAwIDEgMTQgMFwiLz48cGF0aCBkPVwiTTE4IDRsMyAzbTAtM2wtMyAzXCIvPjwvc3ZnPmAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NsaXBwZXJ5X3Nsb3BlJyxcbiAgICBuYW1lOiAnU2xpcHBlcnkgU2xvcGUnLFxuICAgIHNob3J0TmFtZTogJ1NsaXBwZXJ5IFNsb3BlJyxcbiAgICBrZXlIaW50OiAnMycsXG4gICAgY29sb3I6ICcjYTg1NWY3JyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDE2OCwgODUsIDI0NywgMC4xNiknLFxuICAgIHRhZ2xpbmU6ICdTbWFsbCBzdGVwIFx1MjE5MiB0b3RhbCBkaXNhc3RlcicsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdDbGFpbWluZyBvbmUgbWlub3IgYWN0aW9uIHdpbGwgaW5ldml0YWJseSB0cmlnZ2VyIGEgd2lsZCBjaGFpbiByZWFjdGlvbiBvZiBleHRyZW1lIGRpc2FzdGVycy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnXHUyMDFDSWYgd2UgbGV0IHN0dWRlbnRzIGNoZXcgZ3VtLCBuZXh0IHRoZXlcdTIwMTlsbCBpZ25vcmUgYWxsIHJ1bGVzIGFuZCB0aGUgc2Nob29sIHdpbGwgY29sbGFwc2UhXHUyMDFEJyxcbiAgICBpY29uU3ZnOiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PHBhdGggZD1cIk0zIDVsMTggMTRcIi8+PGNpcmNsZSBjeD1cIjdcIiBjeT1cIjVcIiByPVwiMlwiLz48cGF0aCBkPVwiTTE0IDE5aDd2LTVcIi8+PC9zdmc+YCxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFuZHdhZ29uJyxcbiAgICBuYW1lOiAnQmFuZHdhZ29uJyxcbiAgICBzaG9ydE5hbWU6ICdCYW5kd2Fnb24nLFxuICAgIGtleUhpbnQ6ICc0JyxcbiAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgIGJnVGludDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjE2KScsXG4gICAgdGFnbGluZTogJ1x1MjAxQ0V2ZXJ5b25lXHUyMDE5cyBkb2luZyBpdCFcdTIwMUQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQXJndWluZyB0aGF0IGFuIGlkZWEgbXVzdCBiZSB0cnVlLCByaWdodCwgb3IgYmVzdCBzaW1wbHkgYmVjYXVzZSBpdCBpcyBwb3B1bGFyLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdcdTIwMUNUd28gbWlsbGlvbiBwZW9wbGUgYm91Z2h0IHRoaXMgZW5lcmd5IG1pc3QsIHNvIGl0IG9idmlvdXNseSBib29zdHMgeW91ciBJUSFcdTIwMUQnLFxuICAgIGljb25Tdmc6IGA8c3ZnIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIj48Y2lyY2xlIGN4PVwiOVwiIGN5PVwiOFwiIHI9XCIyLjVcIi8+PGNpcmNsZSBjeD1cIjE2XCIgY3k9XCI5XCIgcj1cIjJcIi8+PHBhdGggZD1cIk00IDE4YTUgNSAwIDAgMSAxMCAwXCIvPjxwYXRoIGQ9XCJNMTQgMThhNCA0IDAgMCAxIDYgMFwiLz48cGF0aCBkPVwiTTE3IDRsMyAxLTEgM1wiLz48L3N2Zz5gLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmYWxzZV9kaWxlbW1hJyxcbiAgICBuYW1lOiAnRmFsc2UgRGlsZW1tYScsXG4gICAgc2hvcnROYW1lOiAnRmFsc2UgRGlsZW1tYScsXG4gICAga2V5SGludDogJzUnLFxuICAgIGNvbG9yOiAnI2ZhY2MxNScsXG4gICAgYmdUaW50OiAncmdiYSgyNTAsIDIwNCwgMjEsIDAuMTYpJyxcbiAgICB0YWdsaW5lOiAnT25seSB0d28gZXh0cmVtZSBjaG9pY2VzJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1ByZXNlbnRpbmcgb25seSB0d28gZXh0cmVtZSBvcHRpb25zIGFzIGlmIG5vIG1pZGRsZSBncm91bmQgb3Igb3RoZXIgY2hvaWNlcyBleGlzdC4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnXHUyMDFDRWl0aGVyIHdlIGJhbiB2aWRlbyBnYW1lcyBmb3JldmVyIG9yIHRlZW5hZ2VycyB3aWxsIGZvcmdldCBob3cgdG8gcmVhZCFcdTIwMUQnLFxuICAgIGljb25Tdmc6IGA8c3ZnIHZpZXdCb3g9XCIwIDAgMjQgMjRcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cImN1cnJlbnRDb2xvclwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgc3Ryb2tlLWxpbmVqb2luPVwicm91bmRcIj48cGF0aCBkPVwiTTEyIDIwdi03XCIvPjxwYXRoIGQ9XCJNMTIgMTNMNSA2XCIvPjxwYXRoIGQ9XCJNMTIgMTNsNy03XCIvPjxwYXRoIGQ9XCJNNSAxMFY2aDRcIi8+PHBhdGggZD1cIk0xOSAxMFY2aC00XCIvPjwvc3ZnPmAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NpcmN1bGFyX3JlYXNvbmluZycsXG4gICAgbmFtZTogJ0NpcmN1bGFyIFJlYXNvbmluZycsXG4gICAgc2hvcnROYW1lOiAnQ2lyY3VsYXInLFxuICAgIGtleUhpbnQ6ICc2JyxcbiAgICBjb2xvcjogJyMyZGQ0YmYnLFxuICAgIGJnVGludDogJ3JnYmEoNDUsIDIxMiwgMTkxLCAwLjE2KScsXG4gICAgdGFnbGluZTogJ1Byb3ZlcyBhIGNsYWltIHdpdGggaXRzZWxmJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1VzaW5nIHRoZSBjb25jbHVzaW9uIGl0c2VsZiBhcyBpdHMgb3duIHByb29mIGluc3RlYWQgb2Ygb2ZmZXJpbmcgcmVhbCBldmlkZW5jZS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnXHUyMDFDVGhpcyBzbW9vdGhpZSBpcyB0aGUgaGVhbHRoaWVzdCBkcmluayBiZWNhdXNlIG5vIG90aGVyIGRyaW5rIGlzIGFzIGhlYWx0aHkgYXMgaXQgaXMuXHUyMDFEJyxcbiAgICBpY29uU3ZnOiBgPHN2ZyB2aWV3Qm94PVwiMCAwIDI0IDI0XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJjdXJyZW50Q29sb3JcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1saW5lam9pbj1cInJvdW5kXCI+PHBhdGggZD1cIk0yMSAxMmE5IDkgMCAxIDEtMy4yLTYuOVwiLz48cGF0aCBkPVwiTTIxIDN2NmgtNlwiLz48L3N2Zz5gLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEZBTExBQ1lfTUFQOiBSZWNvcmQ8RmFsbGFjeUlkLCBGYWxsYWN5RGVmaW5pdGlvbj4gPSBGQUxMQUNJRVMucmVkdWNlKFxuICAoYWNjLCBmKSA9PiB7XG4gICAgYWNjW2YuaWRdID0gZjtcbiAgICByZXR1cm4gYWNjO1xuICB9LFxuICB7fSBhcyBSZWNvcmQ8RmFsbGFjeUlkLCBGYWxsYWN5RGVmaW5pdGlvbj4sXG4pO1xuXG5leHBvcnQgY29uc3QgVkVSRElDVF9MQUJFTFM6IFJlY29yZDwndmFsaWQnIHwgRmFsbGFjeUlkLCBzdHJpbmc+ID0ge1xuICB2YWxpZDogJ1NPVU5EIEFSR1VNRU5UJyxcbiAgc3RyYXdtYW46ICdTVFJBV01BTicsXG4gIGFkX2hvbWluZW06ICdBRCBIT01JTkVNJyxcbiAgc2xpcHBlcnlfc2xvcGU6ICdTTElQUEVSWSBTTE9QRScsXG4gIGJhbmR3YWdvbjogJ0JBTkRXQUdPTicsXG4gIGZhbHNlX2RpbGVtbWE6ICdGQUxTRSBESUxFTU1BJyxcbiAgY2lyY3VsYXJfcmVhc29uaW5nOiAnQ0lSQ1VMQVIgUkVBU09OSU5HJyxcbn07XG4iLCAiaW1wb3J0IHsgRkFMTEFDSUVTLCBGQUxMQUNZX01BUCwgVkVSRElDVF9MQUJFTFMgfSBmcm9tICcuLi9kYXRhL2ZhbGxhY2llcyc7XG5pbXBvcnQge1xuICBBY3RpdmVDdXN0b21lckRhdGEsXG4gIEV4cG9zZWRHYW1lU3RhdGUsXG4gIEp1ZGdtZW50UmVzdWx0LFxuICBTaGlmdFN0YXRzLFxuICBWZXJkaWN0SWQsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IExvdW5nZVNjZW5lLCBnYW1lRXZlbnRzIH0gZnJvbSAnLi4vc2NlbmVzL0xvdW5nZVNjZW5lJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBMb3VuZ2VTY2VuZTtcbiAgcHJpdmF0ZSBzb3VuZEN0cmw6IFNvdW5kQ29udHJvbGxlcjtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUhpZ2hTY29yZTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRMYXllcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0cmVha1BpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdhdmVWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0cmlrZXNCb3g6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGd1aWRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRpY2tldENhcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGN1c3RvbWVyQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNwZWFrZXJOYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdW90ZVRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVyZ2VuY3lGaWxsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrVG9hc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YW1wR3JpZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYWRtaXRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ3VpZGVNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3VpZGVDbG9zZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZ3VpZGVMaXN0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29TY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29CZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb0FjY3VyYWN5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1N0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29Tb3J0ZWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvTWFzdGVyczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29OZXdSZWNvcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBsYXlBZ2FpbkJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBndWlkZU9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc1RvdWNoRGV2aWNlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IExvdW5nZVNjZW5lLCBzb3VuZEN0cmw6IFNvdW5kQ29udHJvbGxlcikge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLnNvdW5kQ3RybCA9IHNvdW5kQ3RybDtcbiAgICB0aGlzLmlzVG91Y2hEZXZpY2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpPy5tYXRjaGVzID8/IGZhbHNlO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLnN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGl0bGVIaWdoU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGlnaC1zY29yZScpITtcblxuICAgIHRoaXMuaHVkTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxheWVyJykhO1xuICAgIHRoaXMuc2NvcmVWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuc3RyZWFrUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICAgIHRoaXMud2F2ZVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2F2ZScpITtcbiAgICB0aGlzLnN0cmlrZXNCb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmlrZXMnKSE7XG4gICAgdGhpcy5ndWlkZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMudGlja2V0Q2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aWNrZXQtY2FyZCcpITtcbiAgICB0aGlzLmN1c3RvbWVyQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3VzdG9tZXItYmFkZ2UnKSE7XG4gICAgdGhpcy5zcGVha2VyTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcGVha2VyLW5hbWUnKSE7XG4gICAgdGhpcy5xdW90ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVvdGUtdGV4dCcpITtcbiAgICB0aGlzLnVyZ2VuY3lGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VyZ2VuY3ktZmlsbCcpITtcblxuICAgIHRoaXMuZmVlZGJhY2tUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10b2FzdCcpITtcbiAgICB0aGlzLnN0YW1wR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFtcC1ncmlkJykhO1xuICAgIHRoaXMuYWRtaXRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFkbWl0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmd1aWRlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3VpZGUtbW9kYWwnKSE7XG4gICAgdGhpcy5ndWlkZUNsb3NlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZ3VpZGVMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWxpc3QnKSE7XG5cbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhO1xuICAgIHRoaXMuZ29TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpITtcbiAgICB0aGlzLmdvQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1iZXN0JykhO1xuICAgIHRoaXMuZ29BY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1hY2N1cmFjeScpITtcbiAgICB0aGlzLmdvU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXN0cmVhaycpITtcbiAgICB0aGlzLmdvU29ydGVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNvcnRlZCcpITtcbiAgICB0aGlzLmdvTWFzdGVycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1tYXN0ZXJzJykhO1xuICAgIHRoaXMuZ29OZXdSZWNvcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tbmV3LXJlY29yZCcpITtcbiAgICB0aGlzLnBsYXlBZ2FpbkJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5idWlsZFN0YW1wQnV0dG9ucygpO1xuICAgIHRoaXMuYnVpbGRHdWlkZUxpc3QoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YW1wQnV0dG9ucygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YW1wR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGYgb2YgRkFMTEFDSUVTKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3N0YW1wLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC52ZXJkaWN0ID0gZi5pZDtcbiAgICAgIGJ0bi5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1zdGFtcC1jb2xvcicsIGYuY29sb3IpO1xuICAgICAgYnRuLnN0eWxlLnNldFByb3BlcnR5KCctLXN0YW1wLXRpbnQnLCBmLmJnVGludCk7XG4gICAgICBidG4udGl0bGUgPSBgJHtmLm5hbWV9OiAke2YudGFnbGluZX1gO1xuXG4gICAgICBjb25zdCBrZXlCYWRnZSA9IHRoaXMuaXNUb3VjaERldmljZVxuICAgICAgICA/ICcnXG4gICAgICAgIDogYDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj4ke2Yua2V5SGludH08L3NwYW4+YDtcblxuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1pY29uXCI+JHtmLmljb25Tdmd9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInN0YW1wLXRleHRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YW1wLWhlYWRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhbXAtbmFtZVwiPiR7Zi5zaG9ydE5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgJHtrZXlCYWRnZX1cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1zdWJcIj4ke2YudGFnbGluZX08L3NwYW4+XG4gICAgICAgIDwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVZlcmRpY3RDbGljayhmLmlkKSk7XG4gICAgICB0aGlzLnN0YW1wR3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIGNvbnN0IGFkbWl0SGludCA9IHRoaXMuaXNUb3VjaERldmljZSA/ICcnIDogJzxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj5TUEFDRTwvc3Bhbj4nO1xuICAgIHRoaXMuYWRtaXRCdG4uaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gY2xhc3M9XCJhZG1pdC1jaGVja1wiPlx1MjcxMzwvc3Bhbj5cbiAgICAgIDxzcGFuIGNsYXNzPVwiYWRtaXQtbGFiZWxcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJhZG1pdC1oZWFkXCI+PHNwYW4+QURNSVQ8L3NwYW4+JHthZG1pdEhpbnR9PC9zcGFuPlxuICAgICAgICA8c21hbGw+U291bmQgTG9naWM8L3NtYWxsPlxuICAgICAgPC9zcGFuPlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkR3VpZGVMaXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZiBvZiBGQUxMQUNJRVMpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2d1aWRlLWl0ZW0nO1xuICAgICAgaXRlbS5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1zdGFtcC1jb2xvcicsIGYuY29sb3IpO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1pdGVtLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImd1aWRlLWljb25cIj4ke2YuaWNvblN2Z308L3NwYW4+XG4gICAgICAgICAgPHN0cm9uZz4ke2YubmFtZX08L3N0cm9uZz5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImd1aWRlLWtleVwiPktleSAke2Yua2V5SGludH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cImd1aWRlLWRlZlwiPiR7Zi5kZWZpbml0aW9ufTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJndWlkZS1leFwiPiR7Zi5leGFtcGxlfTwvcD5cbiAgICAgIGA7XG4gICAgICB0aGlzLmd1aWRlTGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gRW5hYmxlIFN0YXJ0IENUQSBvbmx5IGFmdGVyIHNjZW5lIHJlYWR5XG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucGxheUFnYWluQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE5ld1NoaWZ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFkbWl0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVWZXJkaWN0Q2xpY2soJ3ZhbGlkJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmd1aWRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnRvZ2dsZUd1aWRlKCF0aGlzLmd1aWRlT3Blbik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmd1aWRlQ2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudG9nZ2xlR3VpZGUoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZEN0cmwudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0czogMS02IGZvciBmYWxsYWNpZXMsIFNwYWNlL0VudGVyIGZvciBBZG1pdCwgRy8/IGZvciBHdWlkZSwgTSBmb3IgTXV0ZVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgICAgY29uc3Qga2V5ID0gZS5rZXk7XG4gICAgICBjb25zdCBzdGF0ZSA9IHRoaXMuc2NlbmUuZ2V0RXhwb3NlZFN0YXRlKCk7XG5cbiAgICAgIGlmIChrZXkgPT09ICdtJyB8fCBrZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLnNvdW5kQ3RybC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoa2V5ID09PSAnICcgfHwga2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBpZiAoa2V5ID09PSAnICcgfHwga2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGtleSA9PT0gJ0VzY2FwZScgJiYgdGhpcy5ndWlkZU9wZW4pIHtcbiAgICAgICAgdGhpcy50b2dnbGVHdWlkZShmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGtleSA9PT0gJz8nIHx8IGtleSA9PT0gJ2cnIHx8IGtleSA9PT0gJ0cnIHx8IGtleSA9PT0gJ2gnIHx8IGtleSA9PT0gJ0gnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlR3VpZGUoIXRoaXMuZ3VpZGVPcGVuKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5ndWlkZU9wZW4pIHJldHVybjtcblxuICAgICAgaWYgKGtleSA9PT0gJyAnIHx8IGtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlVmVyZGljdENsaWNrKCd2YWxpZCcpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPj0gJzEnICYmIGtleSA8PSAnNicpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gcGFyc2VJbnQoa2V5LCAxMCkgLSAxO1xuICAgICAgICBpZiAoRkFMTEFDSUVTW2lkeF0pIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVZlcmRpY3RDbGljayhGQUxMQUNJRVNbaWR4XS5pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFN1YnNjcmliZSB0byBQaGFzZXIgc2NlbmUgZXZlbnRzXG4gICAgZ2FtZUV2ZW50cy5vbigncmVhZHknLCAoc3RhdGU6IEV4cG9zZWRHYW1lU3RhdGUpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMudXBkYXRlSGlnaFNjb3JlRGlzcGxheShzdGF0ZS5oaWdoU2NvcmUpO1xuICAgIH0pO1xuXG4gICAgZ2FtZUV2ZW50cy5vbignaGlnaHNjb3JlJywgKGhzOiBudW1iZXIpID0+IHtcbiAgICAgIHRoaXMudXBkYXRlSGlnaFNjb3JlRGlzcGxheShocyk7XG4gICAgfSk7XG5cbiAgICBnYW1lRXZlbnRzLm9uKCdzaGlmdFN0YXJ0JywgKHN0YXRlOiBFeHBvc2VkR2FtZVN0YXRlKSA9PiB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9nZ2xlR3VpZGUoZmFsc2UpO1xuICAgICAgdGhpcy5oaWRlRmVlZGJhY2tUb2FzdCgpO1xuICAgICAgdGhpcy5zeW5jSHVkKHN0YXRlKTtcbiAgICB9KTtcblxuICAgIGdhbWVFdmVudHMub24oJ2N1c3RvbWVyU3Bhd24nLCAoY3VzdG9tZXI6IEFjdGl2ZUN1c3RvbWVyRGF0YSkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJDdXN0b21lclRpY2tldChjdXN0b21lcik7XG4gICAgfSk7XG5cbiAgICBnYW1lRXZlbnRzLm9uKCdwcm9ncmVzcycsIChwcm9ncmVzczogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgubWF4KDAsIE1hdGgucm91bmQocHJvZ3Jlc3MgKiAxMDApKSk7XG4gICAgICB0aGlzLnVyZ2VuY3lGaWxsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgICAgdGhpcy51cmdlbmN5RmlsbC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBwcm9ncmVzcyA+IDAuNzIpO1xuICAgIH0pO1xuXG4gICAgZ2FtZUV2ZW50cy5vbignanVkZ21lbnQnLCAocmVzdWx0OiBKdWRnbWVudFJlc3VsdCwgc3RhdGU6IEV4cG9zZWRHYW1lU3RhdGUpID0+IHtcbiAgICAgIHRoaXMuc3luY0h1ZChzdGF0ZSk7XG4gICAgICB0aGlzLnNob3dGZWVkYmFja1RvYXN0KHJlc3VsdCk7XG4gICAgICB0aGlzLnRpY2tldENhcmQuY2xhc3NMaXN0LmFkZCgndGlja2V0LWxlYXZpbmcnKTtcbiAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy50aWNrZXRDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3RpY2tldC1sZWF2aW5nJyk7XG4gICAgICB9LCAyMjApO1xuICAgIH0pO1xuXG4gICAgZ2FtZUV2ZW50cy5vbignZ2FtZW92ZXInLCAoc3RhdHM6IFNoaWZ0U3RhdHMpID0+IHtcbiAgICAgIHRoaXMudG9nZ2xlR3VpZGUoZmFsc2UpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2hvd0dhbWVPdmVyKHN0YXRzKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVmVyZGljdENsaWNrKHZlcmRpY3Q6IFZlcmRpY3RJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmd1aWRlT3BlbikgcmV0dXJuO1xuICAgIHRoaXMuc2NlbmUuc3VibWl0VmVyZGljdCh2ZXJkaWN0KTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlR3VpZGUob3BlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVPcGVuID0gb3BlbjtcbiAgICB0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW9wZW4pO1xuICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKG9wZW4pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kQ3RybC5pc011dGVkKCk7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3IE9GRicgOiAnXHVEODNEXHVERDBBIE9OJztcbiAgICB0aGlzLm11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSGlnaFNjb3JlRGlzcGxheShoczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGhzID4gMCkge1xuICAgICAgdGhpcy50aXRsZUhpZ2hTY29yZS50ZXh0Q29udGVudCA9IGBCRVNUIFNISUZUOiAke2hzLnRvTG9jYWxlU3RyaW5nKCl9IFBUU2A7XG4gICAgICB0aGlzLnRpdGxlSGlnaFNjb3JlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlSGlnaFNjb3JlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZChzdGF0ZTogRXhwb3NlZEdhbWVTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmVWYWwudGV4dENvbnRlbnQgPSBzdGF0ZS5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMud2F2ZVZhbC50ZXh0Q29udGVudCA9IGBXQVZFICR7c3RhdGUud2F2ZX1gO1xuXG4gICAgY29uc3QgbXVsdCA9IE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKHN0YXRlLnN0cmVhayAvIDMpKTtcbiAgICBpZiAoc3RhdGUuc3RyZWFrID49IDIpIHtcbiAgICAgIHRoaXMuc3RyZWFrUGlsbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnN0cmVha30gU1RSRUFLIFx1MDBCNyAke211bHR9eGA7XG4gICAgICB0aGlzLnN0cmVha1BpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrUGlsbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgMyBzdHJpa2UgYmFkZ2VzXG4gICAgdGhpcy5zdHJpa2VzQm94LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICBjb25zdCBwaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBwaXAuY2xhc3NOYW1lID0gaSA8IHN0YXRlLmxpdmVzID8gJ3N0cmlrZS1waXAgYWxpdmUnIDogJ3N0cmlrZS1waXAgbG9zdCc7XG4gICAgICBwaXAudGV4dENvbnRlbnQgPSBpIDwgc3RhdGUubGl2ZXMgPyAnXHUyNjA1JyA6ICdcdTI3MTUnO1xuICAgICAgdGhpcy5zdHJpa2VzQm94LmFwcGVuZENoaWxkKHBpcCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDdXN0b21lclRpY2tldChjdXN0b21lcjogQWN0aXZlQ3VzdG9tZXJEYXRhKTogdm9pZCB7XG4gICAgdGhpcy50aWNrZXRDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3R5cGUtcmVndWxhcicsICd0eXBlLWluZmx1ZW5jZXInLCAndHlwZS1tYXN0ZXInKTtcbiAgICB0aGlzLnRpY2tldENhcmQuY2xhc3NMaXN0LmFkZChgdHlwZS0ke2N1c3RvbWVyLnR5cGV9YCk7XG5cbiAgICBpZiAoY3VzdG9tZXIudHlwZSA9PT0gJ2luZmx1ZW5jZXInKSB7XG4gICAgICB0aGlzLmN1c3RvbWVyQmFkZ2UudGV4dENvbnRlbnQgPSAnXHUyNkExIElORkxVRU5DRVIgXHUwMEI3IEZBU1QnO1xuICAgIH0gZWxzZSBpZiAoY3VzdG9tZXIudHlwZSA9PT0gJ21hc3RlcicpIHtcbiAgICAgIHRoaXMuY3VzdG9tZXJCYWRnZS50ZXh0Q29udGVudCA9ICdcdTI2MDUgTUFTVEVSIERFQkFURVIgXHUwMEI3IDIuNXggUFRTJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jdXN0b21lckJhZGdlLnRleHRDb250ZW50ID0gJ0NMVUIgUEFUUk9OJztcbiAgICB9XG5cbiAgICB0aGlzLnNwZWFrZXJOYW1lLnRleHRDb250ZW50ID0gYCR7Y3VzdG9tZXIucXVvdGUuc3BlYWtlcn0gXHUwMEI3ICR7Y3VzdG9tZXIucXVvdGUucm9sZX1gO1xuICAgIHRoaXMucXVvdGVUZXh0LnRleHRDb250ZW50ID0gY3VzdG9tZXIucXVvdGUudGV4dDtcbiAgICB0aGlzLnVyZ2VuY3lGaWxsLnN0eWxlLndpZHRoID0gJzIlJztcbiAgICB0aGlzLnVyZ2VuY3lGaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3VyZ2VudCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RmVlZGJhY2tUb2FzdChyZXN1bHQ6IEp1ZGdtZW50UmVzdWx0KTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cblxuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAnb2snLCAnZXJyJyk7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQocmVzdWx0LmNvcnJlY3QgPyAnb2snIDogJ2VycicpO1xuXG4gICAgaWYgKHJlc3VsdC5jb3JyZWN0KSB7XG4gICAgICBjb25zdCBsYWJlbCA9IFZFUkRJQ1RfTEFCRUxTW3Jlc3VsdC5leHBlY3RlZF07XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3Ryb25nPlx1MjcxMyAke2xhYmVsfSEgKyR7cmVzdWx0LnBvaW50c0F3YXJkZWR9PC9zdHJvbmc+XG4gICAgICAgIDxzcGFuPiR7cmVzdWx0LnF1b3RlLmV4cGxhbmF0aW9ufTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGV4cGVjdGVkTGFiZWwgPSBWRVJESUNUX0xBQkVMU1tyZXN1bHQuZXhwZWN0ZWRdO1xuICAgICAgY29uc3QgcHJlZml4ID0gcmVzdWx0LnRpbWVkT3V0XG4gICAgICAgID8gJ1x1MjcxNyBUT08gU0xPVyEgVGhleSBzbGlwcGVkIHBhc3QgdGhlIHJvcGUuJ1xuICAgICAgICA6IGBcdTI3MTcgT09QUyEgVGhhdCB3YXMgJHtleHBlY3RlZExhYmVsfS5gO1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPHN0cm9uZz4ke3ByZWZpeH08L3N0cm9uZz5cbiAgICAgICAgPHNwYW4+JHtyZXN1bHQucXVvdGUuZXhwbGFuYXRpb259PC9zcGFuPlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBjb25zdCBkdXJhdGlvbiA9IHJlc3VsdC5jb3JyZWN0ID8gMjIwMCA6IDM4MDA7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlRmVlZGJhY2tUb2FzdCgpO1xuICAgIH0sIGR1cmF0aW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgaGlkZUZlZWRiYWNrVG9hc3QoKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93R2FtZU92ZXIoc3RhdHM6IFNoaWZ0U3RhdHMpOiB2b2lkIHtcbiAgICB0aGlzLmdvU2NvcmUudGV4dENvbnRlbnQgPSBzdGF0cy5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuZ29CZXN0LnRleHRDb250ZW50ID0gc3RhdHMuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy5nb0FjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7c3RhdHMuYWNjdXJhY3l9JWA7XG4gICAgdGhpcy5nb1N0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0cy5iZXN0U3RyZWFrKTtcbiAgICB0aGlzLmdvU29ydGVkLnRleHRDb250ZW50ID0gYCR7c3RhdHMuY29ycmVjdENvdW50fSAvICR7c3RhdHMuc29ydGVkQ291bnR9YDtcbiAgICB0aGlzLmdvTWFzdGVycy50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0cy5tYXN0ZXJTb3J0ZWQpO1xuICAgIHRoaXMuZ29OZXdSZWNvcmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXN0YXRzLmlzTmV3SGlnaFNjb3JlKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2xvZ2ljX2xvdW5nZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9sb3VuZ2VfYmdtLm1wMycsXG4gICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgICAgIGFkbWl0OiAnYXNzZXRzL2F1ZGlvL3NmeF9hZG1pdC53YXYnLFxuICAgICAgZWplY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2VqZWN0LndhdicsXG4gICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgIGNvbWJvOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21iby53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVN0YW1wKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3RhbXAnLCB7IHZvbHVtZTogMC44NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcGxheUFkbWl0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYWRtaXQnLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheUVqZWN0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZWplY3QnLCB7IHZvbHVtZTogMC43LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5Q29tYm8oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb21ibycsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFBUyxXQUFXLFNBQVMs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
