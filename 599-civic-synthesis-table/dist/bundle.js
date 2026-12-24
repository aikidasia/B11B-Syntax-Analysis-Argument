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

  // ../tmp/pf-build-phaser-shim-5tNl5Y/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-5tNl5Y/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/scenarios.ts
  var SOURCE_META = {
    science: {
      name: "Scientific Abstract",
      short: "Science",
      color: "#38bdf8",
      bgTint: "rgba(56, 189, 248, 0.14)",
      icon: "\u{1F52C}"
    },
    interview: {
      name: "Interview Quote",
      short: "Interview",
      color: "#2dd4bf",
      bgTint: "rgba(45, 212, 191, 0.14)",
      icon: "\u{1F399}"
    },
    cost: {
      name: "Cost Chart",
      short: "Cost",
      color: "#f59e0b",
      bgTint: "rgba(245, 158, 11, 0.14)",
      icon: "\u{1F4CA}"
    },
    case_study: {
      name: "Local Case Study",
      short: "Case Study",
      color: "#a78bfa",
      bgTint: "rgba(167, 139, 250, 0.14)",
      icon: "\u{1F3DB}"
    }
  };
  var SCENARIOS = [
    {
      id: "solar-microgrids",
      billNumber: "BILL #104",
      title: "Solar Microgrids for Youth Centers",
      subtitle: "Resilient clean power & storm shelters across 6 district centers",
      passThreshold: 75,
      durationSeconds: 120,
      sources: [
        {
          id: "science",
          tabTitle: "Scientific Abstract",
          categoryLabel: "ENERGY LAB STUDY",
          colorHex: "#38bdf8",
          summary: "Rooftop solar paired with modular batteries cuts peak grid demand by 38% and sustains 48-hour outage power.",
          attribution: "Civic Energy Institute, 2025",
          snippets: [
            {
              id: "s1-sci-claim",
              sourceId: "science",
              shortLabel: "38% Peak Grid Relief",
              text: "Deploying solar microgrids at youth centers cuts municipal peak load by 38% while creating storm-ready power hubs.",
              bestRole: "claim",
              fitFeedback: {
                claim: "Strong policy claim anchored in measurable grid impact!",
                evidence: "Works as data, though it reads best as your headline Claim.",
                counterclaim: "Too broad for a counterclaim\u2014better placed in Claim."
              }
            },
            {
              id: "s1-sci-ev",
              sourceId: "science",
              shortLabel: "48-Hr Storm Battery",
              text: "Modular lithium-iron batteries maintain HVAC, lighting, and Wi-Fi for 48 hours during regional blackouts.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Specific technical detail\u2014stronger in Evidence than Claim.",
                evidence: "Crisp scientific evidence backing resilience!",
                counterclaim: "Good technical backing, though better suited as Evidence."
              }
            }
          ]
        },
        {
          id: "interview",
          tabTitle: "Interview Quote",
          categoryLabel: "STAKEHOLDER VOICE",
          colorHex: "#2dd4bf",
          summary: `"During last winter's outage, 140 students lost heat and study space. Backup power keeps our doors open."`,
          attribution: "Maya Lin, Youth Center Director",
          snippets: [
            {
              id: "s1-int-ev",
              sourceId: "interview",
              shortLabel: "140 Students Sheltered",
              text: "Director Maya Lin notes that 140 students lacked warm study spaces during winter outages\u2014microgrids keep centers open.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Human testimony shines brightest as supporting Evidence.",
                evidence: "Compelling human-impact evidence from the community!",
                counterclaim: "Strong community quote, though stronger in Evidence."
              }
            },
            {
              id: "s1-int-cc",
              sourceId: "interview",
              shortLabel: "Youth Tech Internships",
              text: "Critics cite staffing upkeep, yet Lin confirms high-school tech interns can monitor dashboards with city engineers.",
              bestRole: "counterclaim",
              fitFeedback: {
                claim: "Directly answers critics\u2014best placed in Counterclaim.",
                evidence: "Addresses opposition upkeep concerns\u2014ideal for Counterclaim!",
                counterclaim: "Smart counterclaim turning maintenance worries into youth training!"
              }
            }
          ]
        },
        {
          id: "cost",
          tabTitle: "Cost Chart",
          categoryLabel: "5-YEAR FISCAL MODEL",
          colorHex: "#f59e0b",
          summary: "Upfront installation is estimated at $420k, offset by $510k in 5-year utility savings vs. $190k diesel upkeep.",
          attribution: "City Budget Office, Q4",
          chartBars: [
            { label: "Upfront Est.", value: 82, displayValue: "$420k", accent: "warning" },
            { label: "5-Yr Savings", value: 100, displayValue: "$510k", accent: "positive" },
            { label: "Diesel Upkeep", value: 38, displayValue: "$190k", accent: "primary" }
          ],
          snippets: [
            {
              id: "s1-cost-ev",
              sourceId: "cost",
              shortLabel: "$510k 5-Year Savings",
              text: "Budget modeling projects $510k in 5-year electricity savings, fully paying back the $420k baseline installation.",
              bestRole: "evidence",
              conflictTag: true,
              fitFeedback: {
                claim: "Great fiscal proof\u2014fits best in Evidence.",
                evidence: "Solid quantitative evidence showing net fiscal return!",
                counterclaim: "Works to rebut cost doubts, and shines in Evidence."
              }
            },
            {
              id: "s1-cost-cc",
              sourceId: "cost",
              shortLabel: "Outperforms Diesel",
              text: "While skeptics favor cheap diesel generators, diesel burns $190k in fuel and upkeep without lowering daily utility bills.",
              bestRole: "counterclaim",
              fitFeedback: {
                claim: "Rebuts an alternative proposal\u2014ideal for Counterclaim.",
                evidence: "Comparative rebuttal\u2014strongest in Counterclaim.",
                counterclaim: "Sharp fiscal counterclaim dismantling the diesel alternative!"
              }
            }
          ]
        },
        {
          id: "case_study",
          tabTitle: "Local Case Study",
          categoryLabel: "RIVERTON PILOT",
          colorHex: "#a78bfa",
          summary: "Riverton Youth Hub completed a similar microgrid for $310k via a state grant, trimming electric bills by 44%.",
          attribution: "Riverton Municipal Report",
          snippets: [
            {
              id: "s1-case-claim",
              sourceId: "case_study",
              shortLabel: "Proven 44% Bill Cut",
              text: "Expanding Riverton's proven microgrid model district-wide will cut youth center energy costs by over 40%.",
              bestRole: "claim",
              fitFeedback: {
                claim: "Strong, grounded policy claim backed by a real pilot!",
                evidence: "Good precedent\u2014also works well as your main Claim.",
                counterclaim: "Better suited as a Claim or Evidence."
              }
            },
            {
              id: "s1-case-cc",
              sourceId: "case_study",
              shortLabel: "$310k Grant-Backed Cost",
              text: "Opponents warn $420k is too steep, yet Riverton cut net costs to $310k using state youth-apprenticeship grants.",
              bestRole: "counterclaim",
              conflictTag: true,
              fitFeedback: {
                claim: "Directly answers cost objections\u2014best in Counterclaim.",
                evidence: "Strong pilot figure that shines in Counterclaim!",
                counterclaim: "Excellent real-world counterclaim resolving budget pushback!"
              }
            }
          ]
        }
      ],
      contradiction: {
        sourceA: "cost",
        sourceB: "case_study",
        title: "Cost Estimate Discrepancy",
        excerptA: "Cost Chart: Baseline installation estimate is $420k per center.",
        excerptB: "Riverton Case Study: Actual completed installation cost $310k.",
        prompt: "Two sources cite different installation costs. How will you reconcile this transparently before the committee?",
        options: [
          {
            id: "opt-transparent",
            label: "Transparent Synthesis",
            text: "Cite $420k as the unsubsidized baseline, and explain Riverton reached $310k via a replicable state apprenticeship grant.",
            isTransparent: true,
            feedback: "Committee applauds your transparency! Both sources are now harmoniously linked."
          },
          {
            id: "opt-hide",
            label: "Use Lower Number Only",
            text: "Omit the $420k city budget figure and only quote Riverton's $310k cost so the bill looks cheaper.",
            isTransparent: false,
            feedback: "Risky! Hiding the baseline budget triggers committee distrust."
          },
          {
            id: "opt-dismiss",
            label: "Dismiss Case Study",
            text: "Declare Riverton's report an accounting error and rely strictly on the $420k chart.",
            isTransparent: false,
            feedback: "Dismissing real pilot data without explanation weakens your synthesis."
          }
        ]
      },
      objections: [
        {
          id: "obj-1-cost",
          speaker: "Councilor Vance",
          roleTitle: "Finance Chair",
          question: "Your pitch sounds green, but why shouldn't we just buy cheaper diesel backup generators instead?",
          missingHint: "Cite the Cost Chart's 5-year diesel upkeep comparison or defend with a Credibility Token.",
          requiredSource: "cost",
          citeOptionText: "Cite Cost Chart: Diesel wastes $190k in fuel & upkeep with zero daily bill savings.",
          weakOptionText: "Promise the committee that solar feels more modern than diesel.",
          defendUnderFireLine: 'Floor Defense: "Diesel locks us into volatile fuel costs every storm; our multi-year payback protects taxpayers."'
        },
        {
          id: "obj-1-local",
          speaker: "Delegate Brooks",
          roleTitle: "Operations Lead",
          question: "Lab projections look nice on paper, but do we have proof a real neighborhood center actually pulled this off?",
          missingHint: "Cite the Riverton Local Case Study or spend a Credibility Token to hold the floor.",
          requiredSource: "case_study",
          citeOptionText: "Cite Riverton Pilot: Cut bills 44% and lowered upfront cost to $310k with grants.",
          weakOptionText: "Tell the committee we can figure out local logistics after the vote.",
          defendUnderFireLine: 'Floor Defense: "Our phased rollout mirrors vetted municipal microgrids with built-in milestone audits."'
        }
      ],
      rebuttals: [
        {
          id: "reb-1",
          rivalAttack: 'Rival Pitch: "Just close youth centers early during peak power hours!"',
          options: [
            { text: "Maya Lin: 140 students rely on evening study hubs\u2014solar keeps doors open!", sourceId: "interview", isStrong: true },
            { text: "Ask students to study by candlelight at home.", sourceId: "science", isStrong: false },
            { text: "Close centers on Tuesdays only.", sourceId: "cost", isStrong: false }
          ]
        },
        {
          id: "reb-2",
          rivalAttack: 'Rival Pitch: "Upfront solar costs will bankrupt our district budget!"',
          options: [
            { text: "Cost Chart + Riverton: $510k savings & $310k grant-backed install pay back fast!", sourceId: "cost", isStrong: true },
            { text: "Ignore the 5-year budget completely.", sourceId: "interview", isStrong: false },
            { text: "Raise youth center entry fees by 500%.", sourceId: "case_study", isStrong: false }
          ]
        },
        {
          id: "reb-3",
          rivalAttack: `Rival Pitch: "Solar panels won't help during a winter storm blackout!"`,
          options: [
            { text: "Energy Lab: Modular batteries sustain HVAC & Wi-Fi for 48 outage hours!", sourceId: "science", isStrong: true },
            { text: "Storms rarely happen in winter anyway.", sourceId: "case_study", isStrong: false },
            { text: "Use portable phone chargers instead.", sourceId: "interview", isStrong: false }
          ]
        },
        {
          id: "reb-4",
          rivalAttack: 'Rival Pitch: "No city staff have time to monitor new power equipment!"',
          options: [
            { text: "Interview: High-school tech interns partner with city engineers on dashboards!", sourceId: "interview", isStrong: true },
            { text: "Leave the microgrids completely unmonitored.", sourceId: "science", isStrong: false },
            { text: "Outsource to an overseas call center.", sourceId: "cost", isStrong: false }
          ]
        }
      ]
    },
    {
      id: "youth-transit",
      billNumber: "BILL #208",
      title: "Free Youth Bus Passes & Bike Corridors",
      subtitle: "Safe, fare-free school & after-school mobility across the metro",
      passThreshold: 75,
      durationSeconds: 120,
      sources: [
        {
          id: "science",
          tabTitle: "Scientific Abstract",
          categoryLabel: "PUBLIC HEALTH STUDY",
          colorHex: "#38bdf8",
          summary: "Protected bike corridors + free youth transit cut school-zone PM2.5 pollution by 27% and add 22 min daily activity.",
          attribution: "Metro Health & Air Journal",
          snippets: [
            {
              id: "s2-sci-claim",
              sourceId: "science",
              shortLabel: "27% Cleaner School Air",
              text: "Pairing fare-free youth bus passes with protected bike lanes will cut school-zone air pollution by 27% while boosting health.",
              bestRole: "claim",
              conflictTag: true,
              fitFeedback: {
                claim: "Powerful, measurable policy Claim!",
                evidence: "Great health data\u2014works best as your opening Claim.",
                counterclaim: "Reads better as a Claim than a Counterclaim."
              }
            },
            {
              id: "s2-sci-ev",
              sourceId: "science",
              shortLabel: "+22 Min Daily Activity",
              text: "Active transit commuters log 22 extra minutes of daily physical activity and report stronger morning focus in class.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Specific health metric\u2014best slotted in Evidence.",
                evidence: "Crisp public-health evidence!",
                counterclaim: "Strong data, though better placed in Evidence."
              }
            }
          ]
        },
        {
          id: "interview",
          tabTitle: "Interview Quote",
          categoryLabel: "STUDENT DELEGATE",
          colorHex: "#2dd4bf",
          summary: '"Half my robotics team skips after-school labs because the $2.50 bus fare adds up to $100 a month per family."',
          attribution: "Devon Ortiz, High School Rep",
          snippets: [
            {
              id: "s2-int-ev",
              sourceId: "interview",
              shortLabel: "$100/Mo Fare Barrier",
              text: "Student Rep Devon Ortiz explains that $2.50 fares cost families $100/month, locking students out of after-school STEM labs.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Compelling lived experience\u2014strongest as Evidence.",
                evidence: "Direct youth testimony demonstrating real need!",
                counterclaim: "Better suited as Evidence for equity impact."
              }
            },
            {
              id: "s2-int-cc",
              sourceId: "interview",
              shortLabel: "Student-ID Tap Fraud Control",
              text: "Critics worry adults will misuse free passes, yet Ortiz notes existing photo student IDs already scan cleanly at fareboxes.",
              bestRole: "counterclaim",
              fitFeedback: {
                claim: "Answers an abuse objection\u2014ideal for Counterclaim!",
                evidence: "Rebuts pass-misuse fears\u2014fits best in Counterclaim.",
                counterclaim: "Practical counterclaim solving enforcement worries!"
              }
            }
          ]
        },
        {
          id: "cost",
          tabTitle: "Cost Chart",
          categoryLabel: "ANNUAL TRANSIT LEDGER",
          colorHex: "#f59e0b",
          summary: "$1.2M in waived youth fares is outweighed by $2.4M in reduced traffic congestion and pediatric asthma care.",
          attribution: "Regional Transit Authority",
          chartBars: [
            { label: "Waived Fares", value: 50, displayValue: "$1.2M", accent: "warning" },
            { label: "Health/Traffic", value: 100, displayValue: "$2.4M", accent: "positive" },
            { label: "Ridership Lift", value: 68, displayValue: "+34%", accent: "primary" }
          ],
          snippets: [
            {
              id: "s2-cost-ev",
              sourceId: "cost",
              shortLabel: "2x Community Return",
              text: "Regional modeling shows $2.4M in congestion and health savings\u2014double the $1.2M cost of waiving youth bus fares.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Strong economic evidence\u2014fits best in Evidence.",
                evidence: "Clear 2-to-1 fiscal evidence!",
                counterclaim: "Great fiscal proof, best placed in Evidence."
              }
            },
            {
              id: "s2-cost-cc",
              sourceId: "cost",
              shortLabel: "Off-Peak Capacity Exists",
              text: "Opponents fear overcrowded buses, yet transit data shows a 34% youth ridership lift fits within existing afternoon seats.",
              bestRole: "counterclaim",
              fitFeedback: {
                claim: "Addresses capacity doubts\u2014best in Counterclaim.",
                evidence: "Directly answers overcrowding critiques\u2014ideal for Counterclaim.",
                counterclaim: "Data-backed counterclaim refuting crowding fears!"
              }
            }
          ]
        },
        {
          id: "case_study",
          tabTitle: "Local Case Study",
          categoryLabel: "OAKDALE 6-MO PILOT",
          colorHex: "#a78bfa",
          summary: "Oakdale's pilot boosted youth bus ridership 41%, though winter bike-lane usage dipped 18% during icy weeks.",
          attribution: "Oakdale Mobility Office",
          snippets: [
            {
              id: "s2-case-claim",
              sourceId: "case_study",
              shortLabel: "41% Ridership Surge",
              text: "Adopting Oakdale's dual bus-and-bike pass will expand youth mobility by over 40% across all seasons.",
              bestRole: "claim",
              fitFeedback: {
                claim: "Strong pilot-backed policy Claim!",
                evidence: "Works well as Claim or Evidence.",
                counterclaim: "Better suited as your headline Claim."
              }
            },
            {
              id: "s2-case-cc",
              sourceId: "case_study",
              shortLabel: "Heated Buses Cover Winter",
              text: "While skeptics note Oakdale's bike use dipped 18% in snow, pairing lanes with free heated buses kept attendance steady.",
              bestRole: "counterclaim",
              conflictTag: true,
              fitFeedback: {
                claim: "Addresses seasonal limitations\u2014ideal for Counterclaim.",
                evidence: "Turns a caveat into a strength\u2014fits Counterclaim!",
                counterclaim: "Brilliant synthesis counterclaim addressing winter weather!"
              }
            }
          ]
        }
      ],
      contradiction: {
        sourceA: "science",
        sourceB: "case_study",
        title: "Seasonal Active-Transit Gap",
        excerptA: "Scientific Abstract: Projects steady year-round daily bike commuting gains.",
        excerptB: "Oakdale Case Study: Winter bike-lane usage dropped 18% during snowy weeks.",
        prompt: "How do you transparently reconcile the year-round bike projection with Oakdale's 18% winter dip?",
        options: [
          {
            id: "opt-transparent",
            label: "Integrated Dual-Mode Caveat",
            text: "Acknowledge the 18% winter bike dip and explain why bundling fare-free heated buses ensures reliable year-round youth transit.",
            isTransparent: true,
            feedback: "Sharp synthesis! You turned a seasonal caveat into proof that both modes are needed."
          },
          {
            id: "opt-ignore",
            label: "Ignore Winter Data",
            text: "Only report spring and autumn bike numbers so the daily activity chart looks flat.",
            isTransparent: false,
            feedback: "Cherry-picking seasons undermines your committee credibility."
          },
          {
            id: "opt-cut-bikes",
            label: "Cancel Bike Corridors",
            text: "Scrap the bike lanes entirely because 18% fewer riders bike in snow.",
            isTransparent: false,
            feedback: "Overreacting throws away 82% of winter riders and all warm-weather gains."
          }
        ]
      },
      objections: [
        {
          id: "obj-2-budget",
          speaker: "Councilor Patel",
          roleTitle: "Transit Treasurer",
          question: "Waiving youth fares costs $1.2 million a year. Where is the economic justification for taxpayers?",
          missingHint: "Cite the Cost Chart's $2.4M congestion & health savings, or use a Credibility Token.",
          requiredSource: "cost",
          citeOptionText: "Cite Cost Chart: $2.4M in congestion and pediatric health savings doubles the $1.2M cost.",
          weakOptionText: "Say transit budgets always run deficits anyway.",
          defendUnderFireLine: 'Floor Defense: "Investing $1.2M upfront prevents far costlier road congestion and emergency asthma care."'
        },
        {
          id: "obj-2-winter",
          speaker: "Delegate Morales",
          roleTitle: "Safety Chair",
          question: "What happens to students in January when snow makes bike lanes slippery?",
          missingHint: "Cite the Oakdale Case Study dual bus-and-bike approach or use a Credibility Token.",
          requiredSource: "case_study",
          citeOptionText: "Cite Oakdale Pilot: Heated free buses absorb the 18% winter bike dip seamlessly.",
          weakOptionText: "Tell students to buy studded snow tires themselves.",
          defendUnderFireLine: 'Floor Defense: "That is why this bill funds both modes together\u2014every student has a warm bus option."'
        }
      ],
      rebuttals: [
        {
          id: "reb2-1",
          rivalAttack: 'Rival Pitch: "Parents can just drive kids to after-school clubs!"',
          options: [
            { text: "Health Study: Fewer car drop-offs cut school-zone PM2.5 pollution 27%!", sourceId: "science", isStrong: true },
            { text: "Buy every student a personal car.", sourceId: "cost", isStrong: false },
            { text: "Cancel after-school clubs altogether.", sourceId: "interview", isStrong: false }
          ]
        },
        {
          id: "reb2-2",
          rivalAttack: `Rival Pitch: "Students don't actually ride city buses!"`,
          options: [
            { text: "Oakdale Pilot: Youth bus ridership surged 41% once fares dropped!", sourceId: "case_study", isStrong: true },
            { text: "Buses are mostly for tourists.", sourceId: "cost", isStrong: false },
            { text: "Make buses run once a week.", sourceId: "science", isStrong: false }
          ]
        },
        {
          id: "reb2-3",
          rivalAttack: `Rival Pitch: "$2.50 isn't a real barrier for families!"`,
          options: [
            { text: "Devon Ortiz: $2.50/ride hits $100/month, pricing out half the robotics team!", sourceId: "interview", isStrong: true },
            { text: "Students should skip lunch to afford bus fare.", sourceId: "cost", isStrong: false },
            { text: "Only subsidize Friday afternoons.", sourceId: "case_study", isStrong: false }
          ]
        },
        {
          id: "reb2-4",
          rivalAttack: 'Rival Pitch: "Free passes will cause massive adult fare-evasion!"',
          options: [
            { text: "Interview: Existing photo student IDs already scan cleanly at fareboxes!", sourceId: "interview", isStrong: true },
            { text: "Remove all fareboxes city-wide.", sourceId: "science", isStrong: false },
            { text: "Hire 500 extra ticket inspectors.", sourceId: "cost", isStrong: false }
          ]
        }
      ]
    },
    {
      id: "mesh-wifi",
      billNumber: "BILL #312",
      title: "Neighborhood Mesh Wi-Fi & Device Lending",
      subtitle: "Closing the evening homework gap with community broadband",
      passThreshold: 75,
      durationSeconds: 120,
      sources: [
        {
          id: "science",
          tabTitle: "Scientific Abstract",
          categoryLabel: "ED-TECH RESEARCH",
          colorHex: "#38bdf8",
          summary: "Reliable home broadband correlates with a 19% rise in homework completion and higher middle-school STEM enrollment.",
          attribution: "National Education Access Lab",
          snippets: [
            {
              id: "s3-sci-claim",
              sourceId: "science",
              shortLabel: "+19% Homework Completion",
              text: "Expanding neighborhood mesh Wi-Fi will raise student homework completion by 19% and widen STEM participation.",
              bestRole: "claim",
              fitFeedback: {
                claim: "Crisp, research-anchored Claim!",
                evidence: "Strong finding\u2014best positioned as your central Claim.",
                counterclaim: "Fits Claim much better than Counterclaim."
              }
            },
            {
              id: "s3-sci-ev",
              sourceId: "science",
              shortLabel: "STEM Enrollment Boost",
              text: "Longitudinal tracking links steady home connectivity to measurable gains in coding, lab research, and STEM sign-ups.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Detailed academic metric\u2014strongest in Evidence.",
                evidence: "Solid empirical evidence supporting educational ROI!",
                counterclaim: "Better placed in Evidence."
              }
            }
          ]
        },
        {
          id: "interview",
          tabTitle: "Interview Quote",
          categoryLabel: "LIBRARY TESTIMONY",
          colorHex: "#2dd4bf",
          summary: '"Every evening at 6 PM, twenty students sit on the library steps just to catch our outdoor Wi-Fi signal."',
          attribution: "Elena Sato, Public Librarian",
          snippets: [
            {
              id: "s3-int-ev",
              sourceId: "interview",
              shortLabel: "20 Students on Steps",
              text: "Librarian Elena Sato reports 20 students huddle on outdoor steps nightly to finish homework after closing time.",
              bestRole: "evidence",
              fitFeedback: {
                claim: "Vivid frontline observation\u2014shines in Evidence!",
                evidence: "Powerful human evidence proving urgent need!",
                counterclaim: "Strongest as supporting Evidence."
              }
            },
            {
              id: "s3-int-cc",
              sourceId: "interview",
              shortLabel: "Library Filter Safeguards",
              text: "Critics worry about unsupervised browsing, yet Sato confirms library content filters already protect student lending kits.",
              bestRole: "counterclaim",
              fitFeedback: {
                claim: "Addresses safety concerns\u2014ideal for Counterclaim!",
                evidence: "Directly answers filtering objections\u2014best in Counterclaim.",
                counterclaim: "Reassuring counterclaim addressing digital safety!"
              }
            }
          ]
        },
        {
          id: "cost",
          tabTitle: "Cost Chart",
          categoryLabel: "3-YEAR INFRASTRUCTURE",
          colorHex: "#f59e0b",
          summary: "Municipal mesh nodes cost $280k over 3 years\u2014less than half the $640k cost of individual commercial hotspots, targeting 92% coverage.",
          attribution: "Municipal IT Office",
          chartBars: [
            { label: "Mesh Nodes", value: 44, displayValue: "$280k", accent: "positive" },
            { label: "Hotspots (3yr)", value: 100, displayValue: "$640k", accent: "warning" },
            { label: "Target Reach", value: 92, displayValue: "92%", accent: "primary" }
          ],
          snippets: [
            {
              id: "s3-cost-ev",
              sourceId: "cost",
              shortLabel: "$360k Cheaper Than Hotspots",
              text: "Three-year IT projections show municipal mesh nodes cost $280k\u2014saving $360k compared to commercial cellular hotspots.",
              bestRole: "evidence",
              conflictTag: true,
              fitFeedback: {
                claim: "Strong cost comparison\u2014shines in Evidence.",
                evidence: "Clear financial evidence proving smart spending!",
                counterclaim: "Works well in Evidence or Counterclaim."
              }
            },
            {
              id: "s3-cost-cc",
              sourceId: "cost",
              shortLabel: "Avoids Monthly Carrier Fees",
              text: "Opponents prefer handing out commercial hotspots, but recurring carrier subscriptions cost $640k with no owned asset left.",
              bestRole: "counterclaim",
              fitFeedback: {
                claim: "Rebuts the rival hotspot plan\u2014ideal for Counterclaim!",
                evidence: "Comparative rebuttal\u2014strongest in Counterclaim.",
                counterclaim: "Sharp fiscal counterclaim against recurring carrier fees!"
              }
            }
          ]
        },
        {
          id: "case_study",
          tabTitle: "Local Case Study",
          categoryLabel: "HARBOR DISTRICT PILOT",
          colorHex: "#a78bfa",
          summary: "Harbor District mesh nodes reached 88% of apartments in 4 months; 12% of older brick buildings needed window repeaters.",
          attribution: "Harbor Civic Tech Audit",
          snippets: [
            {
              id: "s3-case-claim",
              sourceId: "case_study",
              shortLabel: "Rapid 4-Month Rollout",
              text: "Scaling Harbor District's 4-month mesh rollout will connect nearly every underserved household before next semester.",
              bestRole: "claim",
              fitFeedback: {
                claim: "Actionable, timeline-backed Claim!",
                evidence: "Good pilot precedent\u2014also fits Claim well.",
                counterclaim: "Better suited as Claim."
              }
            },
            {
              id: "s3-case-cc",
              sourceId: "case_study",
              shortLabel: "Window Repeaters Fix Brick",
              text: "Skeptics cite Harbor's 12% brick-wall signal loss, yet low-cost window repeaters bridge those apartments cleanly.",
              bestRole: "counterclaim",
              conflictTag: true,
              fitFeedback: {
                claim: "Answers a technical limitation\u2014ideal for Counterclaim!",
                evidence: "Great technical fix\u2014strongest in Counterclaim.",
                counterclaim: "Proactive counterclaim solving the brick-building gap!"
              }
            }
          ]
        }
      ],
      contradiction: {
        sourceA: "cost",
        sourceB: "case_study",
        title: "Coverage Rate Discrepancy",
        excerptA: "Cost Chart: Projects 92% neighborhood household coverage.",
        excerptB: "Harbor Case Study: Achieved 88% initial coverage; 12% of brick buildings had weak indoor signal.",
        prompt: "How do you transparently reconcile the 92% target with Harbor District's 88% initial coverage?",
        options: [
          {
            id: "opt-transparent",
            label: "Budget Window Repeaters",
            text: "Report 88% immediate rooftop reach and earmark low-cost window repeaters for older brick buildings to hit the 92% goal.",
            isTransparent: true,
            feedback: "Transparent engineering! The committee respects your honest coverage plan."
          },
          {
            id: "opt-inflate",
            label: "Round 88% Up to 92%",
            text: "Claim both studies prove 92% coverage and skip mentioning older brick apartments.",
            isTransparent: false,
            feedback: "Inflating pilot numbers invites sharp committee pushback."
          },
          {
            id: "opt-abandon",
            label: "Drop Brick Neighborhoods",
            text: "Exclude older brick apartment blocks from the bill entirely.",
            isTransparent: false,
            feedback: "Excluding older buildings leaves out the very students who need help most."
          }
        ]
      },
      objections: [
        {
          id: "obj-3-hotspot",
          speaker: "Councilor Cho",
          roleTitle: "Budget Committee",
          question: "Why build city mesh antennas when we can just rent cellular hotspots from a telecom company?",
          missingHint: "Cite the Cost Chart's 3-year $280k vs. $640k comparison or spend a Credibility Token.",
          requiredSource: "cost",
          citeOptionText: "Cite Cost Chart: Mesh costs $280k over 3 years\u2014saving $360k over $640k hotspot rentals.",
          weakOptionText: "Say antennas look cooler on rooftops than hotspots.",
          defendUnderFireLine: 'Floor Defense: "Renting hotspots drains $640k with nothing owned; mesh builds permanent civic infrastructure."'
        },
        {
          id: "obj-3-brick",
          speaker: "Delegate Singh",
          roleTitle: "Infrastructure Rep",
          question: "Harbor District saw 12% of brick apartments struggle with indoor signal. Isn't that a flaw?",
          missingHint: "Cite the Harbor Case Study window-repeater fix or defend with a Credibility Token.",
          requiredSource: "case_study",
          citeOptionText: "Cite Harbor Audit: Low-cost window repeaters bridge the 12% brick-building gap cleanly.",
          weakOptionText: "Tell brick-building students to sit outside on the sidewalk.",
          defendUnderFireLine: `Floor Defense: "We built Harbor's lessons into our rollout\u2014window repeaters are pre-allocated for brick blocks."`
        }
      ],
      rebuttals: [
        {
          id: "reb3-1",
          rivalAttack: 'Rival Pitch: "Students can just use Wi-Fi at the public library!"',
          options: [
            { text: "Elena Sato: Libraries close at 6 PM\u201420 kids are stuck on cold steps!", sourceId: "interview", isStrong: true },
            { text: "Ask students to do homework during lunch only.", sourceId: "science", isStrong: false },
            { text: "Print out the entire internet on paper.", sourceId: "cost", isStrong: false }
          ]
        },
        {
          id: "reb3-2",
          rivalAttack: `Rival Pitch: "Home internet doesn't actually improve grades!"`,
          options: [
            { text: "Ed-Tech Lab: Home broadband drives a 19% homework jump & STEM gains!", sourceId: "science", isStrong: true },
            { text: "Grades are mostly luck anyway.", sourceId: "case_study", isStrong: false },
            { text: "Ban digital homework assignments.", sourceId: "interview", isStrong: false }
          ]
        },
        {
          id: "reb3-3",
          rivalAttack: 'Rival Pitch: "City-run mesh networks are way too expensive!"',
          options: [
            { text: "Cost Chart: $280k over 3 years beats $640k commercial hotspots by $360k!", sourceId: "cost", isStrong: true },
            { text: "Charge students $50 a month to log in.", sourceId: "case_study", isStrong: false },
            { text: "Wait ten years for prices to drop.", sourceId: "science", isStrong: false }
          ]
        },
        {
          id: "reb3-4",
          rivalAttack: `Rival Pitch: "Unfiltered free Wi-Fi isn't safe for middle-schoolers!"`,
          options: [
            { text: "Library Testimony: Existing school/library filters protect every lending kit!", sourceId: "interview", isStrong: true },
            { text: "Turn off Wi-Fi after 5 minutes.", sourceId: "cost", isStrong: false },
            { text: "Only allow plain-text email.", sourceId: "case_study", isStrong: false }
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
  var TRACKS = {
    bgm: "assets/audio/bgm_assembly.mp3",
    click: "assets/audio/sfx_click.wav",
    link: "assets/audio/sfx_link.wav",
    reconcile: "assets/audio/sfx_reconcile.wav",
    gavel: "assets/audio/sfx_gavel.wav",
    token: "assets/audio/sfx_token.wav",
    dominance: "assets/audio/sfx_dominance.wav",
    rebuttalHit: "assets/audio/sfx_rebuttal_hit.wav",
    error: "assets/audio/sfx_error.wav",
    victory: "assets/audio/sfx_victory.wav",
    defeat: "assets/audio/sfx_defeat.wav"
  };
  var CivicAudio = class {
    mgr;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "civic_synthesis_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.mgr.load(TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, fadeMs: 600 });
          }
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, fadeMs: 400 });
      }
    }
    playSfx(key, rate = 1) {
      this.mgr.unlock();
      if (!this.loaded) {
        this.unlockAndStartBgm();
        return;
      }
      this.mgr.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      const next = this.mgr.toggleMute();
      return next;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var civicAudio = new CivicAudio();

  // src/state/GameController.ts
  var DEFAULT_SAVE = { bestByScenario: {} };
  var GameController = class extends eventemitter3_default {
    screen = "title";
    scenarioIndex = 0;
    paused = false;
    slots = {
      claim: { role: "claim", snippetId: null, sourceId: null, isStrongFit: false },
      evidence: { role: "evidence", snippetId: null, sourceId: null, isStrongFit: false },
      counterclaim: { role: "counterclaim", snippetId: null, sourceId: null, isStrongFit: false }
    };
    activeTargetSlot = "claim";
    selectedSnippetId = null;
    approval = 24;
    bonusApproval = 0;
    credibilityTokens = 3;
    maxCredibilityTokens = 3;
    timeRemaining = 120;
    contradictionResolved = false;
    contradictionModalOpen = false;
    contradictionFeedback = null;
    activeObjection = null;
    objectionsTriggered = 0;
    objectionsCleared = 0;
    nextObjectionTimer = 26;
    floorDominance = {
      active: false,
      completed: false,
      timeRemaining: 10,
      totalDuration: 10,
      currentPromptIndex: 0,
      hits: 0,
      bonusEarned: 0
    };
    advisorMessage = "Select evidence snippets from at least 3 distinct sources to build your Claim \u2192 Evidence \u2192 Counterclaim pitch.";
    advisorTone = "neutral";
    helpOpen = false;
    savedProgress = { ...DEFAULT_SAVE };
    constructor() {
      super();
      void loadState("civic_synthesis_progress_v1", DEFAULT_SAVE).then((loaded) => {
        if (loaded && typeof loaded === "object" && loaded.bestByScenario) {
          this.savedProgress = loaded;
          this.emitUpdate();
        }
      });
    }
    get scenario() {
      return SCENARIOS[this.scenarioIndex] ?? SCENARIOS[0];
    }
    getSnippetById(id) {
      if (!id) return null;
      for (const src of this.scenario.sources) {
        const found = src.snippets.find((s) => s.id === id);
        if (found) return found;
      }
      return null;
    }
    getLinkedSources() {
      const set = /* @__PURE__ */ new Set();
      ["claim", "evidence", "counterclaim"].forEach((role) => {
        const s = this.slots[role].sourceId;
        if (s) set.add(s);
      });
      if (this.contradictionResolved) {
        set.add(this.scenario.contradiction.sourceA);
        set.add(this.scenario.contradiction.sourceB);
      }
      return Array.from(set);
    }
    getActiveLinks() {
      const links = [];
      ["claim", "evidence", "counterclaim"].forEach((role) => {
        const slot = this.slots[role];
        if (slot.sourceId) {
          links.push({
            sourceId: slot.sourceId,
            targetSlot: role,
            colorHex: SOURCE_META[slot.sourceId].color,
            isStrong: slot.isStrongFit
          });
        }
      });
      if (this.contradictionResolved) {
        links.push({
          sourceId: this.scenario.contradiction.sourceA,
          targetSlot: "reconcile",
          colorHex: SOURCE_META[this.scenario.contradiction.sourceA].color,
          isStrong: true
        });
        links.push({
          sourceId: this.scenario.contradiction.sourceB,
          targetSlot: "reconcile",
          colorHex: SOURCE_META[this.scenario.contradiction.sourceB].color,
          isStrong: true
        });
      }
      return links;
    }
    canPresentPitch() {
      const allFilled = Boolean(
        this.slots.claim.snippetId && this.slots.evidence.snippetId && this.slots.counterclaim.snippetId
      );
      return allFilled && this.getLinkedSources().length >= 3;
    }
    startScenario(index = this.scenarioIndex) {
      civicAudio.unlockAndStartBgm();
      this.scenarioIndex = (index % SCENARIOS.length + SCENARIOS.length) % SCENARIOS.length;
      this.screen = "playing";
      this.paused = false;
      this.slots = {
        claim: { role: "claim", snippetId: null, sourceId: null, isStrongFit: false },
        evidence: { role: "evidence", snippetId: null, sourceId: null, isStrongFit: false },
        counterclaim: { role: "counterclaim", snippetId: null, sourceId: null, isStrongFit: false }
      };
      this.activeTargetSlot = "claim";
      this.selectedSnippetId = null;
      this.bonusApproval = 0;
      this.credibilityTokens = this.maxCredibilityTokens;
      this.timeRemaining = this.scenario.durationSeconds;
      this.contradictionResolved = false;
      this.contradictionModalOpen = false;
      this.contradictionFeedback = null;
      this.activeObjection = null;
      this.objectionsTriggered = 0;
      this.objectionsCleared = 0;
      this.nextObjectionTimer = 28;
      this.floorDominance = {
        active: false,
        completed: false,
        timeRemaining: 10,
        totalDuration: 10,
        currentPromptIndex: 0,
        hits: 0,
        bonusEarned: 0
      };
      this.helpOpen = false;
      this.advisorMessage = "Tap an evidence card from any source to place it into Claim, Evidence, or Counterclaim. Link 3+ distinct sources!";
      this.advisorTone = "neutral";
      this.recomputeApproval();
      civicAudio.playSfx("click");
      this.emit("fx:reset");
      this.emitUpdate();
    }
    setTargetSlot(role) {
      if (this.screen !== "playing") return;
      this.activeTargetSlot = role;
      civicAudio.playSfx("click", 1.08);
      this.emitUpdate();
    }
    clearSlot(role) {
      if (this.screen !== "playing" || this.floorDominance.active) return;
      if (!this.slots[role].snippetId) {
        this.setTargetSlot(role);
        return;
      }
      this.slots[role] = { role, snippetId: null, sourceId: null, isStrongFit: false };
      this.activeTargetSlot = role;
      this.recomputeApproval();
      civicAudio.playSfx("click", 0.85);
      this.emitUpdate();
    }
    selectSnippet(snippetId) {
      if (this.screen !== "playing" || this.floorDominance.active || this.activeObjection) return;
      const snippet = this.getSnippetById(snippetId);
      if (!snippet) return;
      ["claim", "evidence", "counterclaim"].forEach((r) => {
        if (this.slots[r].snippetId === snippetId) {
          this.slots[r] = { role: r, snippetId: null, sourceId: null, isStrongFit: false };
        }
      });
      let target = this.activeTargetSlot;
      if (this.slots[target].snippetId !== null) {
        if (this.slots[snippet.bestRole].snippetId === null) {
          target = snippet.bestRole;
        } else {
          const firstEmpty = ["claim", "evidence", "counterclaim"].find(
            (r) => this.slots[r].snippetId === null
          );
          if (firstEmpty) target = firstEmpty;
        }
      }
      const isStrongFit = snippet.bestRole === target;
      this.slots[target] = {
        role: target,
        snippetId: snippet.id,
        sourceId: snippet.sourceId,
        isStrongFit
      };
      this.selectedSnippetId = snippet.id;
      const nextEmpty = ["claim", "evidence", "counterclaim"].find(
        (r) => this.slots[r].snippetId === null
      );
      if (nextEmpty) {
        this.activeTargetSlot = nextEmpty;
      }
      this.advisorMessage = snippet.fitFeedback[target];
      this.advisorTone = isStrongFit ? "positive" : "warning";
      this.recomputeApproval();
      civicAudio.playSfx("link", isStrongFit ? 1.05 : 0.88);
      this.emit("fx:link", { sourceId: snippet.sourceId, role: target, isStrong: isStrongFit });
      this.checkFloorDominanceTrigger();
      this.emitUpdate();
    }
    openContradictionModal() {
      if (this.screen !== "playing" || this.contradictionResolved || this.floorDominance.active) return;
      this.contradictionModalOpen = true;
      this.contradictionFeedback = null;
      civicAudio.playSfx("click");
      this.emitUpdate();
    }
    closeContradictionModal() {
      this.contradictionModalOpen = false;
      this.emitUpdate();
    }
    resolveContradictionChoice(optionId) {
      if (this.screen !== "playing" || this.contradictionResolved) return;
      const opt = this.scenario.contradiction.options.find((o) => o.id === optionId);
      if (!opt) return;
      if (opt.isTransparent) {
        this.contradictionResolved = true;
        this.contradictionModalOpen = false;
        this.contradictionFeedback = opt.feedback;
        this.bonusApproval += 16;
        this.advisorMessage = opt.feedback;
        this.advisorTone = "positive";
        this.recomputeApproval();
        civicAudio.playSfx("reconcile");
        this.emit("fx:reconcile", {
          sourceA: this.scenario.contradiction.sourceA,
          sourceB: this.scenario.contradiction.sourceB
        });
        this.checkFloorDominanceTrigger();
      } else {
        this.bonusApproval = Math.max(-15, this.bonusApproval - 5);
        this.contradictionFeedback = opt.feedback + " (-5% Approval \u2014 try a transparent synthesis!)";
        this.advisorMessage = opt.feedback;
        this.advisorTone = "warning";
        this.recomputeApproval();
        civicAudio.playSfx("error");
      }
      this.emitUpdate();
    }
    checkFloorDominanceTrigger() {
      if (this.floorDominance.completed || this.floorDominance.active) return;
      const allSlotsFilled = Boolean(
        this.slots.claim.snippetId && this.slots.evidence.snippetId && this.slots.counterclaim.snippetId
      );
      const linkedCount = this.getLinkedSources().length;
      if (allSlotsFilled && linkedCount >= 4) {
        this.startFloorDominance();
      }
    }
    startFloorDominance() {
      this.activeObjection = null;
      this.contradictionModalOpen = false;
      this.floorDominance = {
        active: true,
        completed: false,
        timeRemaining: 10,
        totalDuration: 10,
        currentPromptIndex: 0,
        hits: 0,
        bonusEarned: 0
      };
      this.advisorMessage = "FLOOR DOMINANCE! All 4 sources linked \u2014 rapid-fire rebut rival policies for 10 seconds!";
      this.advisorTone = "positive";
      civicAudio.playSfx("dominance");
      this.emit("fx:dominanceStart");
      this.emitUpdate();
    }
    answerRebuttal(optionIndex) {
      if (!this.floorDominance.active) return;
      const prompts = this.scenario.rebuttals;
      const current = prompts[this.floorDominance.currentPromptIndex % prompts.length];
      const opt = current?.options[optionIndex];
      if (!opt) return;
      if (opt.isStrong) {
        this.floorDominance.hits += 1;
        this.floorDominance.bonusEarned += 6;
        this.bonusApproval += 6;
        this.recomputeApproval();
        civicAudio.playSfx("rebuttalHit", 1 + Math.min(0.35, this.floorDominance.hits * 0.08));
        this.emit("fx:rebuttalHit", { sourceId: opt.sourceId });
      } else {
        civicAudio.playSfx("error", 0.95);
      }
      this.floorDominance.currentPromptIndex += 1;
      if (this.floorDominance.currentPromptIndex >= prompts.length) {
        this.endFloorDominance();
      } else {
        this.emitUpdate();
      }
    }
    endFloorDominance() {
      this.floorDominance.active = false;
      this.floorDominance.completed = true;
      this.advisorMessage = `Floor Dominance complete! +${this.floorDominance.bonusEarned}% Approval from ${this.floorDominance.hits} rapid rebuttals. Ready to present!`;
      this.advisorTone = "positive";
      this.emit("fx:dominanceEnd");
      this.emitUpdate();
    }
    triggerObjectionNow() {
      if (this.screen !== "playing" || this.activeObjection || this.floorDominance.active) return;
      const pool = this.scenario.objections;
      if (this.objectionsTriggered >= pool.length) return;
      const obj = pool[this.objectionsTriggered];
      this.objectionsTriggered += 1;
      this.contradictionModalOpen = false;
      this.activeObjection = {
        objection: obj,
        timeRemaining: 16,
        totalDuration: 16
      };
      this.advisorMessage = `OBJECTION! ${obj.speaker} challenges a gap in your citations!`;
      this.advisorTone = "warning";
      civicAudio.playSfx("gavel");
      this.emit("fx:gavel");
      this.emitUpdate();
    }
    resolveObjection(mode) {
      if (!this.activeObjection) return;
      const obj = this.activeObjection.objection;
      if (mode === "defend_token") {
        if (this.credibilityTokens <= 0) {
          civicAudio.playSfx("error");
          return;
        }
        this.credibilityTokens -= 1;
        this.objectionsCleared += 1;
        this.bonusApproval += 6;
        this.advisorMessage = `${obj.defendUnderFireLine} (+6% Poise, 1 Credibility Token used)`;
        this.advisorTone = "positive";
        this.activeObjection = null;
        this.recomputeApproval();
        civicAudio.playSfx("token");
        this.emit("fx:tokenDefend");
        this.emitUpdate();
        return;
      }
      if (mode === "cite") {
        const hasSource = this.getLinkedSources().includes(obj.requiredSource);
        this.objectionsCleared += 1;
        const gain = hasSource ? 10 : 6;
        this.bonusApproval += gain;
        this.advisorMessage = hasSource ? `Cited linked ${SOURCE_META[obj.requiredSource].name}! Committee convinced (+${gain}% Approval).` : `Good rebuttal citing ${SOURCE_META[obj.requiredSource].name} (+${gain}% Approval).`;
        this.advisorTone = "positive";
        this.activeObjection = null;
        this.recomputeApproval();
        civicAudio.playSfx("link", 1.15);
        this.emit("fx:link", { sourceId: obj.requiredSource, role: "evidence", isStrong: true });
        this.emitUpdate();
        return;
      }
      this.bonusApproval -= 10;
      this.advisorMessage = `${obj.speaker} was unconvinced by that vague answer (-10% Approval).`;
      this.advisorTone = "warning";
      this.activeObjection = null;
      this.recomputeApproval();
      civicAudio.playSfx("error");
      this.emitUpdate();
    }
    presentPolicyPitch() {
      if (this.screen !== "playing" || this.floorDominance.active) return;
      if (!this.canPresentPitch()) {
        this.advisorMessage = "Fill Claim, Evidence, and Counterclaim using at least 3 distinct sources before presenting!";
        this.advisorTone = "warning";
        civicAudio.playSfx("error");
        this.emitUpdate();
        return;
      }
      if (this.timeRemaining > 20) {
        this.bonusApproval += 4;
      }
      this.recomputeApproval();
      this.finishSession();
    }
    finishSession() {
      this.screen = "gameover";
      this.activeObjection = null;
      this.contradictionModalOpen = false;
      this.floorDominance.active = false;
      const passed = this.approval >= this.scenario.passThreshold;
      const rank = this.computeRank();
      const prev = this.savedProgress.bestByScenario[this.scenario.id];
      if (!prev || this.approval > prev.approval) {
        this.savedProgress.bestByScenario[this.scenario.id] = {
          approval: this.approval,
          rank
        };
        void saveState("civic_synthesis_progress_v1", this.savedProgress);
      }
      civicAudio.playSfx(passed ? "victory" : "defeat");
      this.emit("fx:gameover", { passed });
      this.emitUpdate();
    }
    recomputeApproval() {
      let base = 18;
      ["claim", "evidence", "counterclaim"].forEach((role) => {
        const slot = this.slots[role];
        if (slot.snippetId) {
          base += slot.isStrongFit ? 16 : 9;
        }
      });
      const distinctCount = this.getLinkedSources().length;
      if (distinctCount >= 3) base += 8;
      if (distinctCount >= 4) base += 6;
      this.approval = Math.max(0, Math.min(100, Math.round(base + this.bonusApproval)));
    }
    computeRank() {
      if (this.approval >= 95) return "Master Synthesizer";
      if (this.approval >= 85) return "Floor Chair";
      if (this.approval >= this.scenario.passThreshold) return "Policy Envoy";
      return "Junior Briefer";
    }
    step(dtSeconds) {
      if (this.screen !== "playing" || this.paused) return;
      const dt = Math.max(0, Math.min(dtSeconds, 0.25));
      if (this.floorDominance.active) {
        this.floorDominance.timeRemaining = Math.max(0, this.floorDominance.timeRemaining - dt);
        if (this.floorDominance.timeRemaining <= 0) {
          this.endFloorDominance();
        } else {
          this.emit("tick");
        }
        return;
      }
      if (this.activeObjection) {
        this.activeObjection.timeRemaining = Math.max(0, this.activeObjection.timeRemaining - dt);
        if (this.activeObjection.timeRemaining <= 0) {
          this.bonusApproval -= 12;
          this.advisorMessage = `${this.activeObjection.objection.speaker}'s objection went unanswered (-12% Approval)!`;
          this.advisorTone = "warning";
          this.activeObjection = null;
          this.recomputeApproval();
          civicAudio.playSfx("error");
          this.emitUpdate();
        } else {
          this.emit("tick");
        }
        return;
      }
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      this.nextObjectionTimer -= dt;
      if (this.nextObjectionTimer <= 0 && this.objectionsTriggered < this.scenario.objections.length && this.timeRemaining > 18) {
        this.nextObjectionTimer = 38;
        this.triggerObjectionNow();
        return;
      }
      if (this.timeRemaining <= 0) {
        this.finishSession();
        return;
      }
      this.emit("tick");
    }
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / 0.1));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.step(dt);
      }
      this.emitUpdate();
    }
    toggleHelp() {
      this.helpOpen = !this.helpOpen;
      civicAudio.playSfx("click");
      this.emitUpdate();
    }
    toggleMute() {
      civicAudio.toggleMute();
      this.emitUpdate();
    }
    getSnapshot() {
      return {
        screen: this.screen,
        scenarioIndex: this.scenarioIndex,
        scenarioId: this.scenario.id,
        score: this.approval,
        approval: this.approval,
        passThreshold: this.scenario.passThreshold,
        lives: this.credibilityTokens,
        credibilityTokens: this.credibilityTokens,
        maxCredibilityTokens: this.maxCredibilityTokens,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        sourcesLinked: this.getLinkedSources(),
        contradictionResolved: this.contradictionResolved,
        objectionsCleared: this.objectionsCleared,
        floorDominanceHits: this.floorDominance.hits,
        passed: this.approval >= this.scenario.passThreshold,
        rank: this.computeRank(),
        player: {
          activeTargetSlot: this.activeTargetSlot,
          selectedSnippetId: this.selectedSnippetId,
          muted: civicAudio.isMuted()
        }
      };
    }
    emitUpdate() {
      this.emit("update", this.getSnapshot());
    }
  };

  // src/scenes/TableScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var TableScene = class extends import_phaser.default.Scene {
    controller;
    bgImage;
    emblemWatermark;
    gavelSprite;
    sealBurstSprite;
    linkGraphics;
    fxGraphics;
    sparks = [];
    shockwaves = [];
    elapsed = 0;
    dominanceGlow = 0;
    boundResize;
    boundHandlers = [];
    constructor() {
      super({ key: "TableScene" });
    }
    init(data) {
      if (data?.controller) {
        this.controller = data.controller;
      }
      this.sparks = [];
      this.shockwaves = [];
      this.elapsed = 0;
      this.dominanceGlow = 0;
    }
    preload() {
      if (!this.textures.exists("briefing_table")) {
        this.load.image("briefing_table", "assets/backgrounds/briefing_table.png");
      }
      if (!this.textures.exists("gavel")) {
        this.load.image("gavel", "assets/sprites/gavel.png");
      }
      if (!this.textures.exists("credibility_seal")) {
        this.load.image("credibility_seal", "assets/sprites/credibility_seal.png");
      }
      if (!this.textures.exists("committee_emblem")) {
        this.load.image("committee_emblem", "assets/sprites/committee_emblem.png");
      }
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgImage = this.add.image(w / 2, h / 2, "briefing_table").setDepth(0);
      this.emblemWatermark = this.add.image(w / 2, h / 2, "committee_emblem").setDepth(1).setAlpha(0.11);
      this.linkGraphics = this.add.graphics().setDepth(3);
      this.fxGraphics = this.add.graphics().setDepth(6);
      this.gavelSprite = this.add.image(w / 2, h / 2, "gavel").setDepth(8).setAlpha(0).setScale(0.5);
      this.sealBurstSprite = this.add.image(w / 2, h / 2, "credibility_seal").setDepth(8).setAlpha(0).setScale(0.45);
      this.layoutScene(w, h);
      this.boundResize = () => {
        this.layoutScene(this.scale.width, this.scale.height);
      };
      this.scale.on("resize", this.boundResize);
      if (this.controller) {
        this.bindControllerEvent("fx:link", (payload) => {
          const pt = this.getSlotAnchor(payload.role);
          const color = import_phaser.default.Display.Color.HexStringToColor(SOURCE_META[payload.sourceId].color).color;
          this.spawnBurst(pt.x, pt.y, color, payload.isStrong ? 18 : 10);
          this.shockwaves.push({ x: pt.x, y: pt.y, radius: 12, maxRadius: 95, alpha: 0.85, color });
        });
        this.bindControllerEvent("fx:reconcile", () => {
          const cx = this.scale.width / 2;
          const cy = this.scale.height * 0.62;
          this.spawnBurst(cx, cy, 3462041, 28);
          this.shockwaves.push({ x: cx, y: cy, radius: 18, maxRadius: 180, alpha: 0.9, color: 3462041 });
        });
        this.bindControllerEvent("fx:gavel", () => {
          this.playGavelSlam(16096779);
        });
        this.bindControllerEvent("fx:tokenDefend", () => {
          const cx = this.scale.width / 2;
          const cy = this.scale.height / 2;
          this.sealBurstSprite.setPosition(cx, cy).setAlpha(0.95).setScale(0.32).setRotation(-0.2);
          this.tweens.add({
            targets: this.sealBurstSprite,
            scale: 0.62,
            alpha: 0,
            rotation: 0.08,
            duration: 620,
            ease: "Cubic.easeOut"
          });
          this.spawnBurst(cx, cy, 16498468, 24);
          this.shockwaves.push({ x: cx, y: cy, radius: 20, maxRadius: 170, alpha: 0.9, color: 16498468 });
        });
        this.bindControllerEvent("fx:dominanceStart", () => {
          const cx = this.scale.width / 2;
          const cy = this.scale.height / 2;
          this.spawnBurst(cx, cy, 16436245, 36);
          this.shockwaves.push({ x: cx, y: cy, radius: 25, maxRadius: Math.max(cx, cy), alpha: 0.95, color: 16436245 });
        });
        this.bindControllerEvent("fx:rebuttalHit", (payload) => {
          const cx = this.scale.width / 2;
          const cy = this.scale.height / 2;
          const color = import_phaser.default.Display.Color.HexStringToColor(SOURCE_META[payload.sourceId].color).color;
          this.spawnBurst(cx, cy, color, 20);
          this.shockwaves.push({ x: cx, y: cy, radius: 15, maxRadius: 150, alpha: 0.85, color: 16436245 });
        });
        this.bindControllerEvent("fx:gameover", (payload) => {
          this.playGavelSlam(payload.passed ? 3462041 : 16281969);
        });
      }
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
        if (this.controller) {
          for (const hnd of this.boundHandlers) {
            this.controller.off(hnd.event, hnd.fn);
          }
        }
        this.boundHandlers = [];
      });
    }
    bindControllerEvent(event, fn) {
      this.controller.on(event, fn);
      this.boundHandlers.push({ event, fn });
    }
    playGavelSlam(ringColor) {
      const cx = this.scale.width / 2;
      const cy = this.scale.height * 0.44;
      this.gavelSprite.setPosition(cx + 24, cy - 28).setAlpha(0.95).setScale(0.68).setRotation(-0.45);
      this.tweens.killTweensOf(this.gavelSprite);
      this.tweens.add({
        targets: this.gavelSprite,
        x: cx,
        y: cy,
        rotation: 0.08,
        scale: 0.56,
        duration: 140,
        ease: "Back.easeIn",
        onComplete: () => {
          this.cameras.main.shake(160, 5e-3);
          this.shockwaves.push({ x: cx, y: cy, radius: 18, maxRadius: 190, alpha: 0.9, color: ringColor });
          this.spawnBurst(cx, cy, ringColor, 20);
          this.tweens.add({
            targets: this.gavelSprite,
            alpha: 0,
            scale: 0.64,
            delay: 180,
            duration: 360,
            ease: "Quad.easeOut"
          });
        }
      });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 75 + Math.random() * 170;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
          radius: 2 + Math.random() * 2.8
        });
      }
    }
    layoutScene(w, h) {
      if (!this.bgImage) return;
      this.bgImage.setPosition(w / 2, h / 2);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const coverScale = Math.max(scaleX, scaleY);
      this.bgImage.setScale(coverScale);
      const emblemSize = Math.min(w, h) * 0.42;
      this.emblemWatermark.setPosition(w / 2, h / 2).setDisplaySize(emblemSize, emblemSize);
    }
    getSourceAnchor(sourceId) {
      const el = document.querySelector(`[data-source-card="${sourceId}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          const isLeft = r.left + r.width / 2 < window.innerWidth / 2;
          return {
            x: isLeft ? r.right - 4 : r.left + 4,
            y: r.top + r.height * 0.5
          };
        }
      }
      const w = this.scale.width;
      const h = this.scale.height;
      switch (sourceId) {
        case "science":
          return { x: w * 0.24, y: h * 0.34 };
        case "interview":
          return { x: w * 0.24, y: h * 0.72 };
        case "cost":
          return { x: w * 0.76, y: h * 0.34 };
        case "case_study":
          return { x: w * 0.76, y: h * 0.72 };
      }
    }
    getSlotAnchor(target) {
      const el = document.querySelector(`[data-pitch-slot="${target}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }
      }
      const w = this.scale.width;
      const h = this.scale.height;
      if (target === "claim") return { x: w * 0.5, y: h * 0.33 };
      if (target === "evidence") return { x: w * 0.5, y: h * 0.49 };
      if (target === "counterclaim") return { x: w * 0.5, y: h * 0.65 };
      return { x: w * 0.5, y: h * 0.78 };
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      if (this.controller) {
        this.controller.step(dt);
      }
      const breathe = 0.095 + Math.sin(this.elapsed * 1.1) * 0.02;
      const domActive = Boolean(this.controller?.floorDominance.active);
      this.dominanceGlow = import_phaser.default.Math.Linear(this.dominanceGlow, domActive ? 1 : 0, dt * 5);
      this.emblemWatermark.setAlpha(breathe + this.dominanceGlow * 0.16);
      this.emblemWatermark.setRotation(Math.sin(this.elapsed * 0.3) * 0.03);
      this.drawLinks();
      this.updateAndDrawFx(dt);
    }
    drawLinks() {
      const g = this.linkGraphics;
      g.clear();
      if (!this.controller) return;
      if (this.controller.screen === "title") {
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;
        const previewSources = ["science", "interview", "cost", "case_study"];
        previewSources.forEach((src, idx) => {
          const a = this.getSourceAnchor(src);
          const color = import_phaser.default.Display.Color.HexStringToColor(SOURCE_META[src].color).color;
          this.drawGlowCurve(g, a.x, a.y, cx, cy, color, 0.25, idx * 0.7);
        });
        return;
      }
      const links = this.controller.getActiveLinks();
      links.forEach((link, idx) => {
        const start = this.getSourceAnchor(link.sourceId);
        const end = this.getSlotAnchor(link.targetSlot);
        const color = import_phaser.default.Display.Color.HexStringToColor(link.colorHex).color;
        this.drawGlowCurve(g, start.x, start.y, end.x, end.y, color, link.isStrong ? 0.85 : 0.45, idx * 0.55);
      });
      const c = this.controller.scenario.contradiction;
      const pA = this.getSourceAnchor(c.sourceA);
      const pB = this.getSourceAnchor(c.sourceB);
      if (!this.controller.contradictionResolved) {
        const pulse = 0.35 + 0.25 * Math.sin(this.elapsed * 5.2);
        g.lineStyle(2.5, 16347926, pulse);
        g.beginPath();
        g.moveTo(pA.x, pA.y);
        const midX = (pA.x + pB.x) / 2;
        const midY = (pA.y + pB.y) / 2 + Math.sin(this.elapsed * 7) * 6;
        g.lineTo(midX, midY);
        g.lineTo(pB.x, pB.y);
        g.strokePath();
      }
      if (this.dominanceGlow > 0.02) {
        const w = this.scale.width;
        const h = this.scale.height;
        const pulse = 0.5 + 0.35 * Math.sin(this.elapsed * 8);
        g.lineStyle(6, 16436245, this.dominanceGlow * pulse * 0.65);
        g.strokeRect(10, 10, w - 20, h - 20);
      }
    }
    drawGlowCurve(g, x1, y1, x2, y2, color, strength, phaseOffset) {
      const cx1 = import_phaser.default.Math.Linear(x1, x2, 0.45);
      const cy1 = y1;
      const cx2 = import_phaser.default.Math.Linear(x1, x2, 0.55);
      const cy2 = y2;
      const curve = new import_phaser.default.Curves.CubicBezier(
        new import_phaser.default.Math.Vector2(x1, y1),
        new import_phaser.default.Math.Vector2(cx1, cy1),
        new import_phaser.default.Math.Vector2(cx2, cy2),
        new import_phaser.default.Math.Vector2(x2, y2)
      );
      g.lineStyle(9, color, strength * 0.22);
      curve.draw(g, 28);
      g.lineStyle(2.8, color, strength * 0.88);
      curve.draw(g, 28);
      const t = (this.elapsed * 0.55 + phaseOffset) % 1;
      const pt = curve.getPoint(t);
      g.fillStyle(16777215, strength * 0.9);
      g.fillCircle(pt.x, pt.y, 4);
      g.fillStyle(color, strength * 0.55);
      g.fillCircle(pt.x, pt.y, 8.5);
    }
    updateAndDrawFx(dt) {
      const g = this.fxGraphics;
      g.clear();
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 7);
        sw.alpha -= dt * 1.75;
        if (sw.alpha <= 0.02) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        g.lineStyle(3.5, sw.color, sw.alpha);
        g.strokeCircle(sw.x, sw.y, sw.radius);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        const a = 1 - sp.life / sp.maxLife;
        g.fillStyle(sp.color, a);
        g.fillCircle(sp.x, sp.y, sp.radius * a);
      }
    }
  };

  // src/ui/HudOverlay.ts
  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}:${rem.toString().padStart(2, "0")}`;
  }
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var HudOverlay = class {
    root;
    controller;
    constructor(root, controller) {
      this.root = root;
      this.controller = controller;
      this.root.addEventListener("click", (e) => this.handleClick(e));
      this.controller.on("update", () => this.render());
      this.controller.on("tick", () => this.updateTimersOnly());
      window.addEventListener("resize", () => this.syncSvgLinks());
      this.render();
    }
    handleClick(e) {
      const target = e.target?.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      switch (action) {
        case "start-game": {
          const idx = target.dataset.scenario ? Number(target.dataset.scenario) : this.controller.scenarioIndex;
          this.controller.startScenario(idx);
          break;
        }
        case "select-scenario-title": {
          const idx = Number(target.dataset.scenario ?? 0);
          this.controller.scenarioIndex = idx;
          this.render();
          break;
        }
        case "select-snippet": {
          const id = target.dataset.snippetId;
          if (id) this.controller.selectSnippet(id);
          break;
        }
        case "focus-slot": {
          const role = target.dataset.role;
          if (role) this.controller.setTargetSlot(role);
          break;
        }
        case "clear-slot": {
          e.stopPropagation();
          const role = target.dataset.role;
          if (role) this.controller.clearSlot(role);
          break;
        }
        case "open-contradiction":
          this.controller.openContradictionModal();
          break;
        case "close-contradiction":
          this.controller.closeContradictionModal();
          break;
        case "choose-contradiction": {
          const optId = target.dataset.optionId;
          if (optId) this.controller.resolveContradictionChoice(optId);
          break;
        }
        case "resolve-objection": {
          const mode = target.dataset.mode;
          if (mode) this.controller.resolveObjection(mode);
          break;
        }
        case "answer-rebuttal": {
          const idx = Number(target.dataset.optIndex ?? -1);
          if (idx >= 0) this.controller.answerRebuttal(idx);
          break;
        }
        case "present-pitch":
          this.controller.presentPolicyPitch();
          break;
        case "toggle-mute":
          this.controller.toggleMute();
          break;
        case "toggle-help":
          this.controller.toggleHelp();
          break;
        case "next-scenario":
          this.controller.startScenario(this.controller.scenarioIndex + 1);
          break;
        case "replay-scenario":
          this.controller.startScenario(this.controller.scenarioIndex);
          break;
        case "return-title":
          this.controller.screen = "title";
          this.controller.emitUpdate();
          break;
      }
    }
    updateTimersOnly() {
      const mainTimer = this.root.querySelector('[data-live-timer="main"]');
      if (mainTimer) {
        mainTimer.textContent = formatTime(this.controller.timeRemaining);
        mainTimer.classList.toggle("timer-warn", this.controller.timeRemaining <= 30 && this.controller.timeRemaining > 15);
        mainTimer.classList.toggle("timer-danger", this.controller.timeRemaining <= 15);
      }
      const objBar = this.root.querySelector('[data-live-timer="objection-bar"]');
      const objText = this.root.querySelector('[data-live-timer="objection-text"]');
      if (this.controller.activeObjection && objBar && objText) {
        const pct = Math.max(0, this.controller.activeObjection.timeRemaining / this.controller.activeObjection.totalDuration * 100);
        objBar.style.width = `${pct}%`;
        objText.textContent = `${Math.ceil(this.controller.activeObjection.timeRemaining)}s`;
      }
      const domBar = this.root.querySelector('[data-live-timer="dominance-bar"]');
      const domText = this.root.querySelector('[data-live-timer="dominance-text"]');
      if (this.controller.floorDominance.active && domBar && domText) {
        const pct = Math.max(0, this.controller.floorDominance.timeRemaining / this.controller.floorDominance.totalDuration * 100);
        domBar.style.width = `${pct}%`;
        domText.textContent = `${this.controller.floorDominance.timeRemaining.toFixed(1)}s`;
      }
    }
    render() {
      const screen = this.controller.screen;
      if (screen === "title") {
        this.root.innerHTML = this.renderTitleScreen();
        return;
      }
      if (screen === "gameover") {
        this.root.innerHTML = this.renderGameOverScreen();
        return;
      }
      this.root.innerHTML = this.renderGameplayScreen();
      requestAnimationFrame(() => this.syncSvgLinks());
    }
    syncSvgLinks() {
      const svg = this.root.querySelector(".synthesis-svg");
      if (!svg || this.controller.screen !== "playing") return;
      const links = this.controller.getActiveLinks();
      const parts = [];
      for (const link of links) {
        const srcEl = this.root.querySelector(`[data-source-card="${link.sourceId}"]`);
        const slotEl = this.root.querySelector(`[data-pitch-slot="${link.targetSlot}"]`);
        if (!srcEl || !slotEl) continue;
        const sr = srcEl.getBoundingClientRect();
        const tr = slotEl.getBoundingClientRect();
        if (sr.width === 0 || tr.width === 0) continue;
        const isLeft = sr.left + sr.width / 2 < tr.left + tr.width / 2;
        const x1 = isLeft ? sr.right : sr.left;
        const y1 = sr.top + sr.height * 0.5;
        const x2 = isLeft ? tr.left : tr.right;
        const y2 = tr.top + tr.height * 0.5;
        const mx = (x1 + x2) / 2;
        const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        parts.push(`<path class="synth-beam-glow" d="${d}" stroke="${link.colorHex}" />`);
        parts.push(`<path class="synth-beam-core" d="${d}" stroke="${link.colorHex}" />`);
        parts.push(`<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${link.colorHex}" stroke="#ffffff" stroke-width="1.5" />`);
        parts.push(`<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4.5" fill="${link.colorHex}" stroke="#ffffff" stroke-width="1.5" />`);
      }
      svg.innerHTML = parts.join("");
    }
    renderTitleScreen() {
      const selected = this.controller.scenario;
      const scenarioCards = SCENARIOS.map((sc, idx) => {
        const isSelected = idx === this.controller.scenarioIndex;
        const saved = this.controller.savedProgress.bestByScenario[sc.id];
        return `
        <button class="title-bill-btn ${isSelected ? "active" : ""}" data-action="select-scenario-title" data-scenario="${idx}">
          <span class="bill-tag">${escapeHtml(sc.billNumber)}</span>
          <span class="bill-name">${escapeHtml(sc.title)}</span>
          <span class="bill-best">${saved ? `Best: ${saved.approval}% \xB7 ${escapeHtml(saved.rank)}` : "New Briefing"}</span>
        </button>
      `;
      }).join("");
      return `
      <div class="overlay-screen title-screen">
        <div class="title-card">
          <div class="title-header">
            <img class="title-emblem" src="assets/sprites/committee_emblem.png" alt="Parliament Crest" />
            <div>
              <div class="title-eyebrow">YOUTH PARLIAMENT BRIEFING ROOM</div>
              <h1 class="title-heading">Civic Synthesis Table</h1>
              <p class="title-sub">Weave 4 sources into a unified Claim \u2192 Evidence \u2192 Counterclaim pitch, reconcile conflicting data, and win Committee Approval.</p>
            </div>
          </div>

          <div class="title-steps">
            <div class="step-pill"><span class="step-num">1</span> Link 3+ distinct sources</div>
            <div class="step-pill"><span class="step-num">2</span> Reconcile the contradiction</div>
            <div class="step-pill"><span class="step-num">3</span> Defend objections &amp; trigger 4-source Floor Dominance</div>
          </div>

          <div class="title-bills-grid">${scenarioCards}</div>

          <div class="title-footer">
            <div class="selected-brief-note">Selected: <strong>${escapeHtml(selected.title)}</strong> (Goal: ${selected.passThreshold}% Approval)</div>
            <button class="btn-primary btn-start" data-action="start-game" data-scenario="${this.controller.scenarioIndex}">
              Begin Briefing
            </button>
          </div>
        </div>
      </div>
    `;
    }
    renderGameplayScreen() {
      const sc = this.controller.scenario;
      const linked = this.controller.getLinkedSources();
      const approval = this.controller.approval;
      const threshold = sc.passThreshold;
      const canPresent = this.controller.canPresentPitch();
      const isMuted = this.controller.getSnapshot().player.muted;
      const leftSources = sc.sources.filter((s) => s.id === "science" || s.id === "interview");
      const rightSources = sc.sources.filter((s) => s.id === "cost" || s.id === "case_study");
      const tokensHtml = Array.from({ length: this.controller.maxCredibilityTokens }).map((_, i) => {
        const active = i < this.controller.credibilityTokens;
        return `<img class="token-icon ${active ? "" : "spent"}" src="assets/sprites/credibility_seal.png" alt="Credibility Token" />`;
      }).join("");
      const sourcePipsHtml = ["science", "interview", "cost", "case_study"].map((sid) => {
        const isLinked = linked.includes(sid);
        const meta = SOURCE_META[sid];
        return `
          <span class="source-pip ${isLinked ? "linked" : ""}" style="--src-color:${meta.color}">
            <span class="pip-dot"></span>${escapeHtml(meta.short)}
          </span>
        `;
      }).join("");
      return `
      <div class="gameplay-shell">
        <header class="top-hud">
          <div class="hud-bill">
            <span class="hud-bill-num">${escapeHtml(sc.billNumber)}</span>
            <span class="hud-bill-title">${escapeHtml(sc.title)}</span>
          </div>

          <div class="hud-approval">
            <div class="hud-label-row">
              <span class="hud-label">COMMITTEE APPROVAL</span>
              <span class="hud-val ${approval >= threshold ? "pass-val" : ""}">${approval}% <small>/ ${threshold}%</small></span>
            </div>
            <div class="approval-track">
              <div class="approval-fill ${approval >= threshold ? "passing" : ""}" style="width:${approval}%"></div>
              <div class="approval-threshold" style="left:${threshold}%" title="Pass Threshold ${threshold}%"></div>
            </div>
          </div>

          <div class="hud-tokens" title="Credibility Tokens: Spend to Defend Under Fire against Committee Objections">
            <span class="hud-label">CREDIBILITY</span>
            <div class="tokens-row">${tokensHtml}</div>
          </div>

          <div class="hud-timer-box">
            <span class="hud-label">TIME</span>
            <span class="hud-timer ${this.controller.timeRemaining <= 15 ? "timer-danger" : this.controller.timeRemaining <= 30 ? "timer-warn" : ""}" data-live-timer="main">${formatTime(this.controller.timeRemaining)}</span>
          </div>

          <div class="hud-controls">
            <button class="hud-icon-btn" data-action="toggle-help" title="How to Play">?</button>
            <button class="hud-icon-btn" data-action="toggle-mute" title="Toggle Audio">${isMuted ? "Muted" : "Sound"}</button>
            <button class="hud-icon-btn" data-action="return-title" title="Switch Bill">Bills</button>
          </div>
        </header>

        <svg class="synthesis-svg" aria-hidden="true"></svg>

        <main class="table-grid">
          <section class="source-col">
            ${leftSources.map((src) => this.renderSourceCard(src)).join("")}
          </section>

          <section class="podium-col">
            <div class="podium-card">
              <div class="podium-header">
                <div class="podium-title-row">
                  <img class="podium-crest" src="assets/sprites/committee_emblem.png" alt="" />
                  <div>
                    <div class="podium-title">Central Policy Pitch</div>
                    <div class="podium-sub">Sources Linked: <strong>${linked.length}/4</strong> ${linked.length < 3 ? "(Min 3 to present)" : linked.length === 3 ? "(Link 4th for Floor Dominance!)" : "\xB7 Floor Dominance Unlocked!"}</div>
                  </div>
                </div>
                <div class="source-pips-row">${sourcePipsHtml}</div>
              </div>

              <div class="pitch-slots">
                ${this.renderPitchSlot("claim", "1. CLAIM", "Core policy stance")}
                ${this.renderPitchSlot("evidence", "2. EVIDENCE", "Data or stakeholder proof")}
                ${this.renderPitchSlot("counterclaim", "3. COUNTERCLAIM", "Address opposition or caveat")}
              </div>

              <div class="reconcile-strip ${this.controller.contradictionResolved ? "resolved" : "pending"}" data-pitch-slot="reconcile">
                ${this.controller.contradictionResolved ? `<div class="reconcile-done">\u2713 Contradiction Reconciled Transparently (+16% Approval \xB7 Both sources linked)</div>` : `<div class="reconcile-alert">
                        <div>
                          <strong>\u26A1 Minor Contradiction Detected</strong>
                          <span>${escapeHtml(sc.contradiction.title)} (${escapeHtml(SOURCE_META[sc.contradiction.sourceA].short)} vs. ${escapeHtml(SOURCE_META[sc.contradiction.sourceB].short)})</span>
                        </div>
                        <button class="btn-reconcile" data-action="open-contradiction">Reconcile (+16%)</button>
                      </div>`}
              </div>

              <div class="advisor-banner tone-${this.controller.advisorTone}">
                ${escapeHtml(this.controller.advisorMessage)}
              </div>

              <div class="podium-actions">
                <button class="btn-primary btn-present ${canPresent ? "ready" : "locked"}" data-action="present-pitch">
                  ${canPresent ? "Present Policy Pitch" : `Link ${Math.max(0, 3 - linked.length)} More Source${3 - linked.length === 1 ? "" : "s"} & Fill All 3 Slots`}
                </button>
              </div>
            </div>
          </section>

          <section class="source-col">
            ${rightSources.map((src) => this.renderSourceCard(src)).join("")}
          </section>
        </main>

        ${this.controller.contradictionModalOpen ? this.renderContradictionModal() : ""}
        ${this.controller.activeObjection ? this.renderObjectionModal() : ""}
        ${this.controller.floorDominance.active ? this.renderFloorDominanceOverlay() : ""}
        ${this.controller.helpOpen ? this.renderHelpModal() : ""}
      </div>
    `;
    }
    renderSourceCard(src) {
      const meta = SOURCE_META[src.id];
      const linkedSources = this.controller.getLinkedSources();
      const isLinked = linkedSources.includes(src.id);
      const isConflictSrc = !this.controller.contradictionResolved && (this.controller.scenario.contradiction.sourceA === src.id || this.controller.scenario.contradiction.sourceB === src.id);
      const chartHtml = src.chartBars ? `<div class="mini-chart">
          ${src.chartBars.map(
        (bar) => `
            <div class="chart-row">
              <span class="chart-lbl">${escapeHtml(bar.label)}</span>
              <div class="chart-bar-track">
                <div class="chart-bar-fill accent-${bar.accent ?? "primary"}" style="width:${bar.value}%"></div>
              </div>
              <span class="chart-val">${escapeHtml(bar.displayValue)}</span>
            </div>
          `
      ).join("")}
        </div>` : "";
      const snippetsHtml = src.snippets.map((sn) => {
        const slottedRole = ["claim", "evidence", "counterclaim"].find(
          (r) => this.controller.slots[r].snippetId === sn.id
        );
        return `
          <button class="snippet-chip ${slottedRole ? "slotted" : ""}" data-action="select-snippet" data-snippet-id="${sn.id}">
            <div class="snippet-chip-top">
              <span class="snippet-title">${escapeHtml(sn.shortLabel)}</span>
              <span class="snippet-badge">${slottedRole ? `In ${slottedRole.toUpperCase()}` : sn.conflictTag && !this.controller.contradictionResolved ? "\u26A1 Caveat" : "+ Slot"}</span>
            </div>
            <div class="snippet-body">${escapeHtml(sn.text)}</div>
          </button>
        `;
      }).join("");
      return `
      <article class="source-card ${isLinked ? "is-linked" : ""}" data-source-card="${src.id}" style="--src-color:${meta.color}; --src-tint:${meta.bgTint}">
        <div class="source-tab-header">
          <span class="source-tab-name">${meta.icon} ${escapeHtml(src.tabTitle)}</span>
          <span class="source-tab-cat">${isConflictSrc ? "\u26A1 Conflict" : isLinked ? "\u2713 Linked" : escapeHtml(src.categoryLabel)}</span>
        </div>
        <p class="source-summary">${escapeHtml(src.summary)}</p>
        ${chartHtml}
        <div class="source-snippets">${snippetsHtml}</div>
        <div class="source-attr">\u2014 ${escapeHtml(src.attribution)}</div>
      </article>
    `;
    }
    renderPitchSlot(role, title, placeholder) {
      const slot = this.controller.slots[role];
      const snippet = this.controller.getSnippetById(slot.snippetId);
      const isTarget = this.controller.activeTargetSlot === role;
      const meta = slot.sourceId ? SOURCE_META[slot.sourceId] : null;
      return `
      <div class="pitch-slot ${isTarget ? "is-target" : ""} ${snippet ? "filled" : "empty"}" data-action="focus-slot" data-role="${role}" data-pitch-slot="${role}" style="${meta ? `--src-color:${meta.color}` : ""}">
        <div class="slot-header">
          <span class="slot-role">${title}</span>
          ${snippet && meta ? `<div class="slot-meta">
                  <span class="slot-src-pill" style="background:${meta.bgTint}; color:${meta.color}; border-color:${meta.color}">${escapeHtml(meta.short)}</span>
                  <span class="slot-fit ${slot.isStrongFit ? "strong" : "weak"}">${slot.isStrongFit ? "Strong Fit" : "Partial Fit"}</span>
                  <button class="slot-clear-btn" data-action="clear-slot" data-role="${role}" title="Remove">\xD7</button>
                </div>` : `<span class="slot-hint">${isTarget ? "Tap a source card to place here" : placeholder}</span>`}
        </div>
        ${snippet ? `<div class="slot-text">${escapeHtml(snippet.text)}</div>` : ""}
      </div>
    `;
    }
    renderContradictionModal() {
      const c = this.controller.scenario.contradiction;
      const mA = SOURCE_META[c.sourceA];
      const mB = SOURCE_META[c.sourceB];
      return `
      <div class="modal-backdrop">
        <div class="modal-panel contradiction-modal">
          <div class="modal-header">
            <div>
              <div class="modal-eyebrow">TRANSPARENT SYNTHESIS CHALLENGE</div>
              <h2 class="modal-title">\u26A1 ${escapeHtml(c.title)}</h2>
            </div>
            <button class="modal-close" data-action="close-contradiction">\xD7</button>
          </div>
          <div class="conflict-compare">
            <div class="conflict-box" style="--src-color:${mA.color}">
              <strong>${mA.icon} ${escapeHtml(mA.name)}</strong>
              <p>${escapeHtml(c.excerptA)}</p>
            </div>
            <div class="conflict-vs">VS</div>
            <div class="conflict-box" style="--src-color:${mB.color}">
              <strong>${mB.icon} ${escapeHtml(mB.name)}</strong>
              <p>${escapeHtml(c.excerptB)}</p>
            </div>
          </div>
          <p class="modal-prompt">${escapeHtml(c.prompt)}</p>
          ${this.controller.contradictionFeedback ? `<div class="modal-feedback">${escapeHtml(this.controller.contradictionFeedback)}</div>` : ""}
          <div class="choice-list">
            ${c.options.map(
        (opt) => `
              <button class="choice-btn" data-action="choose-contradiction" data-option-id="${opt.id}">
                <span class="choice-lbl">${escapeHtml(opt.label)}</span>
                <span class="choice-txt">${escapeHtml(opt.text)}</span>
              </button>
            `
      ).join("")}
          </div>
        </div>
      </div>
    `;
    }
    renderObjectionModal() {
      const active = this.controller.activeObjection;
      if (!active) return "";
      const obj = active.objection;
      const pct = Math.max(0, active.timeRemaining / active.totalDuration * 100);
      const hasTokens = this.controller.credibilityTokens > 0;
      return `
      <div class="modal-backdrop">
        <div class="modal-panel objection-modal">
          <div class="objection-top">
            <img class="objection-gavel" src="assets/sprites/gavel.png" alt="Gavel" />
            <div class="objection-title-wrap">
              <div class="modal-eyebrow objection-eyebrow">COMMITTEE OBJECTION \u2014 DEFEND YOUR BRIEF</div>
              <h2 class="modal-title">${escapeHtml(obj.speaker)} <span class="speaker-role">(${escapeHtml(obj.roleTitle)})</span></h2>
            </div>
            <div class="objection-countdown" data-live-timer="objection-text">${Math.ceil(active.timeRemaining)}s</div>
          </div>
          <div class="countdown-track">
            <div class="countdown-fill objection-fill" data-live-timer="objection-bar" style="width:${pct}%"></div>
          </div>

          <blockquote class="objection-quote">"${escapeHtml(obj.question)}"</blockquote>
          <div class="objection-hint">Tip: ${escapeHtml(obj.missingHint)}</div>

          <div class="choice-list">
            <button class="choice-btn cite-btn" data-action="resolve-objection" data-mode="cite">
              <span class="choice-lbl">Cite Supporting Source (+10% if linked)</span>
              <span class="choice-txt">${escapeHtml(obj.citeOptionText)}</span>
            </button>
            <button class="choice-btn token-btn ${hasTokens ? "" : "disabled"}" data-action="resolve-objection" data-mode="defend_token" ${hasTokens ? "" : "disabled"}>
              <span class="choice-lbl">
                <img class="inline-seal" src="assets/sprites/credibility_seal.png" alt="" />
                Defend Under Fire (Spend 1 Credibility Token \xB7 ${this.controller.credibilityTokens} left)
              </span>
              <span class="choice-txt">${escapeHtml(obj.defendUnderFireLine)}</span>
            </button>
            <button class="choice-btn weak-btn" data-action="resolve-objection" data-mode="weak">
              <span class="choice-lbl">Improvise Without Evidence (Risky)</span>
              <span class="choice-txt">${escapeHtml(obj.weakOptionText)}</span>
            </button>
          </div>
        </div>
      </div>
    `;
    }
    renderFloorDominanceOverlay() {
      const fd = this.controller.floorDominance;
      const prompts = this.controller.scenario.rebuttals;
      const current = prompts[fd.currentPromptIndex % prompts.length];
      const pct = Math.max(0, fd.timeRemaining / fd.totalDuration * 100);
      return `
      <div class="modal-backdrop dominance-backdrop">
        <div class="modal-panel dominance-modal">
          <div class="dominance-header">
            <div>
              <div class="modal-eyebrow dominance-eyebrow">ALL 4 SOURCES LINKED \xB7 RAPID-FIRE REBUTTAL</div>
              <h2 class="modal-title">\u26A1 FLOOR DOMINANCE!</h2>
            </div>
            <div class="dominance-stats">
              <span class="dom-hits">Rebuttals: <strong>${fd.hits}</strong> (+${fd.bonusEarned}%)</span>
              <span class="dom-timer" data-live-timer="dominance-text">${fd.timeRemaining.toFixed(1)}s</span>
            </div>
          </div>

          <div class="countdown-track">
            <div class="countdown-fill dominance-fill" data-live-timer="dominance-bar" style="width:${pct}%"></div>
          </div>

          <div class="rival-attack-box">${escapeHtml(current.rivalAttack)}</div>

          <div class="rebuttal-grid">
            ${current.options.map(
        (opt, i) => `
              <button class="rebuttal-btn" data-action="answer-rebuttal" data-opt-index="${i}" style="--src-color:${SOURCE_META[opt.sourceId].color}">
                <span class="rebuttal-src">${SOURCE_META[opt.sourceId].icon} ${escapeHtml(SOURCE_META[opt.sourceId].short)}</span>
                <span class="rebuttal-txt">${escapeHtml(opt.text)}</span>
              </button>
            `
      ).join("")}
          </div>
        </div>
      </div>
    `;
    }
    renderHelpModal() {
      return `
      <div class="modal-backdrop">
        <div class="modal-panel help-modal">
          <div class="modal-header">
            <h2 class="modal-title">How to Synthesize a Winning Pitch</h2>
            <button class="modal-close" data-action="toggle-help">\xD7</button>
          </div>
          <ul class="help-list">
            <li><strong>Build Claim \u2192 Evidence \u2192 Counterclaim:</strong> Tap evidence cards from at least <strong>3 distinct sources</strong> to fill the 3 central slots.</li>
            <li><strong>Reconcile the Contradiction:</strong> Two sources disagree slightly. Click <strong>Reconcile</strong> to explain the caveat transparently for <strong>+16% Approval</strong> and link both sources.</li>
            <li><strong>Defend Under Fire:</strong> When a committee member objects, cite the matching source or spend a <strong>Credibility Token</strong> to hold the floor.</li>
            <li><strong>Floor Dominance:</strong> Linking all <strong>4 sources</strong> triggers a 10-second rapid-fire rebuttal window for huge bonus approval!</li>
          </ul>
          <button class="btn-primary" data-action="toggle-help">Resume Briefing</button>
        </div>
      </div>
    `;
    }
    renderGameOverScreen() {
      const snap = this.controller.getSnapshot();
      const sc = this.controller.scenario;
      return `
      <div class="overlay-screen gameover-screen">
        <div class="summary-card ${snap.passed ? "passed" : "tabled"}">
          <img class="summary-icon" src="assets/sprites/${snap.passed ? "committee_emblem" : "gavel"}.png" alt="" />
          <div class="summary-verdict">${snap.passed ? "POLICY PASSED COMMITTEE!" : "POLICY TABLED \u2014 TRY AGAIN"}</div>
          <h2 class="summary-bill">${escapeHtml(sc.title)}</h2>

          <div class="summary-score-row">
            <div class="summary-big-score">${snap.approval}%</div>
            <div class="summary-rank-wrap">
              <div class="summary-rank-lbl">BRIEFING RANK</div>
              <div class="summary-rank">${escapeHtml(snap.rank)}</div>
              <div class="summary-goal">Threshold: ${snap.passThreshold}% Approval</div>
            </div>
          </div>

          <div class="summary-stats-grid">
            <div class="stat-box"><span>Sources Synthesized</span><strong>${snap.sourcesLinked.length} / 4</strong></div>
            <div class="stat-box"><span>Contradiction</span><strong>${snap.contradictionResolved ? "Reconciled \u2713" : "Unresolved"}</strong></div>
            <div class="stat-box"><span>Objections Cleared</span><strong>${snap.objectionsCleared}</strong></div>
            <div class="stat-box"><span>Floor Dominance Hits</span><strong>${snap.floorDominanceHits}</strong></div>
          </div>

          <div class="summary-actions">
            <button class="btn-secondary" data-action="replay-scenario">Replay Bill</button>
            <button class="btn-primary" data-action="next-scenario">Next Policy Bill \u2192</button>
          </div>
        </div>
      </div>
    `;
    }
  };

  // src/main.ts
  function bootstrap() {
    const canvasHost = document.getElementById("game-canvas-host");
    const uiRoot = document.getElementById("ui-root");
    if (!canvasHost || !uiRoot) return;
    const controller = new GameController();
    new HudOverlay(uiRoot, controller);
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: canvasHost,
      backgroundColor: "#0d1520",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [TableScene]
    });
    phaserGame.scene.start("TableScene", { controller });
    phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && controller.screen === "title") {
        controller.startScenario(controller.scenarioIndex);
      } else if (e.key === "Escape") {
        if (controller.contradictionModalOpen) controller.closeContradictionModal();
        else if (controller.helpOpen) controller.toggleHelp();
      } else if (e.key.toLowerCase() === "m" && controller.screen === "playing") {
        controller.toggleMute();
      }
    });
    window.game = {
      get state() {
        return controller.getSnapshot();
      },
      sim(seconds) {
        controller.sim(seconds);
      },
      pause() {
        controller.paused = true;
      },
      resume() {
        controller.paused = false;
      },
      startScenario(index) {
        controller.startScenario(index);
      },
      triggerObjectionNow() {
        controller.triggerObjectionNow();
      }
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTV0Tmw1WS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvc2NlbmFyaW9zLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zdGF0ZS9HYW1lQ29udHJvbGxlci50cyIsICIuLi9zcmMvc2NlbmVzL1RhYmxlU2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZE92ZXJsYXkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdhbWVDb250cm9sbGVyIH0gZnJvbSAnLi9zdGF0ZS9HYW1lQ29udHJvbGxlcic7XG5pbXBvcnQgeyBUYWJsZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvVGFibGVTY2VuZSc7XG5pbXBvcnQgeyBIdWRPdmVybGF5IH0gZnJvbSAnLi91aS9IdWRPdmVybGF5JztcblxuZnVuY3Rpb24gYm9vdHN0cmFwKCk6IHZvaWQge1xuICBjb25zdCBjYW52YXNIb3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzLWhvc3QnKTtcbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgaWYgKCFjYW52YXNIb3N0IHx8ICF1aVJvb3QpIHJldHVybjtcblxuICBjb25zdCBjb250cm9sbGVyID0gbmV3IEdhbWVDb250cm9sbGVyKCk7XG4gIG5ldyBIdWRPdmVybGF5KHVpUm9vdCwgY29udHJvbGxlcik7XG5cbiAgY29uc3QgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiBjYW52YXNIb3N0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZDE1MjAnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbVGFibGVTY2VuZV0sXG4gIH0pO1xuXG4gIHBoYXNlckdhbWUuc2NlbmUuc3RhcnQoJ1RhYmxlU2NlbmUnLCB7IGNvbnRyb2xsZXIgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2KSA9PiB7XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgYWNjZXNzaWJpbGl0eSBzaG9ydGN1dHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyAmJiBjb250cm9sbGVyLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgY29udHJvbGxlci5zdGFydFNjZW5hcmlvKGNvbnRyb2xsZXIuc2NlbmFyaW9JbmRleCk7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGlmIChjb250cm9sbGVyLmNvbnRyYWRpY3Rpb25Nb2RhbE9wZW4pIGNvbnRyb2xsZXIuY2xvc2VDb250cmFkaWN0aW9uTW9kYWwoKTtcbiAgICAgIGVsc2UgaWYgKGNvbnRyb2xsZXIuaGVscE9wZW4pIGNvbnRyb2xsZXIudG9nZ2xlSGVscCgpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nICYmIGNvbnRyb2xsZXIuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnRyb2xsZXIudG9nZ2xlTXV0ZSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnRyb2xsZXIuc2ltKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBjb250cm9sbGVyLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBjb250cm9sbGVyLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRTY2VuYXJpbyhpbmRleD86IG51bWJlcikge1xuICAgICAgY29udHJvbGxlci5zdGFydFNjZW5hcmlvKGluZGV4KTtcbiAgICB9LFxuICAgIHRyaWdnZXJPYmplY3Rpb25Ob3coKSB7XG4gICAgICBjb250cm9sbGVyLnRyaWdnZXJPYmplY3Rpb25Ob3coKTtcbiAgICB9LFxuICB9O1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCBib290c3RyYXApO1xufSBlbHNlIHtcbiAgYm9vdHN0cmFwKCk7XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBQb2xpY3lTY2VuYXJpbyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNPVVJDRV9NRVRBID0ge1xuICBzY2llbmNlOiB7XG4gICAgbmFtZTogJ1NjaWVudGlmaWMgQWJzdHJhY3QnLFxuICAgIHNob3J0OiAnU2NpZW5jZScsXG4gICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNCknLFxuICAgIGljb246ICdcdUQ4M0RcdUREMkMnLFxuICB9LFxuICBpbnRlcnZpZXc6IHtcbiAgICBuYW1lOiAnSW50ZXJ2aWV3IFF1b3RlJyxcbiAgICBzaG9ydDogJ0ludGVydmlldycsXG4gICAgY29sb3I6ICcjMmRkNGJmJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC4xNCknLFxuICAgIGljb246ICdcdUQ4M0NcdURGOTknLFxuICB9LFxuICBjb3N0OiB7XG4gICAgbmFtZTogJ0Nvc3QgQ2hhcnQnLFxuICAgIHNob3J0OiAnQ29zdCcsXG4gICAgY29sb3I6ICcjZjU5ZTBiJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4xNCknLFxuICAgIGljb246ICdcdUQ4M0RcdURDQ0EnLFxuICB9LFxuICBjYXNlX3N0dWR5OiB7XG4gICAgbmFtZTogJ0xvY2FsIENhc2UgU3R1ZHknLFxuICAgIHNob3J0OiAnQ2FzZSBTdHVkeScsXG4gICAgY29sb3I6ICcjYTc4YmZhJyxcbiAgICBiZ1RpbnQ6ICdyZ2JhKDE2NywgMTM5LCAyNTAsIDAuMTQpJyxcbiAgICBpY29uOiAnXHVEODNDXHVERkRCJyxcbiAgfSxcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFBvbGljeVNjZW5hcmlvW10gPSBbXG4gIHtcbiAgICBpZDogJ3NvbGFyLW1pY3JvZ3JpZHMnLFxuICAgIGJpbGxOdW1iZXI6ICdCSUxMICMxMDQnLFxuICAgIHRpdGxlOiAnU29sYXIgTWljcm9ncmlkcyBmb3IgWW91dGggQ2VudGVycycsXG4gICAgc3VidGl0bGU6ICdSZXNpbGllbnQgY2xlYW4gcG93ZXIgJiBzdG9ybSBzaGVsdGVycyBhY3Jvc3MgNiBkaXN0cmljdCBjZW50ZXJzJyxcbiAgICBwYXNzVGhyZXNob2xkOiA3NSxcbiAgICBkdXJhdGlvblNlY29uZHM6IDEyMCxcbiAgICBzb3VyY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2NpZW5jZScsXG4gICAgICAgIHRhYlRpdGxlOiAnU2NpZW50aWZpYyBBYnN0cmFjdCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdFTkVSR1kgTEFCIFNUVURZJyxcbiAgICAgICAgY29sb3JIZXg6ICcjMzhiZGY4JyxcbiAgICAgICAgc3VtbWFyeTogJ1Jvb2Z0b3Agc29sYXIgcGFpcmVkIHdpdGggbW9kdWxhciBiYXR0ZXJpZXMgY3V0cyBwZWFrIGdyaWQgZGVtYW5kIGJ5IDM4JSBhbmQgc3VzdGFpbnMgNDgtaG91ciBvdXRhZ2UgcG93ZXIuJyxcbiAgICAgICAgYXR0cmlidXRpb246ICdDaXZpYyBFbmVyZ3kgSW5zdGl0dXRlLCAyMDI1JyxcbiAgICAgICAgc25pcHBldHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MxLXNjaS1jbGFpbScsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ3NjaWVuY2UnLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJzM4JSBQZWFrIEdyaWQgUmVsaWVmJyxcbiAgICAgICAgICAgIHRleHQ6ICdEZXBsb3lpbmcgc29sYXIgbWljcm9ncmlkcyBhdCB5b3V0aCBjZW50ZXJzIGN1dHMgbXVuaWNpcGFsIHBlYWsgbG9hZCBieSAzOCUgd2hpbGUgY3JlYXRpbmcgc3Rvcm0tcmVhZHkgcG93ZXIgaHVicy4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdjbGFpbScsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ1N0cm9uZyBwb2xpY3kgY2xhaW0gYW5jaG9yZWQgaW4gbWVhc3VyYWJsZSBncmlkIGltcGFjdCEnLFxuICAgICAgICAgICAgICBldmlkZW5jZTogJ1dvcmtzIGFzIGRhdGEsIHRob3VnaCBpdCByZWFkcyBiZXN0IGFzIHlvdXIgaGVhZGxpbmUgQ2xhaW0uJyxcbiAgICAgICAgICAgICAgY291bnRlcmNsYWltOiAnVG9vIGJyb2FkIGZvciBhIGNvdW50ZXJjbGFpbVx1MjAxNGJldHRlciBwbGFjZWQgaW4gQ2xhaW0uJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MxLXNjaS1ldicsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ3NjaWVuY2UnLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJzQ4LUhyIFN0b3JtIEJhdHRlcnknLFxuICAgICAgICAgICAgdGV4dDogJ01vZHVsYXIgbGl0aGl1bS1pcm9uIGJhdHRlcmllcyBtYWludGFpbiBIVkFDLCBsaWdodGluZywgYW5kIFdpLUZpIGZvciA0OCBob3VycyBkdXJpbmcgcmVnaW9uYWwgYmxhY2tvdXRzLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2V2aWRlbmNlJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnU3BlY2lmaWMgdGVjaG5pY2FsIGRldGFpbFx1MjAxNHN0cm9uZ2VyIGluIEV2aWRlbmNlIHRoYW4gQ2xhaW0uJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdDcmlzcCBzY2llbnRpZmljIGV2aWRlbmNlIGJhY2tpbmcgcmVzaWxpZW5jZSEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdHb29kIHRlY2huaWNhbCBiYWNraW5nLCB0aG91Z2ggYmV0dGVyIHN1aXRlZCBhcyBFdmlkZW5jZS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpbnRlcnZpZXcnLFxuICAgICAgICB0YWJUaXRsZTogJ0ludGVydmlldyBRdW90ZScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdTVEFLRUhPTERFUiBWT0lDRScsXG4gICAgICAgIGNvbG9ySGV4OiAnIzJkZDRiZicsXG4gICAgICAgIHN1bW1hcnk6ICdcIkR1cmluZyBsYXN0IHdpbnRlclxcJ3Mgb3V0YWdlLCAxNDAgc3R1ZGVudHMgbG9zdCBoZWF0IGFuZCBzdHVkeSBzcGFjZS4gQmFja3VwIHBvd2VyIGtlZXBzIG91ciBkb29ycyBvcGVuLlwiJyxcbiAgICAgICAgYXR0cmlidXRpb246ICdNYXlhIExpbiwgWW91dGggQ2VudGVyIERpcmVjdG9yJyxcbiAgICAgICAgc25pcHBldHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MxLWludC1ldicsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2ludGVydmlldycsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnMTQwIFN0dWRlbnRzIFNoZWx0ZXJlZCcsXG4gICAgICAgICAgICB0ZXh0OiAnRGlyZWN0b3IgTWF5YSBMaW4gbm90ZXMgdGhhdCAxNDAgc3R1ZGVudHMgbGFja2VkIHdhcm0gc3R1ZHkgc3BhY2VzIGR1cmluZyB3aW50ZXIgb3V0YWdlc1x1MjAxNG1pY3JvZ3JpZHMga2VlcCBjZW50ZXJzIG9wZW4uJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnZXZpZGVuY2UnLFxuICAgICAgICAgICAgZml0RmVlZGJhY2s6IHtcbiAgICAgICAgICAgICAgY2xhaW06ICdIdW1hbiB0ZXN0aW1vbnkgc2hpbmVzIGJyaWdodGVzdCBhcyBzdXBwb3J0aW5nIEV2aWRlbmNlLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnQ29tcGVsbGluZyBodW1hbi1pbXBhY3QgZXZpZGVuY2UgZnJvbSB0aGUgY29tbXVuaXR5IScsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ1N0cm9uZyBjb21tdW5pdHkgcXVvdGUsIHRob3VnaCBzdHJvbmdlciBpbiBFdmlkZW5jZS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczEtaW50LWNjJyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnaW50ZXJ2aWV3JyxcbiAgICAgICAgICAgIHNob3J0TGFiZWw6ICdZb3V0aCBUZWNoIEludGVybnNoaXBzJyxcbiAgICAgICAgICAgIHRleHQ6ICdDcml0aWNzIGNpdGUgc3RhZmZpbmcgdXBrZWVwLCB5ZXQgTGluIGNvbmZpcm1zIGhpZ2gtc2Nob29sIHRlY2ggaW50ZXJucyBjYW4gbW9uaXRvciBkYXNoYm9hcmRzIHdpdGggY2l0eSBlbmdpbmVlcnMuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY291bnRlcmNsYWltJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnRGlyZWN0bHkgYW5zd2VycyBjcml0aWNzXHUyMDE0YmVzdCBwbGFjZWQgaW4gQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnQWRkcmVzc2VzIG9wcG9zaXRpb24gdXBrZWVwIGNvbmNlcm5zXHUyMDE0aWRlYWwgZm9yIENvdW50ZXJjbGFpbSEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdTbWFydCBjb3VudGVyY2xhaW0gdHVybmluZyBtYWludGVuYW5jZSB3b3JyaWVzIGludG8geW91dGggdHJhaW5pbmchJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29zdCcsXG4gICAgICAgIHRhYlRpdGxlOiAnQ29zdCBDaGFydCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICc1LVlFQVIgRklTQ0FMIE1PREVMJyxcbiAgICAgICAgY29sb3JIZXg6ICcjZjU5ZTBiJyxcbiAgICAgICAgc3VtbWFyeTogJ1VwZnJvbnQgaW5zdGFsbGF0aW9uIGlzIGVzdGltYXRlZCBhdCAkNDIwaywgb2Zmc2V0IGJ5ICQ1MTBrIGluIDUteWVhciB1dGlsaXR5IHNhdmluZ3MgdnMuICQxOTBrIGRpZXNlbCB1cGtlZXAuJyxcbiAgICAgICAgYXR0cmlidXRpb246ICdDaXR5IEJ1ZGdldCBPZmZpY2UsIFE0JyxcbiAgICAgICAgY2hhcnRCYXJzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJ1VwZnJvbnQgRXN0LicsIHZhbHVlOiA4MiwgZGlzcGxheVZhbHVlOiAnJDQyMGsnLCBhY2NlbnQ6ICd3YXJuaW5nJyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICc1LVlyIFNhdmluZ3MnLCB2YWx1ZTogMTAwLCBkaXNwbGF5VmFsdWU6ICckNTEwaycsIGFjY2VudDogJ3Bvc2l0aXZlJyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICdEaWVzZWwgVXBrZWVwJywgdmFsdWU6IDM4LCBkaXNwbGF5VmFsdWU6ICckMTkwaycsIGFjY2VudDogJ3ByaW1hcnknIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHNuaXBwZXRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMS1jb3N0LWV2JyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnY29zdCcsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnJDUxMGsgNS1ZZWFyIFNhdmluZ3MnLFxuICAgICAgICAgICAgdGV4dDogJ0J1ZGdldCBtb2RlbGluZyBwcm9qZWN0cyAkNTEwayBpbiA1LXllYXIgZWxlY3RyaWNpdHkgc2F2aW5ncywgZnVsbHkgcGF5aW5nIGJhY2sgdGhlICQ0MjBrIGJhc2VsaW5lIGluc3RhbGxhdGlvbi4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdldmlkZW5jZScsXG4gICAgICAgICAgICBjb25mbGljdFRhZzogdHJ1ZSxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnR3JlYXQgZmlzY2FsIHByb29mXHUyMDE0Zml0cyBiZXN0IGluIEV2aWRlbmNlLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnU29saWQgcXVhbnRpdGF0aXZlIGV2aWRlbmNlIHNob3dpbmcgbmV0IGZpc2NhbCByZXR1cm4hJyxcbiAgICAgICAgICAgICAgY291bnRlcmNsYWltOiAnV29ya3MgdG8gcmVidXQgY29zdCBkb3VidHMsIGFuZCBzaGluZXMgaW4gRXZpZGVuY2UuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MxLWNvc3QtY2MnLFxuICAgICAgICAgICAgc291cmNlSWQ6ICdjb3N0JyxcbiAgICAgICAgICAgIHNob3J0TGFiZWw6ICdPdXRwZXJmb3JtcyBEaWVzZWwnLFxuICAgICAgICAgICAgdGV4dDogJ1doaWxlIHNrZXB0aWNzIGZhdm9yIGNoZWFwIGRpZXNlbCBnZW5lcmF0b3JzLCBkaWVzZWwgYnVybnMgJDE5MGsgaW4gZnVlbCBhbmQgdXBrZWVwIHdpdGhvdXQgbG93ZXJpbmcgZGFpbHkgdXRpbGl0eSBiaWxscy4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdjb3VudGVyY2xhaW0nLFxuICAgICAgICAgICAgZml0RmVlZGJhY2s6IHtcbiAgICAgICAgICAgICAgY2xhaW06ICdSZWJ1dHMgYW4gYWx0ZXJuYXRpdmUgcHJvcG9zYWxcdTIwMTRpZGVhbCBmb3IgQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnQ29tcGFyYXRpdmUgcmVidXR0YWxcdTIwMTRzdHJvbmdlc3QgaW4gQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ1NoYXJwIGZpc2NhbCBjb3VudGVyY2xhaW0gZGlzbWFudGxpbmcgdGhlIGRpZXNlbCBhbHRlcm5hdGl2ZSEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjYXNlX3N0dWR5JyxcbiAgICAgICAgdGFiVGl0bGU6ICdMb2NhbCBDYXNlIFN0dWR5JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1JJVkVSVE9OIFBJTE9UJyxcbiAgICAgICAgY29sb3JIZXg6ICcjYTc4YmZhJyxcbiAgICAgICAgc3VtbWFyeTogJ1JpdmVydG9uIFlvdXRoIEh1YiBjb21wbGV0ZWQgYSBzaW1pbGFyIG1pY3JvZ3JpZCBmb3IgJDMxMGsgdmlhIGEgc3RhdGUgZ3JhbnQsIHRyaW1taW5nIGVsZWN0cmljIGJpbGxzIGJ5IDQ0JS4nLFxuICAgICAgICBhdHRyaWJ1dGlvbjogJ1JpdmVydG9uIE11bmljaXBhbCBSZXBvcnQnLFxuICAgICAgICBzbmlwcGV0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczEtY2FzZS1jbGFpbScsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJ1Byb3ZlbiA0NCUgQmlsbCBDdXQnLFxuICAgICAgICAgICAgdGV4dDogJ0V4cGFuZGluZyBSaXZlcnRvblxcJ3MgcHJvdmVuIG1pY3JvZ3JpZCBtb2RlbCBkaXN0cmljdC13aWRlIHdpbGwgY3V0IHlvdXRoIGNlbnRlciBlbmVyZ3kgY29zdHMgYnkgb3ZlciA0MCUuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY2xhaW0nLFxuICAgICAgICAgICAgZml0RmVlZGJhY2s6IHtcbiAgICAgICAgICAgICAgY2xhaW06ICdTdHJvbmcsIGdyb3VuZGVkIHBvbGljeSBjbGFpbSBiYWNrZWQgYnkgYSByZWFsIHBpbG90IScsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnR29vZCBwcmVjZWRlbnRcdTIwMTRhbHNvIHdvcmtzIHdlbGwgYXMgeW91ciBtYWluIENsYWltLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ0JldHRlciBzdWl0ZWQgYXMgYSBDbGFpbSBvciBFdmlkZW5jZS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczEtY2FzZS1jYycsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJyQzMTBrIEdyYW50LUJhY2tlZCBDb3N0JyxcbiAgICAgICAgICAgIHRleHQ6ICdPcHBvbmVudHMgd2FybiAkNDIwayBpcyB0b28gc3RlZXAsIHlldCBSaXZlcnRvbiBjdXQgbmV0IGNvc3RzIHRvICQzMTBrIHVzaW5nIHN0YXRlIHlvdXRoLWFwcHJlbnRpY2VzaGlwIGdyYW50cy4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdjb3VudGVyY2xhaW0nLFxuICAgICAgICAgICAgY29uZmxpY3RUYWc6IHRydWUsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ0RpcmVjdGx5IGFuc3dlcnMgY29zdCBvYmplY3Rpb25zXHUyMDE0YmVzdCBpbiBDb3VudGVyY2xhaW0uJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdTdHJvbmcgcGlsb3QgZmlndXJlIHRoYXQgc2hpbmVzIGluIENvdW50ZXJjbGFpbSEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdFeGNlbGxlbnQgcmVhbC13b3JsZCBjb3VudGVyY2xhaW0gcmVzb2x2aW5nIGJ1ZGdldCBwdXNoYmFjayEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvbnRyYWRpY3Rpb246IHtcbiAgICAgIHNvdXJjZUE6ICdjb3N0JyxcbiAgICAgIHNvdXJjZUI6ICdjYXNlX3N0dWR5JyxcbiAgICAgIHRpdGxlOiAnQ29zdCBFc3RpbWF0ZSBEaXNjcmVwYW5jeScsXG4gICAgICBleGNlcnB0QTogJ0Nvc3QgQ2hhcnQ6IEJhc2VsaW5lIGluc3RhbGxhdGlvbiBlc3RpbWF0ZSBpcyAkNDIwayBwZXIgY2VudGVyLicsXG4gICAgICBleGNlcnB0QjogJ1JpdmVydG9uIENhc2UgU3R1ZHk6IEFjdHVhbCBjb21wbGV0ZWQgaW5zdGFsbGF0aW9uIGNvc3QgJDMxMGsuJyxcbiAgICAgIHByb21wdDogJ1R3byBzb3VyY2VzIGNpdGUgZGlmZmVyZW50IGluc3RhbGxhdGlvbiBjb3N0cy4gSG93IHdpbGwgeW91IHJlY29uY2lsZSB0aGlzIHRyYW5zcGFyZW50bHkgYmVmb3JlIHRoZSBjb21taXR0ZWU/JyxcbiAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnb3B0LXRyYW5zcGFyZW50JyxcbiAgICAgICAgICBsYWJlbDogJ1RyYW5zcGFyZW50IFN5bnRoZXNpcycsXG4gICAgICAgICAgdGV4dDogJ0NpdGUgJDQyMGsgYXMgdGhlIHVuc3Vic2lkaXplZCBiYXNlbGluZSwgYW5kIGV4cGxhaW4gUml2ZXJ0b24gcmVhY2hlZCAkMzEwayB2aWEgYSByZXBsaWNhYmxlIHN0YXRlIGFwcHJlbnRpY2VzaGlwIGdyYW50LicsXG4gICAgICAgICAgaXNUcmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgICBmZWVkYmFjazogJ0NvbW1pdHRlZSBhcHBsYXVkcyB5b3VyIHRyYW5zcGFyZW5jeSEgQm90aCBzb3VyY2VzIGFyZSBub3cgaGFybW9uaW91c2x5IGxpbmtlZC4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtaGlkZScsXG4gICAgICAgICAgbGFiZWw6ICdVc2UgTG93ZXIgTnVtYmVyIE9ubHknLFxuICAgICAgICAgIHRleHQ6ICdPbWl0IHRoZSAkNDIwayBjaXR5IGJ1ZGdldCBmaWd1cmUgYW5kIG9ubHkgcXVvdGUgUml2ZXJ0b25cXCdzICQzMTBrIGNvc3Qgc28gdGhlIGJpbGwgbG9va3MgY2hlYXBlci4nLFxuICAgICAgICAgIGlzVHJhbnNwYXJlbnQ6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnUmlza3khIEhpZGluZyB0aGUgYmFzZWxpbmUgYnVkZ2V0IHRyaWdnZXJzIGNvbW1pdHRlZSBkaXN0cnVzdC4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtZGlzbWlzcycsXG4gICAgICAgICAgbGFiZWw6ICdEaXNtaXNzIENhc2UgU3R1ZHknLFxuICAgICAgICAgIHRleHQ6ICdEZWNsYXJlIFJpdmVydG9uXFwncyByZXBvcnQgYW4gYWNjb3VudGluZyBlcnJvciBhbmQgcmVseSBzdHJpY3RseSBvbiB0aGUgJDQyMGsgY2hhcnQuJyxcbiAgICAgICAgICBpc1RyYW5zcGFyZW50OiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazogJ0Rpc21pc3NpbmcgcmVhbCBwaWxvdCBkYXRhIHdpdGhvdXQgZXhwbGFuYXRpb24gd2Vha2VucyB5b3VyIHN5bnRoZXNpcy4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIG9iamVjdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvYmotMS1jb3N0JyxcbiAgICAgICAgc3BlYWtlcjogJ0NvdW5jaWxvciBWYW5jZScsXG4gICAgICAgIHJvbGVUaXRsZTogJ0ZpbmFuY2UgQ2hhaXInLFxuICAgICAgICBxdWVzdGlvbjogJ1lvdXIgcGl0Y2ggc291bmRzIGdyZWVuLCBidXQgd2h5IHNob3VsZG5cXCd0IHdlIGp1c3QgYnV5IGNoZWFwZXIgZGllc2VsIGJhY2t1cCBnZW5lcmF0b3JzIGluc3RlYWQ/JyxcbiAgICAgICAgbWlzc2luZ0hpbnQ6ICdDaXRlIHRoZSBDb3N0IENoYXJ0XFwncyA1LXllYXIgZGllc2VsIHVwa2VlcCBjb21wYXJpc29uIG9yIGRlZmVuZCB3aXRoIGEgQ3JlZGliaWxpdHkgVG9rZW4uJyxcbiAgICAgICAgcmVxdWlyZWRTb3VyY2U6ICdjb3N0JyxcbiAgICAgICAgY2l0ZU9wdGlvblRleHQ6ICdDaXRlIENvc3QgQ2hhcnQ6IERpZXNlbCB3YXN0ZXMgJDE5MGsgaW4gZnVlbCAmIHVwa2VlcCB3aXRoIHplcm8gZGFpbHkgYmlsbCBzYXZpbmdzLicsXG4gICAgICAgIHdlYWtPcHRpb25UZXh0OiAnUHJvbWlzZSB0aGUgY29tbWl0dGVlIHRoYXQgc29sYXIgZmVlbHMgbW9yZSBtb2Rlcm4gdGhhbiBkaWVzZWwuJyxcbiAgICAgICAgZGVmZW5kVW5kZXJGaXJlTGluZTogJ0Zsb29yIERlZmVuc2U6IFwiRGllc2VsIGxvY2tzIHVzIGludG8gdm9sYXRpbGUgZnVlbCBjb3N0cyBldmVyeSBzdG9ybTsgb3VyIG11bHRpLXllYXIgcGF5YmFjayBwcm90ZWN0cyB0YXhwYXllcnMuXCInLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvYmotMS1sb2NhbCcsXG4gICAgICAgIHNwZWFrZXI6ICdEZWxlZ2F0ZSBCcm9va3MnLFxuICAgICAgICByb2xlVGl0bGU6ICdPcGVyYXRpb25zIExlYWQnLFxuICAgICAgICBxdWVzdGlvbjogJ0xhYiBwcm9qZWN0aW9ucyBsb29rIG5pY2Ugb24gcGFwZXIsIGJ1dCBkbyB3ZSBoYXZlIHByb29mIGEgcmVhbCBuZWlnaGJvcmhvb2QgY2VudGVyIGFjdHVhbGx5IHB1bGxlZCB0aGlzIG9mZj8nLFxuICAgICAgICBtaXNzaW5nSGludDogJ0NpdGUgdGhlIFJpdmVydG9uIExvY2FsIENhc2UgU3R1ZHkgb3Igc3BlbmQgYSBDcmVkaWJpbGl0eSBUb2tlbiB0byBob2xkIHRoZSBmbG9vci4nLFxuICAgICAgICByZXF1aXJlZFNvdXJjZTogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICBjaXRlT3B0aW9uVGV4dDogJ0NpdGUgUml2ZXJ0b24gUGlsb3Q6IEN1dCBiaWxscyA0NCUgYW5kIGxvd2VyZWQgdXBmcm9udCBjb3N0IHRvICQzMTBrIHdpdGggZ3JhbnRzLicsXG4gICAgICAgIHdlYWtPcHRpb25UZXh0OiAnVGVsbCB0aGUgY29tbWl0dGVlIHdlIGNhbiBmaWd1cmUgb3V0IGxvY2FsIGxvZ2lzdGljcyBhZnRlciB0aGUgdm90ZS4nLFxuICAgICAgICBkZWZlbmRVbmRlckZpcmVMaW5lOiAnRmxvb3IgRGVmZW5zZTogXCJPdXIgcGhhc2VkIHJvbGxvdXQgbWlycm9ycyB2ZXR0ZWQgbXVuaWNpcGFsIG1pY3JvZ3JpZHMgd2l0aCBidWlsdC1pbiBtaWxlc3RvbmUgYXVkaXRzLlwiJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZWJ1dHRhbHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWItMScsXG4gICAgICAgIHJpdmFsQXR0YWNrOiAnUml2YWwgUGl0Y2g6IFwiSnVzdCBjbG9zZSB5b3V0aCBjZW50ZXJzIGVhcmx5IGR1cmluZyBwZWFrIHBvd2VyIGhvdXJzIVwiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ01heWEgTGluOiAxNDAgc3R1ZGVudHMgcmVseSBvbiBldmVuaW5nIHN0dWR5IGh1YnNcdTIwMTRzb2xhciBrZWVwcyBkb29ycyBvcGVuIScsIHNvdXJjZUlkOiAnaW50ZXJ2aWV3JywgaXNTdHJvbmc6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdBc2sgc3R1ZGVudHMgdG8gc3R1ZHkgYnkgY2FuZGxlbGlnaHQgYXQgaG9tZS4nLCBzb3VyY2VJZDogJ3NjaWVuY2UnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdDbG9zZSBjZW50ZXJzIG9uIFR1ZXNkYXlzIG9ubHkuJywgc291cmNlSWQ6ICdjb3N0JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JlYi0yJyxcbiAgICAgICAgcml2YWxBdHRhY2s6ICdSaXZhbCBQaXRjaDogXCJVcGZyb250IHNvbGFyIGNvc3RzIHdpbGwgYmFua3J1cHQgb3VyIGRpc3RyaWN0IGJ1ZGdldCFcIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdDb3N0IENoYXJ0ICsgUml2ZXJ0b246ICQ1MTBrIHNhdmluZ3MgJiAkMzEwayBncmFudC1iYWNrZWQgaW5zdGFsbCBwYXkgYmFjayBmYXN0IScsIHNvdXJjZUlkOiAnY29zdCcsIGlzU3Ryb25nOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnSWdub3JlIHRoZSA1LXllYXIgYnVkZ2V0IGNvbXBsZXRlbHkuJywgc291cmNlSWQ6ICdpbnRlcnZpZXcnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdSYWlzZSB5b3V0aCBjZW50ZXIgZW50cnkgZmVlcyBieSA1MDAlLicsIHNvdXJjZUlkOiAnY2FzZV9zdHVkeScsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWItMycsXG4gICAgICAgIHJpdmFsQXR0YWNrOiAnUml2YWwgUGl0Y2g6IFwiU29sYXIgcGFuZWxzIHdvblxcJ3QgaGVscCBkdXJpbmcgYSB3aW50ZXIgc3Rvcm0gYmxhY2tvdXQhXCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnRW5lcmd5IExhYjogTW9kdWxhciBiYXR0ZXJpZXMgc3VzdGFpbiBIVkFDICYgV2ktRmkgZm9yIDQ4IG91dGFnZSBob3VycyEnLCBzb3VyY2VJZDogJ3NjaWVuY2UnLCBpc1N0cm9uZzogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ1N0b3JtcyByYXJlbHkgaGFwcGVuIGluIHdpbnRlciBhbnl3YXkuJywgc291cmNlSWQ6ICdjYXNlX3N0dWR5JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnVXNlIHBvcnRhYmxlIHBob25lIGNoYXJnZXJzIGluc3RlYWQuJywgc291cmNlSWQ6ICdpbnRlcnZpZXcnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmViLTQnLFxuICAgICAgICByaXZhbEF0dGFjazogJ1JpdmFsIFBpdGNoOiBcIk5vIGNpdHkgc3RhZmYgaGF2ZSB0aW1lIHRvIG1vbml0b3IgbmV3IHBvd2VyIGVxdWlwbWVudCFcIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdJbnRlcnZpZXc6IEhpZ2gtc2Nob29sIHRlY2ggaW50ZXJucyBwYXJ0bmVyIHdpdGggY2l0eSBlbmdpbmVlcnMgb24gZGFzaGJvYXJkcyEnLCBzb3VyY2VJZDogJ2ludGVydmlldycsIGlzU3Ryb25nOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnTGVhdmUgdGhlIG1pY3JvZ3JpZHMgY29tcGxldGVseSB1bm1vbml0b3JlZC4nLCBzb3VyY2VJZDogJ3NjaWVuY2UnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdPdXRzb3VyY2UgdG8gYW4gb3ZlcnNlYXMgY2FsbCBjZW50ZXIuJywgc291cmNlSWQ6ICdjb3N0JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3lvdXRoLXRyYW5zaXQnLFxuICAgIGJpbGxOdW1iZXI6ICdCSUxMICMyMDgnLFxuICAgIHRpdGxlOiAnRnJlZSBZb3V0aCBCdXMgUGFzc2VzICYgQmlrZSBDb3JyaWRvcnMnLFxuICAgIHN1YnRpdGxlOiAnU2FmZSwgZmFyZS1mcmVlIHNjaG9vbCAmIGFmdGVyLXNjaG9vbCBtb2JpbGl0eSBhY3Jvc3MgdGhlIG1ldHJvJyxcbiAgICBwYXNzVGhyZXNob2xkOiA3NSxcbiAgICBkdXJhdGlvblNlY29uZHM6IDEyMCxcbiAgICBzb3VyY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2NpZW5jZScsXG4gICAgICAgIHRhYlRpdGxlOiAnU2NpZW50aWZpYyBBYnN0cmFjdCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdQVUJMSUMgSEVBTFRIIFNUVURZJyxcbiAgICAgICAgY29sb3JIZXg6ICcjMzhiZGY4JyxcbiAgICAgICAgc3VtbWFyeTogJ1Byb3RlY3RlZCBiaWtlIGNvcnJpZG9ycyArIGZyZWUgeW91dGggdHJhbnNpdCBjdXQgc2Nob29sLXpvbmUgUE0yLjUgcG9sbHV0aW9uIGJ5IDI3JSBhbmQgYWRkIDIyIG1pbiBkYWlseSBhY3Rpdml0eS4nLFxuICAgICAgICBhdHRyaWJ1dGlvbjogJ01ldHJvIEhlYWx0aCAmIEFpciBKb3VybmFsJyxcbiAgICAgICAgc25pcHBldHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MyLXNjaS1jbGFpbScsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ3NjaWVuY2UnLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJzI3JSBDbGVhbmVyIFNjaG9vbCBBaXInLFxuICAgICAgICAgICAgdGV4dDogJ1BhaXJpbmcgZmFyZS1mcmVlIHlvdXRoIGJ1cyBwYXNzZXMgd2l0aCBwcm90ZWN0ZWQgYmlrZSBsYW5lcyB3aWxsIGN1dCBzY2hvb2wtem9uZSBhaXIgcG9sbHV0aW9uIGJ5IDI3JSB3aGlsZSBib29zdGluZyBoZWFsdGguJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY2xhaW0nLFxuICAgICAgICAgICAgY29uZmxpY3RUYWc6IHRydWUsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ1Bvd2VyZnVsLCBtZWFzdXJhYmxlIHBvbGljeSBDbGFpbSEnLFxuICAgICAgICAgICAgICBldmlkZW5jZTogJ0dyZWF0IGhlYWx0aCBkYXRhXHUyMDE0d29ya3MgYmVzdCBhcyB5b3VyIG9wZW5pbmcgQ2xhaW0uJyxcbiAgICAgICAgICAgICAgY291bnRlcmNsYWltOiAnUmVhZHMgYmV0dGVyIGFzIGEgQ2xhaW0gdGhhbiBhIENvdW50ZXJjbGFpbS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczItc2NpLWV2JyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnc2NpZW5jZScsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnKzIyIE1pbiBEYWlseSBBY3Rpdml0eScsXG4gICAgICAgICAgICB0ZXh0OiAnQWN0aXZlIHRyYW5zaXQgY29tbXV0ZXJzIGxvZyAyMiBleHRyYSBtaW51dGVzIG9mIGRhaWx5IHBoeXNpY2FsIGFjdGl2aXR5IGFuZCByZXBvcnQgc3Ryb25nZXIgbW9ybmluZyBmb2N1cyBpbiBjbGFzcy4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdldmlkZW5jZScsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ1NwZWNpZmljIGhlYWx0aCBtZXRyaWNcdTIwMTRiZXN0IHNsb3R0ZWQgaW4gRXZpZGVuY2UuJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdDcmlzcCBwdWJsaWMtaGVhbHRoIGV2aWRlbmNlIScsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ1N0cm9uZyBkYXRhLCB0aG91Z2ggYmV0dGVyIHBsYWNlZCBpbiBFdmlkZW5jZS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpbnRlcnZpZXcnLFxuICAgICAgICB0YWJUaXRsZTogJ0ludGVydmlldyBRdW90ZScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdTVFVERU5UIERFTEVHQVRFJyxcbiAgICAgICAgY29sb3JIZXg6ICcjMmRkNGJmJyxcbiAgICAgICAgc3VtbWFyeTogJ1wiSGFsZiBteSByb2JvdGljcyB0ZWFtIHNraXBzIGFmdGVyLXNjaG9vbCBsYWJzIGJlY2F1c2UgdGhlICQyLjUwIGJ1cyBmYXJlIGFkZHMgdXAgdG8gJDEwMCBhIG1vbnRoIHBlciBmYW1pbHkuXCInLFxuICAgICAgICBhdHRyaWJ1dGlvbjogJ0Rldm9uIE9ydGl6LCBIaWdoIFNjaG9vbCBSZXAnLFxuICAgICAgICBzbmlwcGV0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczItaW50LWV2JyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnaW50ZXJ2aWV3JyxcbiAgICAgICAgICAgIHNob3J0TGFiZWw6ICckMTAwL01vIEZhcmUgQmFycmllcicsXG4gICAgICAgICAgICB0ZXh0OiAnU3R1ZGVudCBSZXAgRGV2b24gT3J0aXogZXhwbGFpbnMgdGhhdCAkMi41MCBmYXJlcyBjb3N0IGZhbWlsaWVzICQxMDAvbW9udGgsIGxvY2tpbmcgc3R1ZGVudHMgb3V0IG9mIGFmdGVyLXNjaG9vbCBTVEVNIGxhYnMuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnZXZpZGVuY2UnLFxuICAgICAgICAgICAgZml0RmVlZGJhY2s6IHtcbiAgICAgICAgICAgICAgY2xhaW06ICdDb21wZWxsaW5nIGxpdmVkIGV4cGVyaWVuY2VcdTIwMTRzdHJvbmdlc3QgYXMgRXZpZGVuY2UuJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdEaXJlY3QgeW91dGggdGVzdGltb255IGRlbW9uc3RyYXRpbmcgcmVhbCBuZWVkIScsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ0JldHRlciBzdWl0ZWQgYXMgRXZpZGVuY2UgZm9yIGVxdWl0eSBpbXBhY3QuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MyLWludC1jYycsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2ludGVydmlldycsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnU3R1ZGVudC1JRCBUYXAgRnJhdWQgQ29udHJvbCcsXG4gICAgICAgICAgICB0ZXh0OiAnQ3JpdGljcyB3b3JyeSBhZHVsdHMgd2lsbCBtaXN1c2UgZnJlZSBwYXNzZXMsIHlldCBPcnRpeiBub3RlcyBleGlzdGluZyBwaG90byBzdHVkZW50IElEcyBhbHJlYWR5IHNjYW4gY2xlYW5seSBhdCBmYXJlYm94ZXMuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY291bnRlcmNsYWltJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnQW5zd2VycyBhbiBhYnVzZSBvYmplY3Rpb25cdTIwMTRpZGVhbCBmb3IgQ291bnRlcmNsYWltIScsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnUmVidXRzIHBhc3MtbWlzdXNlIGZlYXJzXHUyMDE0Zml0cyBiZXN0IGluIENvdW50ZXJjbGFpbS4nLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdQcmFjdGljYWwgY291bnRlcmNsYWltIHNvbHZpbmcgZW5mb3JjZW1lbnQgd29ycmllcyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3N0JyxcbiAgICAgICAgdGFiVGl0bGU6ICdDb3N0IENoYXJ0JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ0FOTlVBTCBUUkFOU0lUIExFREdFUicsXG4gICAgICAgIGNvbG9ySGV4OiAnI2Y1OWUwYicsXG4gICAgICAgIHN1bW1hcnk6ICckMS4yTSBpbiB3YWl2ZWQgeW91dGggZmFyZXMgaXMgb3V0d2VpZ2hlZCBieSAkMi40TSBpbiByZWR1Y2VkIHRyYWZmaWMgY29uZ2VzdGlvbiBhbmQgcGVkaWF0cmljIGFzdGhtYSBjYXJlLicsXG4gICAgICAgIGF0dHJpYnV0aW9uOiAnUmVnaW9uYWwgVHJhbnNpdCBBdXRob3JpdHknLFxuICAgICAgICBjaGFydEJhcnM6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnV2FpdmVkIEZhcmVzJywgdmFsdWU6IDUwLCBkaXNwbGF5VmFsdWU6ICckMS4yTScsIGFjY2VudDogJ3dhcm5pbmcnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJ0hlYWx0aC9UcmFmZmljJywgdmFsdWU6IDEwMCwgZGlzcGxheVZhbHVlOiAnJDIuNE0nLCBhY2NlbnQ6ICdwb3NpdGl2ZScgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnUmlkZXJzaGlwIExpZnQnLCB2YWx1ZTogNjgsIGRpc3BsYXlWYWx1ZTogJyszNCUnLCBhY2NlbnQ6ICdwcmltYXJ5JyB9LFxuICAgICAgICBdLFxuICAgICAgICBzbmlwcGV0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczItY29zdC1ldicsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2Nvc3QnLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJzJ4IENvbW11bml0eSBSZXR1cm4nLFxuICAgICAgICAgICAgdGV4dDogJ1JlZ2lvbmFsIG1vZGVsaW5nIHNob3dzICQyLjRNIGluIGNvbmdlc3Rpb24gYW5kIGhlYWx0aCBzYXZpbmdzXHUyMDE0ZG91YmxlIHRoZSAkMS4yTSBjb3N0IG9mIHdhaXZpbmcgeW91dGggYnVzIGZhcmVzLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2V2aWRlbmNlJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnU3Ryb25nIGVjb25vbWljIGV2aWRlbmNlXHUyMDE0Zml0cyBiZXN0IGluIEV2aWRlbmNlLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnQ2xlYXIgMi10by0xIGZpc2NhbCBldmlkZW5jZSEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdHcmVhdCBmaXNjYWwgcHJvb2YsIGJlc3QgcGxhY2VkIGluIEV2aWRlbmNlLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMi1jb3N0LWNjJyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnY29zdCcsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnT2ZmLVBlYWsgQ2FwYWNpdHkgRXhpc3RzJyxcbiAgICAgICAgICAgIHRleHQ6ICdPcHBvbmVudHMgZmVhciBvdmVyY3Jvd2RlZCBidXNlcywgeWV0IHRyYW5zaXQgZGF0YSBzaG93cyBhIDM0JSB5b3V0aCByaWRlcnNoaXAgbGlmdCBmaXRzIHdpdGhpbiBleGlzdGluZyBhZnRlcm5vb24gc2VhdHMuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY291bnRlcmNsYWltJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnQWRkcmVzc2VzIGNhcGFjaXR5IGRvdWJ0c1x1MjAxNGJlc3QgaW4gQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnRGlyZWN0bHkgYW5zd2VycyBvdmVyY3Jvd2RpbmcgY3JpdGlxdWVzXHUyMDE0aWRlYWwgZm9yIENvdW50ZXJjbGFpbS4nLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdEYXRhLWJhY2tlZCBjb3VudGVyY2xhaW0gcmVmdXRpbmcgY3Jvd2RpbmcgZmVhcnMhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2FzZV9zdHVkeScsXG4gICAgICAgIHRhYlRpdGxlOiAnTG9jYWwgQ2FzZSBTdHVkeScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdPQUtEQUxFIDYtTU8gUElMT1QnLFxuICAgICAgICBjb2xvckhleDogJyNhNzhiZmEnLFxuICAgICAgICBzdW1tYXJ5OiAnT2FrZGFsZVxcJ3MgcGlsb3QgYm9vc3RlZCB5b3V0aCBidXMgcmlkZXJzaGlwIDQxJSwgdGhvdWdoIHdpbnRlciBiaWtlLWxhbmUgdXNhZ2UgZGlwcGVkIDE4JSBkdXJpbmcgaWN5IHdlZWtzLicsXG4gICAgICAgIGF0dHJpYnV0aW9uOiAnT2FrZGFsZSBNb2JpbGl0eSBPZmZpY2UnLFxuICAgICAgICBzbmlwcGV0czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczItY2FzZS1jbGFpbScsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJzQxJSBSaWRlcnNoaXAgU3VyZ2UnLFxuICAgICAgICAgICAgdGV4dDogJ0Fkb3B0aW5nIE9ha2RhbGVcXCdzIGR1YWwgYnVzLWFuZC1iaWtlIHBhc3Mgd2lsbCBleHBhbmQgeW91dGggbW9iaWxpdHkgYnkgb3ZlciA0MCUgYWNyb3NzIGFsbCBzZWFzb25zLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2NsYWltJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnU3Ryb25nIHBpbG90LWJhY2tlZCBwb2xpY3kgQ2xhaW0hJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdXb3JrcyB3ZWxsIGFzIENsYWltIG9yIEV2aWRlbmNlLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ0JldHRlciBzdWl0ZWQgYXMgeW91ciBoZWFkbGluZSBDbGFpbS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczItY2FzZS1jYycsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJ0hlYXRlZCBCdXNlcyBDb3ZlciBXaW50ZXInLFxuICAgICAgICAgICAgdGV4dDogJ1doaWxlIHNrZXB0aWNzIG5vdGUgT2FrZGFsZVxcJ3MgYmlrZSB1c2UgZGlwcGVkIDE4JSBpbiBzbm93LCBwYWlyaW5nIGxhbmVzIHdpdGggZnJlZSBoZWF0ZWQgYnVzZXMga2VwdCBhdHRlbmRhbmNlIHN0ZWFkeS4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdjb3VudGVyY2xhaW0nLFxuICAgICAgICAgICAgY29uZmxpY3RUYWc6IHRydWUsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ0FkZHJlc3NlcyBzZWFzb25hbCBsaW1pdGF0aW9uc1x1MjAxNGlkZWFsIGZvciBDb3VudGVyY2xhaW0uJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdUdXJucyBhIGNhdmVhdCBpbnRvIGEgc3RyZW5ndGhcdTIwMTRmaXRzIENvdW50ZXJjbGFpbSEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdCcmlsbGlhbnQgc3ludGhlc2lzIGNvdW50ZXJjbGFpbSBhZGRyZXNzaW5nIHdpbnRlciB3ZWF0aGVyIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29udHJhZGljdGlvbjoge1xuICAgICAgc291cmNlQTogJ3NjaWVuY2UnLFxuICAgICAgc291cmNlQjogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgdGl0bGU6ICdTZWFzb25hbCBBY3RpdmUtVHJhbnNpdCBHYXAnLFxuICAgICAgZXhjZXJwdEE6ICdTY2llbnRpZmljIEFic3RyYWN0OiBQcm9qZWN0cyBzdGVhZHkgeWVhci1yb3VuZCBkYWlseSBiaWtlIGNvbW11dGluZyBnYWlucy4nLFxuICAgICAgZXhjZXJwdEI6ICdPYWtkYWxlIENhc2UgU3R1ZHk6IFdpbnRlciBiaWtlLWxhbmUgdXNhZ2UgZHJvcHBlZCAxOCUgZHVyaW5nIHNub3d5IHdlZWtzLicsXG4gICAgICBwcm9tcHQ6ICdIb3cgZG8geW91IHRyYW5zcGFyZW50bHkgcmVjb25jaWxlIHRoZSB5ZWFyLXJvdW5kIGJpa2UgcHJvamVjdGlvbiB3aXRoIE9ha2RhbGVcXCdzIDE4JSB3aW50ZXIgZGlwPycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC10cmFuc3BhcmVudCcsXG4gICAgICAgICAgbGFiZWw6ICdJbnRlZ3JhdGVkIER1YWwtTW9kZSBDYXZlYXQnLFxuICAgICAgICAgIHRleHQ6ICdBY2tub3dsZWRnZSB0aGUgMTglIHdpbnRlciBiaWtlIGRpcCBhbmQgZXhwbGFpbiB3aHkgYnVuZGxpbmcgZmFyZS1mcmVlIGhlYXRlZCBidXNlcyBlbnN1cmVzIHJlbGlhYmxlIHllYXItcm91bmQgeW91dGggdHJhbnNpdC4nLFxuICAgICAgICAgIGlzVHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgICAgZmVlZGJhY2s6ICdTaGFycCBzeW50aGVzaXMhIFlvdSB0dXJuZWQgYSBzZWFzb25hbCBjYXZlYXQgaW50byBwcm9vZiB0aGF0IGJvdGggbW9kZXMgYXJlIG5lZWRlZC4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtaWdub3JlJyxcbiAgICAgICAgICBsYWJlbDogJ0lnbm9yZSBXaW50ZXIgRGF0YScsXG4gICAgICAgICAgdGV4dDogJ09ubHkgcmVwb3J0IHNwcmluZyBhbmQgYXV0dW1uIGJpa2UgbnVtYmVycyBzbyB0aGUgZGFpbHkgYWN0aXZpdHkgY2hhcnQgbG9va3MgZmxhdC4nLFxuICAgICAgICAgIGlzVHJhbnNwYXJlbnQ6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnQ2hlcnJ5LXBpY2tpbmcgc2Vhc29ucyB1bmRlcm1pbmVzIHlvdXIgY29tbWl0dGVlIGNyZWRpYmlsaXR5LicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1jdXQtYmlrZXMnLFxuICAgICAgICAgIGxhYmVsOiAnQ2FuY2VsIEJpa2UgQ29ycmlkb3JzJyxcbiAgICAgICAgICB0ZXh0OiAnU2NyYXAgdGhlIGJpa2UgbGFuZXMgZW50aXJlbHkgYmVjYXVzZSAxOCUgZmV3ZXIgcmlkZXJzIGJpa2UgaW4gc25vdy4nLFxuICAgICAgICAgIGlzVHJhbnNwYXJlbnQ6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnT3ZlcnJlYWN0aW5nIHRocm93cyBhd2F5IDgyJSBvZiB3aW50ZXIgcmlkZXJzIGFuZCBhbGwgd2FybS13ZWF0aGVyIGdhaW5zLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgb2JqZWN0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ29iai0yLWJ1ZGdldCcsXG4gICAgICAgIHNwZWFrZXI6ICdDb3VuY2lsb3IgUGF0ZWwnLFxuICAgICAgICByb2xlVGl0bGU6ICdUcmFuc2l0IFRyZWFzdXJlcicsXG4gICAgICAgIHF1ZXN0aW9uOiAnV2FpdmluZyB5b3V0aCBmYXJlcyBjb3N0cyAkMS4yIG1pbGxpb24gYSB5ZWFyLiBXaGVyZSBpcyB0aGUgZWNvbm9taWMganVzdGlmaWNhdGlvbiBmb3IgdGF4cGF5ZXJzPycsXG4gICAgICAgIG1pc3NpbmdIaW50OiAnQ2l0ZSB0aGUgQ29zdCBDaGFydFxcJ3MgJDIuNE0gY29uZ2VzdGlvbiAmIGhlYWx0aCBzYXZpbmdzLCBvciB1c2UgYSBDcmVkaWJpbGl0eSBUb2tlbi4nLFxuICAgICAgICByZXF1aXJlZFNvdXJjZTogJ2Nvc3QnLFxuICAgICAgICBjaXRlT3B0aW9uVGV4dDogJ0NpdGUgQ29zdCBDaGFydDogJDIuNE0gaW4gY29uZ2VzdGlvbiBhbmQgcGVkaWF0cmljIGhlYWx0aCBzYXZpbmdzIGRvdWJsZXMgdGhlICQxLjJNIGNvc3QuJyxcbiAgICAgICAgd2Vha09wdGlvblRleHQ6ICdTYXkgdHJhbnNpdCBidWRnZXRzIGFsd2F5cyBydW4gZGVmaWNpdHMgYW55d2F5LicsXG4gICAgICAgIGRlZmVuZFVuZGVyRmlyZUxpbmU6ICdGbG9vciBEZWZlbnNlOiBcIkludmVzdGluZyAkMS4yTSB1cGZyb250IHByZXZlbnRzIGZhciBjb3N0bGllciByb2FkIGNvbmdlc3Rpb24gYW5kIGVtZXJnZW5jeSBhc3RobWEgY2FyZS5cIicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29iai0yLXdpbnRlcicsXG4gICAgICAgIHNwZWFrZXI6ICdEZWxlZ2F0ZSBNb3JhbGVzJyxcbiAgICAgICAgcm9sZVRpdGxlOiAnU2FmZXR5IENoYWlyJyxcbiAgICAgICAgcXVlc3Rpb246ICdXaGF0IGhhcHBlbnMgdG8gc3R1ZGVudHMgaW4gSmFudWFyeSB3aGVuIHNub3cgbWFrZXMgYmlrZSBsYW5lcyBzbGlwcGVyeT8nLFxuICAgICAgICBtaXNzaW5nSGludDogJ0NpdGUgdGhlIE9ha2RhbGUgQ2FzZSBTdHVkeSBkdWFsIGJ1cy1hbmQtYmlrZSBhcHByb2FjaCBvciB1c2UgYSBDcmVkaWJpbGl0eSBUb2tlbi4nLFxuICAgICAgICByZXF1aXJlZFNvdXJjZTogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICBjaXRlT3B0aW9uVGV4dDogJ0NpdGUgT2FrZGFsZSBQaWxvdDogSGVhdGVkIGZyZWUgYnVzZXMgYWJzb3JiIHRoZSAxOCUgd2ludGVyIGJpa2UgZGlwIHNlYW1sZXNzbHkuJyxcbiAgICAgICAgd2Vha09wdGlvblRleHQ6ICdUZWxsIHN0dWRlbnRzIHRvIGJ1eSBzdHVkZGVkIHNub3cgdGlyZXMgdGhlbXNlbHZlcy4nLFxuICAgICAgICBkZWZlbmRVbmRlckZpcmVMaW5lOiAnRmxvb3IgRGVmZW5zZTogXCJUaGF0IGlzIHdoeSB0aGlzIGJpbGwgZnVuZHMgYm90aCBtb2RlcyB0b2dldGhlclx1MjAxNGV2ZXJ5IHN0dWRlbnQgaGFzIGEgd2FybSBidXMgb3B0aW9uLlwiJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZWJ1dHRhbHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWIyLTEnLFxuICAgICAgICByaXZhbEF0dGFjazogJ1JpdmFsIFBpdGNoOiBcIlBhcmVudHMgY2FuIGp1c3QgZHJpdmUga2lkcyB0byBhZnRlci1zY2hvb2wgY2x1YnMhXCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnSGVhbHRoIFN0dWR5OiBGZXdlciBjYXIgZHJvcC1vZmZzIGN1dCBzY2hvb2wtem9uZSBQTTIuNSBwb2xsdXRpb24gMjclIScsIHNvdXJjZUlkOiAnc2NpZW5jZScsIGlzU3Ryb25nOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnQnV5IGV2ZXJ5IHN0dWRlbnQgYSBwZXJzb25hbCBjYXIuJywgc291cmNlSWQ6ICdjb3N0JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnQ2FuY2VsIGFmdGVyLXNjaG9vbCBjbHVicyBhbHRvZ2V0aGVyLicsIHNvdXJjZUlkOiAnaW50ZXJ2aWV3JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JlYjItMicsXG4gICAgICAgIHJpdmFsQXR0YWNrOiAnUml2YWwgUGl0Y2g6IFwiU3R1ZGVudHMgZG9uXFwndCBhY3R1YWxseSByaWRlIGNpdHkgYnVzZXMhXCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnT2FrZGFsZSBQaWxvdDogWW91dGggYnVzIHJpZGVyc2hpcCBzdXJnZWQgNDElIG9uY2UgZmFyZXMgZHJvcHBlZCEnLCBzb3VyY2VJZDogJ2Nhc2Vfc3R1ZHknLCBpc1N0cm9uZzogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ0J1c2VzIGFyZSBtb3N0bHkgZm9yIHRvdXJpc3RzLicsIHNvdXJjZUlkOiAnY29zdCcsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ01ha2UgYnVzZXMgcnVuIG9uY2UgYSB3ZWVrLicsIHNvdXJjZUlkOiAnc2NpZW5jZScsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWIyLTMnLFxuICAgICAgICByaXZhbEF0dGFjazogJ1JpdmFsIFBpdGNoOiBcIiQyLjUwIGlzblxcJ3QgYSByZWFsIGJhcnJpZXIgZm9yIGZhbWlsaWVzIVwiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ0Rldm9uIE9ydGl6OiAkMi41MC9yaWRlIGhpdHMgJDEwMC9tb250aCwgcHJpY2luZyBvdXQgaGFsZiB0aGUgcm9ib3RpY3MgdGVhbSEnLCBzb3VyY2VJZDogJ2ludGVydmlldycsIGlzU3Ryb25nOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnU3R1ZGVudHMgc2hvdWxkIHNraXAgbHVuY2ggdG8gYWZmb3JkIGJ1cyBmYXJlLicsIHNvdXJjZUlkOiAnY29zdCcsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ09ubHkgc3Vic2lkaXplIEZyaWRheSBhZnRlcm5vb25zLicsIHNvdXJjZUlkOiAnY2FzZV9zdHVkeScsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWIyLTQnLFxuICAgICAgICByaXZhbEF0dGFjazogJ1JpdmFsIFBpdGNoOiBcIkZyZWUgcGFzc2VzIHdpbGwgY2F1c2UgbWFzc2l2ZSBhZHVsdCBmYXJlLWV2YXNpb24hXCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnSW50ZXJ2aWV3OiBFeGlzdGluZyBwaG90byBzdHVkZW50IElEcyBhbHJlYWR5IHNjYW4gY2xlYW5seSBhdCBmYXJlYm94ZXMhJywgc291cmNlSWQ6ICdpbnRlcnZpZXcnLCBpc1N0cm9uZzogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ1JlbW92ZSBhbGwgZmFyZWJveGVzIGNpdHktd2lkZS4nLCBzb3VyY2VJZDogJ3NjaWVuY2UnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdIaXJlIDUwMCBleHRyYSB0aWNrZXQgaW5zcGVjdG9ycy4nLCBzb3VyY2VJZDogJ2Nvc3QnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWVzaC13aWZpJyxcbiAgICBiaWxsTnVtYmVyOiAnQklMTCAjMzEyJyxcbiAgICB0aXRsZTogJ05laWdoYm9yaG9vZCBNZXNoIFdpLUZpICYgRGV2aWNlIExlbmRpbmcnLFxuICAgIHN1YnRpdGxlOiAnQ2xvc2luZyB0aGUgZXZlbmluZyBob21ld29yayBnYXAgd2l0aCBjb21tdW5pdHkgYnJvYWRiYW5kJyxcbiAgICBwYXNzVGhyZXNob2xkOiA3NSxcbiAgICBkdXJhdGlvblNlY29uZHM6IDEyMCxcbiAgICBzb3VyY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2NpZW5jZScsXG4gICAgICAgIHRhYlRpdGxlOiAnU2NpZW50aWZpYyBBYnN0cmFjdCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdFRC1URUNIIFJFU0VBUkNIJyxcbiAgICAgICAgY29sb3JIZXg6ICcjMzhiZGY4JyxcbiAgICAgICAgc3VtbWFyeTogJ1JlbGlhYmxlIGhvbWUgYnJvYWRiYW5kIGNvcnJlbGF0ZXMgd2l0aCBhIDE5JSByaXNlIGluIGhvbWV3b3JrIGNvbXBsZXRpb24gYW5kIGhpZ2hlciBtaWRkbGUtc2Nob29sIFNURU0gZW5yb2xsbWVudC4nLFxuICAgICAgICBhdHRyaWJ1dGlvbjogJ05hdGlvbmFsIEVkdWNhdGlvbiBBY2Nlc3MgTGFiJyxcbiAgICAgICAgc25pcHBldHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLXNjaS1jbGFpbScsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ3NjaWVuY2UnLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJysxOSUgSG9tZXdvcmsgQ29tcGxldGlvbicsXG4gICAgICAgICAgICB0ZXh0OiAnRXhwYW5kaW5nIG5laWdoYm9yaG9vZCBtZXNoIFdpLUZpIHdpbGwgcmFpc2Ugc3R1ZGVudCBob21ld29yayBjb21wbGV0aW9uIGJ5IDE5JSBhbmQgd2lkZW4gU1RFTSBwYXJ0aWNpcGF0aW9uLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2NsYWltJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnQ3Jpc3AsIHJlc2VhcmNoLWFuY2hvcmVkIENsYWltIScsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnU3Ryb25nIGZpbmRpbmdcdTIwMTRiZXN0IHBvc2l0aW9uZWQgYXMgeW91ciBjZW50cmFsIENsYWltLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ0ZpdHMgQ2xhaW0gbXVjaCBiZXR0ZXIgdGhhbiBDb3VudGVyY2xhaW0uJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLXNjaS1ldicsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ3NjaWVuY2UnLFxuICAgICAgICAgICAgc2hvcnRMYWJlbDogJ1NURU0gRW5yb2xsbWVudCBCb29zdCcsXG4gICAgICAgICAgICB0ZXh0OiAnTG9uZ2l0dWRpbmFsIHRyYWNraW5nIGxpbmtzIHN0ZWFkeSBob21lIGNvbm5lY3Rpdml0eSB0byBtZWFzdXJhYmxlIGdhaW5zIGluIGNvZGluZywgbGFiIHJlc2VhcmNoLCBhbmQgU1RFTSBzaWduLXVwcy4nLFxuICAgICAgICAgICAgYmVzdFJvbGU6ICdldmlkZW5jZScsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ0RldGFpbGVkIGFjYWRlbWljIG1ldHJpY1x1MjAxNHN0cm9uZ2VzdCBpbiBFdmlkZW5jZS4nLFxuICAgICAgICAgICAgICBldmlkZW5jZTogJ1NvbGlkIGVtcGlyaWNhbCBldmlkZW5jZSBzdXBwb3J0aW5nIGVkdWNhdGlvbmFsIFJPSSEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdCZXR0ZXIgcGxhY2VkIGluIEV2aWRlbmNlLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ludGVydmlldycsXG4gICAgICAgIHRhYlRpdGxlOiAnSW50ZXJ2aWV3IFF1b3RlJyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ0xJQlJBUlkgVEVTVElNT05ZJyxcbiAgICAgICAgY29sb3JIZXg6ICcjMmRkNGJmJyxcbiAgICAgICAgc3VtbWFyeTogJ1wiRXZlcnkgZXZlbmluZyBhdCA2IFBNLCB0d2VudHkgc3R1ZGVudHMgc2l0IG9uIHRoZSBsaWJyYXJ5IHN0ZXBzIGp1c3QgdG8gY2F0Y2ggb3VyIG91dGRvb3IgV2ktRmkgc2lnbmFsLlwiJyxcbiAgICAgICAgYXR0cmlidXRpb246ICdFbGVuYSBTYXRvLCBQdWJsaWMgTGlicmFyaWFuJyxcbiAgICAgICAgc25pcHBldHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWludC1ldicsXG4gICAgICAgICAgICBzb3VyY2VJZDogJ2ludGVydmlldycsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnMjAgU3R1ZGVudHMgb24gU3RlcHMnLFxuICAgICAgICAgICAgdGV4dDogJ0xpYnJhcmlhbiBFbGVuYSBTYXRvIHJlcG9ydHMgMjAgc3R1ZGVudHMgaHVkZGxlIG9uIG91dGRvb3Igc3RlcHMgbmlnaHRseSB0byBmaW5pc2ggaG9tZXdvcmsgYWZ0ZXIgY2xvc2luZyB0aW1lLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2V2aWRlbmNlJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnVml2aWQgZnJvbnRsaW5lIG9ic2VydmF0aW9uXHUyMDE0c2hpbmVzIGluIEV2aWRlbmNlIScsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnUG93ZXJmdWwgaHVtYW4gZXZpZGVuY2UgcHJvdmluZyB1cmdlbnQgbmVlZCEnLFxuICAgICAgICAgICAgICBjb3VudGVyY2xhaW06ICdTdHJvbmdlc3QgYXMgc3VwcG9ydGluZyBFdmlkZW5jZS4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczMtaW50LWNjJyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnaW50ZXJ2aWV3JyxcbiAgICAgICAgICAgIHNob3J0TGFiZWw6ICdMaWJyYXJ5IEZpbHRlciBTYWZlZ3VhcmRzJyxcbiAgICAgICAgICAgIHRleHQ6ICdDcml0aWNzIHdvcnJ5IGFib3V0IHVuc3VwZXJ2aXNlZCBicm93c2luZywgeWV0IFNhdG8gY29uZmlybXMgbGlicmFyeSBjb250ZW50IGZpbHRlcnMgYWxyZWFkeSBwcm90ZWN0IHN0dWRlbnQgbGVuZGluZyBraXRzLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2NvdW50ZXJjbGFpbScsXG4gICAgICAgICAgICBmaXRGZWVkYmFjazoge1xuICAgICAgICAgICAgICBjbGFpbTogJ0FkZHJlc3NlcyBzYWZldHkgY29uY2VybnNcdTIwMTRpZGVhbCBmb3IgQ291bnRlcmNsYWltIScsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnRGlyZWN0bHkgYW5zd2VycyBmaWx0ZXJpbmcgb2JqZWN0aW9uc1x1MjAxNGJlc3QgaW4gQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ1JlYXNzdXJpbmcgY291bnRlcmNsYWltIGFkZHJlc3NpbmcgZGlnaXRhbCBzYWZldHkhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29zdCcsXG4gICAgICAgIHRhYlRpdGxlOiAnQ29zdCBDaGFydCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICczLVlFQVIgSU5GUkFTVFJVQ1RVUkUnLFxuICAgICAgICBjb2xvckhleDogJyNmNTllMGInLFxuICAgICAgICBzdW1tYXJ5OiAnTXVuaWNpcGFsIG1lc2ggbm9kZXMgY29zdCAkMjgwayBvdmVyIDMgeWVhcnNcdTIwMTRsZXNzIHRoYW4gaGFsZiB0aGUgJDY0MGsgY29zdCBvZiBpbmRpdmlkdWFsIGNvbW1lcmNpYWwgaG90c3BvdHMsIHRhcmdldGluZyA5MiUgY292ZXJhZ2UuJyxcbiAgICAgICAgYXR0cmlidXRpb246ICdNdW5pY2lwYWwgSVQgT2ZmaWNlJyxcbiAgICAgICAgY2hhcnRCYXJzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJ01lc2ggTm9kZXMnLCB2YWx1ZTogNDQsIGRpc3BsYXlWYWx1ZTogJyQyODBrJywgYWNjZW50OiAncG9zaXRpdmUnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJ0hvdHNwb3RzICgzeXIpJywgdmFsdWU6IDEwMCwgZGlzcGxheVZhbHVlOiAnJDY0MGsnLCBhY2NlbnQ6ICd3YXJuaW5nJyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICdUYXJnZXQgUmVhY2gnLCB2YWx1ZTogOTIsIGRpc3BsYXlWYWx1ZTogJzkyJScsIGFjY2VudDogJ3ByaW1hcnknIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHNuaXBwZXRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMy1jb3N0LWV2JyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnY29zdCcsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnJDM2MGsgQ2hlYXBlciBUaGFuIEhvdHNwb3RzJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaHJlZS15ZWFyIElUIHByb2plY3Rpb25zIHNob3cgbXVuaWNpcGFsIG1lc2ggbm9kZXMgY29zdCAkMjgwa1x1MjAxNHNhdmluZyAkMzYwayBjb21wYXJlZCB0byBjb21tZXJjaWFsIGNlbGx1bGFyIGhvdHNwb3RzLicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2V2aWRlbmNlJyxcbiAgICAgICAgICAgIGNvbmZsaWN0VGFnOiB0cnVlLFxuICAgICAgICAgICAgZml0RmVlZGJhY2s6IHtcbiAgICAgICAgICAgICAgY2xhaW06ICdTdHJvbmcgY29zdCBjb21wYXJpc29uXHUyMDE0c2hpbmVzIGluIEV2aWRlbmNlLicsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnQ2xlYXIgZmluYW5jaWFsIGV2aWRlbmNlIHByb3Zpbmcgc21hcnQgc3BlbmRpbmchJyxcbiAgICAgICAgICAgICAgY291bnRlcmNsYWltOiAnV29ya3Mgd2VsbCBpbiBFdmlkZW5jZSBvciBDb3VudGVyY2xhaW0uJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWNvc3QtY2MnLFxuICAgICAgICAgICAgc291cmNlSWQ6ICdjb3N0JyxcbiAgICAgICAgICAgIHNob3J0TGFiZWw6ICdBdm9pZHMgTW9udGhseSBDYXJyaWVyIEZlZXMnLFxuICAgICAgICAgICAgdGV4dDogJ09wcG9uZW50cyBwcmVmZXIgaGFuZGluZyBvdXQgY29tbWVyY2lhbCBob3RzcG90cywgYnV0IHJlY3VycmluZyBjYXJyaWVyIHN1YnNjcmlwdGlvbnMgY29zdCAkNjQwayB3aXRoIG5vIG93bmVkIGFzc2V0IGxlZnQuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY291bnRlcmNsYWltJyxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnUmVidXRzIHRoZSByaXZhbCBob3RzcG90IHBsYW5cdTIwMTRpZGVhbCBmb3IgQ291bnRlcmNsYWltIScsXG4gICAgICAgICAgICAgIGV2aWRlbmNlOiAnQ29tcGFyYXRpdmUgcmVidXR0YWxcdTIwMTRzdHJvbmdlc3QgaW4gQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ1NoYXJwIGZpc2NhbCBjb3VudGVyY2xhaW0gYWdhaW5zdCByZWN1cnJpbmcgY2FycmllciBmZWVzIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICB0YWJUaXRsZTogJ0xvY2FsIENhc2UgU3R1ZHknLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnSEFSQk9SIERJU1RSSUNUIFBJTE9UJyxcbiAgICAgICAgY29sb3JIZXg6ICcjYTc4YmZhJyxcbiAgICAgICAgc3VtbWFyeTogJ0hhcmJvciBEaXN0cmljdCBtZXNoIG5vZGVzIHJlYWNoZWQgODglIG9mIGFwYXJ0bWVudHMgaW4gNCBtb250aHM7IDEyJSBvZiBvbGRlciBicmljayBidWlsZGluZ3MgbmVlZGVkIHdpbmRvdyByZXBlYXRlcnMuJyxcbiAgICAgICAgYXR0cmlidXRpb246ICdIYXJib3IgQ2l2aWMgVGVjaCBBdWRpdCcsXG4gICAgICAgIHNuaXBwZXRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMy1jYXNlLWNsYWltJyxcbiAgICAgICAgICAgIHNvdXJjZUlkOiAnY2FzZV9zdHVkeScsXG4gICAgICAgICAgICBzaG9ydExhYmVsOiAnUmFwaWQgNC1Nb250aCBSb2xsb3V0JyxcbiAgICAgICAgICAgIHRleHQ6ICdTY2FsaW5nIEhhcmJvciBEaXN0cmljdFxcJ3MgNC1tb250aCBtZXNoIHJvbGxvdXQgd2lsbCBjb25uZWN0IG5lYXJseSBldmVyeSB1bmRlcnNlcnZlZCBob3VzZWhvbGQgYmVmb3JlIG5leHQgc2VtZXN0ZXIuJyxcbiAgICAgICAgICAgIGJlc3RSb2xlOiAnY2xhaW0nLFxuICAgICAgICAgICAgZml0RmVlZGJhY2s6IHtcbiAgICAgICAgICAgICAgY2xhaW06ICdBY3Rpb25hYmxlLCB0aW1lbGluZS1iYWNrZWQgQ2xhaW0hJyxcbiAgICAgICAgICAgICAgZXZpZGVuY2U6ICdHb29kIHBpbG90IHByZWNlZGVudFx1MjAxNGFsc28gZml0cyBDbGFpbSB3ZWxsLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ0JldHRlciBzdWl0ZWQgYXMgQ2xhaW0uJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWNhc2UtY2MnLFxuICAgICAgICAgICAgc291cmNlSWQ6ICdjYXNlX3N0dWR5JyxcbiAgICAgICAgICAgIHNob3J0TGFiZWw6ICdXaW5kb3cgUmVwZWF0ZXJzIEZpeCBCcmljaycsXG4gICAgICAgICAgICB0ZXh0OiAnU2tlcHRpY3MgY2l0ZSBIYXJib3JcXCdzIDEyJSBicmljay13YWxsIHNpZ25hbCBsb3NzLCB5ZXQgbG93LWNvc3Qgd2luZG93IHJlcGVhdGVycyBicmlkZ2UgdGhvc2UgYXBhcnRtZW50cyBjbGVhbmx5LicsXG4gICAgICAgICAgICBiZXN0Um9sZTogJ2NvdW50ZXJjbGFpbScsXG4gICAgICAgICAgICBjb25mbGljdFRhZzogdHJ1ZSxcbiAgICAgICAgICAgIGZpdEZlZWRiYWNrOiB7XG4gICAgICAgICAgICAgIGNsYWltOiAnQW5zd2VycyBhIHRlY2huaWNhbCBsaW1pdGF0aW9uXHUyMDE0aWRlYWwgZm9yIENvdW50ZXJjbGFpbSEnLFxuICAgICAgICAgICAgICBldmlkZW5jZTogJ0dyZWF0IHRlY2huaWNhbCBmaXhcdTIwMTRzdHJvbmdlc3QgaW4gQ291bnRlcmNsYWltLicsXG4gICAgICAgICAgICAgIGNvdW50ZXJjbGFpbTogJ1Byb2FjdGl2ZSBjb3VudGVyY2xhaW0gc29sdmluZyB0aGUgYnJpY2stYnVpbGRpbmcgZ2FwIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29udHJhZGljdGlvbjoge1xuICAgICAgc291cmNlQTogJ2Nvc3QnLFxuICAgICAgc291cmNlQjogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgdGl0bGU6ICdDb3ZlcmFnZSBSYXRlIERpc2NyZXBhbmN5JyxcbiAgICAgIGV4Y2VycHRBOiAnQ29zdCBDaGFydDogUHJvamVjdHMgOTIlIG5laWdoYm9yaG9vZCBob3VzZWhvbGQgY292ZXJhZ2UuJyxcbiAgICAgIGV4Y2VycHRCOiAnSGFyYm9yIENhc2UgU3R1ZHk6IEFjaGlldmVkIDg4JSBpbml0aWFsIGNvdmVyYWdlOyAxMiUgb2YgYnJpY2sgYnVpbGRpbmdzIGhhZCB3ZWFrIGluZG9vciBzaWduYWwuJyxcbiAgICAgIHByb21wdDogJ0hvdyBkbyB5b3UgdHJhbnNwYXJlbnRseSByZWNvbmNpbGUgdGhlIDkyJSB0YXJnZXQgd2l0aCBIYXJib3IgRGlzdHJpY3RcXCdzIDg4JSBpbml0aWFsIGNvdmVyYWdlPycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC10cmFuc3BhcmVudCcsXG4gICAgICAgICAgbGFiZWw6ICdCdWRnZXQgV2luZG93IFJlcGVhdGVycycsXG4gICAgICAgICAgdGV4dDogJ1JlcG9ydCA4OCUgaW1tZWRpYXRlIHJvb2Z0b3AgcmVhY2ggYW5kIGVhcm1hcmsgbG93LWNvc3Qgd2luZG93IHJlcGVhdGVycyBmb3Igb2xkZXIgYnJpY2sgYnVpbGRpbmdzIHRvIGhpdCB0aGUgOTIlIGdvYWwuJyxcbiAgICAgICAgICBpc1RyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnVHJhbnNwYXJlbnQgZW5naW5lZXJpbmchIFRoZSBjb21taXR0ZWUgcmVzcGVjdHMgeW91ciBob25lc3QgY292ZXJhZ2UgcGxhbi4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtaW5mbGF0ZScsXG4gICAgICAgICAgbGFiZWw6ICdSb3VuZCA4OCUgVXAgdG8gOTIlJyxcbiAgICAgICAgICB0ZXh0OiAnQ2xhaW0gYm90aCBzdHVkaWVzIHByb3ZlIDkyJSBjb3ZlcmFnZSBhbmQgc2tpcCBtZW50aW9uaW5nIG9sZGVyIGJyaWNrIGFwYXJ0bWVudHMuJyxcbiAgICAgICAgICBpc1RyYW5zcGFyZW50OiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazogJ0luZmxhdGluZyBwaWxvdCBudW1iZXJzIGludml0ZXMgc2hhcnAgY29tbWl0dGVlIHB1c2hiYWNrLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1hYmFuZG9uJyxcbiAgICAgICAgICBsYWJlbDogJ0Ryb3AgQnJpY2sgTmVpZ2hib3Job29kcycsXG4gICAgICAgICAgdGV4dDogJ0V4Y2x1ZGUgb2xkZXIgYnJpY2sgYXBhcnRtZW50IGJsb2NrcyBmcm9tIHRoZSBiaWxsIGVudGlyZWx5LicsXG4gICAgICAgICAgaXNUcmFuc3BhcmVudDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2s6ICdFeGNsdWRpbmcgb2xkZXIgYnVpbGRpbmdzIGxlYXZlcyBvdXQgdGhlIHZlcnkgc3R1ZGVudHMgd2hvIG5lZWQgaGVscCBtb3N0LicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgb2JqZWN0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ29iai0zLWhvdHNwb3QnLFxuICAgICAgICBzcGVha2VyOiAnQ291bmNpbG9yIENobycsXG4gICAgICAgIHJvbGVUaXRsZTogJ0J1ZGdldCBDb21taXR0ZWUnLFxuICAgICAgICBxdWVzdGlvbjogJ1doeSBidWlsZCBjaXR5IG1lc2ggYW50ZW5uYXMgd2hlbiB3ZSBjYW4ganVzdCByZW50IGNlbGx1bGFyIGhvdHNwb3RzIGZyb20gYSB0ZWxlY29tIGNvbXBhbnk/JyxcbiAgICAgICAgbWlzc2luZ0hpbnQ6ICdDaXRlIHRoZSBDb3N0IENoYXJ0XFwncyAzLXllYXIgJDI4MGsgdnMuICQ2NDBrIGNvbXBhcmlzb24gb3Igc3BlbmQgYSBDcmVkaWJpbGl0eSBUb2tlbi4nLFxuICAgICAgICByZXF1aXJlZFNvdXJjZTogJ2Nvc3QnLFxuICAgICAgICBjaXRlT3B0aW9uVGV4dDogJ0NpdGUgQ29zdCBDaGFydDogTWVzaCBjb3N0cyAkMjgwayBvdmVyIDMgeWVhcnNcdTIwMTRzYXZpbmcgJDM2MGsgb3ZlciAkNjQwayBob3RzcG90IHJlbnRhbHMuJyxcbiAgICAgICAgd2Vha09wdGlvblRleHQ6ICdTYXkgYW50ZW5uYXMgbG9vayBjb29sZXIgb24gcm9vZnRvcHMgdGhhbiBob3RzcG90cy4nLFxuICAgICAgICBkZWZlbmRVbmRlckZpcmVMaW5lOiAnRmxvb3IgRGVmZW5zZTogXCJSZW50aW5nIGhvdHNwb3RzIGRyYWlucyAkNjQwayB3aXRoIG5vdGhpbmcgb3duZWQ7IG1lc2ggYnVpbGRzIHBlcm1hbmVudCBjaXZpYyBpbmZyYXN0cnVjdHVyZS5cIicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29iai0zLWJyaWNrJyxcbiAgICAgICAgc3BlYWtlcjogJ0RlbGVnYXRlIFNpbmdoJyxcbiAgICAgICAgcm9sZVRpdGxlOiAnSW5mcmFzdHJ1Y3R1cmUgUmVwJyxcbiAgICAgICAgcXVlc3Rpb246ICdIYXJib3IgRGlzdHJpY3Qgc2F3IDEyJSBvZiBicmljayBhcGFydG1lbnRzIHN0cnVnZ2xlIHdpdGggaW5kb29yIHNpZ25hbC4gSXNuXFwndCB0aGF0IGEgZmxhdz8nLFxuICAgICAgICBtaXNzaW5nSGludDogJ0NpdGUgdGhlIEhhcmJvciBDYXNlIFN0dWR5IHdpbmRvdy1yZXBlYXRlciBmaXggb3IgZGVmZW5kIHdpdGggYSBDcmVkaWJpbGl0eSBUb2tlbi4nLFxuICAgICAgICByZXF1aXJlZFNvdXJjZTogJ2Nhc2Vfc3R1ZHknLFxuICAgICAgICBjaXRlT3B0aW9uVGV4dDogJ0NpdGUgSGFyYm9yIEF1ZGl0OiBMb3ctY29zdCB3aW5kb3cgcmVwZWF0ZXJzIGJyaWRnZSB0aGUgMTIlIGJyaWNrLWJ1aWxkaW5nIGdhcCBjbGVhbmx5LicsXG4gICAgICAgIHdlYWtPcHRpb25UZXh0OiAnVGVsbCBicmljay1idWlsZGluZyBzdHVkZW50cyB0byBzaXQgb3V0c2lkZSBvbiB0aGUgc2lkZXdhbGsuJyxcbiAgICAgICAgZGVmZW5kVW5kZXJGaXJlTGluZTogJ0Zsb29yIERlZmVuc2U6IFwiV2UgYnVpbHQgSGFyYm9yXFwncyBsZXNzb25zIGludG8gb3VyIHJvbGxvdXRcdTIwMTR3aW5kb3cgcmVwZWF0ZXJzIGFyZSBwcmUtYWxsb2NhdGVkIGZvciBicmljayBibG9ja3MuXCInLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlYnV0dGFsczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3JlYjMtMScsXG4gICAgICAgIHJpdmFsQXR0YWNrOiAnUml2YWwgUGl0Y2g6IFwiU3R1ZGVudHMgY2FuIGp1c3QgdXNlIFdpLUZpIGF0IHRoZSBwdWJsaWMgbGlicmFyeSFcIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdFbGVuYSBTYXRvOiBMaWJyYXJpZXMgY2xvc2UgYXQgNiBQTVx1MjAxNDIwIGtpZHMgYXJlIHN0dWNrIG9uIGNvbGQgc3RlcHMhJywgc291cmNlSWQ6ICdpbnRlcnZpZXcnLCBpc1N0cm9uZzogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ0FzayBzdHVkZW50cyB0byBkbyBob21ld29yayBkdXJpbmcgbHVuY2ggb25seS4nLCBzb3VyY2VJZDogJ3NjaWVuY2UnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdQcmludCBvdXQgdGhlIGVudGlyZSBpbnRlcm5ldCBvbiBwYXBlci4nLCBzb3VyY2VJZDogJ2Nvc3QnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmViMy0yJyxcbiAgICAgICAgcml2YWxBdHRhY2s6ICdSaXZhbCBQaXRjaDogXCJIb21lIGludGVybmV0IGRvZXNuXFwndCBhY3R1YWxseSBpbXByb3ZlIGdyYWRlcyFcIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdFZC1UZWNoIExhYjogSG9tZSBicm9hZGJhbmQgZHJpdmVzIGEgMTklIGhvbWV3b3JrIGp1bXAgJiBTVEVNIGdhaW5zIScsIHNvdXJjZUlkOiAnc2NpZW5jZScsIGlzU3Ryb25nOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnR3JhZGVzIGFyZSBtb3N0bHkgbHVjayBhbnl3YXkuJywgc291cmNlSWQ6ICdjYXNlX3N0dWR5JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnQmFuIGRpZ2l0YWwgaG9tZXdvcmsgYXNzaWdubWVudHMuJywgc291cmNlSWQ6ICdpbnRlcnZpZXcnLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmViMy0zJyxcbiAgICAgICAgcml2YWxBdHRhY2s6ICdSaXZhbCBQaXRjaDogXCJDaXR5LXJ1biBtZXNoIG5ldHdvcmtzIGFyZSB3YXkgdG9vIGV4cGVuc2l2ZSFcIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdDb3N0IENoYXJ0OiAkMjgwayBvdmVyIDMgeWVhcnMgYmVhdHMgJDY0MGsgY29tbWVyY2lhbCBob3RzcG90cyBieSAkMzYwayEnLCBzb3VyY2VJZDogJ2Nvc3QnLCBpc1N0cm9uZzogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ0NoYXJnZSBzdHVkZW50cyAkNTAgYSBtb250aCB0byBsb2cgaW4uJywgc291cmNlSWQ6ICdjYXNlX3N0dWR5JywgaXNTdHJvbmc6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnV2FpdCB0ZW4geWVhcnMgZm9yIHByaWNlcyB0byBkcm9wLicsIHNvdXJjZUlkOiAnc2NpZW5jZScsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWIzLTQnLFxuICAgICAgICByaXZhbEF0dGFjazogJ1JpdmFsIFBpdGNoOiBcIlVuZmlsdGVyZWQgZnJlZSBXaS1GaSBpc25cXCd0IHNhZmUgZm9yIG1pZGRsZS1zY2hvb2xlcnMhXCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnTGlicmFyeSBUZXN0aW1vbnk6IEV4aXN0aW5nIHNjaG9vbC9saWJyYXJ5IGZpbHRlcnMgcHJvdGVjdCBldmVyeSBsZW5kaW5nIGtpdCEnLCBzb3VyY2VJZDogJ2ludGVydmlldycsIGlzU3Ryb25nOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnVHVybiBvZmYgV2ktRmkgYWZ0ZXIgNSBtaW51dGVzLicsIHNvdXJjZUlkOiAnY29zdCcsIGlzU3Ryb25nOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ09ubHkgYWxsb3cgcGxhaW4tdGV4dCBlbWFpbC4nLCBzb3VyY2VJZDogJ2Nhc2Vfc3R1ZHknLCBpc1N0cm9uZzogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1MgPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fYXNzZW1ibHkubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIGxpbms6ICdhc3NldHMvYXVkaW8vc2Z4X2xpbmsud2F2JyxcbiAgcmVjb25jaWxlOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZWNvbmNpbGUud2F2JyxcbiAgZ2F2ZWw6ICdhc3NldHMvYXVkaW8vc2Z4X2dhdmVsLndhdicsXG4gIHRva2VuOiAnYXNzZXRzL2F1ZGlvL3NmeF90b2tlbi53YXYnLFxuICBkb21pbmFuY2U6ICdhc3NldHMvYXVkaW8vc2Z4X2RvbWluYW5jZS53YXYnLFxuICByZWJ1dHRhbEhpdDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVidXR0YWxfaGl0LndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG4gIGRlZmVhdDogJ2Fzc2V0cy9hdWRpby9zZnhfZGVmZWF0LndhdicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPSBFeGNsdWRlPGtleW9mIHR5cGVvZiBUUkFDS1MsICdiZ20nPjtcblxuY2xhc3MgQ2l2aWNBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NpdmljX3N5bnRoZXNpc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWdyLmxvYWQoVFJBQ0tTKS50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGNpdmljQXVkaW8gPSBuZXcgQ2l2aWNBdWRpbygpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU0NFTkFSSU9TLCBTT1VSQ0VfTUVUQSB9IGZyb20gJy4uL2RhdGEvc2NlbmFyaW9zJztcbmltcG9ydCB7IGNpdmljQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFjdGl2ZUxpbmtWaXN1YWwsXG4gIEFjdGl2ZU9iamVjdGlvblN0YXRlLFxuICBFdmlkZW5jZVNuaXBwZXQsXG4gIEZsb29yRG9taW5hbmNlU3RhdGUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQaXRjaFJvbGUsXG4gIFBpdGNoU2xvdFN0YXRlLFxuICBQb2xpY3lTY2VuYXJpbyxcbiAgU291cmNlSWQsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgYmVzdEJ5U2NlbmFyaW86IFJlY29yZDxzdHJpbmcsIHsgYXBwcm92YWw6IG51bWJlcjsgcmFuazogc3RyaW5nIH0+O1xufVxuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVkUHJvZ3Jlc3MgPSB7IGJlc3RCeVNjZW5hcmlvOiB7fSB9O1xuXG5leHBvcnQgY2xhc3MgR2FtZUNvbnRyb2xsZXIgZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBwdWJsaWMgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHVibGljIHNjZW5hcmlvSW5kZXggPSAwO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHVibGljIHNsb3RzOiBSZWNvcmQ8UGl0Y2hSb2xlLCBQaXRjaFNsb3RTdGF0ZT4gPSB7XG4gICAgY2xhaW06IHsgcm9sZTogJ2NsYWltJywgc25pcHBldElkOiBudWxsLCBzb3VyY2VJZDogbnVsbCwgaXNTdHJvbmdGaXQ6IGZhbHNlIH0sXG4gICAgZXZpZGVuY2U6IHsgcm9sZTogJ2V2aWRlbmNlJywgc25pcHBldElkOiBudWxsLCBzb3VyY2VJZDogbnVsbCwgaXNTdHJvbmdGaXQ6IGZhbHNlIH0sXG4gICAgY291bnRlcmNsYWltOiB7IHJvbGU6ICdjb3VudGVyY2xhaW0nLCBzbmlwcGV0SWQ6IG51bGwsIHNvdXJjZUlkOiBudWxsLCBpc1N0cm9uZ0ZpdDogZmFsc2UgfSxcbiAgfTtcblxuICBwdWJsaWMgYWN0aXZlVGFyZ2V0U2xvdDogUGl0Y2hSb2xlID0gJ2NsYWltJztcbiAgcHVibGljIHNlbGVjdGVkU25pcHBldElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIGFwcHJvdmFsID0gMjQ7XG4gIHB1YmxpYyBib251c0FwcHJvdmFsID0gMDtcbiAgcHVibGljIGNyZWRpYmlsaXR5VG9rZW5zID0gMztcbiAgcHVibGljIHJlYWRvbmx5IG1heENyZWRpYmlsaXR5VG9rZW5zID0gMztcbiAgcHVibGljIHRpbWVSZW1haW5pbmcgPSAxMjA7XG5cbiAgcHVibGljIGNvbnRyYWRpY3Rpb25SZXNvbHZlZCA9IGZhbHNlO1xuICBwdWJsaWMgY29udHJhZGljdGlvbk1vZGFsT3BlbiA9IGZhbHNlO1xuICBwdWJsaWMgY29udHJhZGljdGlvbkZlZWRiYWNrOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICBwdWJsaWMgYWN0aXZlT2JqZWN0aW9uOiBBY3RpdmVPYmplY3Rpb25TdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgb2JqZWN0aW9uc1RyaWdnZXJlZCA9IDA7XG4gIHB1YmxpYyBvYmplY3Rpb25zQ2xlYXJlZCA9IDA7XG4gIHByaXZhdGUgbmV4dE9iamVjdGlvblRpbWVyID0gMjY7XG5cbiAgcHVibGljIGZsb29yRG9taW5hbmNlOiBGbG9vckRvbWluYW5jZVN0YXRlID0ge1xuICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgY29tcGxldGVkOiBmYWxzZSxcbiAgICB0aW1lUmVtYWluaW5nOiAxMCxcbiAgICB0b3RhbER1cmF0aW9uOiAxMCxcbiAgICBjdXJyZW50UHJvbXB0SW5kZXg6IDAsXG4gICAgaGl0czogMCxcbiAgICBib251c0Vhcm5lZDogMCxcbiAgfTtcblxuICBwdWJsaWMgYWR2aXNvck1lc3NhZ2UgPSAnU2VsZWN0IGV2aWRlbmNlIHNuaXBwZXRzIGZyb20gYXQgbGVhc3QgMyBkaXN0aW5jdCBzb3VyY2VzIHRvIGJ1aWxkIHlvdXIgQ2xhaW0gXHUyMTkyIEV2aWRlbmNlIFx1MjE5MiBDb3VudGVyY2xhaW0gcGl0Y2guJztcbiAgcHVibGljIGFkdmlzb3JUb25lOiAnbmV1dHJhbCcgfCAncG9zaXRpdmUnIHwgJ3dhcm5pbmcnID0gJ25ldXRyYWwnO1xuICBwdWJsaWMgaGVscE9wZW4gPSBmYWxzZTtcblxuICBwdWJsaWMgc2F2ZWRQcm9ncmVzczogU2F2ZWRQcm9ncmVzcyA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB2b2lkIGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPignY2l2aWNfc3ludGhlc2lzX3Byb2dyZXNzX3YxJywgREVGQVVMVF9TQVZFKS50aGVuKChsb2FkZWQpID0+IHtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcgJiYgbG9hZGVkLmJlc3RCeVNjZW5hcmlvKSB7XG4gICAgICAgIHRoaXMuc2F2ZWRQcm9ncmVzcyA9IGxvYWRlZDtcbiAgICAgICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0IHNjZW5hcmlvKCk6IFBvbGljeVNjZW5hcmlvIHtcbiAgICByZXR1cm4gU0NFTkFSSU9TW3RoaXMuc2NlbmFyaW9JbmRleF0gPz8gU0NFTkFSSU9TWzBdO1xuICB9XG5cbiAgcHVibGljIGdldFNuaXBwZXRCeUlkKGlkOiBzdHJpbmcgfCBudWxsKTogRXZpZGVuY2VTbmlwcGV0IHwgbnVsbCB7XG4gICAgaWYgKCFpZCkgcmV0dXJuIG51bGw7XG4gICAgZm9yIChjb25zdCBzcmMgb2YgdGhpcy5zY2VuYXJpby5zb3VyY2VzKSB7XG4gICAgICBjb25zdCBmb3VuZCA9IHNyYy5zbmlwcGV0cy5maW5kKChzKSA9PiBzLmlkID09PSBpZCk7XG4gICAgICBpZiAoZm91bmQpIHJldHVybiBmb3VuZDtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwdWJsaWMgZ2V0TGlua2VkU291cmNlcygpOiBTb3VyY2VJZFtdIHtcbiAgICBjb25zdCBzZXQgPSBuZXcgU2V0PFNvdXJjZUlkPigpO1xuICAgIChbJ2NsYWltJywgJ2V2aWRlbmNlJywgJ2NvdW50ZXJjbGFpbSddIGFzIFBpdGNoUm9sZVtdKS5mb3JFYWNoKChyb2xlKSA9PiB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zbG90c1tyb2xlXS5zb3VyY2VJZDtcbiAgICAgIGlmIChzKSBzZXQuYWRkKHMpO1xuICAgIH0pO1xuICAgIGlmICh0aGlzLmNvbnRyYWRpY3Rpb25SZXNvbHZlZCkge1xuICAgICAgc2V0LmFkZCh0aGlzLnNjZW5hcmlvLmNvbnRyYWRpY3Rpb24uc291cmNlQSk7XG4gICAgICBzZXQuYWRkKHRoaXMuc2NlbmFyaW8uY29udHJhZGljdGlvbi5zb3VyY2VCKTtcbiAgICB9XG4gICAgcmV0dXJuIEFycmF5LmZyb20oc2V0KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRBY3RpdmVMaW5rcygpOiBBY3RpdmVMaW5rVmlzdWFsW10ge1xuICAgIGNvbnN0IGxpbmtzOiBBY3RpdmVMaW5rVmlzdWFsW10gPSBbXTtcbiAgICAoWydjbGFpbScsICdldmlkZW5jZScsICdjb3VudGVyY2xhaW0nXSBhcyBQaXRjaFJvbGVbXSkuZm9yRWFjaCgocm9sZSkgPT4ge1xuICAgICAgY29uc3Qgc2xvdCA9IHRoaXMuc2xvdHNbcm9sZV07XG4gICAgICBpZiAoc2xvdC5zb3VyY2VJZCkge1xuICAgICAgICBsaW5rcy5wdXNoKHtcbiAgICAgICAgICBzb3VyY2VJZDogc2xvdC5zb3VyY2VJZCxcbiAgICAgICAgICB0YXJnZXRTbG90OiByb2xlLFxuICAgICAgICAgIGNvbG9ySGV4OiBTT1VSQ0VfTUVUQVtzbG90LnNvdXJjZUlkXS5jb2xvcixcbiAgICAgICAgICBpc1N0cm9uZzogc2xvdC5pc1N0cm9uZ0ZpdCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgaWYgKHRoaXMuY29udHJhZGljdGlvblJlc29sdmVkKSB7XG4gICAgICBsaW5rcy5wdXNoKHtcbiAgICAgICAgc291cmNlSWQ6IHRoaXMuc2NlbmFyaW8uY29udHJhZGljdGlvbi5zb3VyY2VBLFxuICAgICAgICB0YXJnZXRTbG90OiAncmVjb25jaWxlJyxcbiAgICAgICAgY29sb3JIZXg6IFNPVVJDRV9NRVRBW3RoaXMuc2NlbmFyaW8uY29udHJhZGljdGlvbi5zb3VyY2VBXS5jb2xvcixcbiAgICAgICAgaXNTdHJvbmc6IHRydWUsXG4gICAgICB9KTtcbiAgICAgIGxpbmtzLnB1c2goe1xuICAgICAgICBzb3VyY2VJZDogdGhpcy5zY2VuYXJpby5jb250cmFkaWN0aW9uLnNvdXJjZUIsXG4gICAgICAgIHRhcmdldFNsb3Q6ICdyZWNvbmNpbGUnLFxuICAgICAgICBjb2xvckhleDogU09VUkNFX01FVEFbdGhpcy5zY2VuYXJpby5jb250cmFkaWN0aW9uLnNvdXJjZUJdLmNvbG9yLFxuICAgICAgICBpc1N0cm9uZzogdHJ1ZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbGlua3M7XG4gIH1cblxuICBwdWJsaWMgY2FuUHJlc2VudFBpdGNoKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGFsbEZpbGxlZCA9IEJvb2xlYW4oXG4gICAgICB0aGlzLnNsb3RzLmNsYWltLnNuaXBwZXRJZCAmJlxuICAgICAgdGhpcy5zbG90cy5ldmlkZW5jZS5zbmlwcGV0SWQgJiZcbiAgICAgIHRoaXMuc2xvdHMuY291bnRlcmNsYWltLnNuaXBwZXRJZFxuICAgICk7XG4gICAgcmV0dXJuIGFsbEZpbGxlZCAmJiB0aGlzLmdldExpbmtlZFNvdXJjZXMoKS5sZW5ndGggPj0gMztcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNjZW5hcmlvKGluZGV4ID0gdGhpcy5zY2VuYXJpb0luZGV4KTogdm9pZCB7XG4gICAgY2l2aWNBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc2NlbmFyaW9JbmRleCA9ICgoaW5kZXggJSBTQ0VOQVJJT1MubGVuZ3RoKSArIFNDRU5BUklPUy5sZW5ndGgpICUgU0NFTkFSSU9TLmxlbmd0aDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5zbG90cyA9IHtcbiAgICAgIGNsYWltOiB7IHJvbGU6ICdjbGFpbScsIHNuaXBwZXRJZDogbnVsbCwgc291cmNlSWQ6IG51bGwsIGlzU3Ryb25nRml0OiBmYWxzZSB9LFxuICAgICAgZXZpZGVuY2U6IHsgcm9sZTogJ2V2aWRlbmNlJywgc25pcHBldElkOiBudWxsLCBzb3VyY2VJZDogbnVsbCwgaXNTdHJvbmdGaXQ6IGZhbHNlIH0sXG4gICAgICBjb3VudGVyY2xhaW06IHsgcm9sZTogJ2NvdW50ZXJjbGFpbScsIHNuaXBwZXRJZDogbnVsbCwgc291cmNlSWQ6IG51bGwsIGlzU3Ryb25nRml0OiBmYWxzZSB9LFxuICAgIH07XG5cbiAgICB0aGlzLmFjdGl2ZVRhcmdldFNsb3QgPSAnY2xhaW0nO1xuICAgIHRoaXMuc2VsZWN0ZWRTbmlwcGV0SWQgPSBudWxsO1xuICAgIHRoaXMuYm9udXNBcHByb3ZhbCA9IDA7XG4gICAgdGhpcy5jcmVkaWJpbGl0eVRva2VucyA9IHRoaXMubWF4Q3JlZGliaWxpdHlUb2tlbnM7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gdGhpcy5zY2VuYXJpby5kdXJhdGlvblNlY29uZHM7XG5cbiAgICB0aGlzLmNvbnRyYWRpY3Rpb25SZXNvbHZlZCA9IGZhbHNlO1xuICAgIHRoaXMuY29udHJhZGljdGlvbk1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuY29udHJhZGljdGlvbkZlZWRiYWNrID0gbnVsbDtcblxuICAgIHRoaXMuYWN0aXZlT2JqZWN0aW9uID0gbnVsbDtcbiAgICB0aGlzLm9iamVjdGlvbnNUcmlnZ2VyZWQgPSAwO1xuICAgIHRoaXMub2JqZWN0aW9uc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMubmV4dE9iamVjdGlvblRpbWVyID0gMjg7XG5cbiAgICB0aGlzLmZsb29yRG9taW5hbmNlID0ge1xuICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgIGNvbXBsZXRlZDogZmFsc2UsXG4gICAgICB0aW1lUmVtYWluaW5nOiAxMCxcbiAgICAgIHRvdGFsRHVyYXRpb246IDEwLFxuICAgICAgY3VycmVudFByb21wdEluZGV4OiAwLFxuICAgICAgaGl0czogMCxcbiAgICAgIGJvbnVzRWFybmVkOiAwLFxuICAgIH07XG5cbiAgICB0aGlzLmhlbHBPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5hZHZpc29yTWVzc2FnZSA9ICdUYXAgYW4gZXZpZGVuY2UgY2FyZCBmcm9tIGFueSBzb3VyY2UgdG8gcGxhY2UgaXQgaW50byBDbGFpbSwgRXZpZGVuY2UsIG9yIENvdW50ZXJjbGFpbS4gTGluayAzKyBkaXN0aW5jdCBzb3VyY2VzISc7XG4gICAgdGhpcy5hZHZpc29yVG9uZSA9ICduZXV0cmFsJztcblxuICAgIHRoaXMucmVjb21wdXRlQXBwcm92YWwoKTtcbiAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0KCdmeDpyZXNldCcpO1xuICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFRhcmdldFNsb3Qocm9sZTogUGl0Y2hSb2xlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZVRhcmdldFNsb3QgPSByb2xlO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnY2xpY2snLCAxLjA4KTtcbiAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhclNsb3Qocm9sZTogUGl0Y2hSb2xlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mbG9vckRvbWluYW5jZS5hY3RpdmUpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuc2xvdHNbcm9sZV0uc25pcHBldElkKSB7XG4gICAgICB0aGlzLnNldFRhcmdldFNsb3Qocm9sZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2xvdHNbcm9sZV0gPSB7IHJvbGUsIHNuaXBwZXRJZDogbnVsbCwgc291cmNlSWQ6IG51bGwsIGlzU3Ryb25nRml0OiBmYWxzZSB9O1xuICAgIHRoaXMuYWN0aXZlVGFyZ2V0U2xvdCA9IHJvbGU7XG4gICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbCgpO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnY2xpY2snLCAwLjg1KTtcbiAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RTbmlwcGV0KHNuaXBwZXRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mbG9vckRvbWluYW5jZS5hY3RpdmUgfHwgdGhpcy5hY3RpdmVPYmplY3Rpb24pIHJldHVybjtcbiAgICBjb25zdCBzbmlwcGV0ID0gdGhpcy5nZXRTbmlwcGV0QnlJZChzbmlwcGV0SWQpO1xuICAgIGlmICghc25pcHBldCkgcmV0dXJuO1xuXG4gICAgLy8gSWYgdGhpcyBzbmlwcGV0IGlzIGFscmVhZHkgc2xvdHRlZCBzb21ld2hlcmUsIHJlbW92ZSBpdCBmcm9tIHRoYXQgc2xvdCBmaXJzdFxuICAgIChbJ2NsYWltJywgJ2V2aWRlbmNlJywgJ2NvdW50ZXJjbGFpbSddIGFzIFBpdGNoUm9sZVtdKS5mb3JFYWNoKChyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zbG90c1tyXS5zbmlwcGV0SWQgPT09IHNuaXBwZXRJZCkge1xuICAgICAgICB0aGlzLnNsb3RzW3JdID0geyByb2xlOiByLCBzbmlwcGV0SWQ6IG51bGwsIHNvdXJjZUlkOiBudWxsLCBpc1N0cm9uZ0ZpdDogZmFsc2UgfTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFBpY2sgdGFyZ2V0IHNsb3Q6IHByZWZlciBjdXJyZW50bHkgZm9jdXNlZCBzbG90IGlmIGVtcHR5LCBvdGhlcndpc2UgcHJlZmVyIGJlc3RSb2xlIGlmIGVtcHR5LCBvdGhlcndpc2UgYWN0aXZlVGFyZ2V0U2xvdFxuICAgIGxldCB0YXJnZXQ6IFBpdGNoUm9sZSA9IHRoaXMuYWN0aXZlVGFyZ2V0U2xvdDtcbiAgICBpZiAodGhpcy5zbG90c1t0YXJnZXRdLnNuaXBwZXRJZCAhPT0gbnVsbCkge1xuICAgICAgaWYgKHRoaXMuc2xvdHNbc25pcHBldC5iZXN0Um9sZV0uc25pcHBldElkID09PSBudWxsKSB7XG4gICAgICAgIHRhcmdldCA9IHNuaXBwZXQuYmVzdFJvbGU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBmaXJzdEVtcHR5ID0gKFsnY2xhaW0nLCAnZXZpZGVuY2UnLCAnY291bnRlcmNsYWltJ10gYXMgUGl0Y2hSb2xlW10pLmZpbmQoXG4gICAgICAgICAgKHIpID0+IHRoaXMuc2xvdHNbcl0uc25pcHBldElkID09PSBudWxsXG4gICAgICAgICk7XG4gICAgICAgIGlmIChmaXJzdEVtcHR5KSB0YXJnZXQgPSBmaXJzdEVtcHR5O1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGlzU3Ryb25nRml0ID0gc25pcHBldC5iZXN0Um9sZSA9PT0gdGFyZ2V0O1xuICAgIHRoaXMuc2xvdHNbdGFyZ2V0XSA9IHtcbiAgICAgIHJvbGU6IHRhcmdldCxcbiAgICAgIHNuaXBwZXRJZDogc25pcHBldC5pZCxcbiAgICAgIHNvdXJjZUlkOiBzbmlwcGV0LnNvdXJjZUlkLFxuICAgICAgaXNTdHJvbmdGaXQsXG4gICAgfTtcbiAgICB0aGlzLnNlbGVjdGVkU25pcHBldElkID0gc25pcHBldC5pZDtcblxuICAgIC8vIEFkdmFuY2UgYWN0aXZlIHRhcmdldCBzbG90IHRvIG5leHQgZW1wdHkgc2xvdFxuICAgIGNvbnN0IG5leHRFbXB0eSA9IChbJ2NsYWltJywgJ2V2aWRlbmNlJywgJ2NvdW50ZXJjbGFpbSddIGFzIFBpdGNoUm9sZVtdKS5maW5kKFxuICAgICAgKHIpID0+IHRoaXMuc2xvdHNbcl0uc25pcHBldElkID09PSBudWxsXG4gICAgKTtcbiAgICBpZiAobmV4dEVtcHR5KSB7XG4gICAgICB0aGlzLmFjdGl2ZVRhcmdldFNsb3QgPSBuZXh0RW1wdHk7XG4gICAgfVxuXG4gICAgdGhpcy5hZHZpc29yTWVzc2FnZSA9IHNuaXBwZXQuZml0RmVlZGJhY2tbdGFyZ2V0XTtcbiAgICB0aGlzLmFkdmlzb3JUb25lID0gaXNTdHJvbmdGaXQgPyAncG9zaXRpdmUnIDogJ3dhcm5pbmcnO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbCgpO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnbGluaycsIGlzU3Ryb25nRml0ID8gMS4wNSA6IDAuODgpO1xuICAgIHRoaXMuZW1pdCgnZng6bGluaycsIHsgc291cmNlSWQ6IHNuaXBwZXQuc291cmNlSWQsIHJvbGU6IHRhcmdldCwgaXNTdHJvbmc6IGlzU3Ryb25nRml0IH0pO1xuXG4gICAgdGhpcy5jaGVja0Zsb29yRG9taW5hbmNlVHJpZ2dlcigpO1xuICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIG9wZW5Db250cmFkaWN0aW9uTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5jb250cmFkaWN0aW9uUmVzb2x2ZWQgfHwgdGhpcy5mbG9vckRvbWluYW5jZS5hY3RpdmUpIHJldHVybjtcbiAgICB0aGlzLmNvbnRyYWRpY3Rpb25Nb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuY29udHJhZGljdGlvbkZlZWRiYWNrID0gbnVsbDtcbiAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VDb250cmFkaWN0aW9uTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5jb250cmFkaWN0aW9uTW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzb2x2ZUNvbnRyYWRpY3Rpb25DaG9pY2Uob3B0aW9uSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuY29udHJhZGljdGlvblJlc29sdmVkKSByZXR1cm47XG4gICAgY29uc3Qgb3B0ID0gdGhpcy5zY2VuYXJpby5jb250cmFkaWN0aW9uLm9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gb3B0aW9uSWQpO1xuICAgIGlmICghb3B0KSByZXR1cm47XG5cbiAgICBpZiAob3B0LmlzVHJhbnNwYXJlbnQpIHtcbiAgICAgIHRoaXMuY29udHJhZGljdGlvblJlc29sdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuY29udHJhZGljdGlvbk1vZGFsT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5jb250cmFkaWN0aW9uRmVlZGJhY2sgPSBvcHQuZmVlZGJhY2s7XG4gICAgICB0aGlzLmJvbnVzQXBwcm92YWwgKz0gMTY7XG4gICAgICB0aGlzLmFkdmlzb3JNZXNzYWdlID0gb3B0LmZlZWRiYWNrO1xuICAgICAgdGhpcy5hZHZpc29yVG9uZSA9ICdwb3NpdGl2ZSc7XG4gICAgICB0aGlzLnJlY29tcHV0ZUFwcHJvdmFsKCk7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ3JlY29uY2lsZScpO1xuICAgICAgdGhpcy5lbWl0KCdmeDpyZWNvbmNpbGUnLCB7XG4gICAgICAgIHNvdXJjZUE6IHRoaXMuc2NlbmFyaW8uY29udHJhZGljdGlvbi5zb3VyY2VBLFxuICAgICAgICBzb3VyY2VCOiB0aGlzLnNjZW5hcmlvLmNvbnRyYWRpY3Rpb24uc291cmNlQixcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jaGVja0Zsb29yRG9taW5hbmNlVHJpZ2dlcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJvbnVzQXBwcm92YWwgPSBNYXRoLm1heCgtMTUsIHRoaXMuYm9udXNBcHByb3ZhbCAtIDUpO1xuICAgICAgdGhpcy5jb250cmFkaWN0aW9uRmVlZGJhY2sgPSBvcHQuZmVlZGJhY2sgKyAnICgtNSUgQXBwcm92YWwgXHUyMDE0IHRyeSBhIHRyYW5zcGFyZW50IHN5bnRoZXNpcyEpJztcbiAgICAgIHRoaXMuYWR2aXNvck1lc3NhZ2UgPSBvcHQuZmVlZGJhY2s7XG4gICAgICB0aGlzLmFkdmlzb3JUb25lID0gJ3dhcm5pbmcnO1xuICAgICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbCgpO1xuICAgICAgY2l2aWNBdWRpby5wbGF5U2Z4KCdlcnJvcicpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tGbG9vckRvbWluYW5jZVRyaWdnZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZmxvb3JEb21pbmFuY2UuY29tcGxldGVkIHx8IHRoaXMuZmxvb3JEb21pbmFuY2UuYWN0aXZlKSByZXR1cm47XG4gICAgY29uc3QgYWxsU2xvdHNGaWxsZWQgPSBCb29sZWFuKFxuICAgICAgdGhpcy5zbG90cy5jbGFpbS5zbmlwcGV0SWQgJiZcbiAgICAgIHRoaXMuc2xvdHMuZXZpZGVuY2Uuc25pcHBldElkICYmXG4gICAgICB0aGlzLnNsb3RzLmNvdW50ZXJjbGFpbS5zbmlwcGV0SWRcbiAgICApO1xuICAgIGNvbnN0IGxpbmtlZENvdW50ID0gdGhpcy5nZXRMaW5rZWRTb3VyY2VzKCkubGVuZ3RoO1xuICAgIGlmIChhbGxTbG90c0ZpbGxlZCAmJiBsaW5rZWRDb3VudCA+PSA0KSB7XG4gICAgICB0aGlzLnN0YXJ0Rmxvb3JEb21pbmFuY2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0Rmxvb3JEb21pbmFuY2UoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVPYmplY3Rpb24gPSBudWxsO1xuICAgIHRoaXMuY29udHJhZGljdGlvbk1vZGFsT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZmxvb3JEb21pbmFuY2UgPSB7XG4gICAgICBhY3RpdmU6IHRydWUsXG4gICAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICAgICAgdGltZVJlbWFpbmluZzogMTAsXG4gICAgICB0b3RhbER1cmF0aW9uOiAxMCxcbiAgICAgIGN1cnJlbnRQcm9tcHRJbmRleDogMCxcbiAgICAgIGhpdHM6IDAsXG4gICAgICBib251c0Vhcm5lZDogMCxcbiAgICB9O1xuICAgIHRoaXMuYWR2aXNvck1lc3NhZ2UgPSAnRkxPT1IgRE9NSU5BTkNFISBBbGwgNCBzb3VyY2VzIGxpbmtlZCBcdTIwMTQgcmFwaWQtZmlyZSByZWJ1dCByaXZhbCBwb2xpY2llcyBmb3IgMTAgc2Vjb25kcyEnO1xuICAgIHRoaXMuYWR2aXNvclRvbmUgPSAncG9zaXRpdmUnO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnZG9taW5hbmNlJyk7XG4gICAgdGhpcy5lbWl0KCdmeDpkb21pbmFuY2VTdGFydCcpO1xuICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGFuc3dlclJlYnV0dGFsKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZmxvb3JEb21pbmFuY2UuYWN0aXZlKSByZXR1cm47XG4gICAgY29uc3QgcHJvbXB0cyA9IHRoaXMuc2NlbmFyaW8ucmVidXR0YWxzO1xuICAgIGNvbnN0IGN1cnJlbnQgPSBwcm9tcHRzW3RoaXMuZmxvb3JEb21pbmFuY2UuY3VycmVudFByb21wdEluZGV4ICUgcHJvbXB0cy5sZW5ndGhdO1xuICAgIGNvbnN0IG9wdCA9IGN1cnJlbnQ/Lm9wdGlvbnNbb3B0aW9uSW5kZXhdO1xuICAgIGlmICghb3B0KSByZXR1cm47XG5cbiAgICBpZiAob3B0LmlzU3Ryb25nKSB7XG4gICAgICB0aGlzLmZsb29yRG9taW5hbmNlLmhpdHMgKz0gMTtcbiAgICAgIHRoaXMuZmxvb3JEb21pbmFuY2UuYm9udXNFYXJuZWQgKz0gNjtcbiAgICAgIHRoaXMuYm9udXNBcHByb3ZhbCArPSA2O1xuICAgICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbCgpO1xuICAgICAgY2l2aWNBdWRpby5wbGF5U2Z4KCdyZWJ1dHRhbEhpdCcsIDEgKyBNYXRoLm1pbigwLjM1LCB0aGlzLmZsb29yRG9taW5hbmNlLmhpdHMgKiAwLjA4KSk7XG4gICAgICB0aGlzLmVtaXQoJ2Z4OnJlYnV0dGFsSGl0JywgeyBzb3VyY2VJZDogb3B0LnNvdXJjZUlkIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ2Vycm9yJywgMC45NSk7XG4gICAgfVxuXG4gICAgdGhpcy5mbG9vckRvbWluYW5jZS5jdXJyZW50UHJvbXB0SW5kZXggKz0gMTtcbiAgICBpZiAodGhpcy5mbG9vckRvbWluYW5jZS5jdXJyZW50UHJvbXB0SW5kZXggPj0gcHJvbXB0cy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZW5kRmxvb3JEb21pbmFuY2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlbmRGbG9vckRvbWluYW5jZSgpOiB2b2lkIHtcbiAgICB0aGlzLmZsb29yRG9taW5hbmNlLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZmxvb3JEb21pbmFuY2UuY29tcGxldGVkID0gdHJ1ZTtcbiAgICB0aGlzLmFkdmlzb3JNZXNzYWdlID0gYEZsb29yIERvbWluYW5jZSBjb21wbGV0ZSEgKyR7dGhpcy5mbG9vckRvbWluYW5jZS5ib251c0Vhcm5lZH0lIEFwcHJvdmFsIGZyb20gJHt0aGlzLmZsb29yRG9taW5hbmNlLmhpdHN9IHJhcGlkIHJlYnV0dGFscy4gUmVhZHkgdG8gcHJlc2VudCFgO1xuICAgIHRoaXMuYWR2aXNvclRvbmUgPSAncG9zaXRpdmUnO1xuICAgIHRoaXMuZW1pdCgnZng6ZG9taW5hbmNlRW5kJyk7XG4gICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlck9iamVjdGlvbk5vdygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFjdGl2ZU9iamVjdGlvbiB8fCB0aGlzLmZsb29yRG9taW5hbmNlLmFjdGl2ZSkgcmV0dXJuO1xuICAgIGNvbnN0IHBvb2wgPSB0aGlzLnNjZW5hcmlvLm9iamVjdGlvbnM7XG4gICAgaWYgKHRoaXMub2JqZWN0aW9uc1RyaWdnZXJlZCA+PSBwb29sLmxlbmd0aCkgcmV0dXJuO1xuICAgIGNvbnN0IG9iaiA9IHBvb2xbdGhpcy5vYmplY3Rpb25zVHJpZ2dlcmVkXTtcbiAgICB0aGlzLm9iamVjdGlvbnNUcmlnZ2VyZWQgKz0gMTtcbiAgICB0aGlzLmNvbnRyYWRpY3Rpb25Nb2RhbE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZU9iamVjdGlvbiA9IHtcbiAgICAgIG9iamVjdGlvbjogb2JqLFxuICAgICAgdGltZVJlbWFpbmluZzogMTYsXG4gICAgICB0b3RhbER1cmF0aW9uOiAxNixcbiAgICB9O1xuICAgIHRoaXMuYWR2aXNvck1lc3NhZ2UgPSBgT0JKRUNUSU9OISAke29iai5zcGVha2VyfSBjaGFsbGVuZ2VzIGEgZ2FwIGluIHlvdXIgY2l0YXRpb25zIWA7XG4gICAgdGhpcy5hZHZpc29yVG9uZSA9ICd3YXJuaW5nJztcbiAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ2dhdmVsJyk7XG4gICAgdGhpcy5lbWl0KCdmeDpnYXZlbCcpO1xuICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVPYmplY3Rpb24obW9kZTogJ2NpdGUnIHwgJ3dlYWsnIHwgJ2RlZmVuZF90b2tlbicpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlT2JqZWN0aW9uKSByZXR1cm47XG4gICAgY29uc3Qgb2JqID0gdGhpcy5hY3RpdmVPYmplY3Rpb24ub2JqZWN0aW9uO1xuXG4gICAgaWYgKG1vZGUgPT09ICdkZWZlbmRfdG9rZW4nKSB7XG4gICAgICBpZiAodGhpcy5jcmVkaWJpbGl0eVRva2VucyA8PSAwKSB7XG4gICAgICAgIGNpdmljQXVkaW8ucGxheVNmeCgnZXJyb3InKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5jcmVkaWJpbGl0eVRva2VucyAtPSAxO1xuICAgICAgdGhpcy5vYmplY3Rpb25zQ2xlYXJlZCArPSAxO1xuICAgICAgdGhpcy5ib251c0FwcHJvdmFsICs9IDY7XG4gICAgICB0aGlzLmFkdmlzb3JNZXNzYWdlID0gYCR7b2JqLmRlZmVuZFVuZGVyRmlyZUxpbmV9ICgrNiUgUG9pc2UsIDEgQ3JlZGliaWxpdHkgVG9rZW4gdXNlZClgO1xuICAgICAgdGhpcy5hZHZpc29yVG9uZSA9ICdwb3NpdGl2ZSc7XG4gICAgICB0aGlzLmFjdGl2ZU9iamVjdGlvbiA9IG51bGw7XG4gICAgICB0aGlzLnJlY29tcHV0ZUFwcHJvdmFsKCk7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ3Rva2VuJyk7XG4gICAgICB0aGlzLmVtaXQoJ2Z4OnRva2VuRGVmZW5kJyk7XG4gICAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobW9kZSA9PT0gJ2NpdGUnKSB7XG4gICAgICBjb25zdCBoYXNTb3VyY2UgPSB0aGlzLmdldExpbmtlZFNvdXJjZXMoKS5pbmNsdWRlcyhvYmoucmVxdWlyZWRTb3VyY2UpO1xuICAgICAgdGhpcy5vYmplY3Rpb25zQ2xlYXJlZCArPSAxO1xuICAgICAgY29uc3QgZ2FpbiA9IGhhc1NvdXJjZSA/IDEwIDogNjtcbiAgICAgIHRoaXMuYm9udXNBcHByb3ZhbCArPSBnYWluO1xuICAgICAgdGhpcy5hZHZpc29yTWVzc2FnZSA9IGhhc1NvdXJjZVxuICAgICAgICA/IGBDaXRlZCBsaW5rZWQgJHtTT1VSQ0VfTUVUQVtvYmoucmVxdWlyZWRTb3VyY2VdLm5hbWV9ISBDb21taXR0ZWUgY29udmluY2VkICgrJHtnYWlufSUgQXBwcm92YWwpLmBcbiAgICAgICAgOiBgR29vZCByZWJ1dHRhbCBjaXRpbmcgJHtTT1VSQ0VfTUVUQVtvYmoucmVxdWlyZWRTb3VyY2VdLm5hbWV9ICgrJHtnYWlufSUgQXBwcm92YWwpLmA7XG4gICAgICB0aGlzLmFkdmlzb3JUb25lID0gJ3Bvc2l0aXZlJztcbiAgICAgIHRoaXMuYWN0aXZlT2JqZWN0aW9uID0gbnVsbDtcbiAgICAgIHRoaXMucmVjb21wdXRlQXBwcm92YWwoKTtcbiAgICAgIGNpdmljQXVkaW8ucGxheVNmeCgnbGluaycsIDEuMTUpO1xuICAgICAgdGhpcy5lbWl0KCdmeDpsaW5rJywgeyBzb3VyY2VJZDogb2JqLnJlcXVpcmVkU291cmNlLCByb2xlOiAnZXZpZGVuY2UnLCBpc1N0cm9uZzogdHJ1ZSB9KTtcbiAgICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFdlYWsgcmVzcG9uc2VcbiAgICB0aGlzLmJvbnVzQXBwcm92YWwgLT0gMTA7XG4gICAgdGhpcy5hZHZpc29yTWVzc2FnZSA9IGAke29iai5zcGVha2VyfSB3YXMgdW5jb252aW5jZWQgYnkgdGhhdCB2YWd1ZSBhbnN3ZXIgKC0xMCUgQXBwcm92YWwpLmA7XG4gICAgdGhpcy5hZHZpc29yVG9uZSA9ICd3YXJuaW5nJztcbiAgICB0aGlzLmFjdGl2ZU9iamVjdGlvbiA9IG51bGw7XG4gICAgdGhpcy5yZWNvbXB1dGVBcHByb3ZhbCgpO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnZXJyb3InKTtcbiAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVzZW50UG9saWN5UGl0Y2goKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mbG9vckRvbWluYW5jZS5hY3RpdmUpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuY2FuUHJlc2VudFBpdGNoKCkpIHtcbiAgICAgIHRoaXMuYWR2aXNvck1lc3NhZ2UgPSAnRmlsbCBDbGFpbSwgRXZpZGVuY2UsIGFuZCBDb3VudGVyY2xhaW0gdXNpbmcgYXQgbGVhc3QgMyBkaXN0aW5jdCBzb3VyY2VzIGJlZm9yZSBwcmVzZW50aW5nISc7XG4gICAgICB0aGlzLmFkdmlzb3JUb25lID0gJ3dhcm5pbmcnO1xuICAgICAgY2l2aWNBdWRpby5wbGF5U2Z4KCdlcnJvcicpO1xuICAgICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVGltZSByZW1haW5pbmcgYm9udXMgKHVwIHRvICs2JSlcbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nID4gMjApIHtcbiAgICAgIHRoaXMuYm9udXNBcHByb3ZhbCArPSA0O1xuICAgIH1cbiAgICB0aGlzLnJlY29tcHV0ZUFwcHJvdmFsKCk7XG4gICAgdGhpcy5maW5pc2hTZXNzaW9uKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYWN0aXZlT2JqZWN0aW9uID0gbnVsbDtcbiAgICB0aGlzLmNvbnRyYWRpY3Rpb25Nb2RhbE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmZsb29yRG9taW5hbmNlLmFjdGl2ZSA9IGZhbHNlO1xuXG4gICAgY29uc3QgcGFzc2VkID0gdGhpcy5hcHByb3ZhbCA+PSB0aGlzLnNjZW5hcmlvLnBhc3NUaHJlc2hvbGQ7XG4gICAgY29uc3QgcmFuayA9IHRoaXMuY29tcHV0ZVJhbmsoKTtcbiAgICBjb25zdCBwcmV2ID0gdGhpcy5zYXZlZFByb2dyZXNzLmJlc3RCeVNjZW5hcmlvW3RoaXMuc2NlbmFyaW8uaWRdO1xuICAgIGlmICghcHJldiB8fCB0aGlzLmFwcHJvdmFsID4gcHJldi5hcHByb3ZhbCkge1xuICAgICAgdGhpcy5zYXZlZFByb2dyZXNzLmJlc3RCeVNjZW5hcmlvW3RoaXMuc2NlbmFyaW8uaWRdID0ge1xuICAgICAgICBhcHByb3ZhbDogdGhpcy5hcHByb3ZhbCxcbiAgICAgICAgcmFuayxcbiAgICAgIH07XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnY2l2aWNfc3ludGhlc2lzX3Byb2dyZXNzX3YxJywgdGhpcy5zYXZlZFByb2dyZXNzKTtcbiAgICB9XG5cbiAgICBjaXZpY0F1ZGlvLnBsYXlTZngocGFzc2VkID8gJ3ZpY3RvcnknIDogJ2RlZmVhdCcpO1xuICAgIHRoaXMuZW1pdCgnZng6Z2FtZW92ZXInLCB7IHBhc3NlZCB9KTtcbiAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZWNvbXB1dGVBcHByb3ZhbCgpOiB2b2lkIHtcbiAgICBsZXQgYmFzZSA9IDE4O1xuICAgIChbJ2NsYWltJywgJ2V2aWRlbmNlJywgJ2NvdW50ZXJjbGFpbSddIGFzIFBpdGNoUm9sZVtdKS5mb3JFYWNoKChyb2xlKSA9PiB7XG4gICAgICBjb25zdCBzbG90ID0gdGhpcy5zbG90c1tyb2xlXTtcbiAgICAgIGlmIChzbG90LnNuaXBwZXRJZCkge1xuICAgICAgICBiYXNlICs9IHNsb3QuaXNTdHJvbmdGaXQgPyAxNiA6IDk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBkaXN0aW5jdENvdW50ID0gdGhpcy5nZXRMaW5rZWRTb3VyY2VzKCkubGVuZ3RoO1xuICAgIGlmIChkaXN0aW5jdENvdW50ID49IDMpIGJhc2UgKz0gODtcbiAgICBpZiAoZGlzdGluY3RDb3VudCA+PSA0KSBiYXNlICs9IDY7XG5cbiAgICB0aGlzLmFwcHJvdmFsID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKGJhc2UgKyB0aGlzLmJvbnVzQXBwcm92YWwpKSk7XG4gIH1cblxuICBwdWJsaWMgY29tcHV0ZVJhbmsoKTogc3RyaW5nIHtcbiAgICBpZiAodGhpcy5hcHByb3ZhbCA+PSA5NSkgcmV0dXJuICdNYXN0ZXIgU3ludGhlc2l6ZXInO1xuICAgIGlmICh0aGlzLmFwcHJvdmFsID49IDg1KSByZXR1cm4gJ0Zsb29yIENoYWlyJztcbiAgICBpZiAodGhpcy5hcHByb3ZhbCA+PSB0aGlzLnNjZW5hcmlvLnBhc3NUaHJlc2hvbGQpIHJldHVybiAnUG9saWN5IEVudm95JztcbiAgICByZXR1cm4gJ0p1bmlvciBCcmllZmVyJztcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGR0U2Vjb25kcywgMC4yNSkpO1xuXG4gICAgaWYgKHRoaXMuZmxvb3JEb21pbmFuY2UuYWN0aXZlKSB7XG4gICAgICB0aGlzLmZsb29yRG9taW5hbmNlLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLmZsb29yRG9taW5hbmNlLnRpbWVSZW1haW5pbmcgLSBkdCk7XG4gICAgICBpZiAodGhpcy5mbG9vckRvbWluYW5jZS50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5lbmRGbG9vckRvbWluYW5jZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbWl0KCd0aWNrJyk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWN0aXZlT2JqZWN0aW9uKSB7XG4gICAgICB0aGlzLmFjdGl2ZU9iamVjdGlvbi50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5hY3RpdmVPYmplY3Rpb24udGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZU9iamVjdGlvbi50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5ib251c0FwcHJvdmFsIC09IDEyO1xuICAgICAgICB0aGlzLmFkdmlzb3JNZXNzYWdlID0gYCR7dGhpcy5hY3RpdmVPYmplY3Rpb24ub2JqZWN0aW9uLnNwZWFrZXJ9J3Mgb2JqZWN0aW9uIHdlbnQgdW5hbnN3ZXJlZCAoLTEyJSBBcHByb3ZhbCkhYDtcbiAgICAgICAgdGhpcy5hZHZpc29yVG9uZSA9ICd3YXJuaW5nJztcbiAgICAgICAgdGhpcy5hY3RpdmVPYmplY3Rpb24gPSBudWxsO1xuICAgICAgICB0aGlzLnJlY29tcHV0ZUFwcHJvdmFsKCk7XG4gICAgICAgIGNpdmljQXVkaW8ucGxheVNmeCgnZXJyb3InKTtcbiAgICAgICAgdGhpcy5lbWl0VXBkYXRlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVtaXQoJ3RpY2snKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVSZW1haW5pbmcgLSBkdCk7XG4gICAgdGhpcy5uZXh0T2JqZWN0aW9uVGltZXIgLT0gZHQ7XG5cbiAgICBpZiAoXG4gICAgICB0aGlzLm5leHRPYmplY3Rpb25UaW1lciA8PSAwICYmXG4gICAgICB0aGlzLm9iamVjdGlvbnNUcmlnZ2VyZWQgPCB0aGlzLnNjZW5hcmlvLm9iamVjdGlvbnMubGVuZ3RoICYmXG4gICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPiAxOFxuICAgICkge1xuICAgICAgdGhpcy5uZXh0T2JqZWN0aW9uVGltZXIgPSAzODtcbiAgICAgIHRoaXMudHJpZ2dlck9iamVjdGlvbk5vdygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hTZXNzaW9uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCd0aWNrJyk7XG4gIH1cblxuICBwdWJsaWMgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjEpKTtcbiAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUhlbHAoKTogdm9pZCB7XG4gICAgdGhpcy5oZWxwT3BlbiA9ICF0aGlzLmhlbHBPcGVuO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICB0aGlzLmVtaXRVcGRhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIGNpdmljQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuZW1pdFVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjZW5hcmlvSW5kZXg6IHRoaXMuc2NlbmFyaW9JbmRleCxcbiAgICAgIHNjZW5hcmlvSWQ6IHRoaXMuc2NlbmFyaW8uaWQsXG4gICAgICBzY29yZTogdGhpcy5hcHByb3ZhbCxcbiAgICAgIGFwcHJvdmFsOiB0aGlzLmFwcHJvdmFsLFxuICAgICAgcGFzc1RocmVzaG9sZDogdGhpcy5zY2VuYXJpby5wYXNzVGhyZXNob2xkLFxuICAgICAgbGl2ZXM6IHRoaXMuY3JlZGliaWxpdHlUb2tlbnMsXG4gICAgICBjcmVkaWJpbGl0eVRva2VuczogdGhpcy5jcmVkaWJpbGl0eVRva2VucyxcbiAgICAgIG1heENyZWRpYmlsaXR5VG9rZW5zOiB0aGlzLm1heENyZWRpYmlsaXR5VG9rZW5zLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAxMCkgLyAxMCxcbiAgICAgIHNvdXJjZXNMaW5rZWQ6IHRoaXMuZ2V0TGlua2VkU291cmNlcygpLFxuICAgICAgY29udHJhZGljdGlvblJlc29sdmVkOiB0aGlzLmNvbnRyYWRpY3Rpb25SZXNvbHZlZCxcbiAgICAgIG9iamVjdGlvbnNDbGVhcmVkOiB0aGlzLm9iamVjdGlvbnNDbGVhcmVkLFxuICAgICAgZmxvb3JEb21pbmFuY2VIaXRzOiB0aGlzLmZsb29yRG9taW5hbmNlLmhpdHMsXG4gICAgICBwYXNzZWQ6IHRoaXMuYXBwcm92YWwgPj0gdGhpcy5zY2VuYXJpby5wYXNzVGhyZXNob2xkLFxuICAgICAgcmFuazogdGhpcy5jb21wdXRlUmFuaygpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGFjdGl2ZVRhcmdldFNsb3Q6IHRoaXMuYWN0aXZlVGFyZ2V0U2xvdCxcbiAgICAgICAgc2VsZWN0ZWRTbmlwcGV0SWQ6IHRoaXMuc2VsZWN0ZWRTbmlwcGV0SWQsXG4gICAgICAgIG11dGVkOiBjaXZpY0F1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBlbWl0VXBkYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgndXBkYXRlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEdhbWVDb250cm9sbGVyIH0gZnJvbSAnLi4vc3RhdGUvR2FtZUNvbnRyb2xsZXInO1xuaW1wb3J0IHsgU09VUkNFX01FVEEgfSBmcm9tICcuLi9kYXRhL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7IFBpdGNoUm9sZSwgU291cmNlSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBTcGFyayB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTaG9ja3dhdmUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgVGFibGVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgY29udHJvbGxlciE6IEdhbWVDb250cm9sbGVyO1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZW1ibGVtV2F0ZXJtYXJrITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdhdmVsU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNlYWxCdXJzdFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsaW5rR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHNwYXJrczogU3BhcmtbXSA9IFtdO1xuICBwcml2YXRlIHNob2Nrd2F2ZXM6IFNob2Nrd2F2ZVtdID0gW107XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgZG9taW5hbmNlR2xvdyA9IDA7XG5cbiAgcHJpdmF0ZSBib3VuZFJlc2l6ZT86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRIYW5kbGVyczogQXJyYXk8eyBldmVudDogc3RyaW5nOyBmbjogKC4uLmFyZ3M6IGFueVtdKSA9PiB2b2lkIH0+ID0gW107XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdUYWJsZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KGRhdGE/OiB7IGNvbnRyb2xsZXI/OiBHYW1lQ29udHJvbGxlciB9KTogdm9pZCB7XG4gICAgaWYgKGRhdGE/LmNvbnRyb2xsZXIpIHtcbiAgICAgIHRoaXMuY29udHJvbGxlciA9IGRhdGEuY29udHJvbGxlcjtcbiAgICB9XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLnNob2Nrd2F2ZXMgPSBbXTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuZG9taW5hbmNlR2xvdyA9IDA7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdicmllZmluZ190YWJsZScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JyaWVmaW5nX3RhYmxlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9icmllZmluZ190YWJsZS5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnZ2F2ZWwnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdnYXZlbCcsICdhc3NldHMvc3ByaXRlcy9nYXZlbC5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnY3JlZGliaWxpdHlfc2VhbCcpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NyZWRpYmlsaXR5X3NlYWwnLCAnYXNzZXRzL3Nwcml0ZXMvY3JlZGliaWxpdHlfc2VhbC5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnY29tbWl0dGVlX2VtYmxlbScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbW1pdHRlZV9lbWJsZW0nLCAnYXNzZXRzL3Nwcml0ZXMvY29tbWl0dGVlX2VtYmxlbS5wbmcnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKHcgLyAyLCBoIC8gMiwgJ2JyaWVmaW5nX3RhYmxlJykuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5lbWJsZW1XYXRlcm1hcmsgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHcgLyAyLCBoIC8gMiwgJ2NvbW1pdHRlZV9lbWJsZW0nKVxuICAgICAgLnNldERlcHRoKDEpXG4gICAgICAuc2V0QWxwaGEoMC4xMSk7XG5cbiAgICB0aGlzLmxpbmtHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG4gICAgdGhpcy5meEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIHRoaXMuZ2F2ZWxTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHcgLyAyLCBoIC8gMiwgJ2dhdmVsJylcbiAgICAgIC5zZXREZXB0aCg4KVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0U2NhbGUoMC41KTtcblxuICAgIHRoaXMuc2VhbEJ1cnN0U3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh3IC8gMiwgaCAvIDIsICdjcmVkaWJpbGl0eV9zZWFsJylcbiAgICAgIC5zZXREZXB0aCg4KVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0U2NhbGUoMC40NSk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHcsIGgpO1xuXG4gICAgdGhpcy5ib3VuZFJlc2l6ZSA9ICgpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG5cbiAgICBpZiAodGhpcy5jb250cm9sbGVyKSB7XG4gICAgICB0aGlzLmJpbmRDb250cm9sbGVyRXZlbnQoJ2Z4OmxpbmsnLCAocGF5bG9hZDogeyBzb3VyY2VJZDogU291cmNlSWQ7IHJvbGU6IFBpdGNoUm9sZTsgaXNTdHJvbmc6IGJvb2xlYW4gfSkgPT4ge1xuICAgICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0U2xvdEFuY2hvcihwYXlsb2FkLnJvbGUpO1xuICAgICAgICBjb25zdCBjb2xvciA9IFBoYXNlci5EaXNwbGF5LkNvbG9yLkhleFN0cmluZ1RvQ29sb3IoU09VUkNFX01FVEFbcGF5bG9hZC5zb3VyY2VJZF0uY29sb3IpLmNvbG9yO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QocHQueCwgcHQueSwgY29sb3IsIHBheWxvYWQuaXNTdHJvbmcgPyAxOCA6IDEwKTtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goeyB4OiBwdC54LCB5OiBwdC55LCByYWRpdXM6IDEyLCBtYXhSYWRpdXM6IDk1LCBhbHBoYTogMC44NSwgY29sb3IgfSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5iaW5kQ29udHJvbGxlckV2ZW50KCdmeDpyZWNvbmNpbGUnLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5zY2FsZS53aWR0aCAvIDI7XG4gICAgICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjYyO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QoY3gsIGN5LCAweDM0ZDM5OSwgMjgpO1xuICAgICAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7IHg6IGN4LCB5OiBjeSwgcmFkaXVzOiAxOCwgbWF4UmFkaXVzOiAxODAsIGFscGhhOiAwLjksIGNvbG9yOiAweDM0ZDM5OSB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmJpbmRDb250cm9sbGVyRXZlbnQoJ2Z4OmdhdmVsJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnBsYXlHYXZlbFNsYW0oMHhmNTllMGIpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuYmluZENvbnRyb2xsZXJFdmVudCgnZng6dG9rZW5EZWZlbmQnLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5zY2FsZS53aWR0aCAvIDI7XG4gICAgICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FsZS5oZWlnaHQgLyAyO1xuICAgICAgICB0aGlzLnNlYWxCdXJzdFNwcml0ZS5zZXRQb3NpdGlvbihjeCwgY3kpLnNldEFscGhhKDAuOTUpLnNldFNjYWxlKDAuMzIpLnNldFJvdGF0aW9uKC0wLjIpO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuc2VhbEJ1cnN0U3ByaXRlLFxuICAgICAgICAgIHNjYWxlOiAwLjYyLFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIHJvdGF0aW9uOiAwLjA4LFxuICAgICAgICAgIGR1cmF0aW9uOiA2MjAsXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KGN4LCBjeSwgMHhmYmJmMjQsIDI0KTtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnB1c2goeyB4OiBjeCwgeTogY3ksIHJhZGl1czogMjAsIG1heFJhZGl1czogMTcwLCBhbHBoYTogMC45LCBjb2xvcjogMHhmYmJmMjQgfSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5iaW5kQ29udHJvbGxlckV2ZW50KCdmeDpkb21pbmFuY2VTdGFydCcsICgpID0+IHtcbiAgICAgICAgY29uc3QgY3ggPSB0aGlzLnNjYWxlLndpZHRoIC8gMjtcbiAgICAgICAgY29uc3QgY3kgPSB0aGlzLnNjYWxlLmhlaWdodCAvIDI7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChjeCwgY3ksIDB4ZmFjYzE1LCAzNik7XG4gICAgICAgIHRoaXMuc2hvY2t3YXZlcy5wdXNoKHsgeDogY3gsIHk6IGN5LCByYWRpdXM6IDI1LCBtYXhSYWRpdXM6IE1hdGgubWF4KGN4LCBjeSksIGFscGhhOiAwLjk1LCBjb2xvcjogMHhmYWNjMTUgfSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5iaW5kQ29udHJvbGxlckV2ZW50KCdmeDpyZWJ1dHRhbEhpdCcsIChwYXlsb2FkOiB7IHNvdXJjZUlkOiBTb3VyY2VJZCB9KSA9PiB7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5zY2FsZS53aWR0aCAvIDI7XG4gICAgICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FsZS5oZWlnaHQgLyAyO1xuICAgICAgICBjb25zdCBjb2xvciA9IFBoYXNlci5EaXNwbGF5LkNvbG9yLkhleFN0cmluZ1RvQ29sb3IoU09VUkNFX01FVEFbcGF5bG9hZC5zb3VyY2VJZF0uY29sb3IpLmNvbG9yO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QoY3gsIGN5LCBjb2xvciwgMjApO1xuICAgICAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7IHg6IGN4LCB5OiBjeSwgcmFkaXVzOiAxNSwgbWF4UmFkaXVzOiAxNTAsIGFscGhhOiAwLjg1LCBjb2xvcjogMHhmYWNjMTUgfSk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5iaW5kQ29udHJvbGxlckV2ZW50KCdmeDpnYW1lb3ZlcicsIChwYXlsb2FkOiB7IHBhc3NlZDogYm9vbGVhbiB9KSA9PiB7XG4gICAgICAgIHRoaXMucGxheUdhdmVsU2xhbShwYXlsb2FkLnBhc3NlZCA/IDB4MzRkMzk5IDogMHhmODcxNzEpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5ib3VuZFJlc2l6ZSkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jb250cm9sbGVyKSB7XG4gICAgICAgIGZvciAoY29uc3QgaG5kIG9mIHRoaXMuYm91bmRIYW5kbGVycykge1xuICAgICAgICAgIHRoaXMuY29udHJvbGxlci5vZmYoaG5kLmV2ZW50LCBobmQuZm4pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmJvdW5kSGFuZGxlcnMgPSBbXTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENvbnRyb2xsZXJFdmVudChldmVudDogc3RyaW5nLCBmbjogKC4uLmFyZ3M6IGFueVtdKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKGV2ZW50LCBmbik7XG4gICAgdGhpcy5ib3VuZEhhbmRsZXJzLnB1c2goeyBldmVudCwgZm4gfSk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlHYXZlbFNsYW0ocmluZ0NvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuc2NhbGUud2lkdGggLyAyO1xuICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjQ0O1xuICAgIHRoaXMuZ2F2ZWxTcHJpdGUuc2V0UG9zaXRpb24oY3ggKyAyNCwgY3kgLSAyOCkuc2V0QWxwaGEoMC45NSkuc2V0U2NhbGUoMC42OCkuc2V0Um90YXRpb24oLTAuNDUpO1xuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmdhdmVsU3ByaXRlKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5nYXZlbFNwcml0ZSxcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3ksXG4gICAgICByb3RhdGlvbjogMC4wOCxcbiAgICAgIHNjYWxlOiAwLjU2LFxuICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VJbicsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE2MCwgMC4wMDUpO1xuICAgICAgICB0aGlzLnNob2Nrd2F2ZXMucHVzaCh7IHg6IGN4LCB5OiBjeSwgcmFkaXVzOiAxOCwgbWF4UmFkaXVzOiAxOTAsIGFscGhhOiAwLjksIGNvbG9yOiByaW5nQ29sb3IgfSk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChjeCwgY3ksIHJpbmdDb2xvciwgMjApO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxTcHJpdGUsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgc2NhbGU6IDAuNjQsXG4gICAgICAgICAgZGVsYXk6IDE4MCxcbiAgICAgICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzUgKyBNYXRoLnJhbmRvbSgpICogMTcwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICByYWRpdXM6IDIgKyBNYXRoLnJhbmRvbSgpICogMi44LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlKSByZXR1cm47XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMik7XG4gICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmdJbWFnZS53aWR0aDtcbiAgICBjb25zdCBzY2FsZVkgPSBoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShjb3ZlclNjYWxlKTtcblxuICAgIGNvbnN0IGVtYmxlbVNpemUgPSBNYXRoLm1pbih3LCBoKSAqIDAuNDI7XG4gICAgdGhpcy5lbWJsZW1XYXRlcm1hcmsuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXREaXNwbGF5U2l6ZShlbWJsZW1TaXplLCBlbWJsZW1TaXplKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U291cmNlQW5jaG9yKHNvdXJjZUlkOiBTb3VyY2VJZCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihgW2RhdGEtc291cmNlLWNhcmQ9XCIke3NvdXJjZUlkfVwiXWApO1xuICAgIGlmIChlbCkge1xuICAgICAgY29uc3QgciA9IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHIud2lkdGggPiAwICYmIHIuaGVpZ2h0ID4gMCkge1xuICAgICAgICBjb25zdCBpc0xlZnQgPSByLmxlZnQgKyByLndpZHRoIC8gMiA8IHdpbmRvdy5pbm5lcldpZHRoIC8gMjtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICB4OiBpc0xlZnQgPyByLnJpZ2h0IC0gNCA6IHIubGVmdCArIDQsXG4gICAgICAgICAgeTogci50b3AgKyByLmhlaWdodCAqIDAuNSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIHN3aXRjaCAoc291cmNlSWQpIHtcbiAgICAgIGNhc2UgJ3NjaWVuY2UnOlxuICAgICAgICByZXR1cm4geyB4OiB3ICogMC4yNCwgeTogaCAqIDAuMzQgfTtcbiAgICAgIGNhc2UgJ2ludGVydmlldyc6XG4gICAgICAgIHJldHVybiB7IHg6IHcgKiAwLjI0LCB5OiBoICogMC43MiB9O1xuICAgICAgY2FzZSAnY29zdCc6XG4gICAgICAgIHJldHVybiB7IHg6IHcgKiAwLjc2LCB5OiBoICogMC4zNCB9O1xuICAgICAgY2FzZSAnY2FzZV9zdHVkeSc6XG4gICAgICAgIHJldHVybiB7IHg6IHcgKiAwLjc2LCB5OiBoICogMC43MiB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2xvdEFuY2hvcih0YXJnZXQ6IFBpdGNoUm9sZSB8ICdyZWNvbmNpbGUnKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1waXRjaC1zbG90PVwiJHt0YXJnZXR9XCJdYCk7XG4gICAgaWYgKGVsKSB7XG4gICAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoci53aWR0aCA+IDAgJiYgci5oZWlnaHQgPiAwKSB7XG4gICAgICAgIHJldHVybiB7IHg6IHIubGVmdCArIHIud2lkdGggLyAyLCB5OiByLnRvcCArIHIuaGVpZ2h0IC8gMiB9O1xuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgaWYgKHRhcmdldCA9PT0gJ2NsYWltJykgcmV0dXJuIHsgeDogdyAqIDAuNSwgeTogaCAqIDAuMzMgfTtcbiAgICBpZiAodGFyZ2V0ID09PSAnZXZpZGVuY2UnKSByZXR1cm4geyB4OiB3ICogMC41LCB5OiBoICogMC40OSB9O1xuICAgIGlmICh0YXJnZXQgPT09ICdjb3VudGVyY2xhaW0nKSByZXR1cm4geyB4OiB3ICogMC41LCB5OiBoICogMC42NSB9O1xuICAgIHJldHVybiB7IHg6IHcgKiAwLjUsIHk6IGggKiAwLjc4IH07XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5jb250cm9sbGVyKSB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc3RlcChkdCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGJyZWF0aGluZyB3YXRlcm1hcmtcbiAgICBjb25zdCBicmVhdGhlID0gMC4wOTUgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjEpICogMC4wMjtcbiAgICBjb25zdCBkb21BY3RpdmUgPSBCb29sZWFuKHRoaXMuY29udHJvbGxlcj8uZmxvb3JEb21pbmFuY2UuYWN0aXZlKTtcbiAgICB0aGlzLmRvbWluYW5jZUdsb3cgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5kb21pbmFuY2VHbG93LCBkb21BY3RpdmUgPyAxIDogMCwgZHQgKiA1KTtcbiAgICB0aGlzLmVtYmxlbVdhdGVybWFyay5zZXRBbHBoYShicmVhdGhlICsgdGhpcy5kb21pbmFuY2VHbG93ICogMC4xNik7XG4gICAgdGhpcy5lbWJsZW1XYXRlcm1hcmsuc2V0Um90YXRpb24oTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC4zKSAqIDAuMDMpO1xuXG4gICAgdGhpcy5kcmF3TGlua3MoKTtcbiAgICB0aGlzLnVwZGF0ZUFuZERyYXdGeChkdCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdMaW5rcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5saW5rR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5jb250cm9sbGVyKSByZXR1cm47XG5cbiAgICAvLyBPbiB0aXRsZSBzY3JlZW4sIGRyYXcgc3VidGxlIGFtYmllbnQgcHJldmlldyBsaW5rcyBiZXR3ZWVuIHRhYmxlIGNvcm5lcnMgYW5kIGNlbnRlclxuICAgIGlmICh0aGlzLmNvbnRyb2xsZXIuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBjb25zdCBjeCA9IHRoaXMuc2NhbGUud2lkdGggLyAyO1xuICAgICAgY29uc3QgY3kgPSB0aGlzLnNjYWxlLmhlaWdodCAvIDI7XG4gICAgICBjb25zdCBwcmV2aWV3U291cmNlczogU291cmNlSWRbXSA9IFsnc2NpZW5jZScsICdpbnRlcnZpZXcnLCAnY29zdCcsICdjYXNlX3N0dWR5J107XG4gICAgICBwcmV2aWV3U291cmNlcy5mb3JFYWNoKChzcmMsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBhID0gdGhpcy5nZXRTb3VyY2VBbmNob3Ioc3JjKTtcbiAgICAgICAgY29uc3QgY29sb3IgPSBQaGFzZXIuRGlzcGxheS5Db2xvci5IZXhTdHJpbmdUb0NvbG9yKFNPVVJDRV9NRVRBW3NyY10uY29sb3IpLmNvbG9yO1xuICAgICAgICB0aGlzLmRyYXdHbG93Q3VydmUoZywgYS54LCBhLnksIGN4LCBjeSwgY29sb3IsIDAuMjUsIGlkeCAqIDAuNyk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgc3ludGhlc2lzIGxpbmtzXG4gICAgY29uc3QgbGlua3MgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0QWN0aXZlTGlua3MoKTtcbiAgICBsaW5rcy5mb3JFYWNoKChsaW5rLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5nZXRTb3VyY2VBbmNob3IobGluay5zb3VyY2VJZCk7XG4gICAgICBjb25zdCBlbmQgPSB0aGlzLmdldFNsb3RBbmNob3IobGluay50YXJnZXRTbG90KTtcbiAgICAgIGNvbnN0IGNvbG9yID0gUGhhc2VyLkRpc3BsYXkuQ29sb3IuSGV4U3RyaW5nVG9Db2xvcihsaW5rLmNvbG9ySGV4KS5jb2xvcjtcbiAgICAgIHRoaXMuZHJhd0dsb3dDdXJ2ZShnLCBzdGFydC54LCBzdGFydC55LCBlbmQueCwgZW5kLnksIGNvbG9yLCBsaW5rLmlzU3Ryb25nID8gMC44NSA6IDAuNDUsIGlkeCAqIDAuNTUpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29udHJhZGljdGlvbiB0ZW5zaW9uIGFyYyBiZXR3ZWVuIHRoZSB0d28gY29uZmxpY3Rpbmcgc291cmNlc1xuICAgIGNvbnN0IGMgPSB0aGlzLmNvbnRyb2xsZXIuc2NlbmFyaW8uY29udHJhZGljdGlvbjtcbiAgICBjb25zdCBwQSA9IHRoaXMuZ2V0U291cmNlQW5jaG9yKGMuc291cmNlQSk7XG4gICAgY29uc3QgcEIgPSB0aGlzLmdldFNvdXJjZUFuY2hvcihjLnNvdXJjZUIpO1xuICAgIGlmICghdGhpcy5jb250cm9sbGVyLmNvbnRyYWRpY3Rpb25SZXNvbHZlZCkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjM1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDUuMik7XG4gICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4Zjk3MzE2LCBwdWxzZSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocEEueCwgcEEueSk7XG4gICAgICBjb25zdCBtaWRYID0gKHBBLnggKyBwQi54KSAvIDI7XG4gICAgICBjb25zdCBtaWRZID0gKHBBLnkgKyBwQi55KSAvIDIgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA3KSAqIDY7XG4gICAgICBnLmxpbmVUbyhtaWRYLCBtaWRZKTtcbiAgICAgIGcubGluZVRvKHBCLngsIHBCLnkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gRmxvb3IgRG9taW5hbmNlIGdvbGRlbiBwZXJpbWV0ZXIgYXVyYVxuICAgIGlmICh0aGlzLmRvbWluYW5jZUdsb3cgPiAwLjAyKSB7XG4gICAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDgpO1xuICAgICAgZy5saW5lU3R5bGUoNiwgMHhmYWNjMTUsIHRoaXMuZG9taW5hbmNlR2xvdyAqIHB1bHNlICogMC42NSk7XG4gICAgICBnLnN0cm9rZVJlY3QoMTAsIDEwLCB3IC0gMjAsIGggLSAyMCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2xvd0N1cnZlKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgc3RyZW5ndGg6IG51bWJlcixcbiAgICBwaGFzZU9mZnNldDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN4MSA9IFBoYXNlci5NYXRoLkxpbmVhcih4MSwgeDIsIDAuNDUpO1xuICAgIGNvbnN0IGN5MSA9IHkxO1xuICAgIGNvbnN0IGN4MiA9IFBoYXNlci5NYXRoLkxpbmVhcih4MSwgeDIsIDAuNTUpO1xuICAgIGNvbnN0IGN5MiA9IHkyO1xuXG4gICAgY29uc3QgY3VydmUgPSBuZXcgUGhhc2VyLkN1cnZlcy5DdWJpY0JlemllcihcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHgxLCB5MSksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeDEsIGN5MSksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihjeDIsIGN5MiksXG4gICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMih4MiwgeTIpXG4gICAgKTtcblxuICAgIC8vIE91dGVyIGdsb3dcbiAgICBnLmxpbmVTdHlsZSg5LCBjb2xvciwgc3RyZW5ndGggKiAwLjIyKTtcbiAgICBjdXJ2ZS5kcmF3KGcsIDI4KTtcblxuICAgIC8vIENvcmUgYmVhbVxuICAgIGcubGluZVN0eWxlKDIuOCwgY29sb3IsIHN0cmVuZ3RoICogMC44OCk7XG4gICAgY3VydmUuZHJhdyhnLCAyOCk7XG5cbiAgICAvLyBUcmF2ZWxpbmcgbGlnaHQgb3JiIGFsb25nIHRoZSBzeW50aGVzaXMgbGlua1xuICAgIGNvbnN0IHQgPSAodGhpcy5lbGFwc2VkICogMC41NSArIHBoYXNlT2Zmc2V0KSAlIDE7XG4gICAgY29uc3QgcHQgPSBjdXJ2ZS5nZXRQb2ludCh0KTtcbiAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgc3RyZW5ndGggKiAwLjkpO1xuICAgIGcuZmlsbENpcmNsZShwdC54LCBwdC55LCA0KTtcbiAgICBnLmZpbGxTdHlsZShjb2xvciwgc3RyZW5ndGggKiAwLjU1KTtcbiAgICBnLmZpbGxDaXJjbGUocHQueCwgcHQueSwgOC41KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQW5kRHJhd0Z4KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIFVwZGF0ZSBzaG9ja3dhdmVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hvY2t3YXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3cgPSB0aGlzLnNob2Nrd2F2ZXNbaV07XG4gICAgICBzdy5yYWRpdXMgKz0gKHN3Lm1heFJhZGl1cyAtIHN3LnJhZGl1cykgKiBNYXRoLm1pbigxLCBkdCAqIDcpO1xuICAgICAgc3cuYWxwaGEgLT0gZHQgKiAxLjc1O1xuICAgICAgaWYgKHN3LmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5zaG9ja3dhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBnLmxpbmVTdHlsZSgzLjUsIHN3LmNvbG9yLCBzdy5hbHBoYSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShzdy54LCBzdy55LCBzdy5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHNwLmxpZmUgPj0gc3AubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgc3AueCArPSBzcC52eCAqIGR0O1xuICAgICAgc3AueSArPSBzcC52eSAqIGR0O1xuICAgICAgc3AudnggKj0gMC45NDtcbiAgICAgIHNwLnZ5ICo9IDAuOTQ7XG4gICAgICBjb25zdCBhID0gMSAtIHNwLmxpZmUgLyBzcC5tYXhMaWZlO1xuICAgICAgZy5maWxsU3R5bGUoc3AuY29sb3IsIGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHNwLngsIHNwLnksIHNwLnJhZGl1cyAqIGEpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IFNDRU5BUklPUywgU09VUkNFX01FVEEgfSBmcm9tICcuLi9kYXRhL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBHYW1lQ29udHJvbGxlciB9IGZyb20gJy4uL3N0YXRlL0dhbWVDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgUGl0Y2hSb2xlLCBTb3VyY2VEb2N1bWVudCwgU291cmNlSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGZvcm1hdFRpbWUoc2Vjb25kczogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzZWNvbmRzKSk7XG4gIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHMgLyA2MCk7XG4gIGNvbnN0IHJlbSA9IHMgJSA2MDtcbiAgcmV0dXJuIGAke21pbnN9OiR7cmVtLnRvU3RyaW5nKCkucGFkU3RhcnQoMiwgJzAnKX1gO1xufVxuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkT3ZlcmxheSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29udHJvbGxlcjogR2FtZUNvbnRyb2xsZXI7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNvbnRyb2xsZXI6IEdhbWVDb250cm9sbGVyKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmNvbnRyb2xsZXIgPSBjb250cm9sbGVyO1xuXG4gICAgdGhpcy5yb290LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHRoaXMuaGFuZGxlQ2xpY2soZSkpO1xuICAgIHRoaXMuY29udHJvbGxlci5vbigndXBkYXRlJywgKCkgPT4gdGhpcy5yZW5kZXIoKSk7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCd0aWNrJywgKCkgPT4gdGhpcy51cGRhdGVUaW1lcnNPbmx5KCkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnN5bmNTdmdMaW5rcygpKTtcblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNsaWNrKGU6IE1vdXNlRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsKT8uY2xvc2VzdDxIVE1MRWxlbWVudD4oJ1tkYXRhLWFjdGlvbl0nKTtcbiAgICBpZiAoIXRhcmdldCkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGlvbiA9IHRhcmdldC5kYXRhc2V0LmFjdGlvbjtcblxuICAgIHN3aXRjaCAoYWN0aW9uKSB7XG4gICAgICBjYXNlICdzdGFydC1nYW1lJzoge1xuICAgICAgICBjb25zdCBpZHggPSB0YXJnZXQuZGF0YXNldC5zY2VuYXJpbyA/IE51bWJlcih0YXJnZXQuZGF0YXNldC5zY2VuYXJpbykgOiB0aGlzLmNvbnRyb2xsZXIuc2NlbmFyaW9JbmRleDtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnN0YXJ0U2NlbmFyaW8oaWR4KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdzZWxlY3Qtc2NlbmFyaW8tdGl0bGUnOiB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcih0YXJnZXQuZGF0YXNldC5zY2VuYXJpbyA/PyAwKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnNjZW5hcmlvSW5kZXggPSBpZHg7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnc2VsZWN0LXNuaXBwZXQnOiB7XG4gICAgICAgIGNvbnN0IGlkID0gdGFyZ2V0LmRhdGFzZXQuc25pcHBldElkO1xuICAgICAgICBpZiAoaWQpIHRoaXMuY29udHJvbGxlci5zZWxlY3RTbmlwcGV0KGlkKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdmb2N1cy1zbG90Jzoge1xuICAgICAgICBjb25zdCByb2xlID0gdGFyZ2V0LmRhdGFzZXQucm9sZSBhcyBQaXRjaFJvbGUgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChyb2xlKSB0aGlzLmNvbnRyb2xsZXIuc2V0VGFyZ2V0U2xvdChyb2xlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdjbGVhci1zbG90Jzoge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICBjb25zdCByb2xlID0gdGFyZ2V0LmRhdGFzZXQucm9sZSBhcyBQaXRjaFJvbGUgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChyb2xlKSB0aGlzLmNvbnRyb2xsZXIuY2xlYXJTbG90KHJvbGUpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ29wZW4tY29udHJhZGljdGlvbic6XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5vcGVuQ29udHJhZGljdGlvbk1vZGFsKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY2xvc2UtY29udHJhZGljdGlvbic6XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5jbG9zZUNvbnRyYWRpY3Rpb25Nb2RhbCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Nob29zZS1jb250cmFkaWN0aW9uJzoge1xuICAgICAgICBjb25zdCBvcHRJZCA9IHRhcmdldC5kYXRhc2V0Lm9wdGlvbklkO1xuICAgICAgICBpZiAob3B0SWQpIHRoaXMuY29udHJvbGxlci5yZXNvbHZlQ29udHJhZGljdGlvbkNob2ljZShvcHRJZCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAncmVzb2x2ZS1vYmplY3Rpb24nOiB7XG4gICAgICAgIGNvbnN0IG1vZGUgPSB0YXJnZXQuZGF0YXNldC5tb2RlIGFzICdjaXRlJyB8ICd3ZWFrJyB8ICdkZWZlbmRfdG9rZW4nIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAobW9kZSkgdGhpcy5jb250cm9sbGVyLnJlc29sdmVPYmplY3Rpb24obW9kZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnYW5zd2VyLXJlYnV0dGFsJzoge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIodGFyZ2V0LmRhdGFzZXQub3B0SW5kZXggPz8gLTEpO1xuICAgICAgICBpZiAoaWR4ID49IDApIHRoaXMuY29udHJvbGxlci5hbnN3ZXJSZWJ1dHRhbChpZHgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3ByZXNlbnQtcGl0Y2gnOlxuICAgICAgICB0aGlzLmNvbnRyb2xsZXIucHJlc2VudFBvbGljeVBpdGNoKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAndG9nZ2xlLW11dGUnOlxuICAgICAgICB0aGlzLmNvbnRyb2xsZXIudG9nZ2xlTXV0ZSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3RvZ2dsZS1oZWxwJzpcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnRvZ2dsZUhlbHAoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICduZXh0LXNjZW5hcmlvJzpcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnN0YXJ0U2NlbmFyaW8odGhpcy5jb250cm9sbGVyLnNjZW5hcmlvSW5kZXggKyAxKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdyZXBsYXktc2NlbmFyaW8nOlxuICAgICAgICB0aGlzLmNvbnRyb2xsZXIuc3RhcnRTY2VuYXJpbyh0aGlzLmNvbnRyb2xsZXIuc2NlbmFyaW9JbmRleCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncmV0dXJuLXRpdGxlJzpcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5lbWl0VXBkYXRlKCk7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGltZXJzT25seSgpOiB2b2lkIHtcbiAgICBjb25zdCBtYWluVGltZXIgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLWxpdmUtdGltZXI9XCJtYWluXCJdJyk7XG4gICAgaWYgKG1haW5UaW1lcikge1xuICAgICAgbWFpblRpbWVyLnRleHRDb250ZW50ID0gZm9ybWF0VGltZSh0aGlzLmNvbnRyb2xsZXIudGltZVJlbWFpbmluZyk7XG4gICAgICBtYWluVGltZXIuY2xhc3NMaXN0LnRvZ2dsZSgndGltZXItd2FybicsIHRoaXMuY29udHJvbGxlci50aW1lUmVtYWluaW5nIDw9IDMwICYmIHRoaXMuY29udHJvbGxlci50aW1lUmVtYWluaW5nID4gMTUpO1xuICAgICAgbWFpblRpbWVyLmNsYXNzTGlzdC50b2dnbGUoJ3RpbWVyLWRhbmdlcicsIHRoaXMuY29udHJvbGxlci50aW1lUmVtYWluaW5nIDw9IDE1KTtcbiAgICB9XG5cbiAgICBjb25zdCBvYmpCYXIgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLWxpdmUtdGltZXI9XCJvYmplY3Rpb24tYmFyXCJdJyk7XG4gICAgY29uc3Qgb2JqVGV4dCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtbGl2ZS10aW1lcj1cIm9iamVjdGlvbi10ZXh0XCJdJyk7XG4gICAgaWYgKHRoaXMuY29udHJvbGxlci5hY3RpdmVPYmplY3Rpb24gJiYgb2JqQmFyICYmIG9ialRleHQpIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsICh0aGlzLmNvbnRyb2xsZXIuYWN0aXZlT2JqZWN0aW9uLnRpbWVSZW1haW5pbmcgLyB0aGlzLmNvbnRyb2xsZXIuYWN0aXZlT2JqZWN0aW9uLnRvdGFsRHVyYXRpb24pICogMTAwKTtcbiAgICAgIG9iakJhci5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICAgIG9ialRleHQudGV4dENvbnRlbnQgPSBgJHtNYXRoLmNlaWwodGhpcy5jb250cm9sbGVyLmFjdGl2ZU9iamVjdGlvbi50aW1lUmVtYWluaW5nKX1zYDtcbiAgICB9XG5cbiAgICBjb25zdCBkb21CYXIgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLWxpdmUtdGltZXI9XCJkb21pbmFuY2UtYmFyXCJdJyk7XG4gICAgY29uc3QgZG9tVGV4dCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtbGl2ZS10aW1lcj1cImRvbWluYW5jZS10ZXh0XCJdJyk7XG4gICAgaWYgKHRoaXMuY29udHJvbGxlci5mbG9vckRvbWluYW5jZS5hY3RpdmUgJiYgZG9tQmFyICYmIGRvbVRleHQpIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsICh0aGlzLmNvbnRyb2xsZXIuZmxvb3JEb21pbmFuY2UudGltZVJlbWFpbmluZyAvIHRoaXMuY29udHJvbGxlci5mbG9vckRvbWluYW5jZS50b3RhbER1cmF0aW9uKSAqIDEwMCk7XG4gICAgICBkb21CYXIuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgICBkb21UZXh0LnRleHRDb250ZW50ID0gYCR7dGhpcy5jb250cm9sbGVyLmZsb29yRG9taW5hbmNlLnRpbWVSZW1haW5pbmcudG9GaXhlZCgxKX1zYDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMuY29udHJvbGxlci5zY3JlZW47XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyVGl0bGVTY3JlZW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyR2FtZU92ZXJTY3JlZW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyR2FtZXBsYXlTY3JlZW4oKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5zeW5jU3ZnTGlua3MoKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTdmdMaW5rcygpOiB2b2lkIHtcbiAgICBjb25zdCBzdmcgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxTVkdTVkdFbGVtZW50PignLnN5bnRoZXNpcy1zdmcnKTtcbiAgICBpZiAoIXN2ZyB8fCB0aGlzLmNvbnRyb2xsZXIuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IGxpbmtzID0gdGhpcy5jb250cm9sbGVyLmdldEFjdGl2ZUxpbmtzKCk7XG4gICAgY29uc3QgcGFydHM6IHN0cmluZ1tdID0gW107XG5cbiAgICBmb3IgKGNvbnN0IGxpbmsgb2YgbGlua3MpIHtcbiAgICAgIGNvbnN0IHNyY0VsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1zb3VyY2UtY2FyZD1cIiR7bGluay5zb3VyY2VJZH1cIl1gKTtcbiAgICAgIGNvbnN0IHNsb3RFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PihgW2RhdGEtcGl0Y2gtc2xvdD1cIiR7bGluay50YXJnZXRTbG90fVwiXWApO1xuICAgICAgaWYgKCFzcmNFbCB8fCAhc2xvdEVsKSBjb250aW51ZTtcblxuICAgICAgY29uc3Qgc3IgPSBzcmNFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHRyID0gc2xvdEVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHNyLndpZHRoID09PSAwIHx8IHRyLndpZHRoID09PSAwKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgaXNMZWZ0ID0gc3IubGVmdCArIHNyLndpZHRoIC8gMiA8IHRyLmxlZnQgKyB0ci53aWR0aCAvIDI7XG4gICAgICBjb25zdCB4MSA9IGlzTGVmdCA/IHNyLnJpZ2h0IDogc3IubGVmdDtcbiAgICAgIGNvbnN0IHkxID0gc3IudG9wICsgc3IuaGVpZ2h0ICogMC41O1xuICAgICAgY29uc3QgeDIgPSBpc0xlZnQgPyB0ci5sZWZ0IDogdHIucmlnaHQ7XG4gICAgICBjb25zdCB5MiA9IHRyLnRvcCArIHRyLmhlaWdodCAqIDAuNTtcbiAgICAgIGNvbnN0IG14ID0gKHgxICsgeDIpIC8gMjtcbiAgICAgIGNvbnN0IGQgPSBgTSAke3gxLnRvRml4ZWQoMSl9ICR7eTEudG9GaXhlZCgxKX0gQyAke214LnRvRml4ZWQoMSl9ICR7eTEudG9GaXhlZCgxKX0sICR7bXgudG9GaXhlZCgxKX0gJHt5Mi50b0ZpeGVkKDEpfSwgJHt4Mi50b0ZpeGVkKDEpfSAke3kyLnRvRml4ZWQoMSl9YDtcblxuICAgICAgcGFydHMucHVzaChgPHBhdGggY2xhc3M9XCJzeW50aC1iZWFtLWdsb3dcIiBkPVwiJHtkfVwiIHN0cm9rZT1cIiR7bGluay5jb2xvckhleH1cIiAvPmApO1xuICAgICAgcGFydHMucHVzaChgPHBhdGggY2xhc3M9XCJzeW50aC1iZWFtLWNvcmVcIiBkPVwiJHtkfVwiIHN0cm9rZT1cIiR7bGluay5jb2xvckhleH1cIiAvPmApO1xuICAgICAgcGFydHMucHVzaChgPGNpcmNsZSBjeD1cIiR7eDEudG9GaXhlZCgxKX1cIiBjeT1cIiR7eTEudG9GaXhlZCgxKX1cIiByPVwiNC41XCIgZmlsbD1cIiR7bGluay5jb2xvckhleH1cIiBzdHJva2U9XCIjZmZmZmZmXCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgLz5gKTtcbiAgICAgIHBhcnRzLnB1c2goYDxjaXJjbGUgY3g9XCIke3gyLnRvRml4ZWQoMSl9XCIgY3k9XCIke3kyLnRvRml4ZWQoMSl9XCIgcj1cIjQuNVwiIGZpbGw9XCIke2xpbmsuY29sb3JIZXh9XCIgc3Ryb2tlPVwiI2ZmZmZmZlwiIHN0cm9rZS13aWR0aD1cIjEuNVwiIC8+YCk7XG4gICAgfVxuXG4gICAgc3ZnLmlubmVySFRNTCA9IHBhcnRzLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZVNjcmVlbigpOiBzdHJpbmcge1xuICAgIGNvbnN0IHNlbGVjdGVkID0gdGhpcy5jb250cm9sbGVyLnNjZW5hcmlvO1xuICAgIGNvbnN0IHNjZW5hcmlvQ2FyZHMgPSBTQ0VOQVJJT1MubWFwKChzYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gaWR4ID09PSB0aGlzLmNvbnRyb2xsZXIuc2NlbmFyaW9JbmRleDtcbiAgICAgIGNvbnN0IHNhdmVkID0gdGhpcy5jb250cm9sbGVyLnNhdmVkUHJvZ3Jlc3MuYmVzdEJ5U2NlbmFyaW9bc2MuaWRdO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRpdGxlLWJpbGwtYnRuICR7aXNTZWxlY3RlZCA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1hY3Rpb249XCJzZWxlY3Qtc2NlbmFyaW8tdGl0bGVcIiBkYXRhLXNjZW5hcmlvPVwiJHtpZHh9XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiaWxsLXRhZ1wiPiR7ZXNjYXBlSHRtbChzYy5iaWxsTnVtYmVyKX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiaWxsLW5hbWVcIj4ke2VzY2FwZUh0bWwoc2MudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImJpbGwtYmVzdFwiPiR7c2F2ZWQgPyBgQmVzdDogJHtzYXZlZC5hcHByb3ZhbH0lIFx1MDBCNyAke2VzY2FwZUh0bWwoc2F2ZWQucmFuayl9YCA6ICdOZXcgQnJpZWZpbmcnfTwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJvdmVybGF5LXNjcmVlbiB0aXRsZS1zY3JlZW5cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwidGl0bGUtZW1ibGVtXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY29tbWl0dGVlX2VtYmxlbS5wbmdcIiBhbHQ9XCJQYXJsaWFtZW50IENyZXN0XCIgLz5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+WU9VVEggUEFSTElBTUVOVCBCUklFRklORyBST09NPC9kaXY+XG4gICAgICAgICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLWhlYWRpbmdcIj5DaXZpYyBTeW50aGVzaXMgVGFibGU8L2gxPlxuICAgICAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiPldlYXZlIDQgc291cmNlcyBpbnRvIGEgdW5pZmllZCBDbGFpbSBcdTIxOTIgRXZpZGVuY2UgXHUyMTkyIENvdW50ZXJjbGFpbSBwaXRjaCwgcmVjb25jaWxlIGNvbmZsaWN0aW5nIGRhdGEsIGFuZCB3aW4gQ29tbWl0dGVlIEFwcHJvdmFsLjwvcD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXN0ZXBzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC1waWxsXCI+PHNwYW4gY2xhc3M9XCJzdGVwLW51bVwiPjE8L3NwYW4+IExpbmsgMysgZGlzdGluY3Qgc291cmNlczwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtcGlsbFwiPjxzcGFuIGNsYXNzPVwic3RlcC1udW1cIj4yPC9zcGFuPiBSZWNvbmNpbGUgdGhlIGNvbnRyYWRpY3Rpb248L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLXBpbGxcIj48c3BhbiBjbGFzcz1cInN0ZXAtbnVtXCI+Mzwvc3Bhbj4gRGVmZW5kIG9iamVjdGlvbnMgJmFtcDsgdHJpZ2dlciA0LXNvdXJjZSBGbG9vciBEb21pbmFuY2U8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1iaWxscy1ncmlkXCI+JHtzY2VuYXJpb0NhcmRzfTwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWZvb3RlclwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlbGVjdGVkLWJyaWVmLW5vdGVcIj5TZWxlY3RlZDogPHN0cm9uZz4ke2VzY2FwZUh0bWwoc2VsZWN0ZWQudGl0bGUpfTwvc3Ryb25nPiAoR29hbDogJHtzZWxlY3RlZC5wYXNzVGhyZXNob2xkfSUgQXBwcm92YWwpPC9kaXY+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnkgYnRuLXN0YXJ0XCIgZGF0YS1hY3Rpb249XCJzdGFydC1nYW1lXCIgZGF0YS1zY2VuYXJpbz1cIiR7dGhpcy5jb250cm9sbGVyLnNjZW5hcmlvSW5kZXh9XCI+XG4gICAgICAgICAgICAgIEJlZ2luIEJyaWVmaW5nXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lcGxheVNjcmVlbigpOiBzdHJpbmcge1xuICAgIGNvbnN0IHNjID0gdGhpcy5jb250cm9sbGVyLnNjZW5hcmlvO1xuICAgIGNvbnN0IGxpbmtlZCA9IHRoaXMuY29udHJvbGxlci5nZXRMaW5rZWRTb3VyY2VzKCk7XG4gICAgY29uc3QgYXBwcm92YWwgPSB0aGlzLmNvbnRyb2xsZXIuYXBwcm92YWw7XG4gICAgY29uc3QgdGhyZXNob2xkID0gc2MucGFzc1RocmVzaG9sZDtcbiAgICBjb25zdCBjYW5QcmVzZW50ID0gdGhpcy5jb250cm9sbGVyLmNhblByZXNlbnRQaXRjaCgpO1xuICAgIGNvbnN0IGlzTXV0ZWQgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKS5wbGF5ZXIubXV0ZWQ7XG5cbiAgICBjb25zdCBsZWZ0U291cmNlcyA9IHNjLnNvdXJjZXMuZmlsdGVyKChzKSA9PiBzLmlkID09PSAnc2NpZW5jZScgfHwgcy5pZCA9PT0gJ2ludGVydmlldycpO1xuICAgIGNvbnN0IHJpZ2h0U291cmNlcyA9IHNjLnNvdXJjZXMuZmlsdGVyKChzKSA9PiBzLmlkID09PSAnY29zdCcgfHwgcy5pZCA9PT0gJ2Nhc2Vfc3R1ZHknKTtcblxuICAgIGNvbnN0IHRva2Vuc0h0bWwgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiB0aGlzLmNvbnRyb2xsZXIubWF4Q3JlZGliaWxpdHlUb2tlbnMgfSlcbiAgICAgIC5tYXAoKF8sIGkpID0+IHtcbiAgICAgICAgY29uc3QgYWN0aXZlID0gaSA8IHRoaXMuY29udHJvbGxlci5jcmVkaWJpbGl0eVRva2VucztcbiAgICAgICAgcmV0dXJuIGA8aW1nIGNsYXNzPVwidG9rZW4taWNvbiAke2FjdGl2ZSA/ICcnIDogJ3NwZW50J31cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9jcmVkaWJpbGl0eV9zZWFsLnBuZ1wiIGFsdD1cIkNyZWRpYmlsaXR5IFRva2VuXCIgLz5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IHNvdXJjZVBpcHNIdG1sID0gKFsnc2NpZW5jZScsICdpbnRlcnZpZXcnLCAnY29zdCcsICdjYXNlX3N0dWR5J10gYXMgU291cmNlSWRbXSlcbiAgICAgIC5tYXAoKHNpZCkgPT4ge1xuICAgICAgICBjb25zdCBpc0xpbmtlZCA9IGxpbmtlZC5pbmNsdWRlcyhzaWQpO1xuICAgICAgICBjb25zdCBtZXRhID0gU09VUkNFX01FVEFbc2lkXTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNvdXJjZS1waXAgJHtpc0xpbmtlZCA/ICdsaW5rZWQnIDogJyd9XCIgc3R5bGU9XCItLXNyYy1jb2xvcjoke21ldGEuY29sb3J9XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpcC1kb3RcIj48L3NwYW4+JHtlc2NhcGVIdG1sKG1ldGEuc2hvcnQpfVxuICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cImdhbWVwbGF5LXNoZWxsXCI+XG4gICAgICAgIDxoZWFkZXIgY2xhc3M9XCJ0b3AtaHVkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1iaWxsXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1iaWxsLW51bVwiPiR7ZXNjYXBlSHRtbChzYy5iaWxsTnVtYmVyKX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1iaWxsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHNjLnRpdGxlKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWFwcHJvdmFsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxhYmVsLXJvd1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPkNPTU1JVFRFRSBBUFBST1ZBTDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdmFsICR7YXBwcm92YWwgPj0gdGhyZXNob2xkID8gJ3Bhc3MtdmFsJyA6ICcnfVwiPiR7YXBwcm92YWx9JSA8c21hbGw+LyAke3RocmVzaG9sZH0lPC9zbWFsbD48L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhcHByb3ZhbC10cmFja1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXBwcm92YWwtZmlsbCAke2FwcHJvdmFsID49IHRocmVzaG9sZCA/ICdwYXNzaW5nJyA6ICcnfVwiIHN0eWxlPVwid2lkdGg6JHthcHByb3ZhbH0lXCI+PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhcHByb3ZhbC10aHJlc2hvbGRcIiBzdHlsZT1cImxlZnQ6JHt0aHJlc2hvbGR9JVwiIHRpdGxlPVwiUGFzcyBUaHJlc2hvbGQgJHt0aHJlc2hvbGR9JVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRva2Vuc1wiIHRpdGxlPVwiQ3JlZGliaWxpdHkgVG9rZW5zOiBTcGVuZCB0byBEZWZlbmQgVW5kZXIgRmlyZSBhZ2FpbnN0IENvbW1pdHRlZSBPYmplY3Rpb25zXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPkNSRURJQklMSVRZPC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRva2Vucy1yb3dcIj4ke3Rva2Vuc0h0bWx9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRpbWVyLWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5USU1FPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdGltZXIgJHt0aGlzLmNvbnRyb2xsZXIudGltZVJlbWFpbmluZyA8PSAxNSA/ICd0aW1lci1kYW5nZXInIDogdGhpcy5jb250cm9sbGVyLnRpbWVSZW1haW5pbmcgPD0gMzAgPyAndGltZXItd2FybicgOiAnJ31cIiBkYXRhLWxpdmUtdGltZXI9XCJtYWluXCI+JHtmb3JtYXRUaW1lKHRoaXMuY29udHJvbGxlci50aW1lUmVtYWluaW5nKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNvbnRyb2xzXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWljb24tYnRuXCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtaGVscFwiIHRpdGxlPVwiSG93IHRvIFBsYXlcIj4/PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWljb24tYnRuXCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtbXV0ZVwiIHRpdGxlPVwiVG9nZ2xlIEF1ZGlvXCI+JHtpc011dGVkID8gJ011dGVkJyA6ICdTb3VuZCd9PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWljb24tYnRuXCIgZGF0YS1hY3Rpb249XCJyZXR1cm4tdGl0bGVcIiB0aXRsZT1cIlN3aXRjaCBCaWxsXCI+QmlsbHM8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9oZWFkZXI+XG5cbiAgICAgICAgPHN2ZyBjbGFzcz1cInN5bnRoZXNpcy1zdmdcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48L3N2Zz5cblxuICAgICAgICA8bWFpbiBjbGFzcz1cInRhYmxlLWdyaWRcIj5cbiAgICAgICAgICA8c2VjdGlvbiBjbGFzcz1cInNvdXJjZS1jb2xcIj5cbiAgICAgICAgICAgICR7bGVmdFNvdXJjZXMubWFwKChzcmMpID0+IHRoaXMucmVuZGVyU291cmNlQ2FyZChzcmMpKS5qb2luKCcnKX1cbiAgICAgICAgICA8L3NlY3Rpb24+XG5cbiAgICAgICAgICA8c2VjdGlvbiBjbGFzcz1cInBvZGl1bS1jb2xcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2RpdW0tY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicG9kaXVtLWhlYWRlclwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2RpdW0tdGl0bGUtcm93XCI+XG4gICAgICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwicG9kaXVtLWNyZXN0XCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY29tbWl0dGVlX2VtYmxlbS5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBvZGl1bS10aXRsZVwiPkNlbnRyYWwgUG9saWN5IFBpdGNoPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2RpdW0tc3ViXCI+U291cmNlcyBMaW5rZWQ6IDxzdHJvbmc+JHtsaW5rZWQubGVuZ3RofS80PC9zdHJvbmc+ICR7bGlua2VkLmxlbmd0aCA8IDMgPyAnKE1pbiAzIHRvIHByZXNlbnQpJyA6IGxpbmtlZC5sZW5ndGggPT09IDMgPyAnKExpbmsgNHRoIGZvciBGbG9vciBEb21pbmFuY2UhKScgOiAnXHUwMEI3IEZsb29yIERvbWluYW5jZSBVbmxvY2tlZCEnfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNvdXJjZS1waXBzLXJvd1wiPiR7c291cmNlUGlwc0h0bWx9PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaXRjaC1zbG90c1wiPlxuICAgICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJQaXRjaFNsb3QoJ2NsYWltJywgJzEuIENMQUlNJywgJ0NvcmUgcG9saWN5IHN0YW5jZScpfVxuICAgICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJQaXRjaFNsb3QoJ2V2aWRlbmNlJywgJzIuIEVWSURFTkNFJywgJ0RhdGEgb3Igc3Rha2Vob2xkZXIgcHJvb2YnKX1cbiAgICAgICAgICAgICAgICAke3RoaXMucmVuZGVyUGl0Y2hTbG90KCdjb3VudGVyY2xhaW0nLCAnMy4gQ09VTlRFUkNMQUlNJywgJ0FkZHJlc3Mgb3Bwb3NpdGlvbiBvciBjYXZlYXQnKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlY29uY2lsZS1zdHJpcCAke3RoaXMuY29udHJvbGxlci5jb250cmFkaWN0aW9uUmVzb2x2ZWQgPyAncmVzb2x2ZWQnIDogJ3BlbmRpbmcnfVwiIGRhdGEtcGl0Y2gtc2xvdD1cInJlY29uY2lsZVwiPlxuICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICB0aGlzLmNvbnRyb2xsZXIuY29udHJhZGljdGlvblJlc29sdmVkXG4gICAgICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJyZWNvbmNpbGUtZG9uZVwiPlx1MjcxMyBDb250cmFkaWN0aW9uIFJlY29uY2lsZWQgVHJhbnNwYXJlbnRseSAoKzE2JSBBcHByb3ZhbCBcdTAwQjcgQm90aCBzb3VyY2VzIGxpbmtlZCk8L2Rpdj5gXG4gICAgICAgICAgICAgICAgICAgIDogYDxkaXYgY2xhc3M9XCJyZWNvbmNpbGUtYWxlcnRcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgICAgICAgICAgIDxzdHJvbmc+XHUyNkExIE1pbm9yIENvbnRyYWRpY3Rpb24gRGV0ZWN0ZWQ8L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4+JHtlc2NhcGVIdG1sKHNjLmNvbnRyYWRpY3Rpb24udGl0bGUpfSAoJHtlc2NhcGVIdG1sKFNPVVJDRV9NRVRBW3NjLmNvbnRyYWRpY3Rpb24uc291cmNlQV0uc2hvcnQpfSB2cy4gJHtlc2NhcGVIdG1sKFNPVVJDRV9NRVRBW3NjLmNvbnRyYWRpY3Rpb24uc291cmNlQl0uc2hvcnQpfSk8L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcmVjb25jaWxlXCIgZGF0YS1hY3Rpb249XCJvcGVuLWNvbnRyYWRpY3Rpb25cIj5SZWNvbmNpbGUgKCsxNiUpPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFkdmlzb3ItYmFubmVyIHRvbmUtJHt0aGlzLmNvbnRyb2xsZXIuYWR2aXNvclRvbmV9XCI+XG4gICAgICAgICAgICAgICAgJHtlc2NhcGVIdG1sKHRoaXMuY29udHJvbGxlci5hZHZpc29yTWVzc2FnZSl9XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwb2RpdW0tYWN0aW9uc1wiPlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeSBidG4tcHJlc2VudCAke2NhblByZXNlbnQgPyAncmVhZHknIDogJ2xvY2tlZCd9XCIgZGF0YS1hY3Rpb249XCJwcmVzZW50LXBpdGNoXCI+XG4gICAgICAgICAgICAgICAgICAke2NhblByZXNlbnQgPyAnUHJlc2VudCBQb2xpY3kgUGl0Y2gnIDogYExpbmsgJHtNYXRoLm1heCgwLCAzIC0gbGlua2VkLmxlbmd0aCl9IE1vcmUgU291cmNlJHszIC0gbGlua2VkLmxlbmd0aCA9PT0gMSA/ICcnIDogJ3MnfSAmIEZpbGwgQWxsIDMgU2xvdHNgfVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvc2VjdGlvbj5cblxuICAgICAgICAgIDxzZWN0aW9uIGNsYXNzPVwic291cmNlLWNvbFwiPlxuICAgICAgICAgICAgJHtyaWdodFNvdXJjZXMubWFwKChzcmMpID0+IHRoaXMucmVuZGVyU291cmNlQ2FyZChzcmMpKS5qb2luKCcnKX1cbiAgICAgICAgICA8L3NlY3Rpb24+XG4gICAgICAgIDwvbWFpbj5cblxuICAgICAgICAke3RoaXMuY29udHJvbGxlci5jb250cmFkaWN0aW9uTW9kYWxPcGVuID8gdGhpcy5yZW5kZXJDb250cmFkaWN0aW9uTW9kYWwoKSA6ICcnfVxuICAgICAgICAke3RoaXMuY29udHJvbGxlci5hY3RpdmVPYmplY3Rpb24gPyB0aGlzLnJlbmRlck9iamVjdGlvbk1vZGFsKCkgOiAnJ31cbiAgICAgICAgJHt0aGlzLmNvbnRyb2xsZXIuZmxvb3JEb21pbmFuY2UuYWN0aXZlID8gdGhpcy5yZW5kZXJGbG9vckRvbWluYW5jZU92ZXJsYXkoKSA6ICcnfVxuICAgICAgICAke3RoaXMuY29udHJvbGxlci5oZWxwT3BlbiA/IHRoaXMucmVuZGVySGVscE1vZGFsKCkgOiAnJ31cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNvdXJjZUNhcmQoc3JjOiBTb3VyY2VEb2N1bWVudCk6IHN0cmluZyB7XG4gICAgY29uc3QgbWV0YSA9IFNPVVJDRV9NRVRBW3NyYy5pZF07XG4gICAgY29uc3QgbGlua2VkU291cmNlcyA9IHRoaXMuY29udHJvbGxlci5nZXRMaW5rZWRTb3VyY2VzKCk7XG4gICAgY29uc3QgaXNMaW5rZWQgPSBsaW5rZWRTb3VyY2VzLmluY2x1ZGVzKHNyYy5pZCk7XG4gICAgY29uc3QgaXNDb25mbGljdFNyYyA9XG4gICAgICAhdGhpcy5jb250cm9sbGVyLmNvbnRyYWRpY3Rpb25SZXNvbHZlZCAmJlxuICAgICAgKHRoaXMuY29udHJvbGxlci5zY2VuYXJpby5jb250cmFkaWN0aW9uLnNvdXJjZUEgPT09IHNyYy5pZCB8fFxuICAgICAgICB0aGlzLmNvbnRyb2xsZXIuc2NlbmFyaW8uY29udHJhZGljdGlvbi5zb3VyY2VCID09PSBzcmMuaWQpO1xuXG4gICAgY29uc3QgY2hhcnRIdG1sID0gc3JjLmNoYXJ0QmFyc1xuICAgICAgPyBgPGRpdiBjbGFzcz1cIm1pbmktY2hhcnRcIj5cbiAgICAgICAgICAke3NyYy5jaGFydEJhcnNcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChiYXIpID0+IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaGFydC1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaGFydC1sYmxcIj4ke2VzY2FwZUh0bWwoYmFyLmxhYmVsKX08L3NwYW4+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaGFydC1iYXItdHJhY2tcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhcnQtYmFyLWZpbGwgYWNjZW50LSR7YmFyLmFjY2VudCA/PyAncHJpbWFyeSd9XCIgc3R5bGU9XCJ3aWR0aDoke2Jhci52YWx1ZX0lXCI+PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNoYXJ0LXZhbFwiPiR7ZXNjYXBlSHRtbChiYXIuZGlzcGxheVZhbHVlKX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PmBcbiAgICAgIDogJyc7XG5cbiAgICBjb25zdCBzbmlwcGV0c0h0bWwgPSBzcmMuc25pcHBldHNcbiAgICAgIC5tYXAoKHNuKSA9PiB7XG4gICAgICAgIGNvbnN0IHNsb3R0ZWRSb2xlID0gKFsnY2xhaW0nLCAnZXZpZGVuY2UnLCAnY291bnRlcmNsYWltJ10gYXMgUGl0Y2hSb2xlW10pLmZpbmQoXG4gICAgICAgICAgKHIpID0+IHRoaXMuY29udHJvbGxlci5zbG90c1tyXS5zbmlwcGV0SWQgPT09IHNuLmlkXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInNuaXBwZXQtY2hpcCAke3Nsb3R0ZWRSb2xlID8gJ3Nsb3R0ZWQnIDogJyd9XCIgZGF0YS1hY3Rpb249XCJzZWxlY3Qtc25pcHBldFwiIGRhdGEtc25pcHBldC1pZD1cIiR7c24uaWR9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic25pcHBldC1jaGlwLXRvcFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNuaXBwZXQtdGl0bGVcIj4ke2VzY2FwZUh0bWwoc24uc2hvcnRMYWJlbCl9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNuaXBwZXQtYmFkZ2VcIj4ke3Nsb3R0ZWRSb2xlID8gYEluICR7c2xvdHRlZFJvbGUudG9VcHBlckNhc2UoKX1gIDogc24uY29uZmxpY3RUYWcgJiYgIXRoaXMuY29udHJvbGxlci5jb250cmFkaWN0aW9uUmVzb2x2ZWQgPyAnXHUyNkExIENhdmVhdCcgOiAnKyBTbG90J308L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbmlwcGV0LWJvZHlcIj4ke2VzY2FwZUh0bWwoc24udGV4dCl9PC9kaXY+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxhcnRpY2xlIGNsYXNzPVwic291cmNlLWNhcmQgJHtpc0xpbmtlZCA/ICdpcy1saW5rZWQnIDogJyd9XCIgZGF0YS1zb3VyY2UtY2FyZD1cIiR7c3JjLmlkfVwiIHN0eWxlPVwiLS1zcmMtY29sb3I6JHttZXRhLmNvbG9yfTsgLS1zcmMtdGludDoke21ldGEuYmdUaW50fVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic291cmNlLXRhYi1oZWFkZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInNvdXJjZS10YWItbmFtZVwiPiR7bWV0YS5pY29ufSAke2VzY2FwZUh0bWwoc3JjLnRhYlRpdGxlKX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb3VyY2UtdGFiLWNhdFwiPiR7aXNDb25mbGljdFNyYyA/ICdcdTI2QTEgQ29uZmxpY3QnIDogaXNMaW5rZWQgPyAnXHUyNzEzIExpbmtlZCcgOiBlc2NhcGVIdG1sKHNyYy5jYXRlZ29yeUxhYmVsKX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cInNvdXJjZS1zdW1tYXJ5XCI+JHtlc2NhcGVIdG1sKHNyYy5zdW1tYXJ5KX08L3A+XG4gICAgICAgICR7Y2hhcnRIdG1sfVxuICAgICAgICA8ZGl2IGNsYXNzPVwic291cmNlLXNuaXBwZXRzXCI+JHtzbmlwcGV0c0h0bWx9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzb3VyY2UtYXR0clwiPlx1MjAxNCAke2VzY2FwZUh0bWwoc3JjLmF0dHJpYnV0aW9uKX08L2Rpdj5cbiAgICAgIDwvYXJ0aWNsZT5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQaXRjaFNsb3Qocm9sZTogUGl0Y2hSb2xlLCB0aXRsZTogc3RyaW5nLCBwbGFjZWhvbGRlcjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5jb250cm9sbGVyLnNsb3RzW3JvbGVdO1xuICAgIGNvbnN0IHNuaXBwZXQgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0U25pcHBldEJ5SWQoc2xvdC5zbmlwcGV0SWQpO1xuICAgIGNvbnN0IGlzVGFyZ2V0ID0gdGhpcy5jb250cm9sbGVyLmFjdGl2ZVRhcmdldFNsb3QgPT09IHJvbGU7XG4gICAgY29uc3QgbWV0YSA9IHNsb3Quc291cmNlSWQgPyBTT1VSQ0VfTUVUQVtzbG90LnNvdXJjZUlkXSA6IG51bGw7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInBpdGNoLXNsb3QgJHtpc1RhcmdldCA/ICdpcy10YXJnZXQnIDogJyd9ICR7c25pcHBldCA/ICdmaWxsZWQnIDogJ2VtcHR5J31cIiBkYXRhLWFjdGlvbj1cImZvY3VzLXNsb3RcIiBkYXRhLXJvbGU9XCIke3JvbGV9XCIgZGF0YS1waXRjaC1zbG90PVwiJHtyb2xlfVwiIHN0eWxlPVwiJHttZXRhID8gYC0tc3JjLWNvbG9yOiR7bWV0YS5jb2xvcn1gIDogJyd9XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzbG90LWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2xvdC1yb2xlXCI+JHt0aXRsZX08L3NwYW4+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHNuaXBwZXQgJiYgbWV0YVxuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwic2xvdC1tZXRhXCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsb3Qtc3JjLXBpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6JHttZXRhLmJnVGludH07IGNvbG9yOiR7bWV0YS5jb2xvcn07IGJvcmRlci1jb2xvcjoke21ldGEuY29sb3J9XCI+JHtlc2NhcGVIdG1sKG1ldGEuc2hvcnQpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2xvdC1maXQgJHtzbG90LmlzU3Ryb25nRml0ID8gJ3N0cm9uZycgOiAnd2Vhayd9XCI+JHtzbG90LmlzU3Ryb25nRml0ID8gJ1N0cm9uZyBGaXQnIDogJ1BhcnRpYWwgRml0J308L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwic2xvdC1jbGVhci1idG5cIiBkYXRhLWFjdGlvbj1cImNsZWFyLXNsb3RcIiBkYXRhLXJvbGU9XCIke3JvbGV9XCIgdGl0bGU9XCJSZW1vdmVcIj5cdTAwRDc8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgIDogYDxzcGFuIGNsYXNzPVwic2xvdC1oaW50XCI+JHtpc1RhcmdldCA/ICdUYXAgYSBzb3VyY2UgY2FyZCB0byBwbGFjZSBoZXJlJyA6IHBsYWNlaG9sZGVyfTwvc3Bhbj5gXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgJHtzbmlwcGV0ID8gYDxkaXYgY2xhc3M9XCJzbG90LXRleHRcIj4ke2VzY2FwZUh0bWwoc25pcHBldC50ZXh0KX08L2Rpdj5gIDogJyd9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb250cmFkaWN0aW9uTW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBjID0gdGhpcy5jb250cm9sbGVyLnNjZW5hcmlvLmNvbnRyYWRpY3Rpb247XG4gICAgY29uc3QgbUEgPSBTT1VSQ0VfTUVUQVtjLnNvdXJjZUFdO1xuICAgIGNvbnN0IG1CID0gU09VUkNFX01FVEFbYy5zb3VyY2VCXTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbCBjb250cmFkaWN0aW9uLW1vZGFsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5UUkFOU1BBUkVOVCBTWU5USEVTSVMgQ0hBTExFTkdFPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHUyNkExICR7ZXNjYXBlSHRtbChjLnRpdGxlKX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBkYXRhLWFjdGlvbj1cImNsb3NlLWNvbnRyYWRpY3Rpb25cIj5cdTAwRDc8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uZmxpY3QtY29tcGFyZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmZsaWN0LWJveFwiIHN0eWxlPVwiLS1zcmMtY29sb3I6JHttQS5jb2xvcn1cIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4ke21BLmljb259ICR7ZXNjYXBlSHRtbChtQS5uYW1lKX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHA+JHtlc2NhcGVIdG1sKGMuZXhjZXJwdEEpfTwvcD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmZsaWN0LXZzXCI+VlM8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25mbGljdC1ib3hcIiBzdHlsZT1cIi0tc3JjLWNvbG9yOiR7bUIuY29sb3J9XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+JHttQi5pY29ufSAke2VzY2FwZUh0bWwobUIubmFtZSl9PC9zdHJvbmc+XG4gICAgICAgICAgICAgIDxwPiR7ZXNjYXBlSHRtbChjLmV4Y2VycHRCKX08L3A+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXByb21wdFwiPiR7ZXNjYXBlSHRtbChjLnByb21wdCl9PC9wPlxuICAgICAgICAgICR7dGhpcy5jb250cm9sbGVyLmNvbnRyYWRpY3Rpb25GZWVkYmFjayA/IGA8ZGl2IGNsYXNzPVwibW9kYWwtZmVlZGJhY2tcIj4ke2VzY2FwZUh0bWwodGhpcy5jb250cm9sbGVyLmNvbnRyYWRpY3Rpb25GZWVkYmFjayl9PC9kaXY+YCA6ICcnfVxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtbGlzdFwiPlxuICAgICAgICAgICAgJHtjLm9wdGlvbnNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAob3B0KSA9PiBgXG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1hY3Rpb249XCJjaG9vc2UtY29udHJhZGljdGlvblwiIGRhdGEtb3B0aW9uLWlkPVwiJHtvcHQuaWR9XCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtbGJsXCI+JHtlc2NhcGVIdG1sKG9wdC5sYWJlbCl9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXR4dFwiPiR7ZXNjYXBlSHRtbChvcHQudGV4dCl9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyT2JqZWN0aW9uTW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmNvbnRyb2xsZXIuYWN0aXZlT2JqZWN0aW9uO1xuICAgIGlmICghYWN0aXZlKSByZXR1cm4gJyc7XG4gICAgY29uc3Qgb2JqID0gYWN0aXZlLm9iamVjdGlvbjtcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCAoYWN0aXZlLnRpbWVSZW1haW5pbmcgLyBhY3RpdmUudG90YWxEdXJhdGlvbikgKiAxMDApO1xuICAgIGNvbnN0IGhhc1Rva2VucyA9IHRoaXMuY29udHJvbGxlci5jcmVkaWJpbGl0eVRva2VucyA+IDA7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbCBvYmplY3Rpb24tbW9kYWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib2JqZWN0aW9uLXRvcFwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cIm9iamVjdGlvbi1nYXZlbFwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2dhdmVsLnBuZ1wiIGFsdD1cIkdhdmVsXCIgLz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJvYmplY3Rpb24tdGl0bGUtd3JhcFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvdyBvYmplY3Rpb24tZXllYnJvd1wiPkNPTU1JVFRFRSBPQkpFQ1RJT04gXHUyMDE0IERFRkVORCBZT1VSIEJSSUVGPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKG9iai5zcGVha2VyKX0gPHNwYW4gY2xhc3M9XCJzcGVha2VyLXJvbGVcIj4oJHtlc2NhcGVIdG1sKG9iai5yb2xlVGl0bGUpfSk8L3NwYW4+PC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm9iamVjdGlvbi1jb3VudGRvd25cIiBkYXRhLWxpdmUtdGltZXI9XCJvYmplY3Rpb24tdGV4dFwiPiR7TWF0aC5jZWlsKGFjdGl2ZS50aW1lUmVtYWluaW5nKX1zPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvdW50ZG93bi10cmFja1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvdW50ZG93bi1maWxsIG9iamVjdGlvbi1maWxsXCIgZGF0YS1saXZlLXRpbWVyPVwib2JqZWN0aW9uLWJhclwiIHN0eWxlPVwid2lkdGg6JHtwY3R9JVwiPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGJsb2NrcXVvdGUgY2xhc3M9XCJvYmplY3Rpb24tcXVvdGVcIj5cIiR7ZXNjYXBlSHRtbChvYmoucXVlc3Rpb24pfVwiPC9ibG9ja3F1b3RlPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvYmplY3Rpb24taGludFwiPlRpcDogJHtlc2NhcGVIdG1sKG9iai5taXNzaW5nSGludCl9PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWxpc3RcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuIGNpdGUtYnRuXCIgZGF0YS1hY3Rpb249XCJyZXNvbHZlLW9iamVjdGlvblwiIGRhdGEtbW9kZT1cImNpdGVcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtbGJsXCI+Q2l0ZSBTdXBwb3J0aW5nIFNvdXJjZSAoKzEwJSBpZiBsaW5rZWQpPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS10eHRcIj4ke2VzY2FwZUh0bWwob2JqLmNpdGVPcHRpb25UZXh0KX08L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuIHRva2VuLWJ0biAke2hhc1Rva2VucyA/ICcnIDogJ2Rpc2FibGVkJ31cIiBkYXRhLWFjdGlvbj1cInJlc29sdmUtb2JqZWN0aW9uXCIgZGF0YS1tb2RlPVwiZGVmZW5kX3Rva2VuXCIgJHtoYXNUb2tlbnMgPyAnJyA6ICdkaXNhYmxlZCd9PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1sYmxcIj5cbiAgICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwiaW5saW5lLXNlYWxcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9jcmVkaWJpbGl0eV9zZWFsLnBuZ1wiIGFsdD1cIlwiIC8+XG4gICAgICAgICAgICAgICAgRGVmZW5kIFVuZGVyIEZpcmUgKFNwZW5kIDEgQ3JlZGliaWxpdHkgVG9rZW4gXHUwMEI3ICR7dGhpcy5jb250cm9sbGVyLmNyZWRpYmlsaXR5VG9rZW5zfSBsZWZ0KVxuICAgICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXR4dFwiPiR7ZXNjYXBlSHRtbChvYmouZGVmZW5kVW5kZXJGaXJlTGluZSl9PC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0biB3ZWFrLWJ0blwiIGRhdGEtYWN0aW9uPVwicmVzb2x2ZS1vYmplY3Rpb25cIiBkYXRhLW1vZGU9XCJ3ZWFrXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWxibFwiPkltcHJvdmlzZSBXaXRob3V0IEV2aWRlbmNlIChSaXNreSk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXR4dFwiPiR7ZXNjYXBlSHRtbChvYmoud2Vha09wdGlvblRleHQpfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZsb29yRG9taW5hbmNlT3ZlcmxheSgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGZkID0gdGhpcy5jb250cm9sbGVyLmZsb29yRG9taW5hbmNlO1xuICAgIGNvbnN0IHByb21wdHMgPSB0aGlzLmNvbnRyb2xsZXIuc2NlbmFyaW8ucmVidXR0YWxzO1xuICAgIGNvbnN0IGN1cnJlbnQgPSBwcm9tcHRzW2ZkLmN1cnJlbnRQcm9tcHRJbmRleCAlIHByb21wdHMubGVuZ3RoXTtcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCAoZmQudGltZVJlbWFpbmluZyAvIGZkLnRvdGFsRHVyYXRpb24pICogMTAwKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgZG9taW5hbmNlLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbCBkb21pbmFuY2UtbW9kYWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZG9taW5hbmNlLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3cgZG9taW5hbmNlLWV5ZWJyb3dcIj5BTEwgNCBTT1VSQ0VTIExJTktFRCBcdTAwQjcgUkFQSUQtRklSRSBSRUJVVFRBTDwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1MjZBMSBGTE9PUiBET01JTkFOQ0UhPC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRvbWluYW5jZS1zdGF0c1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvbS1oaXRzXCI+UmVidXR0YWxzOiA8c3Ryb25nPiR7ZmQuaGl0c308L3N0cm9uZz4gKCske2ZkLmJvbnVzRWFybmVkfSUpPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvbS10aW1lclwiIGRhdGEtbGl2ZS10aW1lcj1cImRvbWluYW5jZS10ZXh0XCI+JHtmZC50aW1lUmVtYWluaW5nLnRvRml4ZWQoMSl9czwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvdW50ZG93bi10cmFja1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvdW50ZG93bi1maWxsIGRvbWluYW5jZS1maWxsXCIgZGF0YS1saXZlLXRpbWVyPVwiZG9taW5hbmNlLWJhclwiIHN0eWxlPVwid2lkdGg6JHtwY3R9JVwiPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJpdmFsLWF0dGFjay1ib3hcIj4ke2VzY2FwZUh0bWwoY3VycmVudC5yaXZhbEF0dGFjayl9PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVidXR0YWwtZ3JpZFwiPlxuICAgICAgICAgICAgJHtjdXJyZW50Lm9wdGlvbnNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAob3B0LCBpKSA9PiBgXG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJyZWJ1dHRhbC1idG5cIiBkYXRhLWFjdGlvbj1cImFuc3dlci1yZWJ1dHRhbFwiIGRhdGEtb3B0LWluZGV4PVwiJHtpfVwiIHN0eWxlPVwiLS1zcmMtY29sb3I6JHtTT1VSQ0VfTUVUQVtvcHQuc291cmNlSWRdLmNvbG9yfVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmVidXR0YWwtc3JjXCI+JHtTT1VSQ0VfTUVUQVtvcHQuc291cmNlSWRdLmljb259ICR7ZXNjYXBlSHRtbChTT1VSQ0VfTUVUQVtvcHQuc291cmNlSWRdLnNob3J0KX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWJ1dHRhbC10eHRcIj4ke2VzY2FwZUh0bWwob3B0LnRleHQpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICBgXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckhlbHBNb2RhbCgpOiBzdHJpbmcge1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsIGhlbHAtbW9kYWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkhvdyB0byBTeW50aGVzaXplIGEgV2lubmluZyBQaXRjaDwvaDI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1oZWxwXCI+XHUwMEQ3PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHVsIGNsYXNzPVwiaGVscC1saXN0XCI+XG4gICAgICAgICAgICA8bGk+PHN0cm9uZz5CdWlsZCBDbGFpbSBcdTIxOTIgRXZpZGVuY2UgXHUyMTkyIENvdW50ZXJjbGFpbTo8L3N0cm9uZz4gVGFwIGV2aWRlbmNlIGNhcmRzIGZyb20gYXQgbGVhc3QgPHN0cm9uZz4zIGRpc3RpbmN0IHNvdXJjZXM8L3N0cm9uZz4gdG8gZmlsbCB0aGUgMyBjZW50cmFsIHNsb3RzLjwvbGk+XG4gICAgICAgICAgICA8bGk+PHN0cm9uZz5SZWNvbmNpbGUgdGhlIENvbnRyYWRpY3Rpb246PC9zdHJvbmc+IFR3byBzb3VyY2VzIGRpc2FncmVlIHNsaWdodGx5LiBDbGljayA8c3Ryb25nPlJlY29uY2lsZTwvc3Ryb25nPiB0byBleHBsYWluIHRoZSBjYXZlYXQgdHJhbnNwYXJlbnRseSBmb3IgPHN0cm9uZz4rMTYlIEFwcHJvdmFsPC9zdHJvbmc+IGFuZCBsaW5rIGJvdGggc291cmNlcy48L2xpPlxuICAgICAgICAgICAgPGxpPjxzdHJvbmc+RGVmZW5kIFVuZGVyIEZpcmU6PC9zdHJvbmc+IFdoZW4gYSBjb21taXR0ZWUgbWVtYmVyIG9iamVjdHMsIGNpdGUgdGhlIG1hdGNoaW5nIHNvdXJjZSBvciBzcGVuZCBhIDxzdHJvbmc+Q3JlZGliaWxpdHkgVG9rZW48L3N0cm9uZz4gdG8gaG9sZCB0aGUgZmxvb3IuPC9saT5cbiAgICAgICAgICAgIDxsaT48c3Ryb25nPkZsb29yIERvbWluYW5jZTo8L3N0cm9uZz4gTGlua2luZyBhbGwgPHN0cm9uZz40IHNvdXJjZXM8L3N0cm9uZz4gdHJpZ2dlcnMgYSAxMC1zZWNvbmQgcmFwaWQtZmlyZSByZWJ1dHRhbCB3aW5kb3cgZm9yIGh1Z2UgYm9udXMgYXBwcm92YWwhPC9saT5cbiAgICAgICAgICA8L3VsPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLWhlbHBcIj5SZXN1bWUgQnJpZWZpbmc8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3ZlclNjcmVlbigpOiBzdHJpbmcge1xuICAgIGNvbnN0IHNuYXAgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICBjb25zdCBzYyA9IHRoaXMuY29udHJvbGxlci5zY2VuYXJpbztcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm92ZXJsYXktc2NyZWVuIGdhbWVvdmVyLXNjcmVlblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1jYXJkICR7c25hcC5wYXNzZWQgPyAncGFzc2VkJyA6ICd0YWJsZWQnfVwiPlxuICAgICAgICAgIDxpbWcgY2xhc3M9XCJzdW1tYXJ5LWljb25cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy8ke3NuYXAucGFzc2VkID8gJ2NvbW1pdHRlZV9lbWJsZW0nIDogJ2dhdmVsJ30ucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS12ZXJkaWN0XCI+JHtzbmFwLnBhc3NlZCA/ICdQT0xJQ1kgUEFTU0VEIENPTU1JVFRFRSEnIDogJ1BPTElDWSBUQUJMRUQgXHUyMDE0IFRSWSBBR0FJTid9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwic3VtbWFyeS1iaWxsXCI+JHtlc2NhcGVIdG1sKHNjLnRpdGxlKX08L2gyPlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc2NvcmUtcm93XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1iaWctc2NvcmVcIj4ke3NuYXAuYXBwcm92YWx9JTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktcmFuay13cmFwXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXJhbmstbGJsXCI+QlJJRUZJTkcgUkFOSzwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1yYW5rXCI+JHtlc2NhcGVIdG1sKHNuYXAucmFuayl9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWdvYWxcIj5UaHJlc2hvbGQ6ICR7c25hcC5wYXNzVGhyZXNob2xkfSUgQXBwcm92YWw8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdHMtZ3JpZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4+U291cmNlcyBTeW50aGVzaXplZDwvc3Bhbj48c3Ryb25nPiR7c25hcC5zb3VyY2VzTGlua2VkLmxlbmd0aH0gLyA0PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5Db250cmFkaWN0aW9uPC9zcGFuPjxzdHJvbmc+JHtzbmFwLmNvbnRyYWRpY3Rpb25SZXNvbHZlZCA/ICdSZWNvbmNpbGVkIFx1MjcxMycgOiAnVW5yZXNvbHZlZCd9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5PYmplY3Rpb25zIENsZWFyZWQ8L3NwYW4+PHN0cm9uZz4ke3NuYXAub2JqZWN0aW9uc0NsZWFyZWR9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3Bhbj5GbG9vciBEb21pbmFuY2UgSGl0czwvc3Bhbj48c3Ryb25nPiR7c25hcC5mbG9vckRvbWluYW5jZUhpdHN9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwicmVwbGF5LXNjZW5hcmlvXCI+UmVwbGF5IEJpbGw8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwibmV4dC1zY2VuYXJpb1wiPk5leHQgUG9saWN5IEJpbGwgXHUyMTkyPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0Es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QUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFVBQVU7QUFBQSxJQUNwQixDQUFDO0FBRUQsZUFBVyxNQUFNLE1BQU0sY0FBYyxFQUFFLFdBQVcsQ0FBQztBQUduRCxlQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE9BQU87QUFDOUQsU0FBRyxlQUFlO0FBQUEsSUFDcEIsQ0FBQztBQUdELFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFVBQUksRUFBRSxRQUFRLFdBQVcsV0FBVyxXQUFXLFNBQVM7QUFDdEQsbUJBQVcsY0FBYyxXQUFXLGFBQWE7QUFBQSxNQUNuRCxXQUFXLEVBQUUsUUFBUSxVQUFVO0FBQzdCLFlBQUksV0FBVyx1QkFBd0IsWUFBVyx3QkFBd0I7QUFBQSxpQkFDakUsV0FBVyxTQUFVLFlBQVcsV0FBVztBQUFBLE1BQ3RELFdBQVcsRUFBRSxJQUFJLFlBQVksTUFBTSxPQUFPLFdBQVcsV0FBVyxXQUFXO0FBQ3pFLG1CQUFXLFdBQVc7QUFBQSxNQUN4QjtBQUFBLElBQ0YsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxXQUFXLFlBQVk7QUFBQSxNQUNoQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixtQkFBVyxJQUFJLE9BQU87QUFBQSxNQUN4QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLG1CQUFXLFNBQVM7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsU0FBUztBQUNQLG1CQUFXLFNBQVM7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsY0FBYyxPQUFnQjtBQUM1QixtQkFBVyxjQUFjLEtBQUs7QUFBQSxNQUNoQztBQUFBLE1BQ0Esc0JBQXNCO0FBQ3BCLG1CQUFXLG9CQUFvQjtBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxNQUFJLFNBQVMsZUFBZSxXQUFXO0FBQ3JDLGFBQVMsaUJBQWlCLG9CQUFvQixTQUFTO0FBQUEsRUFDekQsT0FBTztBQUNMLGNBQVU7QUFBQSxFQUNaOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
