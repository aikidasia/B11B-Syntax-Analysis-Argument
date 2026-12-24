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

  // ../tmp/pf-build-phaser-shim-qSztaq/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-qSztaq/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/TransitScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/segments.ts
  var SEGMENT_BANK = [
    // --- LISTS (6) ---
    {
      id: "list-hiking",
      category: "LIST",
      ruleHint: "Parallel Gerunds (-ing)",
      parts: [
        { type: "text", value: "The club enjoys " },
        {
          type: "slot",
          options: [
            { text: "hiking", shapeId: 0 },
            { text: "to hike", shapeId: 1 },
            { text: "they hike", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: ", " },
        {
          type: "slot",
          options: [
            { text: "swimming", shapeId: 0 },
            { text: "to swim", shapeId: 1 },
            { text: "we swim", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: ", and " },
        {
          type: "slot",
          options: [
            { text: "biking", shapeId: 0 },
            { text: "to bike", shapeId: 1 },
            { text: "bikes", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "list-infinitive-engineers",
      category: "LIST",
      ruleHint: "Parallel Infinitives (to + verb)",
      parts: [
        { type: "text", value: "Engineers plan " },
        {
          type: "slot",
          options: [
            { text: "inspecting", shapeId: 0 },
            { text: "to inspect", shapeId: 1 },
            { text: "inspected", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: " rails, " },
        {
          type: "slot",
          options: [
            { text: "calibrating", shapeId: 0 },
            { text: "to calibrate", shapeId: 1 },
            { text: "calibrated", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: " sensors, and " },
        {
          type: "slot",
          options: [
            { text: "testing", shapeId: 0 },
            { text: "to test", shapeId: 1 },
            { text: "tested", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 0
        },
        { type: "text", value: " brakes." }
      ]
    },
    {
      id: "list-base-passengers",
      category: "LIST",
      ruleHint: "Parallel Base Verbs",
      parts: [
        { type: "text", value: "Passengers must " },
        {
          type: "slot",
          options: [
            { text: "scanning passes", shapeId: 0 },
            { text: "to scan passes", shapeId: 1 },
            { text: "scan passes", shapeId: 2 }
          ],
          correctIndex: 2,
          initialIndex: 2
        },
        { type: "text", value: ", " },
        {
          type: "slot",
          options: [
            { text: "stowing bags", shapeId: 0 },
            { text: "to stow bags", shapeId: 1 },
            { text: "stow bags", shapeId: 2 }
          ],
          correctIndex: 2,
          initialIndex: 0
        },
        { type: "text", value: ", and " },
        {
          type: "slot",
          options: [
            { text: "holding rails", shapeId: 0 },
            { text: "to hold rails", shapeId: 1 },
            { text: "hold rails", shapeId: 2 }
          ],
          correctIndex: 2,
          initialIndex: 2
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "list-adjectives-train",
      category: "LIST",
      ruleHint: "Parallel Adjectives",
      parts: [
        { type: "text", value: "The new express line is " },
        {
          type: "slot",
          options: [
            { text: "swift", shapeId: 0 },
            { text: "to be swift", shapeId: 1 },
            { text: "runs swiftly", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: ", " },
        {
          type: "slot",
          options: [
            { text: "quiet", shapeId: 0 },
            { text: "to stay quiet", shapeId: 1 },
            { text: "stays quietly", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: ", and " },
        {
          type: "slot",
          options: [
            { text: "reliable", shapeId: 0 },
            { text: "to rely on", shapeId: 1 },
            { text: "runs reliably", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 2
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "list-gerunds-weekend",
      category: "LIST",
      ruleHint: "Parallel Gerunds (-ing)",
      parts: [
        { type: "text", value: "Her hobbies include " },
        {
          type: "slot",
          options: [
            { text: "sketching", shapeId: 0 },
            { text: "to sketch", shapeId: 1 },
            { text: "sketches", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: ", " },
        {
          type: "slot",
          options: [
            { text: "coding", shapeId: 0 },
            { text: "to code", shapeId: 1 },
            { text: "codes", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: ", and " },
        {
          type: "slot",
          options: [
            { text: "stargazing", shapeId: 0 },
            { text: "to stargaze", shapeId: 1 },
            { text: "stargazes", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "list-infinitives-park",
      category: "LIST",
      ruleHint: "Parallel Infinitives (to + verb)",
      parts: [
        { type: "text", value: "Volunteers arrived " },
        {
          type: "slot",
          options: [
            { text: "clearing trails", shapeId: 0 },
            { text: "to clear trails", shapeId: 1 },
            { text: "cleared trails", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: ", " },
        {
          type: "slot",
          options: [
            { text: "planting trees", shapeId: 0 },
            { text: "to plant trees", shapeId: 1 },
            { text: "planted trees", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 2
        },
        { type: "text", value: ", and " },
        {
          type: "slot",
          options: [
            { text: "fixing signs", shapeId: 0 },
            { text: "to fix signs", shapeId: 1 },
            { text: "fixed signs", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: "." }
      ]
    },
    // --- CORRELATIVE CONJUNCTIONS (6) ---
    {
      id: "corr-either-or",
      category: "CORRELATIVE",
      ruleHint: "either ... or",
      parts: [
        { type: "text", value: "Riders may either " },
        {
          type: "slot",
          options: [
            { text: "tapping a card", shapeId: 0 },
            { text: "to tap a card", shapeId: 1 },
            { text: "tap a card", shapeId: 2 }
          ],
          correctIndex: 2,
          initialIndex: 2
        },
        { type: "text", value: " or " },
        {
          type: "slot",
          options: [
            { text: "scanning a phone", shapeId: 0 },
            { text: "to scan a phone", shapeId: 1 },
            { text: "scan a phone", shapeId: 2 }
          ],
          correctIndex: 2,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "corr-not-only-but-also",
      category: "CORRELATIVE",
      ruleHint: "not only ... but also",
      parts: [
        { type: "text", value: "She hopes not only " },
        {
          type: "slot",
          options: [
            { text: "designing trains", shapeId: 0 },
            { text: "to design trains", shapeId: 1 },
            { text: "designs trains", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: " but also " },
        {
          type: "slot",
          options: [
            { text: "building stations", shapeId: 0 },
            { text: "to build stations", shapeId: 1 },
            { text: "builds stations", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "corr-both-and",
      category: "CORRELATIVE",
      ruleHint: "both ... and",
      parts: [
        { type: "text", value: "The conductor stayed both " },
        {
          type: "slot",
          options: [
            { text: "calm", shapeId: 0 },
            { text: "to stay calm", shapeId: 1 },
            { text: "acted calmly", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: " and " },
        {
          type: "slot",
          options: [
            { text: "clear", shapeId: 0 },
            { text: "to speak clearly", shapeId: 1 },
            { text: "spoke clearly", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 2
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "corr-neither-nor",
      category: "CORRELATIVE",
      ruleHint: "neither ... nor",
      parts: [
        { type: "text", value: "The storm harmed neither " },
        {
          type: "slot",
          options: [
            { text: "the steel beams", shapeId: 0 },
            { text: "to bend beams", shapeId: 1 },
            { text: "bending beams", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: " nor " },
        {
          type: "slot",
          options: [
            { text: "the signal towers", shapeId: 0 },
            { text: "to dim towers", shapeId: 1 },
            { text: "dimming towers", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 2
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "corr-either-gerund",
      category: "CORRELATIVE",
      ruleHint: "either ... or (Gerunds)",
      parts: [
        { type: "text", value: "Commuters enjoy either " },
        {
          type: "slot",
          options: [
            { text: "riding express", shapeId: 0 },
            { text: "to ride express", shapeId: 1 },
            { text: "ride express", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: " or " },
        {
          type: "slot",
          options: [
            { text: "taking the ferry", shapeId: 0 },
            { text: "to take the ferry", shapeId: 1 },
            { text: "take the ferry", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "corr-not-only-adj",
      category: "CORRELATIVE",
      ruleHint: "not only ... but also",
      parts: [
        { type: "text", value: "The grid is not only " },
        {
          type: "slot",
          options: [
            { text: "solar-powered", shapeId: 0 },
            { text: "to use solar", shapeId: 1 },
            { text: "uses solar", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: " but also " },
        {
          type: "slot",
          options: [
            { text: "zero-emission", shapeId: 0 },
            { text: "to cut smoke", shapeId: 1 },
            { text: "cuts smoke", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 2
        },
        { type: "text", value: "." }
      ]
    },
    // --- COMPARISONS (6) ---
    {
      id: "comp-reading-watching",
      category: "COMPARISON",
      ruleHint: "Comparison (more ... than)",
      parts: [
        { type: "text", value: "Maya prefers " },
        {
          type: "slot",
          options: [
            { text: "reading novels", shapeId: 0 },
            { text: "to read novels", shapeId: 1 },
            { text: "reads novels", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: " more than " },
        {
          type: "slot",
          options: [
            { text: "watching movies", shapeId: 0 },
            { text: "to watch movies", shapeId: 1 },
            { text: "watches movies", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "comp-safer-infinitive",
      category: "COMPARISON",
      ruleHint: "Comparison (safer ... than)",
      parts: [
        { type: "text", value: "It is safer " },
        {
          type: "slot",
          options: [
            { text: "waiting here", shapeId: 0 },
            { text: "to wait here", shapeId: 1 },
            { text: "waits here", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: " than " },
        {
          type: "slot",
          options: [
            { text: "rushing ahead", shapeId: 0 },
            { text: "to rush ahead", shapeId: 1 },
            { text: "rushes ahead", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "comp-as-as-gerund",
      category: "COMPARISON",
      ruleHint: "Comparison (as ... as)",
      parts: [
        { type: "text", value: "" },
        {
          type: "slot",
          options: [
            { text: "Traveling by rail", shapeId: 0 },
            { text: "To travel by rail", shapeId: 1 },
            { text: "Travel by rail", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: " is as scenic as " },
        {
          type: "slot",
          options: [
            { text: "sailing the bay", shapeId: 0 },
            { text: "to sail the bay", shapeId: 1 },
            { text: "sail the bay", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "comp-rather-than",
      category: "COMPARISON",
      ruleHint: "Comparison (rather than)",
      parts: [
        { type: "text", value: "Crews prefer " },
        {
          type: "slot",
          options: [
            { text: "checking bolts", shapeId: 0 },
            { text: "to check bolts", shapeId: 1 },
            { text: "check bolts", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: " early rather than " },
        {
          type: "slot",
          options: [
            { text: "fixing delays", shapeId: 0 },
            { text: "to fix delays", shapeId: 1 },
            { text: "fix delays", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: " late." }
      ]
    },
    {
      id: "comp-better-infinitive",
      category: "COMPARISON",
      ruleHint: "Comparison (better ... than)",
      parts: [
        { type: "text", value: "" },
        {
          type: "slot",
          options: [
            { text: "Aligning tracks", shapeId: 0 },
            { text: "To align tracks", shapeId: 1 },
            { text: "Aligned tracks", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 1
        },
        { type: "text", value: " cleanly is better than " },
        {
          type: "slot",
          options: [
            { text: "patching rails", shapeId: 0 },
            { text: "to patch rails", shapeId: 1 },
            { text: "patched rails", shapeId: 2 }
          ],
          correctIndex: 1,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
    },
    {
      id: "comp-more-reliable",
      category: "COMPARISON",
      ruleHint: "Comparison (more ... than)",
      parts: [
        { type: "text", value: "" },
        {
          type: "slot",
          options: [
            { text: "Testing signals", shapeId: 0 },
            { text: "To test signals", shapeId: 1 },
            { text: "Tested signals", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 1
        },
        { type: "text", value: " is more reliable than " },
        {
          type: "slot",
          options: [
            { text: "guessing timing", shapeId: 0 },
            { text: "to guess timing", shapeId: 1 },
            { text: "guessed timing", shapeId: 2 }
          ],
          correctIndex: 0,
          initialIndex: 0
        },
        { type: "text", value: "." }
      ]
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
  function buildRoute(totalSegments = 10) {
    const lists = shuffle(SEGMENT_BANK.filter((s) => s.category === "LIST"));
    const correlatives = shuffle(SEGMENT_BANK.filter((s) => s.category === "CORRELATIVE"));
    const comparisons = shuffle(SEGMENT_BANK.filter((s) => s.category === "COMPARISON"));
    const picked = [];
    const buckets = [lists, lists, correlatives, comparisons, lists, correlatives, comparisons, lists, correlatives, comparisons];
    const cursors = /* @__PURE__ */ new Map([
      [lists, 0],
      [correlatives, 0],
      [comparisons, 0]
    ]);
    for (let i = 0; i < totalSegments; i++) {
      const bucket = buckets[i % buckets.length];
      const idx = cursors.get(bucket) ?? 0;
      picked.push(bucket[idx % bucket.length]);
      cursors.set(bucket, idx + 1);
    }
    return picked;
  }

  // src/scenes/TransitScene.ts
  var TOTAL_STATIONS = 10;
  var INITIAL_TIMER_SEC = 75;
  var DERAIL_TIME_PENALTY = 6;
  var DERAIL_HALT_SEC = 1.5;
  var BASE_CRUISE_SPEED = 148;
  var BOOST_SPEED = 245;
  var SEGMENT_WIDTH = 720;
  var SEGMENT_GAP = 360;
  var SEGMENT_PITCH = SEGMENT_WIDTH + SEGMENT_GAP;
  var FIRST_SEGMENT_X = 680;
  var TUNNEL_INDICES = /* @__PURE__ */ new Set([3, 6, 8]);
  var SHAPE_GLYPHS = ["\u25B2", "\u25C6", "\u25A0"];
  var SHAPE_COLORS = ["#38d9f5", "#ffb340", "#c792ea"];
  var TransitScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    records = { schemaVersion: 1, highScore: 0, runsCleared: 0, bestTimeLeft: 0 };
    // Lifecycle & state
    screen = "title";
    won = false;
    timer = INITIAL_TIMER_SEC;
    score = 0;
    streak = 0;
    bestStreak = 0;
    alignedCount = 0;
    delayedCount = 0;
    currentStation = 1;
    // Train physics / motion
    trainX = 180;
    trainSpeed = BASE_CRUISE_SPEED;
    boostTimer = 0;
    haltTimer = 0;
    hoverPhase = 0;
    tunnelDarkness = 0;
    inTunnel = false;
    wasInTunnel = false;
    shakeTimer = 0;
    routeEndX = FIRST_SEGMENT_X + TOTAL_STATIONS * SEGMENT_PITCH + 260;
    // Focus & input
    focusedSlotIndex = 0;
    pointerScreenX = 640;
    pointerScreenY = 360;
    lastGamepadButtons = [];
    // Display objects (recreated in create())
    skyLayer;
    cityLayer;
    viaductGfx;
    fxGfx;
    trainSprite;
    stationArches = [];
    segmentVisuals = [];
    sparks = [];
    // Tunnel lightmap canvas overlay
    tunnelCanvasTex;
    tunnelOverlayImg;
    // Layout cache
    viewW = 1280;
    viewH = 720;
    trackY = 475;
    hudEmitAccum = 0;
    // Resize listener ref for clean shutdown
    onResizeBound;
    constructor() {
      super({ key: "TransitScene" });
    }
    bindServices(audio, records) {
      this.audio = audio;
      this.records = { ...records };
    }
    updateRecords(records) {
      this.records = { ...records };
      this.emitHud();
    }
    preload() {
      this.load.image("sky_night", "assets/backgrounds/sky_night.png");
      this.load.image("city_mid", "assets/backgrounds/city_mid.png");
      this.load.image("monorail_train", "assets/sprites/monorail_train.png");
      this.load.image("station_arch", "assets/sprites/station_arch.png");
    }
    create() {
      this.stationArches = [];
      this.segmentVisuals = [];
      this.sparks = [];
      this.lastGamepadButtons = [];
      this.hudEmitAccum = 0;
      this.viewW = Math.max(320, this.scale.width);
      this.viewH = Math.max(240, this.scale.height);
      this.pointerScreenX = this.viewW * 0.55;
      this.pointerScreenY = this.viewH * 0.5;
      this.skyLayer = this.add.tileSprite(0, 0, this.viewW, this.viewH, "sky_night").setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      this.cityLayer = this.add.tileSprite(0, 0, this.viewW, this.viewH, "city_mid").setOrigin(0, 0).setScrollFactor(0).setDepth(1);
      this.viaductGfx = this.add.graphics().setDepth(2);
      this.trainSprite = this.add.image(this.trainX, this.trackY, "monorail_train").setOrigin(0.5, 0.9).setDepth(5);
      this.fxGfx = this.add.graphics().setDepth(6);
      const lightKey = "tunnel_lightmap";
      if (!this.textures.exists(lightKey)) {
        this.tunnelCanvasTex = this.textures.createCanvas(lightKey, 256, 144);
      } else {
        this.tunnelCanvasTex = this.textures.get(lightKey);
      }
      this.tunnelOverlayImg = this.add.image(0, 0, lightKey).setOrigin(0, 0).setScrollFactor(0).setDepth(6.5).setAlpha(0);
      this.buildRouteEntities();
      this.applyLayout(this.viewW, this.viewH);
      this.input.on("pointermove", (pointer) => {
        this.pointerScreenX = pointer.x;
        this.pointerScreenY = pointer.y;
      });
      this.input.on("pointerdown", (pointer) => {
        this.pointerScreenX = pointer.x;
        this.pointerScreenY = pointer.y;
      });
      this.bindKeyboard();
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
          this.onResizeBound = void 0;
        }
        this.clearRouteEntities();
      });
      this.emitHud();
      this.bus.emit("ready");
    }
    bindKeyboard() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown-ONE", () => this.cycleActiveSegmentSlot(0));
      kb.on("keydown-TWO", () => this.cycleActiveSegmentSlot(1));
      kb.on("keydown-THREE", () => this.cycleActiveSegmentSlot(2));
      kb.on("keydown-LEFT", () => this.shiftSlotFocus(-1));
      kb.on("keydown-RIGHT", () => this.shiftSlotFocus(1));
      kb.on("keydown-SPACE", () => {
        if (this.screen === "playing") {
          this.cycleActiveSegmentSlot(this.focusedSlotIndex);
        }
      });
      kb.on("keydown-ENTER", () => {
        if (this.screen === "playing") {
          this.cycleActiveSegmentSlot(this.focusedSlotIndex);
        }
      });
      kb.on("keydown-M", () => {
        this.audio?.toggleMute();
        this.emitHud();
      });
      kb.on("keydown-P", () => this.togglePause());
      kb.on("keydown-ESC", () => this.togglePause());
    }
    startNewRun() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playUiClick();
      this.screen = "playing";
      this.won = false;
      this.timer = INITIAL_TIMER_SEC;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.alignedCount = 0;
      this.delayedCount = 0;
      this.currentStation = 1;
      this.trainX = 220;
      this.trainSpeed = BASE_CRUISE_SPEED;
      this.boostTimer = 0;
      this.haltTimer = 0;
      this.tunnelDarkness = 0;
      this.inTunnel = false;
      this.wasInTunnel = false;
      this.shakeTimer = 0;
      this.focusedSlotIndex = 0;
      this.sparks = [];
      this.buildRouteEntities();
      this.applyLayout(this.viewW, this.viewH);
      this.updateCameraScroll();
      this.emitHud();
    }
    pauseGame() {
      if (this.screen !== "playing") return;
      this.screen = "paused";
      this.audio?.playUiClick();
      this.emitHud();
    }
    resumeGame() {
      if (this.screen !== "paused") return;
      this.screen = "playing";
      this.audio?.playUiClick();
      this.emitHud();
    }
    togglePause() {
      if (this.screen === "playing") {
        this.pauseGame();
      } else if (this.screen === "paused") {
        this.resumeGame();
      }
    }
    getPublicState() {
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.timer / DERAIL_TIME_PENALTY)),
        timer: Math.round(this.timer * 10) / 10,
        streak: this.streak,
        alignedCount: this.alignedCount,
        totalStations: TOTAL_STATIONS,
        inTunnel: this.inTunnel,
        won: this.won,
        player: {
          x: Math.round(this.trainX),
          y: Math.round(this.trackY),
          speed: Math.round(this.trainSpeed),
          halted: this.haltTimer > 0
        }
      };
    }
    /** Helper for deterministic playtest probes */
    solveNextSegment() {
      const next = this.getNextActiveSegmentVisual();
      if (!next) return false;
      const slotDefs = this.getSlotDefinitions(next.state.definition);
      slotDefs.forEach((def, idx) => {
        next.state.slotIndices[idx] = def.correctIndex;
      });
      this.checkSegmentAlignment(next, true);
      return true;
    }
    sim(seconds) {
      const total = Math.max(0, seconds);
      const step = 1 / 60;
      let remaining = total;
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
      this.renderFrame();
      this.emitHud();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad();
      this.stepSimulation(dt);
      this.renderFrame();
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx) => pressed(idx) && !this.lastGamepadButtons[idx];
      if (this.screen === "playing") {
        if (justPressed(0)) this.cycleActiveSegmentSlot(this.focusedSlotIndex);
        if (justPressed(14)) this.shiftSlotFocus(-1);
        if (justPressed(15)) this.shiftSlotFocus(1);
        if (justPressed(9)) this.togglePause();
      } else if (this.screen === "paused" && justPressed(9)) {
        this.resumeGame();
      }
      this.lastGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    stepSimulation(dt) {
      this.hoverPhase += dt * 4.5;
      if (this.screen === "title") {
        this.trainX += 120 * dt;
        if (this.trainX > this.routeEndX - 600) {
          this.trainX = 180;
        }
        this.updateSparks(dt);
        this.updateCameraScroll();
        return;
      }
      if (this.screen !== "playing") {
        this.updateSparks(dt);
        return;
      }
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer <= 0) {
        this.finishRun(false);
        return;
      }
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      if (this.haltTimer > 0) {
        this.haltTimer = Math.max(0, this.haltTimer - dt);
        this.trainSpeed = import_phaser.default.Math.Linear(this.trainSpeed, 0, Math.min(1, dt * 12));
        if (Math.random() < 0.5) {
          this.spawnSparks(this.trainX + 55, this.trackY - 4, 2, 16754483);
        }
      } else {
        if (this.boostTimer > 0) {
          this.boostTimer = Math.max(0, this.boostTimer - dt);
        }
        const targetSpeed = this.boostTimer > 0 ? BOOST_SPEED : BASE_CRUISE_SPEED;
        this.trainSpeed = import_phaser.default.Math.Linear(this.trainSpeed, targetSpeed, Math.min(1, dt * 5));
        this.trainX += this.trainSpeed * dt;
        if (this.boostTimer > 0 && Math.random() < 0.45) {
          this.spawnSparks(this.trainX - 105, this.trackY - 12, 1, 3725813);
        }
      }
      const trainNoseX = this.trainX + this.getTrainHalfWidth();
      let activeTunnel = false;
      let passedCount = 0;
      for (const vis of this.segmentVisuals) {
        const seg = vis.state;
        if (seg.passed) {
          passedCount++;
        }
        if (seg.isTunnel && trainNoseX >= seg.startX - 280 && this.trainX <= seg.endX + 120) {
          activeTunnel = true;
        }
        if (!seg.passed && trainNoseX >= seg.startX) {
          seg.passed = true;
          passedCount++;
          if (seg.status === "aligned") {
            this.boostTimer = 1.4;
            this.audio?.playWhoosh();
            this.spawnFloatingText(seg.startX + 40, this.trackY - 56, "SMOOTH GLIDE // BOOST!", "#34e89e");
            this.spawnSparks(trainNoseX, this.trackY - 8, 12, 3467422);
          } else {
            seg.status = "delayed";
            this.delayedCount++;
            this.streak = 0;
            this.haltTimer = DERAIL_HALT_SEC;
            this.shakeTimer = 0.45;
            this.timer = Math.max(0, this.timer - DERAIL_TIME_PENALTY);
            this.audio?.playDerail();
            navigator.vibrate?.([40, 30, 60]);
            const defs = this.getSlotDefinitions(seg.definition);
            defs.forEach((d, idx) => {
              seg.slotIndices[idx] = d.correctIndex;
            });
            this.refreshSegmentVisual(vis);
            this.spawnFloatingText(
              this.trainX + 60,
              this.trackY - 76,
              `UNALIGNED! -${DERAIL_TIME_PENALTY.toFixed(0)}s DELAY`,
              "#ff6b6b"
            );
            this.spawnSparks(trainNoseX, this.trackY - 6, 26, 16740419);
          }
          this.focusedSlotIndex = 0;
          this.refreshFocusHighlights();
        }
      }
      this.currentStation = Math.min(TOTAL_STATIONS, passedCount + 1);
      this.inTunnel = activeTunnel;
      if (this.inTunnel && !this.wasInTunnel) {
        this.audio?.playTunnelEnter();
        this.spawnFloatingText(this.trainX + 120, this.trackY - 92, "TUNNEL GLITCH // LOW VISIBILITY", "#38d9f5");
      }
      this.wasInTunnel = this.inTunnel;
      const targetDark = this.inTunnel ? 0.84 : 0;
      this.tunnelDarkness = import_phaser.default.Math.Linear(this.tunnelDarkness, targetDark, Math.min(1, dt * 4.5));
      if (this.timer <= 0) {
        this.finishRun(false);
        return;
      }
      if (this.trainX >= this.routeEndX) {
        const timeBonus = Math.round(this.timer * 15);
        this.score += timeBonus;
        this.finishRun(true);
        return;
      }
      this.updateSparks(dt);
      this.updateCameraScroll();
    }
    finishRun(won) {
      this.screen = "gameover";
      this.won = won;
      this.tunnelDarkness = 0;
      if (won) {
        this.audio?.playVictory();
      } else {
        this.audio?.playGameOver();
      }
      this.emitHud();
      this.bus.emit("runEnded", {
        score: this.score,
        won,
        timeLeft: this.timer
      });
    }
    clearRouteEntities() {
      for (const arch of this.stationArches) {
        arch.destroy();
      }
      this.stationArches = [];
      for (const vis of this.segmentVisuals) {
        vis.cardContainer.destroy(true);
      }
      this.segmentVisuals = [];
    }
    buildRouteEntities() {
      this.clearRouteEntities();
      const routeDefs = buildRoute(TOTAL_STATIONS);
      this.routeEndX = FIRST_SEGMENT_X + TOTAL_STATIONS * SEGMENT_PITCH + 220;
      const archXs = [
        220,
        FIRST_SEGMENT_X + 4 * SEGMENT_PITCH - 180,
        this.routeEndX
      ];
      for (const ax of archXs) {
        const arch = this.add.image(ax, this.trackY + 42, "station_arch").setOrigin(0.5, 0.95).setDepth(3);
        this.stationArches.push(arch);
      }
      routeDefs.forEach((def, idx) => {
        const startX = FIRST_SEGMENT_X + idx * SEGMENT_PITCH;
        const endX = startX + SEGMENT_WIDTH;
        const slotDefs = this.getSlotDefinitions(def);
        const slotIndices = slotDefs.map((s) => s.initialIndex);
        const state = {
          index: idx,
          definition: def,
          isTunnel: TUNNEL_INDICES.has(idx),
          startX,
          endX,
          slotIndices,
          status: "upcoming",
          passed: false,
          alignedOnTime: false
        };
        const vis = this.createSegmentVisual(state);
        this.segmentVisuals.push(vis);
      });
      this.refreshFocusHighlights();
    }
    getSlotDefinitions(def) {
      return def.parts.filter((p) => p.type === "slot");
    }
    createSegmentVisual(state) {
      const centerX = (state.startX + state.endX) / 2;
      const cardY = this.getCardY();
      const container = this.add.container(centerX, cardY).setDepth(7);
      const cardBg = this.add.graphics();
      container.add(cardBg);
      const categoryLabel = state.isTunnel ? `SEG ${state.index + 1} // ${state.definition.category} // TUNNEL GLITCH` : `SEG ${state.index + 1} // ${state.definition.category} // ${state.definition.ruleHint}`;
      const headerBadge = this.add.text(0, 0, categoryLabel, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: state.isTunnel ? "#38d9f5" : "#8ba6c4",
        letterSpacing: 1
      }).setOrigin(0, 0.5);
      container.add(headerBadge);
      const statusTag = this.add.text(0, 0, "UNALIGNED", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffb340"
      }).setOrigin(1, 0.5);
      container.add(statusTag);
      const slots = [];
      const compact = this.viewH < 460 || this.viewW < 760;
      const textFontSize = compact ? 15 : 18;
      const maxRowWidth = Math.min(SEGMENT_WIDTH - 48, Math.max(460, this.viewW - 96));
      const rows = [[]];
      let currentRowWidth = 0;
      let slotCounter = 0;
      for (const part of state.definition.parts) {
        if (part.type === "text") {
          if (!part.value) continue;
          const txt = this.add.text(0, 0, part.value, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: `${textFontSize}px`,
            fontStyle: "normal",
            color: "#e6f1fc"
          }).setOrigin(0, 0.5);
          container.add(txt);
          const w = Math.ceil(txt.width);
          const isShortPunct = part.value.trim().length <= 2;
          if (!isShortPunct && currentRowWidth + w > maxRowWidth && rows[rows.length - 1].length > 0) {
            rows.push([]);
            currentRowWidth = 0;
          }
          rows[rows.length - 1].push({ obj: txt, w, h: 36 });
          currentRowWidth += w + (isShortPunct ? 2 : 4);
        } else {
          const sIdx = slotCounter++;
          const initialOpt = part.options[state.slotIndices[sIdx]];
          const probe = this.add.text(0, 0, "", {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: `${textFontSize}px`,
            fontStyle: "bold"
          });
          let maxTextW = 0;
          for (const opt of part.options) {
            probe.setText(opt.text);
            maxTextW = Math.max(maxTextW, probe.width);
          }
          probe.destroy();
          const pillW = Math.max(88, Math.ceil(maxTextW) + 42);
          const pillH = compact ? 40 : 44;
          const pillContainer = this.add.container(0, 0);
          const pillBg = this.add.graphics();
          const glyphTxt = this.add.text(10, 0, SHAPE_GLYPHS[initialOpt.shapeId], {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: `${compact ? 12 : 14}px`,
            fontStyle: "bold",
            color: SHAPE_COLORS[initialOpt.shapeId]
          }).setOrigin(0, 0.5);
          const labelTxt = this.add.text(28, 0, initialOpt.text, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: `${textFontSize}px`,
            fontStyle: "bold",
            color: "#ffffff"
          }).setOrigin(0, 0.5);
          pillContainer.add([pillBg, glyphTxt, labelTxt]);
          const hitZone = this.add.zone(pillW / 2, 0, pillW, Math.max(44, pillH)).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
          hitZone.on("pointerdown", (pointer) => {
            pointer.event?.stopPropagation?.();
            if (this.screen !== "playing") return;
            this.onSlotClicked(vis, sIdx);
          });
          pillContainer.add(hitZone);
          container.add(pillContainer);
          const slotRef = {
            slotIdx: sIdx,
            container: pillContainer,
            bg: pillBg,
            label: labelTxt,
            glyph: glyphTxt,
            width: pillW,
            height: pillH
          };
          slots.push(slotRef);
          if (currentRowWidth + pillW > maxRowWidth && rows[rows.length - 1].length > 0) {
            rows.push([]);
            currentRowWidth = 0;
          }
          rows[rows.length - 1].push({ obj: pillContainer, w: pillW, h: pillH });
          currentRowWidth += pillW + 6;
        }
      }
      const rowWidths = rows.map(
        (row) => row.reduce((acc, item) => acc + item.w, 0) + Math.max(0, row.length - 1) * 6
      );
      const contentW = Math.max(380, ...rowWidths);
      const cardWidth = Math.min(SEGMENT_WIDTH - 12, contentW + 44);
      const rowSpacing = compact ? 46 : 52;
      const headerH = 26;
      const cardHeight = headerH + rows.length * rowSpacing + 24;
      const topY = -cardHeight / 2;
      headerBadge.setPosition(-cardWidth / 2 + 16, topY + 18);
      statusTag.setPosition(cardWidth / 2 - 16, topY + 18);
      rows.forEach((row, rIdx) => {
        const rw = rowWidths[rIdx];
        let cursorX = -rw / 2;
        const rowY = topY + headerH + 28 + rIdx * rowSpacing;
        for (const item of row) {
          item.obj.setPosition(cursorX, rowY);
          cursorX += item.w + 6;
        }
      });
      const vis = {
        state,
        cardContainer: container,
        cardBg,
        headerBadge,
        statusTag,
        slots,
        cardWidth,
        cardHeight
      };
      this.refreshSegmentVisual(vis);
      return vis;
    }
    onSlotClicked(vis, slotIdx) {
      const seg = vis.state;
      if (seg.status === "aligned" || seg.passed) return;
      this.audio?.unlockAndStartBgm();
      const nextIdx = (seg.slotIndices[slotIdx] + 1) % 3;
      seg.slotIndices[slotIdx] = nextIdx;
      this.focusedSlotIndex = slotIdx;
      this.audio?.playSwap(nextIdx);
      navigator.vibrate?.(10);
      const slotUi = vis.slots[slotIdx];
      if (slotUi) {
        this.tweens.add({
          targets: slotUi.container,
          scaleY: { from: 0.88, to: 1 },
          duration: 110,
          ease: "Back.easeOut"
        });
      }
      this.checkSegmentAlignment(vis, false);
    }
    checkSegmentAlignment(vis, silent) {
      const seg = vis.state;
      const slotDefs = this.getSlotDefinitions(seg.definition);
      const allCorrect = slotDefs.every((def, idx) => seg.slotIndices[idx] === def.correctIndex);
      if (allCorrect && seg.status !== "aligned") {
        seg.status = "aligned";
        seg.alignedOnTime = true;
        this.alignedCount++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const tunnelBonus = seg.isTunnel ? 50 : 0;
        const points = 150 + this.streak * 35 + tunnelBonus;
        this.score += points;
        if (!silent) {
          this.audio?.playAlign(this.streak);
          navigator.vibrate?.([15, 20, 20]);
        }
        const cx = (seg.startX + seg.endX) / 2;
        this.spawnSparks(cx, this.trackY - 12, 22, 3467422);
        this.spawnFloatingText(
          cx,
          this.getCardY() - vis.cardHeight / 2 - 14,
          `+${points} SYMMETRIC!${this.streak > 1 ? ` x${this.streak}` : ""}`,
          "#34e89e"
        );
        this.tweens.add({
          targets: vis.cardContainer,
          scaleX: { from: 1.04, to: 1 },
          scaleY: { from: 1.04, to: 1 },
          duration: 180,
          ease: "Quad.easeOut"
        });
        this.focusedSlotIndex = 0;
        this.emitHud();
      }
      this.refreshSegmentVisual(vis);
      this.refreshFocusHighlights();
    }
    refreshSegmentVisual(vis) {
      const seg = vis.state;
      const isAligned = seg.status === "aligned";
      const isDelayed = seg.status === "delayed";
      const isNext = this.getNextActiveSegmentVisual() === vis;
      const borderColor = isAligned ? 3467422 : isDelayed ? 16732754 : isNext ? 16757568 : 3822190;
      const fillColor = isAligned ? 730145 : isDelayed ? 2822166 : 792102;
      const fillAlpha = seg.isTunnel && !isAligned ? 0.95 : 0.9;
      const w = vis.cardWidth;
      const h = vis.cardHeight;
      vis.cardBg.clear();
      vis.cardBg.fillStyle(fillColor, fillAlpha);
      vis.cardBg.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
      vis.cardBg.lineStyle(isAligned || isNext ? 2.5 : 1.5, borderColor, 0.95);
      vis.cardBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
      vis.cardBg.fillStyle(borderColor, 0.9);
      vis.cardBg.fillRect(-w / 2 + 12, -h / 2, w - 24, 3);
      vis.cardBg.lineStyle(2, borderColor, 0.65);
      vis.cardBg.lineBetween(0, h / 2, 0, this.trackY - this.getCardY() - 10);
      if (isAligned) {
        vis.statusTag.setText("\u25CF SYMMETRIC");
        vis.statusTag.setColor("#34e89e");
      } else if (isDelayed) {
        vis.statusTag.setText("\u25B2 AUTO-REPAIRED");
        vis.statusTag.setColor("#ff7b7b");
      } else {
        vis.statusTag.setText(isNext ? "\u25C6 TAP TO ALIGN" : "UPCOMING");
        vis.statusTag.setColor(isNext ? "#ffb340" : "#7b95b2");
      }
      const slotDefs = this.getSlotDefinitions(seg.definition);
      vis.slots.forEach((slotUi, idx) => {
        const def = slotDefs[idx];
        const opt = def.options[seg.slotIndices[idx]];
        slotUi.label.setText(opt.text);
        slotUi.glyph.setText(SHAPE_GLYPHS[opt.shapeId]);
        slotUi.glyph.setColor(isAligned ? "#34e89e" : SHAPE_COLORS[opt.shapeId]);
        const focused = isNext && !isAligned && idx === this.focusedSlotIndex;
        const pillStroke = isAligned ? 3467422 : focused ? 3725813 : 6061214;
        const pillFill = isAligned ? 1194546 : focused ? 1586260 : 1319995;
        slotUi.bg.clear();
        slotUi.bg.fillStyle(pillFill, 0.96);
        slotUi.bg.fillRoundedRect(0, -slotUi.height / 2, slotUi.width, slotUi.height, 8);
        slotUi.bg.lineStyle(focused || isAligned ? 2.2 : 1.5, pillStroke, 1);
        slotUi.bg.strokeRoundedRect(0, -slotUi.height / 2, slotUi.width, slotUi.height, 8);
      });
    }
    getNextActiveSegmentVisual() {
      return this.segmentVisuals.find((v) => !v.state.passed && v.state.status === "upcoming");
    }
    shiftSlotFocus(dir) {
      if (this.screen !== "playing") return;
      const next = this.getNextActiveSegmentVisual();
      if (!next || next.slots.length === 0) return;
      this.focusedSlotIndex = (this.focusedSlotIndex + dir + next.slots.length) % next.slots.length;
      this.refreshSegmentVisual(next);
    }
    cycleActiveSegmentSlot(slotIdx) {
      if (this.screen !== "playing") return;
      const next = this.getNextActiveSegmentVisual();
      if (!next || slotIdx < 0 || slotIdx >= next.slots.length) return;
      this.onSlotClicked(next, slotIdx);
    }
    refreshFocusHighlights() {
      for (const vis of this.segmentVisuals) {
        this.refreshSegmentVisual(vis);
      }
    }
    getTrainHalfWidth() {
      return (this.trainSprite?.displayWidth || 240) * 0.46;
    }
    getCardY() {
      const compact = this.viewH < 460;
      return this.trackY - (compact ? 116 : 158);
    }
    applyLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      this.trackY = Math.round(this.viewH * (this.viewH < 460 ? 0.77 : 0.72));
      if (this.skyLayer) {
        this.skyLayer.setSize(this.viewW, this.viewH);
        const skyScale = Math.max(this.viewH / 1024, 0.5);
        this.skyLayer.setTileScale(skyScale, skyScale);
      }
      if (this.cityLayer) {
        const cityH = Math.round(this.viewH * 0.78);
        this.cityLayer.setPosition(0, this.viewH - cityH);
        this.cityLayer.setSize(this.viewW, cityH);
        const cityScale = Math.max(cityH / 1024, 0.42);
        this.cityLayer.setTileScale(cityScale, cityScale);
      }
      if (this.trainSprite) {
        const desiredTrainH = import_phaser.default.Math.Clamp(this.viewH * 0.11, 52, 86);
        const trainScale = desiredTrainH / 120;
        this.trainSprite.setScale(trainScale);
      }
      const desiredArchH = import_phaser.default.Math.Clamp(this.viewH * 0.3, 130, 235);
      const archScale = desiredArchH / 272;
      for (const arch of this.stationArches) {
        arch.setScale(archScale);
        arch.setY(this.trackY + 2);
      }
      const cardY = this.getCardY();
      for (const vis of this.segmentVisuals) {
        vis.cardContainer.setY(cardY);
        this.refreshSegmentVisual(vis);
      }
      if (this.tunnelOverlayImg) {
        this.tunnelOverlayImg.setDisplaySize(this.viewW, this.viewH);
      }
      this.updateCameraScroll();
    }
    updateCameraScroll() {
      const leadOffset = Math.round(this.viewW * 0.2);
      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        const mag = this.shakeTimer * 14;
        shakeX = (Math.random() * 2 - 1) * mag;
        shakeY = (Math.random() * 2 - 1) * mag;
      }
      this.cameras.main.scrollX = this.trainX - leadOffset + shakeX;
      this.cameras.main.scrollY = shakeY;
      const worldScroll = this.cameras.main.scrollX;
      this.skyLayer.tilePositionX = worldScroll * 0.06;
      this.cityLayer.tilePositionX = worldScroll * 0.24;
    }
    renderFrame() {
      const camX = this.cameras.main.scrollX;
      const minX = camX - 180;
      const maxX = camX + this.viewW + 180;
      const hoverOffset = this.haltTimer > 0 ? 0 : Math.sin(this.hoverPhase) * 1.6;
      this.trainSprite.setPosition(this.trainX, this.trackY - 6 + hoverOffset);
      const nextVis = this.getNextActiveSegmentVisual();
      for (const vis of this.segmentVisuals) {
        const naturalX = (vis.state.startX + vis.state.endX) / 2;
        if (vis === nextVis && this.screen === "playing") {
          const maxVisibleX = camX + this.viewW - vis.cardWidth / 2 - 20;
          const clampedX = Math.min(naturalX, maxVisibleX);
          const minClampX = camX + vis.cardWidth / 2 + 20;
          vis.cardContainer.setX(Math.max(minClampX, Math.min(naturalX, clampedX)));
        } else {
          vis.cardContainer.setX(naturalX);
        }
      }
      const g = this.viaductGfx;
      g.clear();
      const firstPillar = Math.floor(minX / 320) * 320;
      for (let px = firstPillar; px <= maxX; px += 320) {
        g.fillStyle(1252653, 0.95);
        g.fillRect(px - 14, this.trackY + 18, 28, this.viewH - this.trackY);
        g.fillStyle(2043975, 0.9);
        g.fillRect(px - 4, this.trackY + 18, 8, this.viewH - this.trackY);
        g.fillStyle(2637404, 1);
        g.fillRect(px - 24, this.trackY + 14, 48, 8);
      }
      g.fillStyle(1779771, 1);
      g.fillRect(minX, this.trackY - 4, maxX - minX, 22);
      g.fillStyle(3097438, 1);
      g.fillRect(minX, this.trackY - 4, maxX - minX, 5);
      g.fillStyle(857378, 1);
      g.fillRect(minX, this.trackY + 14, maxX - minX, 4);
      g.fillStyle(3725813, 0.32);
      g.fillRect(minX, this.trackY + 4, maxX - minX, 2);
      for (const vis of this.segmentVisuals) {
        const seg = vis.state;
        if (seg.endX + 260 < minX || seg.startX - 260 > maxX) continue;
        const isAligned = seg.status === "aligned";
        const isDelayed = seg.status === "delayed";
        const glowColor = isAligned ? 3467422 : isDelayed ? 16732754 : 16757568;
        if (seg.isTunnel) {
          const tStart = seg.startX - 220;
          const tEnd = seg.endX + 120;
          g.fillStyle(593948, 0.9);
          g.fillRect(tStart, 0, tEnd - tStart, 54);
          g.lineStyle(2, 2505817, 0.8);
          for (let rx = tStart; rx <= tEnd; rx += 90) {
            g.lineBetween(rx, 0, rx, 54);
            g.fillStyle(3725813, 0.25);
            g.fillRect(rx + 28, 46, 34, 4);
          }
          g.fillStyle(1846340, 1);
          g.fillRect(tStart - 10, 0, 14, this.trackY + 20);
          g.fillRect(tEnd, 0, 14, this.trackY + 20);
        }
        const trussH = 26;
        const step = 48;
        g.lineStyle(2, glowColor, isAligned ? 0.85 : 0.45);
        for (let tx = seg.startX; tx < seg.endX - step; tx += step) {
          if (isAligned) {
            g.lineBetween(tx, this.trackY + 18, tx + step / 2, this.trackY + 18 + trussH);
            g.lineBetween(tx + step / 2, this.trackY + 18 + trussH, tx + step, this.trackY + 18);
          } else {
            const jitter = tx / step % 2 === 0 ? -5 : 5;
            g.lineBetween(tx, this.trackY + 18, tx + step / 2 + jitter, this.trackY + 18 + trussH - 4);
            g.lineBetween(tx + step / 2 + jitter, this.trackY + 18 + trussH - 4, tx + step, this.trackY + 18);
          }
        }
        g.lineStyle(2, glowColor, isAligned ? 0.9 : 0.5);
        g.lineBetween(seg.startX, this.trackY + 18 + trussH, seg.endX, this.trackY + 18 + trussH);
        g.fillStyle(glowColor, isAligned ? 0.95 : 0.72);
        g.fillRect(seg.startX, this.trackY - 6, seg.endX - seg.startX, isAligned ? 5 : 4);
        g.fillStyle(glowColor, 0.9);
        g.fillRect(seg.startX - 3, this.trackY - 28, 6, 36);
      }
      if (this.routeEndX >= minX && this.routeEndX <= maxX) {
        g.fillStyle(3467422, 0.95);
        g.fillRect(this.routeEndX - 4, this.trackY - 64, 8, 82);
      }
      const fx = this.fxGfx;
      fx.clear();
      const noseX = this.trainX + this.getTrainHalfWidth();
      const noseY = this.trackY - this.trainSprite.displayHeight * 0.38;
      const underColor = this.haltTimer > 0 ? 16732754 : this.boostTimer > 0 ? 3467422 : 3725813;
      fx.fillStyle(underColor, 0.38);
      fx.fillEllipse(this.trainX, this.trackY - 2, this.trainSprite.displayWidth * 0.92, 12);
      fx.fillStyle(3725813, this.inTunnel ? 0.24 : 0.11);
      fx.beginPath();
      fx.moveTo(noseX - 6, noseY - 4);
      fx.lineTo(noseX + 290, noseY - 58);
      fx.lineTo(noseX + 290, this.trackY + 16);
      fx.lineTo(noseX - 6, noseY + 8);
      fx.closePath();
      fx.fillPath();
      for (const p of this.sparks) {
        const alpha = import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1);
        fx.fillStyle(p.color, alpha);
        fx.fillCircle(p.x, p.y, p.size * alpha);
      }
      this.renderTunnelLightmap(noseX - camX, noseY);
    }
    renderTunnelLightmap(noseScreenX, noseScreenY) {
      if (this.tunnelDarkness <= 0.01) {
        this.tunnelOverlayImg.setAlpha(0);
        return;
      }
      this.tunnelOverlayImg.setAlpha(1);
      const ctx = this.tunnelCanvasTex.getContext();
      const cw = this.tunnelCanvasTex.width;
      const ch = this.tunnelCanvasTex.height;
      const sx = cw / this.viewW;
      const sy = ch / this.viewH;
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = `rgba(4, 8, 16, ${this.tunnelDarkness.toFixed(3)})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "destination-out";
      const hx = (noseScreenX + 110) * sx;
      const hy = noseScreenY * sy;
      const hRad = Math.max(46, 220 * sx);
      const hGrad = ctx.createRadialGradient(hx, hy, 4, hx, hy, hRad);
      hGrad.addColorStop(0, "rgba(0,0,0,0.95)");
      hGrad.addColorStop(0.55, "rgba(0,0,0,0.55)");
      hGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.arc(hx, hy, hRad, 0, Math.PI * 2);
      ctx.fill();
      const px = this.pointerScreenX * sx;
      const py = this.pointerScreenY * sy;
      const pRad = Math.max(36, 155 * sx);
      const pGrad = ctx.createRadialGradient(px, py, 2, px, py, pRad);
      pGrad.addColorStop(0, "rgba(0,0,0,0.9)");
      pGrad.addColorStop(0.65, "rgba(0,0,0,0.4)");
      pGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      this.tunnelCanvasTex.refresh();
    }
    spawnSparks(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        if (this.sparks.length > 90) break;
        const angle = import_phaser.default.Math.FloatBetween(-Math.PI * 0.9, -Math.PI * 0.1);
        const speed = import_phaser.default.Math.FloatBetween(60, 220);
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: import_phaser.default.Math.FloatBetween(0.28, 0.65),
          maxLife: 0.65,
          color,
          size: import_phaser.default.Math.FloatBetween(2.2, 4.5)
        });
      }
    }
    updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 380 * dt;
      }
    }
    spawnFloatingText(x, y, message, color) {
      const txt = this.add.text(x, y, message, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#060c14",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.tweens.add({
        targets: txt,
        y: y - 42,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    emitHud() {
      const statuses = this.segmentVisuals.map((v) => v.state.status);
      this.bus.emit("hud", {
        screen: this.screen,
        won: this.won,
        timer: this.timer,
        maxTimer: INITIAL_TIMER_SEC,
        score: this.score,
        streak: this.streak,
        bestStreak: this.bestStreak,
        currentStation: this.currentStation,
        totalStations: TOTAL_STATIONS,
        alignedCount: this.alignedCount,
        delayedCount: this.delayedCount,
        segmentStatuses: statuses,
        inTunnel: this.inTunnel,
        muted: this.audio ? this.audio.isMuted() : false,
        highScore: this.records.highScore,
        runsCleared: this.records.runsCleared
      });
    }
  };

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
  var TransitAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.3,
        sfxVolume: 0.72,
        muteStorageKey: "parallel_rail_aligner_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_transit.mp3"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    getBus() {
      if (this.manager.isMuted()) return null;
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out || ctx.state === "suspended") return null;
      return { ctx, out };
    }
    playUiClick() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.07);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    playSwap(optionIndex) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const baseFreqs = [440, 523.25, 622.25];
      const freq = baseFreqs[optionIndex % baseFreqs.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.06);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.1);
    }
    playAlign(streak) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const semitoneBoost = Math.min(streak, 6);
      const mult = Math.pow(2, semitoneBoost / 12);
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === notes.length - 1 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(n * mult, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.28);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
    playWhoosh() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin(i / bufferSize * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.34);
      filter.Q.value = 1.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.35);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
      noise.stop(now + 0.36);
    }
    playDerail() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const screechGain = ctx.createGain();
      osc1.type = "sawtooth";
      osc2.type = "sawtooth";
      osc1.frequency.setValueAtTime(920, now);
      osc1.frequency.exponentialRampToValueAtTime(210, now + 0.48);
      osc2.frequency.setValueAtTime(965, now);
      osc2.frequency.exponentialRampToValueAtTime(188, now + 0.48);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.48);
      filter.Q.value = 3;
      screechGain.gain.setValueAtTime(0.22, now);
      screechGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.52);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(screechGain);
      screechGain.connect(out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.54);
      osc2.stop(now + 0.54);
      [0, 0.18].forEach((offset) => {
        const t = now + offset;
        const alarm = ctx.createOscillator();
        const aGain = ctx.createGain();
        alarm.type = "square";
        alarm.frequency.setValueAtTime(310, t);
        aGain.gain.setValueAtTime(0.11, t);
        aGain.gain.exponentialRampToValueAtTime(1e-3, t + 0.12);
        alarm.connect(aGain);
        aGain.connect(out);
        alarm.start(t);
        alarm.stop(t + 0.13);
      });
    }
    playTunnelEnter() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.55);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.65);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.68);
    }
    playVictory() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      fanfare.forEach((freq, i) => {
        const t = now + i * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.5);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.52);
      });
    }
    playGameOver() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((freq, i) => {
        const t = now + i * 0.13;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.35);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/systems/storage.ts
  var SAVE_KEY = "parallel_rail_records_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    runsCleared: 0,
    bestTimeLeft: 0
  };
  async function loadRecords() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Math.floor(raw.highScore)) : 0,
      runsCleared: Number.isFinite(raw.runsCleared) ? Math.max(0, Math.floor(raw.runsCleared)) : 0,
      bestTimeLeft: Number.isFinite(raw.bestTimeLeft) ? Math.max(0, raw.bestTimeLeft) : 0
    };
  }
  async function persistRunRecords(current, score, won, timeLeft) {
    const next = {
      schemaVersion: 1,
      highScore: Math.max(current.highScore, Math.floor(score)),
      runsCleared: current.runsCleared + (won ? 1 : 0),
      bestTimeLeft: won ? Math.max(current.bestTimeLeft, Math.round(timeLeft * 10) / 10) : current.bestTimeLeft
    };
    await saveState(SAVE_KEY, next);
    return next;
  }

  // src/ui/hudController.ts
  var HudController = class {
    hudBar = document.getElementById("hud-bar");
    hudFooter = document.getElementById("hud-footer");
    controlHint = document.getElementById("control-hint");
    timerPlate = document.getElementById("timer-plate");
    timerValue = document.getElementById("hud-timer");
    stationValue = document.getElementById("hud-station");
    stationTrack = document.getElementById("station-track");
    scoreValue = document.getElementById("hud-score");
    streakValue = document.getElementById("hud-streak");
    btnMute = document.getElementById("btn-mute");
    btnPause = document.getElementById("btn-pause");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    titleRecord = document.getElementById("title-record");
    pauseOverlay = document.getElementById("pause-overlay");
    btnResume = document.getElementById("btn-resume");
    btnRestartPause = document.getElementById("btn-restart-pause");
    summaryOverlay = document.getElementById("summary-overlay");
    summaryBadgeText = document.getElementById("summary-badge-text");
    summaryTitle = document.getElementById("summary-title");
    summarySubtitle = document.getElementById("summary-subtitle");
    statScore = document.getElementById("stat-score");
    statAligned = document.getElementById("stat-aligned");
    statStreak = document.getElementById("stat-streak");
    statTime = document.getElementById("stat-time");
    summaryRecord = document.getElementById("summary-record");
    btnPlayAgain = document.getElementById("btn-play-again");
    stationNodes = [];
    constructor(callbacks) {
      this.updateDeviceHint();
      this.btnStart.addEventListener("click", () => callbacks.onStart());
      this.btnPlayAgain.addEventListener("click", () => callbacks.onPlayAgain());
      this.btnMute.addEventListener("click", () => callbacks.onToggleMute());
      this.btnPause.addEventListener("click", () => callbacks.onTogglePause());
      this.btnResume.addEventListener("click", () => callbacks.onResume());
      this.btnRestartPause.addEventListener("click", () => callbacks.onRestartFromPause());
      window.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (!this.titleOverlay.classList.contains("hidden") && !this.btnStart.disabled) {
          e.preventDefault();
          callbacks.onStart();
        } else if (!this.summaryOverlay.classList.contains("hidden")) {
          e.preventDefault();
          callbacks.onPlayAgain();
        }
      });
    }
    setReady() {
      this.btnStart.disabled = false;
    }
    updateDeviceHint() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      this.controlHint.textContent = isTouch ? "Tap any phrase on the approaching track to cycle its form until all slots match." : "Click any phrase (or press 1\u20133 / Space) to cycle its form until all slots match.";
    }
    render(snap) {
      const isPlaying = snap.screen === "playing";
      const isPaused = snap.screen === "paused";
      const isTitle = snap.screen === "title";
      const isOver = snap.screen === "gameover";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.pauseOverlay.classList.toggle("hidden", !isPaused);
      this.summaryOverlay.classList.toggle("hidden", !isOver);
      this.hudBar.classList.toggle("hidden", isTitle);
      this.hudFooter.classList.toggle("hidden", !isPlaying);
      this.timerValue.textContent = `${snap.timer.toFixed(1)}s`;
      this.timerPlate.classList.toggle("timer-danger", snap.timer <= 12);
      this.timerPlate.classList.toggle("timer-warn", snap.timer > 12 && snap.timer <= 25);
      this.stationValue.textContent = `${snap.currentStation} / ${snap.totalStations}`;
      if (this.stationNodes.length !== snap.totalStations) {
        this.stationTrack.innerHTML = "";
        this.stationNodes = [];
        for (let i = 0; i < snap.totalStations; i++) {
          const node = document.createElement("div");
          node.className = "station-node";
          this.stationTrack.appendChild(node);
          this.stationNodes.push(node);
        }
      }
      this.stationNodes.forEach((node, idx) => {
        const status = snap.segmentStatuses[idx] ?? "upcoming";
        node.className = "station-node";
        if (status === "aligned") {
          node.classList.add("aligned");
        } else if (status === "delayed") {
          node.classList.add("delayed");
        } else if (idx === snap.currentStation - 1 && isPlaying) {
          node.classList.add("active");
        }
      });
      this.scoreValue.textContent = String(snap.score);
      this.streakValue.textContent = `x${snap.streak}`;
      this.btnMute.textContent = snap.muted ? "MUTED" : "SFX ON";
      this.btnPause.textContent = isPaused ? "RESUME" : "PAUSE";
      this.titleRecord.innerHTML = `BEST SCORE: <strong>${snap.highScore}</strong> &nbsp;|&nbsp; ROUTES CLEARED: <strong>${snap.runsCleared}</strong>`;
      if (isOver) {
        if (snap.won) {
          this.summaryBadgeText.textContent = "TERMINAL ARRIVAL // ON SCHEDULE";
          this.summaryTitle.textContent = "Route Complete";
          this.summarySubtitle.textContent = snap.delayedCount === 0 ? "Flawless syntactic engineering! Every rail segment locked into perfect parallel symmetry." : `Monorail reached the terminal with ${snap.alignedCount} of ${snap.totalStations} segments aligned smoothly.`;
        } else {
          this.summaryBadgeText.textContent = "SERVICE HALTED // SCHEDULE EXPIRED";
          this.summaryTitle.textContent = "Time Expired";
          this.summarySubtitle.textContent = "Derailed delays ran down the route clock. Spot mismatched gerunds, infinitives, and clauses faster on the next run!";
        }
        this.statScore.textContent = String(snap.score);
        this.statAligned.textContent = `${snap.alignedCount} / ${snap.totalStations}`;
        this.statStreak.textContent = `x${snap.bestStreak}`;
        this.statTime.textContent = `${snap.timer.toFixed(1)}s`;
        this.summaryRecord.innerHTML = `HIGH SCORE: <strong>${Math.max(snap.highScore, snap.score)}</strong>`;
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
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new TransitAudio();
    void audio.preload();
    let records = await loadRecords();
    const scene = new TransitScene();
    scene.bindServices(audio, records);
    const hud = new HudController({
      onStart: () => scene.startNewRun(),
      onPlayAgain: () => scene.startNewRun(),
      onToggleMute: () => {
        audio.toggleMute();
        scene.updateRecords(records);
      },
      onTogglePause: () => scene.togglePause(),
      onResume: () => scene.resumeGame(),
      onRestartFromPause: () => scene.startNewRun()
    });
    scene.bus.on("ready", () => {
      hud.setReady();
    });
    scene.bus.on("hud", (snapshot) => {
      hud.render(snapshot);
    });
    scene.bus.on("runEnded", async ({ score, won, timeLeft }) => {
      records = await persistRunRecords(records, score, won, timeLeft);
      scene.updateRecords(records);
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0b111b",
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
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          const canvas = game.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [scene]
    };
    new import_phaser2.default.Game(config);
    window.game = {
      get state() {
        return scene.getPublicState();
      },
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        scene.pauseGame();
      },
      resume() {
        scene.resumeGame();
      },
      startRun() {
        scene.startNewRun();
      },
      solveNextSegment() {
        return scene.solveNextSegment();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXFTenRhcS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL1RyYW5zaXRTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL3NlZ21lbnRzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9odWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBUcmFuc2l0U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9UcmFuc2l0U2NlbmUnO1xuaW1wb3J0IHsgVHJhbnNpdEF1ZGlvIH0gZnJvbSAnLi9zeXN0ZW1zL2F1ZGlvJztcbmltcG9ydCB7IGxvYWRSZWNvcmRzLCBwZXJzaXN0UnVuUmVjb3JkcyB9IGZyb20gJy4vc3lzdGVtcy9zdG9yYWdlJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL2h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfSB9KVxuICAgID8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwgeyBfcmVuZGVyT3B0aW9uczogeyB3cmFwRnJhbWU6IGJvb2xlYW4gfSB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHtcbiAgICAgICAgX2h3UmVwZWF0UGF0Y2hlZD86IGJvb2xlYW47XG4gICAgICAgIHJ1bjogKGN0eDogdW5rbm93biwgZ286IHsgaXNDcm9wcGVkPzogYm9vbGVhbiB9LCBlbDogdW5rbm93bikgPT4gdm9pZDtcbiAgICAgICAgZnJhbWU/OiB7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTOiBudW1iZXI7IHdyYXBUOiBudW1iZXIgfSB9O1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG5cbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHgsIGdvLCBlbCkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgQ2hha3JhUGV0Y2ggZm9udCBpcyByZWFkeSBiZWZvcmUgZHJhd2luZyBjYW52YXMgdGV4dFxuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsYmFjayBncmFjZWZ1bGx5IGlmIGZvbnRzIEFQSSBpcyB1bmF2YWlsYWJsZVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgVHJhbnNpdEF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCByZWNvcmRzOiBTYXZlRGF0YSA9IGF3YWl0IGxvYWRSZWNvcmRzKCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgVHJhbnNpdFNjZW5lKCk7XG4gIHNjZW5lLmJpbmRTZXJ2aWNlcyhhdWRpbywgcmVjb3Jkcyk7XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoe1xuICAgIG9uU3RhcnQ6ICgpID0+IHNjZW5lLnN0YXJ0TmV3UnVuKCksXG4gICAgb25QbGF5QWdhaW46ICgpID0+IHNjZW5lLnN0YXJ0TmV3UnVuKCksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAvLyBGb3JjZSBpbW1lZGlhdGUgSFVEIGxhYmVsIHN5bmNcbiAgICAgIHNjZW5lLnVwZGF0ZVJlY29yZHMocmVjb3Jkcyk7XG4gICAgfSxcbiAgICBvblRvZ2dsZVBhdXNlOiAoKSA9PiBzY2VuZS50b2dnbGVQYXVzZSgpLFxuICAgIG9uUmVzdW1lOiAoKSA9PiBzY2VuZS5yZXN1bWVHYW1lKCksXG4gICAgb25SZXN0YXJ0RnJvbVBhdXNlOiAoKSA9PiBzY2VuZS5zdGFydE5ld1J1bigpLFxuICB9KTtcblxuICBzY2VuZS5idXMub24oJ3JlYWR5JywgKCkgPT4ge1xuICAgIGh1ZC5zZXRSZWFkeSgpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ2h1ZCcsIChzbmFwc2hvdCkgPT4ge1xuICAgIGh1ZC5yZW5kZXIoc25hcHNob3QpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ3J1bkVuZGVkJywgYXN5bmMgKHsgc2NvcmUsIHdvbiwgdGltZUxlZnQgfSkgPT4ge1xuICAgIHJlY29yZHMgPSBhd2FpdCBwZXJzaXN0UnVuUmVjb3JkcyhyZWNvcmRzLCBzY29yZSwgd29uLCB0aW1lTGVmdCk7XG4gICAgc2NlbmUudXBkYXRlUmVjb3JkcyhyZWNvcmRzKTtcbiAgfSk7XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxMTFiJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiAoZ2FtZSkgPT4ge1xuICAgICAgICBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZSk7XG4gICAgICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgICAgICBpZiAoY2FudmFzKSB7XG4gICAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH07XG5cbiAgbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RpbmcgYW5kIGRlYnVnZ2luZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0UHVibGljU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2NlbmUucGF1c2VHYW1lKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzY2VuZS5yZXN1bWVHYW1lKCk7XG4gICAgfSxcbiAgICBzdGFydFJ1bigpIHtcbiAgICAgIHNjZW5lLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSxcbiAgICBzb2x2ZU5leHRTZWdtZW50KCkge1xuICAgICAgcmV0dXJuIHNjZW5lLnNvbHZlTmV4dFNlZ21lbnQoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBidWlsZFJvdXRlIH0gZnJvbSAnLi4vZGF0YS9zZWdtZW50cyc7XG5pbXBvcnQgeyBUcmFuc2l0QXVkaW8gfSBmcm9tICcuLi9zeXN0ZW1zL2F1ZGlvJztcbmltcG9ydCB7XG4gIEFjdGl2ZVNlZ21lbnRTdGF0ZSxcbiAgR2FtZVNjcmVlbixcbiAgSHVkU25hcHNob3QsXG4gIFNhdmVEYXRhLFxuICBTZWdtZW50U3RhdHVzLFxuICBUcmFja1Nsb3REZWZpbml0aW9uLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFRPVEFMX1NUQVRJT05TID0gMTA7XG5jb25zdCBJTklUSUFMX1RJTUVSX1NFQyA9IDc1LjA7XG5jb25zdCBERVJBSUxfVElNRV9QRU5BTFRZID0gNi4wO1xuY29uc3QgREVSQUlMX0hBTFRfU0VDID0gMS41O1xuY29uc3QgQkFTRV9DUlVJU0VfU1BFRUQgPSAxNDg7XG5jb25zdCBCT09TVF9TUEVFRCA9IDI0NTtcbmNvbnN0IFNFR01FTlRfV0lEVEggPSA3MjA7XG5jb25zdCBTRUdNRU5UX0dBUCA9IDM2MDtcbmNvbnN0IFNFR01FTlRfUElUQ0ggPSBTRUdNRU5UX1dJRFRIICsgU0VHTUVOVF9HQVA7XG5jb25zdCBGSVJTVF9TRUdNRU5UX1ggPSA2ODA7XG5jb25zdCBUVU5ORUxfSU5ESUNFUyA9IG5ldyBTZXQoWzMsIDYsIDhdKTtcblxuY29uc3QgU0hBUEVfR0xZUEhTID0gWydcdTI1QjInLCAnXHUyNUM2JywgJ1x1MjVBMCddO1xuY29uc3QgU0hBUEVfQ09MT1JTID0gWycjMzhkOWY1JywgJyNmZmIzNDAnLCAnI2M3OTJlYSddO1xuXG5pbnRlcmZhY2UgU2xvdFVpUmVmIHtcbiAgc2xvdElkeDogbnVtYmVyO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgZ2x5cGg6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNlZ21lbnRWaXN1YWwge1xuICBzdGF0ZTogQWN0aXZlU2VnbWVudFN0YXRlO1xuICBjYXJkQ29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBjYXJkQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgaGVhZGVyQmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdGF0dXNUYWc6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzbG90czogU2xvdFVpUmVmW107XG4gIGNhcmRXaWR0aDogbnVtYmVyO1xuICBjYXJkSGVpZ2h0OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHJhbnNpdFNjZW5lRXZlbnRzIHtcbiAgaHVkOiAoc25hcHNob3Q6IEh1ZFNuYXBzaG90KSA9PiB2b2lkO1xuICByZWFkeTogKCkgPT4gdm9pZDtcbiAgcnVuRW5kZWQ6IChyZXN1bHQ6IHsgc2NvcmU6IG51bWJlcjsgd29uOiBib29sZWFuOyB0aW1lTGVmdDogbnVtYmVyIH0pID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBUcmFuc2l0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzID0gbmV3IEV2ZW50RW1pdHRlcjxUcmFuc2l0U2NlbmVFdmVudHM+KCk7XG5cbiAgcHJpdmF0ZSBhdWRpbyE6IFRyYW5zaXRBdWRpbztcbiAgcHJpdmF0ZSByZWNvcmRzOiBTYXZlRGF0YSA9IHsgc2NoZW1hVmVyc2lvbjogMSwgaGlnaFNjb3JlOiAwLCBydW5zQ2xlYXJlZDogMCwgYmVzdFRpbWVMZWZ0OiAwIH07XG5cbiAgLy8gTGlmZWN5Y2xlICYgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHdvbiA9IGZhbHNlO1xuICBwcml2YXRlIHRpbWVyID0gSU5JVElBTF9USU1FUl9TRUM7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgYWxpZ25lZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBkZWxheWVkQ291bnQgPSAwO1xuICBwcml2YXRlIGN1cnJlbnRTdGF0aW9uID0gMTtcblxuICAvLyBUcmFpbiBwaHlzaWNzIC8gbW90aW9uXG4gIHByaXZhdGUgdHJhaW5YID0gMTgwO1xuICBwcml2YXRlIHRyYWluU3BlZWQgPSBCQVNFX0NSVUlTRV9TUEVFRDtcbiAgcHJpdmF0ZSBib29zdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBoYWx0VGltZXIgPSAwO1xuICBwcml2YXRlIGhvdmVyUGhhc2UgPSAwO1xuICBwcml2YXRlIHR1bm5lbERhcmtuZXNzID0gMDtcbiAgcHJpdmF0ZSBpblR1bm5lbCA9IGZhbHNlO1xuICBwcml2YXRlIHdhc0luVHVubmVsID0gZmFsc2U7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgcm91dGVFbmRYID0gRklSU1RfU0VHTUVOVF9YICsgVE9UQUxfU1RBVElPTlMgKiBTRUdNRU5UX1BJVENIICsgMjYwO1xuXG4gIC8vIEZvY3VzICYgaW5wdXRcbiAgcHJpdmF0ZSBmb2N1c2VkU2xvdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBwb2ludGVyU2NyZWVuWCA9IDY0MDtcbiAgcHJpdmF0ZSBwb2ludGVyU2NyZWVuWSA9IDM2MDtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIC8vIERpc3BsYXkgb2JqZWN0cyAocmVjcmVhdGVkIGluIGNyZWF0ZSgpKVxuICBwcml2YXRlIHNreUxheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgY2l0eUxheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgdmlhZHVjdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0cmFpblNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGF0aW9uQXJjaGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIHNlZ21lbnRWaXN1YWxzOiBTZWdtZW50VmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIFR1bm5lbCBsaWdodG1hcCBjYW52YXMgb3ZlcmxheVxuICBwcml2YXRlIHR1bm5lbENhbnZhc1RleCE6IFBoYXNlci5UZXh0dXJlcy5DYW52YXNUZXh0dXJlO1xuICBwcml2YXRlIHR1bm5lbE92ZXJsYXlJbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgLy8gTGF5b3V0IGNhY2hlXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIHRyYWNrWSA9IDQ3NTtcbiAgcHJpdmF0ZSBodWRFbWl0QWNjdW0gPSAwO1xuXG4gIC8vIFJlc2l6ZSBsaXN0ZW5lciByZWYgZm9yIGNsZWFuIHNodXRkb3duXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1RyYW5zaXRTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYmluZFNlcnZpY2VzKGF1ZGlvOiBUcmFuc2l0QXVkaW8sIHJlY29yZHM6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMucmVjb3JkcyA9IHsgLi4ucmVjb3JkcyB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVJlY29yZHMocmVjb3JkczogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnJlY29yZHMgPSB7IC4uLnJlY29yZHMgfTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdza3lfbmlnaHQnLCAnYXNzZXRzL2JhY2tncm91bmRzL3NreV9uaWdodC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NpdHlfbWlkJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jaXR5X21pZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21vbm9yYWlsX3RyYWluJywgJ2Fzc2V0cy9zcHJpdGVzL21vbm9yYWlsX3RyYWluLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RhdGlvbl9hcmNoJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YXRpb25fYXJjaC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItc2NlbmUgdHJhbnNpZW50IGNvbGxlY3Rpb25zXG4gICAgdGhpcy5zdGF0aW9uQXJjaGVzID0gW107XG4gICAgdGhpcy5zZWdtZW50VmlzdWFscyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnMgPSBbXTtcbiAgICB0aGlzLmh1ZEVtaXRBY2N1bSA9IDA7XG5cbiAgICB0aGlzLnZpZXdXID0gTWF0aC5tYXgoMzIwLCB0aGlzLnNjYWxlLndpZHRoKTtcbiAgICB0aGlzLnZpZXdIID0gTWF0aC5tYXgoMjQwLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5wb2ludGVyU2NyZWVuWCA9IHRoaXMudmlld1cgKiAwLjU1O1xuICAgIHRoaXMucG9pbnRlclNjcmVlblkgPSB0aGlzLnZpZXdIICogMC41O1xuXG4gICAgLy8gMS4gUGFyYWxsYXggYmFja2dyb3VuZHNcbiAgICB0aGlzLnNreUxheWVyID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnc2t5X25pZ2h0JylcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXRTY3JvbGxGYWN0b3IoMClcbiAgICAgIC5zZXREZXB0aCgwKTtcblxuICAgIHRoaXMuY2l0eUxheWVyID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnY2l0eV9taWQnKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldFNjcm9sbEZhY3RvcigwKVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gMi4gVmlhZHVjdCAmIHRyYWNrIGdlb21ldHJ5IGdyYXBoaWNzXG4gICAgdGhpcy52aWFkdWN0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIDMuIE1vbm9yYWlsIHRyYWluIHNwcml0ZSAoNTEyeDEyOCwgb3BhcXVlIGJvZHkgYm90dG9tIG5lYXIgeT0xMjQpXG4gICAgdGhpcy50cmFpblNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHRoaXMudHJhaW5YLCB0aGlzLnRyYWNrWSwgJ21vbm9yYWlsX3RyYWluJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjkpXG4gICAgICAuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyA0LiBGWCBncmFwaGljcyAoaGVhZGxpZ2h0IGNvbmUsIHNwYXJrcywgc3BlZWQgbGluZXMpXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyA1LiBUdW5uZWwgZGFya25lc3MgbGlnaHRtYXAgb3ZlcmxheVxuICAgIGNvbnN0IGxpZ2h0S2V5ID0gJ3R1bm5lbF9saWdodG1hcCc7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cyhsaWdodEtleSkpIHtcbiAgICAgIHRoaXMudHVubmVsQ2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMobGlnaHRLZXksIDI1NiwgMTQ0KSE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHVubmVsQ2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQobGlnaHRLZXkpIGFzIFBoYXNlci5UZXh0dXJlcy5DYW52YXNUZXh0dXJlO1xuICAgIH1cbiAgICB0aGlzLnR1bm5lbE92ZXJsYXlJbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBsaWdodEtleSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXRTY3JvbGxGYWN0b3IoMClcbiAgICAgIC5zZXREZXB0aCg2LjUpXG4gICAgICAuc2V0QWxwaGEoMCk7XG5cbiAgICAvLyBCdWlsZCBpbml0aWFsIHJvdXRlIGZvciBsaXZlIHRpdGxlIGJhY2tkcm9wXG4gICAgdGhpcy5idWlsZFJvdXRlRW50aXRpZXMoKTtcbiAgICB0aGlzLmFwcGx5TGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgLy8gSW5wdXQgbGlzdGVuZXJzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlclNjcmVlblggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLnBvaW50ZXJTY3JlZW5ZID0gcG9pbnRlci55O1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJTY3JlZW5YID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyU2NyZWVuWSA9IHBvaW50ZXIueTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuYXBwbHlMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgICB0aGlzLm9uUmVzaXplQm91bmQgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFyUm91dGVFbnRpdGllcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgdGhpcy5idXMuZW1pdCgncmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZDtcbiAgICBpZiAoIWtiKSByZXR1cm47XG5cbiAgICBrYi5vbigna2V5ZG93bi1PTkUnLCAoKSA9PiB0aGlzLmN5Y2xlQWN0aXZlU2VnbWVudFNsb3QoMCkpO1xuICAgIGtiLm9uKCdrZXlkb3duLVRXTycsICgpID0+IHRoaXMuY3ljbGVBY3RpdmVTZWdtZW50U2xvdCgxKSk7XG4gICAga2Iub24oJ2tleWRvd24tVEhSRUUnLCAoKSA9PiB0aGlzLmN5Y2xlQWN0aXZlU2VnbWVudFNsb3QoMikpO1xuICAgIGtiLm9uKCdrZXlkb3duLUxFRlQnLCAoKSA9PiB0aGlzLnNoaWZ0U2xvdEZvY3VzKC0xKSk7XG4gICAga2Iub24oJ2tleWRvd24tUklHSFQnLCAoKSA9PiB0aGlzLnNoaWZ0U2xvdEZvY3VzKDEpKTtcbiAgICBrYi5vbigna2V5ZG93bi1TUEFDRScsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuY3ljbGVBY3RpdmVTZWdtZW50U2xvdCh0aGlzLmZvY3VzZWRTbG90SW5kZXgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIGtiLm9uKCdrZXlkb3duLUVOVEVSJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5jeWNsZUFjdGl2ZVNlZ21lbnRTbG90KHRoaXMuZm9jdXNlZFNsb3RJbmRleCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAga2Iub24oJ2tleWRvd24tTScsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8/LnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH0pO1xuICAgIGtiLm9uKCdrZXlkb3duLVAnLCAoKSA9PiB0aGlzLnRvZ2dsZVBhdXNlKCkpO1xuICAgIGtiLm9uKCdrZXlkb3duLUVTQycsICgpID0+IHRoaXMudG9nZ2xlUGF1c2UoKSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdSdW4oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5VWlDbGljaygpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy53b24gPSBmYWxzZTtcbiAgICB0aGlzLnRpbWVyID0gSU5JVElBTF9USU1FUl9TRUM7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5hbGlnbmVkQ291bnQgPSAwO1xuICAgIHRoaXMuZGVsYXllZENvdW50ID0gMDtcbiAgICB0aGlzLmN1cnJlbnRTdGF0aW9uID0gMTtcblxuICAgIHRoaXMudHJhaW5YID0gMjIwO1xuICAgIHRoaXMudHJhaW5TcGVlZCA9IEJBU0VfQ1JVSVNFX1NQRUVEO1xuICAgIHRoaXMuYm9vc3RUaW1lciA9IDA7XG4gICAgdGhpcy5oYWx0VGltZXIgPSAwO1xuICAgIHRoaXMudHVubmVsRGFya25lc3MgPSAwO1xuICAgIHRoaXMuaW5UdW5uZWwgPSBmYWxzZTtcbiAgICB0aGlzLndhc0luVHVubmVsID0gZmFsc2U7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMDtcbiAgICB0aGlzLmZvY3VzZWRTbG90SW5kZXggPSAwO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG5cbiAgICB0aGlzLmJ1aWxkUm91dGVFbnRpdGllcygpO1xuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgdGhpcy51cGRhdGVDYW1lcmFTY3JvbGwoKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBwYXVzZUdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNjcmVlbiA9ICdwYXVzZWQnO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlVaUNsaWNrKCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdW1lR2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwYXVzZWQnKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5hdWRpbz8ucGxheVVpQ2xpY2soKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5wYXVzZUdhbWUoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGF1c2VkJykge1xuICAgICAgdGhpcy5yZXN1bWVHYW1lKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFB1YmxpY1N0YXRlKCkge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMudGltZXIgLyBERVJBSUxfVElNRV9QRU5BTFRZKSksXG4gICAgICB0aW1lcjogTWF0aC5yb3VuZCh0aGlzLnRpbWVyICogMTApIC8gMTAsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYWxpZ25lZENvdW50OiB0aGlzLmFsaWduZWRDb3VudCxcbiAgICAgIHRvdGFsU3RhdGlvbnM6IFRPVEFMX1NUQVRJT05TLFxuICAgICAgaW5UdW5uZWw6IHRoaXMuaW5UdW5uZWwsXG4gICAgICB3b246IHRoaXMud29uLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy50cmFpblgpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMudHJhY2tZKSxcbiAgICAgICAgc3BlZWQ6IE1hdGgucm91bmQodGhpcy50cmFpblNwZWVkKSxcbiAgICAgICAgaGFsdGVkOiB0aGlzLmhhbHRUaW1lciA+IDAsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICAvKiogSGVscGVyIGZvciBkZXRlcm1pbmlzdGljIHBsYXl0ZXN0IHByb2JlcyAqL1xuICBwdWJsaWMgc29sdmVOZXh0U2VnbWVudCgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5nZXROZXh0QWN0aXZlU2VnbWVudFZpc3VhbCgpO1xuICAgIGlmICghbmV4dCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHNsb3REZWZzID0gdGhpcy5nZXRTbG90RGVmaW5pdGlvbnMobmV4dC5zdGF0ZS5kZWZpbml0aW9uKTtcbiAgICBzbG90RGVmcy5mb3JFYWNoKChkZWYsIGlkeCkgPT4ge1xuICAgICAgbmV4dC5zdGF0ZS5zbG90SW5kaWNlc1tpZHhdID0gZGVmLmNvcnJlY3RJbmRleDtcbiAgICB9KTtcbiAgICB0aGlzLmNoZWNrU2VnbWVudEFsaWdubWVudChuZXh0LCB0cnVlKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSB0b3RhbDtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMC4wMDAxKSB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcblxuICAgIHRoaXMuaHVkRW1pdEFjY3VtICs9IGR0O1xuICAgIGlmICh0aGlzLmh1ZEVtaXRBY2N1bSA+PSAwLjA4KSB7XG4gICAgICB0aGlzLmh1ZEVtaXRBY2N1bSA9IDA7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IHByZXNzZWQoaWR4KSAmJiAhdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnNbaWR4XTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkpIHRoaXMuY3ljbGVBY3RpdmVTZWdtZW50U2xvdCh0aGlzLmZvY3VzZWRTbG90SW5kZXgpO1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDE0KSkgdGhpcy5zaGlmdFNsb3RGb2N1cygtMSk7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMTUpKSB0aGlzLnNoaWZ0U2xvdEZvY3VzKDEpO1xuICAgICAgaWYgKGp1c3RQcmVzc2VkKDkpKSB0aGlzLnRvZ2dsZVBhdXNlKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BhdXNlZCcgJiYganVzdFByZXNzZWQoOSkpIHtcbiAgICAgIHRoaXMucmVzdW1lR2FtZSgpO1xuICAgIH1cblxuICAgIHRoaXMubGFzdEdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5ob3ZlclBoYXNlICs9IGR0ICogNC41O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAvLyBMaXZlIGFuaW1hdGVkIGNydWlzZSBiZWhpbmQgdGl0bGUgY2FyZFxuICAgICAgdGhpcy50cmFpblggKz0gMTIwICogZHQ7XG4gICAgICBpZiAodGhpcy50cmFpblggPiB0aGlzLnJvdXRlRW5kWCAtIDYwMCkge1xuICAgICAgICB0aGlzLnRyYWluWCA9IDE4MDtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlU3BhcmtzKGR0KTtcbiAgICAgIHRoaXMudXBkYXRlQ2FtZXJhU2Nyb2xsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudXBkYXRlU3BhcmtzKGR0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDb3VudGRvd24gdGltZXJcbiAgICB0aGlzLnRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lciAtIGR0KTtcbiAgICBpZiAodGhpcy50aW1lciA8PSAwKSB7XG4gICAgICB0aGlzLmZpbmlzaFJ1bihmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBUcmFpbiBzcGVlZCAmIG1vdmVtZW50XG4gICAgaWYgKHRoaXMuaGFsdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5oYWx0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmhhbHRUaW1lciAtIGR0KTtcbiAgICAgIHRoaXMudHJhaW5TcGVlZCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnRyYWluU3BlZWQsIDAsIE1hdGgubWluKDEsIGR0ICogMTIpKTtcbiAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC41KSB7XG4gICAgICAgIHRoaXMuc3Bhd25TcGFya3ModGhpcy50cmFpblggKyA1NSwgdGhpcy50cmFja1kgLSA0LCAyLCAweGZmYTczMyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0aGlzLmJvb3N0VGltZXIgPiAwKSB7XG4gICAgICAgIHRoaXMuYm9vc3RUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuYm9vc3RUaW1lciAtIGR0KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHRhcmdldFNwZWVkID0gdGhpcy5ib29zdFRpbWVyID4gMCA/IEJPT1NUX1NQRUVEIDogQkFTRV9DUlVJU0VfU1BFRUQ7XG4gICAgICB0aGlzLnRyYWluU3BlZWQgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy50cmFpblNwZWVkLCB0YXJnZXRTcGVlZCwgTWF0aC5taW4oMSwgZHQgKiA1KSk7XG4gICAgICB0aGlzLnRyYWluWCArPSB0aGlzLnRyYWluU3BlZWQgKiBkdDtcblxuICAgICAgaWYgKHRoaXMuYm9vc3RUaW1lciA+IDAgJiYgTWF0aC5yYW5kb20oKSA8IDAuNDUpIHtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrcyh0aGlzLnRyYWluWCAtIDEwNSwgdGhpcy50cmFja1kgLSAxMiwgMSwgMHgzOGQ5ZjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIHNlZ21lbnQgY3Jvc3NpbmdzICYgdHVubmVsIHN0YXRlXG4gICAgY29uc3QgdHJhaW5Ob3NlWCA9IHRoaXMudHJhaW5YICsgdGhpcy5nZXRUcmFpbkhhbGZXaWR0aCgpO1xuICAgIGxldCBhY3RpdmVUdW5uZWwgPSBmYWxzZTtcbiAgICBsZXQgcGFzc2VkQ291bnQgPSAwO1xuXG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5zZWdtZW50VmlzdWFscykge1xuICAgICAgY29uc3Qgc2VnID0gdmlzLnN0YXRlO1xuICAgICAgaWYgKHNlZy5wYXNzZWQpIHtcbiAgICAgICAgcGFzc2VkQ291bnQrKztcbiAgICAgIH1cblxuICAgICAgLy8gVHVubmVsIHJhbmdlOiBmcm9tIDIwMHB4IGJlZm9yZSBzZWdtZW50IHRvIDEyMHB4IGFmdGVyIHNlZ21lbnRcbiAgICAgIGlmIChzZWcuaXNUdW5uZWwgJiYgdHJhaW5Ob3NlWCA+PSBzZWcuc3RhcnRYIC0gMjgwICYmIHRoaXMudHJhaW5YIDw9IHNlZy5lbmRYICsgMTIwKSB7XG4gICAgICAgIGFjdGl2ZVR1bm5lbCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIGlmICghc2VnLnBhc3NlZCAmJiB0cmFpbk5vc2VYID49IHNlZy5zdGFydFgpIHtcbiAgICAgICAgc2VnLnBhc3NlZCA9IHRydWU7XG4gICAgICAgIHBhc3NlZENvdW50Kys7XG5cbiAgICAgICAgaWYgKHNlZy5zdGF0dXMgPT09ICdhbGlnbmVkJykge1xuICAgICAgICAgIHRoaXMuYm9vc3RUaW1lciA9IDEuNDtcbiAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5V2hvb3NoKCk7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChzZWcuc3RhcnRYICsgNDAsIHRoaXMudHJhY2tZIC0gNTYsICdTTU9PVEggR0xJREUgLy8gQk9PU1QhJywgJyMzNGU4OWUnKTtcbiAgICAgICAgICB0aGlzLnNwYXduU3BhcmtzKHRyYWluTm9zZVgsIHRoaXMudHJhY2tZIC0gOCwgMTIsIDB4MzRlODllKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBEZXJhaWxlZCBkZWxheSEgQXV0by1yZXBhaXIgYWZ0ZXIgc2NyZWVjaGluZyBoYWx0XG4gICAgICAgICAgc2VnLnN0YXR1cyA9ICdkZWxheWVkJztcbiAgICAgICAgICB0aGlzLmRlbGF5ZWRDb3VudCsrO1xuICAgICAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgICAgICB0aGlzLmhhbHRUaW1lciA9IERFUkFJTF9IQUxUX1NFQztcbiAgICAgICAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjQ1O1xuICAgICAgICAgIHRoaXMudGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVyIC0gREVSQUlMX1RJTUVfUEVOQUxUWSk7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheURlcmFpbCgpO1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzQwLCAzMCwgNjBdKTtcblxuICAgICAgICAgIC8vIEF1dG8tYWxpZ24gdmlzdWFsbHkgc28gdGhlIHRyYWluIGNhbiBwcm9jZWVkIGFmdGVyIHRoZSBoYWx0XG4gICAgICAgICAgY29uc3QgZGVmcyA9IHRoaXMuZ2V0U2xvdERlZmluaXRpb25zKHNlZy5kZWZpbml0aW9uKTtcbiAgICAgICAgICBkZWZzLmZvckVhY2goKGQsIGlkeCkgPT4ge1xuICAgICAgICAgICAgc2VnLnNsb3RJbmRpY2VzW2lkeF0gPSBkLmNvcnJlY3RJbmRleDtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICB0aGlzLnJlZnJlc2hTZWdtZW50VmlzdWFsKHZpcyk7XG5cbiAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KFxuICAgICAgICAgICAgdGhpcy50cmFpblggKyA2MCxcbiAgICAgICAgICAgIHRoaXMudHJhY2tZIC0gNzYsXG4gICAgICAgICAgICBgVU5BTElHTkVEISAtJHtERVJBSUxfVElNRV9QRU5BTFRZLnRvRml4ZWQoMCl9cyBERUxBWWAsXG4gICAgICAgICAgICAnI2ZmNmI2YicsXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0aGlzLnNwYXduU3BhcmtzKHRyYWluTm9zZVgsIHRoaXMudHJhY2tZIC0gNiwgMjYsIDB4ZmY3MDQzKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJlc2V0IGZvY3VzIHRvIGZpcnN0IHNsb3Qgb2YgbmV4dCBzZWdtZW50XG4gICAgICAgIHRoaXMuZm9jdXNlZFNsb3RJbmRleCA9IDA7XG4gICAgICAgIHRoaXMucmVmcmVzaEZvY3VzSGlnaGxpZ2h0cygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY3VycmVudFN0YXRpb24gPSBNYXRoLm1pbihUT1RBTF9TVEFUSU9OUywgcGFzc2VkQ291bnQgKyAxKTtcbiAgICB0aGlzLmluVHVubmVsID0gYWN0aXZlVHVubmVsO1xuICAgIGlmICh0aGlzLmluVHVubmVsICYmICF0aGlzLndhc0luVHVubmVsKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5VHVubmVsRW50ZXIoKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy50cmFpblggKyAxMjAsIHRoaXMudHJhY2tZIC0gOTIsICdUVU5ORUwgR0xJVENIIC8vIExPVyBWSVNJQklMSVRZJywgJyMzOGQ5ZjUnKTtcbiAgICB9XG4gICAgdGhpcy53YXNJblR1bm5lbCA9IHRoaXMuaW5UdW5uZWw7XG5cbiAgICBjb25zdCB0YXJnZXREYXJrID0gdGhpcy5pblR1bm5lbCA/IDAuODQgOiAwO1xuICAgIHRoaXMudHVubmVsRGFya25lc3MgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy50dW5uZWxEYXJrbmVzcywgdGFyZ2V0RGFyaywgTWF0aC5taW4oMSwgZHQgKiA0LjUpKTtcblxuICAgIGlmICh0aGlzLnRpbWVyIDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoUnVuKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayByb3V0ZSBjb21wbGV0aW9uXG4gICAgaWYgKHRoaXMudHJhaW5YID49IHRoaXMucm91dGVFbmRYKSB7XG4gICAgICBjb25zdCB0aW1lQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMudGltZXIgKiAxNSk7XG4gICAgICB0aGlzLnNjb3JlICs9IHRpbWVCb251cztcbiAgICAgIHRoaXMuZmluaXNoUnVuKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlU3BhcmtzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYVNjcm9sbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSdW4od29uOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMud29uID0gd29uO1xuICAgIHRoaXMudHVubmVsRGFya25lc3MgPSAwO1xuICAgIGlmICh3b24pIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlWaWN0b3J5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlHYW1lT3ZlcigpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdydW5FbmRlZCcsIHtcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgd29uLFxuICAgICAgdGltZUxlZnQ6IHRoaXMudGltZXIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUm91dGVFbnRpdGllcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGFyY2ggb2YgdGhpcy5zdGF0aW9uQXJjaGVzKSB7XG4gICAgICBhcmNoLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5zdGF0aW9uQXJjaGVzID0gW107XG5cbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnNlZ21lbnRWaXN1YWxzKSB7XG4gICAgICB2aXMuY2FyZENvbnRhaW5lci5kZXN0cm95KHRydWUpO1xuICAgIH1cbiAgICB0aGlzLnNlZ21lbnRWaXN1YWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUm91dGVFbnRpdGllcygpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyUm91dGVFbnRpdGllcygpO1xuXG4gICAgY29uc3Qgcm91dGVEZWZzID0gYnVpbGRSb3V0ZShUT1RBTF9TVEFUSU9OUyk7XG4gICAgdGhpcy5yb3V0ZUVuZFggPSBGSVJTVF9TRUdNRU5UX1ggKyBUT1RBTF9TVEFUSU9OUyAqIFNFR01FTlRfUElUQ0ggKyAyMjA7XG5cbiAgICAvLyBQbGFjZSBzbGVlayBtb2Rlcm5pc3Qgc3RhdGlvbiBhcmNod2F5cyBhdCBzdGFydCwgbWlkLXBvaW50LCBhbmQgdGVybWluYWxcbiAgICBjb25zdCBhcmNoWHMgPSBbXG4gICAgICAyMjAsXG4gICAgICBGSVJTVF9TRUdNRU5UX1ggKyA0ICogU0VHTUVOVF9QSVRDSCAtIDE4MCxcbiAgICAgIHRoaXMucm91dGVFbmRYLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBheCBvZiBhcmNoWHMpIHtcbiAgICAgIGNvbnN0IGFyY2ggPSB0aGlzLmFkZC5pbWFnZShheCwgdGhpcy50cmFja1kgKyA0MiwgJ3N0YXRpb25fYXJjaCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjk1KVxuICAgICAgICAuc2V0RGVwdGgoMyk7XG4gICAgICB0aGlzLnN0YXRpb25BcmNoZXMucHVzaChhcmNoKTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBlYWNoIGludGVyYWN0aXZlIHBhcmFsbGVsIHRyYWNrIHNlZ21lbnRcbiAgICByb3V0ZURlZnMuZm9yRWFjaCgoZGVmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IEZJUlNUX1NFR01FTlRfWCArIGlkeCAqIFNFR01FTlRfUElUQ0g7XG4gICAgICBjb25zdCBlbmRYID0gc3RhcnRYICsgU0VHTUVOVF9XSURUSDtcbiAgICAgIGNvbnN0IHNsb3REZWZzID0gdGhpcy5nZXRTbG90RGVmaW5pdGlvbnMoZGVmKTtcbiAgICAgIGNvbnN0IHNsb3RJbmRpY2VzID0gc2xvdERlZnMubWFwKChzKSA9PiBzLmluaXRpYWxJbmRleCk7XG5cbiAgICAgIGNvbnN0IHN0YXRlOiBBY3RpdmVTZWdtZW50U3RhdGUgPSB7XG4gICAgICAgIGluZGV4OiBpZHgsXG4gICAgICAgIGRlZmluaXRpb246IGRlZixcbiAgICAgICAgaXNUdW5uZWw6IFRVTk5FTF9JTkRJQ0VTLmhhcyhpZHgpLFxuICAgICAgICBzdGFydFgsXG4gICAgICAgIGVuZFgsXG4gICAgICAgIHNsb3RJbmRpY2VzLFxuICAgICAgICBzdGF0dXM6ICd1cGNvbWluZycsXG4gICAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICAgIGFsaWduZWRPblRpbWU6IGZhbHNlLFxuICAgICAgfTtcblxuICAgICAgY29uc3QgdmlzID0gdGhpcy5jcmVhdGVTZWdtZW50VmlzdWFsKHN0YXRlKTtcbiAgICAgIHRoaXMuc2VnbWVudFZpc3VhbHMucHVzaCh2aXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWZyZXNoRm9jdXNIaWdobGlnaHRzKCk7XG4gIH1cblxuICBwcml2YXRlIGdldFNsb3REZWZpbml0aW9ucyhkZWY6IEFjdGl2ZVNlZ21lbnRTdGF0ZVsnZGVmaW5pdGlvbiddKTogVHJhY2tTbG90RGVmaW5pdGlvbltdIHtcbiAgICByZXR1cm4gZGVmLnBhcnRzLmZpbHRlcigocCk6IHAgaXMgVHJhY2tTbG90RGVmaW5pdGlvbiA9PiBwLnR5cGUgPT09ICdzbG90Jyk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNlZ21lbnRWaXN1YWwoc3RhdGU6IEFjdGl2ZVNlZ21lbnRTdGF0ZSk6IFNlZ21lbnRWaXN1YWwge1xuICAgIGNvbnN0IGNlbnRlclggPSAoc3RhdGUuc3RhcnRYICsgc3RhdGUuZW5kWCkgLyAyO1xuICAgIGNvbnN0IGNhcmRZID0gdGhpcy5nZXRDYXJkWSgpO1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihjZW50ZXJYLCBjYXJkWSkuc2V0RGVwdGgoNyk7XG5cbiAgICBjb25zdCBjYXJkQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnRhaW5lci5hZGQoY2FyZEJnKTtcblxuICAgIGNvbnN0IGNhdGVnb3J5TGFiZWwgPSBzdGF0ZS5pc1R1bm5lbFxuICAgICAgPyBgU0VHICR7c3RhdGUuaW5kZXggKyAxfSAvLyAke3N0YXRlLmRlZmluaXRpb24uY2F0ZWdvcnl9IC8vIFRVTk5FTCBHTElUQ0hgXG4gICAgICA6IGBTRUcgJHtzdGF0ZS5pbmRleCArIDF9IC8vICR7c3RhdGUuZGVmaW5pdGlvbi5jYXRlZ29yeX0gLy8gJHtzdGF0ZS5kZWZpbml0aW9uLnJ1bGVIaW50fWA7XG5cbiAgICBjb25zdCBoZWFkZXJCYWRnZSA9IHRoaXMuYWRkLnRleHQoMCwgMCwgY2F0ZWdvcnlMYWJlbCwge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiBzdGF0ZS5pc1R1bm5lbCA/ICcjMzhkOWY1JyA6ICcjOGJhNmM0JyxcbiAgICAgIGxldHRlclNwYWNpbmc6IDEsXG4gICAgfSkuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgY29udGFpbmVyLmFkZChoZWFkZXJCYWRnZSk7XG5cbiAgICBjb25zdCBzdGF0dXNUYWcgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdVTkFMSUdORUQnLCB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZmZiMzQwJyxcbiAgICB9KS5zZXRPcmlnaW4oMSwgMC41KTtcbiAgICBjb250YWluZXIuYWRkKHN0YXR1c1RhZyk7XG5cbiAgICBjb25zdCBzbG90czogU2xvdFVpUmVmW10gPSBbXTtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy52aWV3SCA8IDQ2MCB8fCB0aGlzLnZpZXdXIDwgNzYwO1xuICAgIGNvbnN0IHRleHRGb250U2l6ZSA9IGNvbXBhY3QgPyAxNSA6IDE4O1xuICAgIGNvbnN0IG1heFJvd1dpZHRoID0gTWF0aC5taW4oU0VHTUVOVF9XSURUSCAtIDQ4LCBNYXRoLm1heCg0NjAsIHRoaXMudmlld1cgLSA5NikpO1xuXG4gICAgLy8gQnVpbGQgaW5saW5lIHNlbnRlbmNlIGl0ZW1zICh0ZXh0IHJ1bnMgKyBjbGlja2FibGUgc2xvdCBwaWxscykgYW5kIHdyYXAgaW50byAxLTIgcm93c1xuICAgIGludGVyZmFjZSBSb3dJdGVtIHtcbiAgICAgIG9iajogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQgfCBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICAgICAgdzogbnVtYmVyO1xuICAgICAgaDogbnVtYmVyO1xuICAgIH1cbiAgICBjb25zdCByb3dzOiBSb3dJdGVtW11bXSA9IFtbXV07XG4gICAgbGV0IGN1cnJlbnRSb3dXaWR0aCA9IDA7XG4gICAgbGV0IHNsb3RDb3VudGVyID0gMDtcblxuICAgIGZvciAoY29uc3QgcGFydCBvZiBzdGF0ZS5kZWZpbml0aW9uLnBhcnRzKSB7XG4gICAgICBpZiAocGFydC50eXBlID09PSAndGV4dCcpIHtcbiAgICAgICAgaWYgKCFwYXJ0LnZhbHVlKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCBwYXJ0LnZhbHVlLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogYCR7dGV4dEZvbnRTaXplfXB4YCxcbiAgICAgICAgICBmb250U3R5bGU6ICdub3JtYWwnLFxuICAgICAgICAgIGNvbG9yOiAnI2U2ZjFmYycsXG4gICAgICAgIH0pLnNldE9yaWdpbigwLCAwLjUpO1xuICAgICAgICBjb250YWluZXIuYWRkKHR4dCk7XG5cbiAgICAgICAgY29uc3QgdyA9IE1hdGguY2VpbCh0eHQud2lkdGgpO1xuICAgICAgICBjb25zdCBpc1Nob3J0UHVuY3QgPSBwYXJ0LnZhbHVlLnRyaW0oKS5sZW5ndGggPD0gMjtcbiAgICAgICAgaWYgKCFpc1Nob3J0UHVuY3QgJiYgY3VycmVudFJvd1dpZHRoICsgdyA+IG1heFJvd1dpZHRoICYmIHJvd3Nbcm93cy5sZW5ndGggLSAxXS5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgcm93cy5wdXNoKFtdKTtcbiAgICAgICAgICBjdXJyZW50Um93V2lkdGggPSAwO1xuICAgICAgICB9XG4gICAgICAgIHJvd3Nbcm93cy5sZW5ndGggLSAxXS5wdXNoKHsgb2JqOiB0eHQsIHcsIGg6IDM2IH0pO1xuICAgICAgICBjdXJyZW50Um93V2lkdGggKz0gdyArIChpc1Nob3J0UHVuY3QgPyAyIDogNCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBzSWR4ID0gc2xvdENvdW50ZXIrKztcbiAgICAgICAgY29uc3QgaW5pdGlhbE9wdCA9IHBhcnQub3B0aW9uc1tzdGF0ZS5zbG90SW5kaWNlc1tzSWR4XV07XG5cbiAgICAgICAgLy8gTWVhc3VyZSB3aWRlc3Qgb3B0aW9uIHNvIHBpbGwgd2lkdGggbmV2ZXIganVtcHMgd2hlbiBjeWNsaW5nXG4gICAgICAgIGNvbnN0IHByb2JlID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGAke3RleHRGb250U2l6ZX1weGAsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIH0pO1xuICAgICAgICBsZXQgbWF4VGV4dFcgPSAwO1xuICAgICAgICBmb3IgKGNvbnN0IG9wdCBvZiBwYXJ0Lm9wdGlvbnMpIHtcbiAgICAgICAgICBwcm9iZS5zZXRUZXh0KG9wdC50ZXh0KTtcbiAgICAgICAgICBtYXhUZXh0VyA9IE1hdGgubWF4KG1heFRleHRXLCBwcm9iZS53aWR0aCk7XG4gICAgICAgIH1cbiAgICAgICAgcHJvYmUuZGVzdHJveSgpO1xuXG4gICAgICAgIGNvbnN0IHBpbGxXID0gTWF0aC5tYXgoODgsIE1hdGguY2VpbChtYXhUZXh0VykgKyA0Mik7XG4gICAgICAgIGNvbnN0IHBpbGxIID0gY29tcGFjdCA/IDQwIDogNDQ7XG5cbiAgICAgICAgY29uc3QgcGlsbENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICAgICAgY29uc3QgcGlsbEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgICAgY29uc3QgZ2x5cGhUeHQgPSB0aGlzLmFkZC50ZXh0KDEwLCAwLCBTSEFQRV9HTFlQSFNbaW5pdGlhbE9wdC5zaGFwZUlkXSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGAke2NvbXBhY3QgPyAxMiA6IDE0fXB4YCxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogU0hBUEVfQ09MT1JTW2luaXRpYWxPcHQuc2hhcGVJZF0sXG4gICAgICAgIH0pLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICAgIGNvbnN0IGxhYmVsVHh0ID0gdGhpcy5hZGQudGV4dCgyOCwgMCwgaW5pdGlhbE9wdC50ZXh0LCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogYCR7dGV4dEZvbnRTaXplfXB4YCxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB9KS5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgICAgICBwaWxsQ29udGFpbmVyLmFkZChbcGlsbEJnLCBnbHlwaFR4dCwgbGFiZWxUeHRdKTtcblxuICAgICAgICAvLyBJbnRlcmFjdGl2ZSBoaXQgem9uZSBjb3ZlcmluZyB0aGUgZnVsbCBwaWxsICg+PSA0NHB4IHRvdWNoIHRhcmdldClcbiAgICAgICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkLnpvbmUocGlsbFcgLyAyLCAwLCBwaWxsVywgTWF0aC5tYXgoNDQsIHBpbGxIKSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgICBwb2ludGVyLmV2ZW50Py5zdG9wUHJvcGFnYXRpb24/LigpO1xuICAgICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5vblNsb3RDbGlja2VkKHZpcywgc0lkeCk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHBpbGxDb250YWluZXIuYWRkKGhpdFpvbmUpO1xuICAgICAgICBjb250YWluZXIuYWRkKHBpbGxDb250YWluZXIpO1xuXG4gICAgICAgIGNvbnN0IHNsb3RSZWY6IFNsb3RVaVJlZiA9IHtcbiAgICAgICAgICBzbG90SWR4OiBzSWR4LFxuICAgICAgICAgIGNvbnRhaW5lcjogcGlsbENvbnRhaW5lcixcbiAgICAgICAgICBiZzogcGlsbEJnLFxuICAgICAgICAgIGxhYmVsOiBsYWJlbFR4dCxcbiAgICAgICAgICBnbHlwaDogZ2x5cGhUeHQsXG4gICAgICAgICAgd2lkdGg6IHBpbGxXLFxuICAgICAgICAgIGhlaWdodDogcGlsbEgsXG4gICAgICAgIH07XG4gICAgICAgIHNsb3RzLnB1c2goc2xvdFJlZik7XG5cbiAgICAgICAgaWYgKGN1cnJlbnRSb3dXaWR0aCArIHBpbGxXID4gbWF4Um93V2lkdGggJiYgcm93c1tyb3dzLmxlbmd0aCAtIDFdLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICByb3dzLnB1c2goW10pO1xuICAgICAgICAgIGN1cnJlbnRSb3dXaWR0aCA9IDA7XG4gICAgICAgIH1cbiAgICAgICAgcm93c1tyb3dzLmxlbmd0aCAtIDFdLnB1c2goeyBvYmo6IHBpbGxDb250YWluZXIsIHc6IHBpbGxXLCBoOiBwaWxsSCB9KTtcbiAgICAgICAgY3VycmVudFJvd1dpZHRoICs9IHBpbGxXICsgNjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIGNhcmQgYm91bmRzIGFuZCBwb3NpdGlvbiByb3dzIGNsZWFubHkgY2VudGVyZWRcbiAgICBjb25zdCByb3dXaWR0aHMgPSByb3dzLm1hcCgocm93KSA9PlxuICAgICAgcm93LnJlZHVjZSgoYWNjLCBpdGVtKSA9PiBhY2MgKyBpdGVtLncsIDApICsgTWF0aC5tYXgoMCwgcm93Lmxlbmd0aCAtIDEpICogNixcbiAgICApO1xuICAgIGNvbnN0IGNvbnRlbnRXID0gTWF0aC5tYXgoMzgwLCAuLi5yb3dXaWR0aHMpO1xuICAgIGNvbnN0IGNhcmRXaWR0aCA9IE1hdGgubWluKFNFR01FTlRfV0lEVEggLSAxMiwgY29udGVudFcgKyA0NCk7XG4gICAgY29uc3Qgcm93U3BhY2luZyA9IGNvbXBhY3QgPyA0NiA6IDUyO1xuICAgIGNvbnN0IGhlYWRlckggPSAyNjtcbiAgICBjb25zdCBjYXJkSGVpZ2h0ID0gaGVhZGVySCArIHJvd3MubGVuZ3RoICogcm93U3BhY2luZyArIDI0O1xuXG4gICAgY29uc3QgdG9wWSA9IC1jYXJkSGVpZ2h0IC8gMjtcbiAgICBoZWFkZXJCYWRnZS5zZXRQb3NpdGlvbigtY2FyZFdpZHRoIC8gMiArIDE2LCB0b3BZICsgMTgpO1xuICAgIHN0YXR1c1RhZy5zZXRQb3NpdGlvbihjYXJkV2lkdGggLyAyIC0gMTYsIHRvcFkgKyAxOCk7XG5cbiAgICByb3dzLmZvckVhY2goKHJvdywgcklkeCkgPT4ge1xuICAgICAgY29uc3QgcncgPSByb3dXaWR0aHNbcklkeF07XG4gICAgICBsZXQgY3Vyc29yWCA9IC1ydyAvIDI7XG4gICAgICBjb25zdCByb3dZID0gdG9wWSArIGhlYWRlckggKyAyOCArIHJJZHggKiByb3dTcGFjaW5nO1xuICAgICAgZm9yIChjb25zdCBpdGVtIG9mIHJvdykge1xuICAgICAgICBpdGVtLm9iai5zZXRQb3NpdGlvbihjdXJzb3JYLCByb3dZKTtcbiAgICAgICAgY3Vyc29yWCArPSBpdGVtLncgKyA2O1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgdmlzOiBTZWdtZW50VmlzdWFsID0ge1xuICAgICAgc3RhdGUsXG4gICAgICBjYXJkQ29udGFpbmVyOiBjb250YWluZXIsXG4gICAgICBjYXJkQmcsXG4gICAgICBoZWFkZXJCYWRnZSxcbiAgICAgIHN0YXR1c1RhZyxcbiAgICAgIHNsb3RzLFxuICAgICAgY2FyZFdpZHRoLFxuICAgICAgY2FyZEhlaWdodCxcbiAgICB9O1xuXG4gICAgdGhpcy5yZWZyZXNoU2VnbWVudFZpc3VhbCh2aXMpO1xuICAgIHJldHVybiB2aXM7XG4gIH1cblxuICBwcml2YXRlIG9uU2xvdENsaWNrZWQodmlzOiBTZWdtZW50VmlzdWFsLCBzbG90SWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzZWcgPSB2aXMuc3RhdGU7XG4gICAgaWYgKHNlZy5zdGF0dXMgPT09ICdhbGlnbmVkJyB8fCBzZWcucGFzc2VkKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IG5leHRJZHggPSAoc2VnLnNsb3RJbmRpY2VzW3Nsb3RJZHhdICsgMSkgJSAzO1xuICAgIHNlZy5zbG90SW5kaWNlc1tzbG90SWR4XSA9IG5leHRJZHg7XG4gICAgdGhpcy5mb2N1c2VkU2xvdEluZGV4ID0gc2xvdElkeDtcblxuICAgIHRoaXMuYXVkaW8/LnBsYXlTd2FwKG5leHRJZHgpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTApO1xuXG4gICAgLy8gVGFjdGlsZSBwb3AgdHdlZW4gb24gY2xpY2tlZCBwaWxsXG4gICAgY29uc3Qgc2xvdFVpID0gdmlzLnNsb3RzW3Nsb3RJZHhdO1xuICAgIGlmIChzbG90VWkpIHtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHNsb3RVaS5jb250YWluZXIsXG4gICAgICAgIHNjYWxlWTogeyBmcm9tOiAwLjg4LCB0bzogMSB9LFxuICAgICAgICBkdXJhdGlvbjogMTEwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuY2hlY2tTZWdtZW50QWxpZ25tZW50KHZpcywgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1NlZ21lbnRBbGlnbm1lbnQodmlzOiBTZWdtZW50VmlzdWFsLCBzaWxlbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzZWcgPSB2aXMuc3RhdGU7XG4gICAgY29uc3Qgc2xvdERlZnMgPSB0aGlzLmdldFNsb3REZWZpbml0aW9ucyhzZWcuZGVmaW5pdGlvbik7XG4gICAgY29uc3QgYWxsQ29ycmVjdCA9IHNsb3REZWZzLmV2ZXJ5KChkZWYsIGlkeCkgPT4gc2VnLnNsb3RJbmRpY2VzW2lkeF0gPT09IGRlZi5jb3JyZWN0SW5kZXgpO1xuXG4gICAgaWYgKGFsbENvcnJlY3QgJiYgc2VnLnN0YXR1cyAhPT0gJ2FsaWduZWQnKSB7XG4gICAgICBzZWcuc3RhdHVzID0gJ2FsaWduZWQnO1xuICAgICAgc2VnLmFsaWduZWRPblRpbWUgPSB0cnVlO1xuICAgICAgdGhpcy5hbGlnbmVkQ291bnQrKztcbiAgICAgIHRoaXMuc3RyZWFrKys7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3QgdHVubmVsQm9udXMgPSBzZWcuaXNUdW5uZWwgPyA1MCA6IDA7XG4gICAgICBjb25zdCBwb2ludHMgPSAxNTAgKyB0aGlzLnN0cmVhayAqIDM1ICsgdHVubmVsQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcblxuICAgICAgaWYgKCFzaWxlbnQpIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUFsaWduKHRoaXMuc3RyZWFrKTtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMTUsIDIwLCAyMF0pO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBjeCA9IChzZWcuc3RhcnRYICsgc2VnLmVuZFgpIC8gMjtcbiAgICAgIHRoaXMuc3Bhd25TcGFya3MoY3gsIHRoaXMudHJhY2tZIC0gMTIsIDIyLCAweDM0ZTg5ZSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KFxuICAgICAgICBjeCxcbiAgICAgICAgdGhpcy5nZXRDYXJkWSgpIC0gdmlzLmNhcmRIZWlnaHQgLyAyIC0gMTQsXG4gICAgICAgIGArJHtwb2ludHN9IFNZTU1FVFJJQyEke3RoaXMuc3RyZWFrID4gMSA/IGAgeCR7dGhpcy5zdHJlYWt9YCA6ICcnfWAsXG4gICAgICAgICcjMzRlODllJyxcbiAgICAgICk7XG5cbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHZpcy5jYXJkQ29udGFpbmVyLFxuICAgICAgICBzY2FsZVg6IHsgZnJvbTogMS4wNCwgdG86IDEgfSxcbiAgICAgICAgc2NhbGVZOiB7IGZyb206IDEuMDQsIHRvOiAxIH0sXG4gICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZm9jdXNlZFNsb3RJbmRleCA9IDA7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hTZWdtZW50VmlzdWFsKHZpcyk7XG4gICAgdGhpcy5yZWZyZXNoRm9jdXNIaWdobGlnaHRzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hTZWdtZW50VmlzdWFsKHZpczogU2VnbWVudFZpc3VhbCk6IHZvaWQge1xuICAgIGNvbnN0IHNlZyA9IHZpcy5zdGF0ZTtcbiAgICBjb25zdCBpc0FsaWduZWQgPSBzZWcuc3RhdHVzID09PSAnYWxpZ25lZCc7XG4gICAgY29uc3QgaXNEZWxheWVkID0gc2VnLnN0YXR1cyA9PT0gJ2RlbGF5ZWQnO1xuICAgIGNvbnN0IGlzTmV4dCA9IHRoaXMuZ2V0TmV4dEFjdGl2ZVNlZ21lbnRWaXN1YWwoKSA9PT0gdmlzO1xuXG4gICAgY29uc3QgYm9yZGVyQ29sb3IgPSBpc0FsaWduZWQgPyAweDM0ZTg5ZSA6IGlzRGVsYXllZCA/IDB4ZmY1MjUyIDogaXNOZXh0ID8gMHhmZmIzNDAgOiAweDNhNTI2ZTtcbiAgICBjb25zdCBmaWxsQ29sb3IgPSBpc0FsaWduZWQgPyAweDBiMjQyMSA6IGlzRGVsYXllZCA/IDB4MmIxMDE2IDogMHgwYzE2MjY7XG4gICAgY29uc3QgZmlsbEFscGhhID0gc2VnLmlzVHVubmVsICYmICFpc0FsaWduZWQgPyAwLjk1IDogMC45O1xuXG4gICAgY29uc3QgdyA9IHZpcy5jYXJkV2lkdGg7XG4gICAgY29uc3QgaCA9IHZpcy5jYXJkSGVpZ2h0O1xuXG4gICAgdmlzLmNhcmRCZy5jbGVhcigpO1xuICAgIHZpcy5jYXJkQmcuZmlsbFN0eWxlKGZpbGxDb2xvciwgZmlsbEFscGhhKTtcbiAgICB2aXMuY2FyZEJnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTApO1xuICAgIHZpcy5jYXJkQmcubGluZVN0eWxlKGlzQWxpZ25lZCB8fCBpc05leHQgPyAyLjUgOiAxLjUsIGJvcmRlckNvbG9yLCAwLjk1KTtcbiAgICB2aXMuY2FyZEJnLnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxMCk7XG5cbiAgICAvLyBUb3Agc3RydWN0dXJhbCBhY2NlbnQgc3RyaXBlXG4gICAgdmlzLmNhcmRCZy5maWxsU3R5bGUoYm9yZGVyQ29sb3IsIDAuOSk7XG4gICAgdmlzLmNhcmRCZy5maWxsUmVjdCgtdyAvIDIgKyAxMiwgLWggLyAyLCB3IC0gMjQsIDMpO1xuXG4gICAgLy8gQ29ubmVjdG9yIHN0cnV0IGRvd24gdG8gdHJhY2sgYmVhbVxuICAgIHZpcy5jYXJkQmcubGluZVN0eWxlKDIsIGJvcmRlckNvbG9yLCAwLjY1KTtcbiAgICB2aXMuY2FyZEJnLmxpbmVCZXR3ZWVuKDAsIGggLyAyLCAwLCB0aGlzLnRyYWNrWSAtIHRoaXMuZ2V0Q2FyZFkoKSAtIDEwKTtcblxuICAgIGlmIChpc0FsaWduZWQpIHtcbiAgICAgIHZpcy5zdGF0dXNUYWcuc2V0VGV4dCgnXHUyNUNGIFNZTU1FVFJJQycpO1xuICAgICAgdmlzLnN0YXR1c1RhZy5zZXRDb2xvcignIzM0ZTg5ZScpO1xuICAgIH0gZWxzZSBpZiAoaXNEZWxheWVkKSB7XG4gICAgICB2aXMuc3RhdHVzVGFnLnNldFRleHQoJ1x1MjVCMiBBVVRPLVJFUEFJUkVEJyk7XG4gICAgICB2aXMuc3RhdHVzVGFnLnNldENvbG9yKCcjZmY3YjdiJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHZpcy5zdGF0dXNUYWcuc2V0VGV4dChpc05leHQgPyAnXHUyNUM2IFRBUCBUTyBBTElHTicgOiAnVVBDT01JTkcnKTtcbiAgICAgIHZpcy5zdGF0dXNUYWcuc2V0Q29sb3IoaXNOZXh0ID8gJyNmZmIzNDAnIDogJyM3Yjk1YjInKTtcbiAgICB9XG5cbiAgICBjb25zdCBzbG90RGVmcyA9IHRoaXMuZ2V0U2xvdERlZmluaXRpb25zKHNlZy5kZWZpbml0aW9uKTtcbiAgICB2aXMuc2xvdHMuZm9yRWFjaCgoc2xvdFVpLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGRlZiA9IHNsb3REZWZzW2lkeF07XG4gICAgICBjb25zdCBvcHQgPSBkZWYub3B0aW9uc1tzZWcuc2xvdEluZGljZXNbaWR4XV07XG4gICAgICBzbG90VWkubGFiZWwuc2V0VGV4dChvcHQudGV4dCk7XG4gICAgICBzbG90VWkuZ2x5cGguc2V0VGV4dChTSEFQRV9HTFlQSFNbb3B0LnNoYXBlSWRdKTtcbiAgICAgIHNsb3RVaS5nbHlwaC5zZXRDb2xvcihpc0FsaWduZWQgPyAnIzM0ZTg5ZScgOiBTSEFQRV9DT0xPUlNbb3B0LnNoYXBlSWRdKTtcblxuICAgICAgY29uc3QgZm9jdXNlZCA9IGlzTmV4dCAmJiAhaXNBbGlnbmVkICYmIGlkeCA9PT0gdGhpcy5mb2N1c2VkU2xvdEluZGV4O1xuICAgICAgY29uc3QgcGlsbFN0cm9rZSA9IGlzQWxpZ25lZFxuICAgICAgICA/IDB4MzRlODllXG4gICAgICAgIDogZm9jdXNlZFxuICAgICAgICAgID8gMHgzOGQ5ZjVcbiAgICAgICAgICA6IDB4NWM3YzllO1xuICAgICAgY29uc3QgcGlsbEZpbGwgPSBpc0FsaWduZWRcbiAgICAgICAgPyAweDEyM2EzMlxuICAgICAgICA6IGZvY3VzZWRcbiAgICAgICAgICA/IDB4MTgzNDU0XG4gICAgICAgICAgOiAweDE0MjQzYjtcblxuICAgICAgc2xvdFVpLmJnLmNsZWFyKCk7XG4gICAgICBzbG90VWkuYmcuZmlsbFN0eWxlKHBpbGxGaWxsLCAwLjk2KTtcbiAgICAgIHNsb3RVaS5iZy5maWxsUm91bmRlZFJlY3QoMCwgLXNsb3RVaS5oZWlnaHQgLyAyLCBzbG90VWkud2lkdGgsIHNsb3RVaS5oZWlnaHQsIDgpO1xuICAgICAgc2xvdFVpLmJnLmxpbmVTdHlsZShmb2N1c2VkIHx8IGlzQWxpZ25lZCA/IDIuMiA6IDEuNSwgcGlsbFN0cm9rZSwgMSk7XG4gICAgICBzbG90VWkuYmcuc3Ryb2tlUm91bmRlZFJlY3QoMCwgLXNsb3RVaS5oZWlnaHQgLyAyLCBzbG90VWkud2lkdGgsIHNsb3RVaS5oZWlnaHQsIDgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXROZXh0QWN0aXZlU2VnbWVudFZpc3VhbCgpOiBTZWdtZW50VmlzdWFsIHwgdW5kZWZpbmVkIHtcbiAgICByZXR1cm4gdGhpcy5zZWdtZW50VmlzdWFscy5maW5kKCh2KSA9PiAhdi5zdGF0ZS5wYXNzZWQgJiYgdi5zdGF0ZS5zdGF0dXMgPT09ICd1cGNvbWluZycpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaGlmdFNsb3RGb2N1cyhkaXI6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgbmV4dCA9IHRoaXMuZ2V0TmV4dEFjdGl2ZVNlZ21lbnRWaXN1YWwoKTtcbiAgICBpZiAoIW5leHQgfHwgbmV4dC5zbG90cy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICB0aGlzLmZvY3VzZWRTbG90SW5kZXggPSAodGhpcy5mb2N1c2VkU2xvdEluZGV4ICsgZGlyICsgbmV4dC5zbG90cy5sZW5ndGgpICUgbmV4dC5zbG90cy5sZW5ndGg7XG4gICAgdGhpcy5yZWZyZXNoU2VnbWVudFZpc3VhbChuZXh0KTtcbiAgfVxuXG4gIHByaXZhdGUgY3ljbGVBY3RpdmVTZWdtZW50U2xvdChzbG90SWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmdldE5leHRBY3RpdmVTZWdtZW50VmlzdWFsKCk7XG4gICAgaWYgKCFuZXh0IHx8IHNsb3RJZHggPCAwIHx8IHNsb3RJZHggPj0gbmV4dC5zbG90cy5sZW5ndGgpIHJldHVybjtcbiAgICB0aGlzLm9uU2xvdENsaWNrZWQobmV4dCwgc2xvdElkeCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hGb2N1c0hpZ2hsaWdodHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5zZWdtZW50VmlzdWFscykge1xuICAgICAgdGhpcy5yZWZyZXNoU2VnbWVudFZpc3VhbCh2aXMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0VHJhaW5IYWxmV2lkdGgoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gKHRoaXMudHJhaW5TcHJpdGU/LmRpc3BsYXlXaWR0aCB8fCAyNDApICogMC40NjtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FyZFkoKTogbnVtYmVyIHtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy52aWV3SCA8IDQ2MDtcbiAgICByZXR1cm4gdGhpcy50cmFja1kgLSAoY29tcGFjdCA/IDExNiA6IDE1OCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG4gICAgdGhpcy50cmFja1kgPSBNYXRoLnJvdW5kKHRoaXMudmlld0ggKiAodGhpcy52aWV3SCA8IDQ2MCA/IDAuNzcgOiAwLjcyKSk7XG5cbiAgICAvLyBTY2FsZSBiYWNrZ3JvdW5kcyB0byBmaWxsIHZpZXdwb3J0IGNsZWFubHlcbiAgICBpZiAodGhpcy5za3lMYXllcikge1xuICAgICAgdGhpcy5za3lMYXllci5zZXRTaXplKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgICAgY29uc3Qgc2t5U2NhbGUgPSBNYXRoLm1heCh0aGlzLnZpZXdIIC8gMTAyNCwgMC41KTtcbiAgICAgIHRoaXMuc2t5TGF5ZXIuc2V0VGlsZVNjYWxlKHNreVNjYWxlLCBza3lTY2FsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY2l0eUxheWVyKSB7XG4gICAgICBjb25zdCBjaXR5SCA9IE1hdGgucm91bmQodGhpcy52aWV3SCAqIDAuNzgpO1xuICAgICAgdGhpcy5jaXR5TGF5ZXIuc2V0UG9zaXRpb24oMCwgdGhpcy52aWV3SCAtIGNpdHlIKTtcbiAgICAgIHRoaXMuY2l0eUxheWVyLnNldFNpemUodGhpcy52aWV3VywgY2l0eUgpO1xuICAgICAgY29uc3QgY2l0eVNjYWxlID0gTWF0aC5tYXgoY2l0eUggLyAxMDI0LCAwLjQyKTtcbiAgICAgIHRoaXMuY2l0eUxheWVyLnNldFRpbGVTY2FsZShjaXR5U2NhbGUsIGNpdHlTY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gU2NhbGUgbW9ub3JhaWwgdHJhaW4gcHJvcG9ydGlvbmFsbHkgdG8gdmlld3BvcnQgaGVpZ2h0XG4gICAgaWYgKHRoaXMudHJhaW5TcHJpdGUpIHtcbiAgICAgIGNvbnN0IGRlc2lyZWRUcmFpbkggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnZpZXdIICogMC4xMSwgNTIsIDg2KTtcbiAgICAgIGNvbnN0IHRyYWluU2NhbGUgPSBkZXNpcmVkVHJhaW5IIC8gMTIwOyAvLyBib2R5IGhlaWdodCBpbiA1MTJ4MTI4IGlzIDEyMHB4XG4gICAgICB0aGlzLnRyYWluU3ByaXRlLnNldFNjYWxlKHRyYWluU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFNjYWxlIHN0YXRpb24gYXJjaGVzIHByb3BvcnRpb25hbGx5IHRvIHRyYWNrIGFuZCBzZWF0IGZsdXNoIG9uIHRoZSBndWlkZXdheVxuICAgIGNvbnN0IGRlc2lyZWRBcmNoSCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudmlld0ggKiAwLjMsIDEzMCwgMjM1KTtcbiAgICBjb25zdCBhcmNoU2NhbGUgPSBkZXNpcmVkQXJjaEggLyAyNzI7IC8vIGJvZHkgaGVpZ2h0IGluIDUxMng1MTIgaXMgMjcycHhcbiAgICBmb3IgKGNvbnN0IGFyY2ggb2YgdGhpcy5zdGF0aW9uQXJjaGVzKSB7XG4gICAgICBhcmNoLnNldFNjYWxlKGFyY2hTY2FsZSk7XG4gICAgICBhcmNoLnNldFkodGhpcy50cmFja1kgKyAyKTtcbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIHNlZ21lbnQgY2FyZHMgdmVydGljYWxseVxuICAgIGNvbnN0IGNhcmRZID0gdGhpcy5nZXRDYXJkWSgpO1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuc2VnbWVudFZpc3VhbHMpIHtcbiAgICAgIHZpcy5jYXJkQ29udGFpbmVyLnNldFkoY2FyZFkpO1xuICAgICAgdGhpcy5yZWZyZXNoU2VnbWVudFZpc3VhbCh2aXMpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnR1bm5lbE92ZXJsYXlJbWcpIHtcbiAgICAgIHRoaXMudHVubmVsT3ZlcmxheUltZy5zZXREaXNwbGF5U2l6ZSh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUNhbWVyYVNjcm9sbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmFTY3JvbGwoKTogdm9pZCB7XG4gICAgY29uc3QgbGVhZE9mZnNldCA9IE1hdGgucm91bmQodGhpcy52aWV3VyAqIDAuMik7XG4gICAgbGV0IHNoYWtlWCA9IDA7XG4gICAgbGV0IHNoYWtlWSA9IDA7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIGNvbnN0IG1hZyA9IHRoaXMuc2hha2VUaW1lciAqIDE0O1xuICAgICAgc2hha2VYID0gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBtYWc7XG4gICAgICBzaGFrZVkgPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIG1hZztcbiAgICB9XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWCA9IHRoaXMudHJhaW5YIC0gbGVhZE9mZnNldCArIHNoYWtlWDtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zY3JvbGxZID0gc2hha2VZO1xuXG4gICAgLy8gVXBkYXRlIHBhcmFsbGF4IHRpbGUgcG9zaXRpb25zXG4gICAgY29uc3Qgd29ybGRTY3JvbGwgPSB0aGlzLmNhbWVyYXMubWFpbi5zY3JvbGxYO1xuICAgIHRoaXMuc2t5TGF5ZXIudGlsZVBvc2l0aW9uWCA9IHdvcmxkU2Nyb2xsICogMC4wNjtcbiAgICB0aGlzLmNpdHlMYXllci50aWxlUG9zaXRpb25YID0gd29ybGRTY3JvbGwgKiAwLjI0O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYW1YID0gdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWDtcbiAgICBjb25zdCBtaW5YID0gY2FtWCAtIDE4MDtcbiAgICBjb25zdCBtYXhYID0gY2FtWCArIHRoaXMudmlld1cgKyAxODA7XG5cbiAgICAvLyAxLiBVcGRhdGUgdHJhaW4gc3ByaXRlIHBvc2l0aW9uXG4gICAgY29uc3QgaG92ZXJPZmZzZXQgPSB0aGlzLmhhbHRUaW1lciA+IDAgPyAwIDogTWF0aC5zaW4odGhpcy5ob3ZlclBoYXNlKSAqIDEuNjtcbiAgICB0aGlzLnRyYWluU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMudHJhaW5YLCB0aGlzLnRyYWNrWSAtIDYgKyBob3Zlck9mZnNldCk7XG5cbiAgICAvLyBHZW50bHkga2VlcCB0aGUgbmV4dCBhY3RpdmUgc2VnbWVudCBjYXJkIHdpdGhpbiB0aGUgcmlnaHQgdmlld3BvcnQgZWRnZSBmb3IgcmVhZGFiaWxpdHlcbiAgICBjb25zdCBuZXh0VmlzID0gdGhpcy5nZXROZXh0QWN0aXZlU2VnbWVudFZpc3VhbCgpO1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMuc2VnbWVudFZpc3VhbHMpIHtcbiAgICAgIGNvbnN0IG5hdHVyYWxYID0gKHZpcy5zdGF0ZS5zdGFydFggKyB2aXMuc3RhdGUuZW5kWCkgLyAyO1xuICAgICAgaWYgKHZpcyA9PT0gbmV4dFZpcyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGNvbnN0IG1heFZpc2libGVYID0gY2FtWCArIHRoaXMudmlld1cgLSB2aXMuY2FyZFdpZHRoIC8gMiAtIDIwO1xuICAgICAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWluKG5hdHVyYWxYLCBtYXhWaXNpYmxlWCk7XG4gICAgICAgIGNvbnN0IG1pbkNsYW1wWCA9IGNhbVggKyB2aXMuY2FyZFdpZHRoIC8gMiArIDIwO1xuICAgICAgICB2aXMuY2FyZENvbnRhaW5lci5zZXRYKE1hdGgubWF4KG1pbkNsYW1wWCwgTWF0aC5taW4obmF0dXJhbFgsIGNsYW1wZWRYKSkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLmNhcmRDb250YWluZXIuc2V0WChuYXR1cmFsWCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gRHJhdyBlbGV2YXRlZCB2aWFkdWN0LCBwaWxsYXJzLCBnZW9tZXRyaWMgcHJvb2YgdHJ1c3NlcywgYW5kIGdsb3dpbmcgcmFpbHNcbiAgICBjb25zdCBnID0gdGhpcy52aWFkdWN0R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIFN0cnVjdHVyYWwgdmlhZHVjdCBwaWxsYXJzIGV2ZXJ5IDMyMHB4XG4gICAgY29uc3QgZmlyc3RQaWxsYXIgPSBNYXRoLmZsb29yKG1pblggLyAzMjApICogMzIwO1xuICAgIGZvciAobGV0IHB4ID0gZmlyc3RQaWxsYXI7IHB4IDw9IG1heFg7IHB4ICs9IDMyMCkge1xuICAgICAgZy5maWxsU3R5bGUoMHgxMzFkMmQsIDAuOTUpO1xuICAgICAgZy5maWxsUmVjdChweCAtIDE0LCB0aGlzLnRyYWNrWSArIDE4LCAyOCwgdGhpcy52aWV3SCAtIHRoaXMudHJhY2tZKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MWYzMDQ3LCAwLjkpO1xuICAgICAgZy5maWxsUmVjdChweCAtIDQsIHRoaXMudHJhY2tZICsgMTgsIDgsIHRoaXMudmlld0ggLSB0aGlzLnRyYWNrWSk7XG4gICAgICAvLyBQaWxsYXIgY2FwXG4gICAgICBnLmZpbGxTdHlsZSgweDI4M2U1YywgMSk7XG4gICAgICBnLmZpbGxSZWN0KHB4IC0gMjQsIHRoaXMudHJhY2tZICsgMTQsIDQ4LCA4KTtcbiAgICB9XG5cbiAgICAvLyBNYWluIGJydXNoZWQtc3RlZWwgZ3VpZGV3YXkgYmVhbVxuICAgIGcuZmlsbFN0eWxlKDB4MWIyODNiLCAxKTtcbiAgICBnLmZpbGxSZWN0KG1pblgsIHRoaXMudHJhY2tZIC0gNCwgbWF4WCAtIG1pblgsIDIyKTtcbiAgICBnLmZpbGxTdHlsZSgweDJmNDM1ZSwgMSk7XG4gICAgZy5maWxsUmVjdChtaW5YLCB0aGlzLnRyYWNrWSAtIDQsIG1heFggLSBtaW5YLCA1KTtcbiAgICBnLmZpbGxTdHlsZSgweDBkMTUyMiwgMSk7XG4gICAgZy5maWxsUmVjdChtaW5YLCB0aGlzLnRyYWNrWSArIDE0LCBtYXhYIC0gbWluWCwgNCk7XG5cbiAgICAvLyBTdWJ0bGUgY3lhbiBtYWdsZXYgY2VudGVyIGd1aWRlIHN0cmlwXG4gICAgZy5maWxsU3R5bGUoMHgzOGQ5ZjUsIDAuMzIpO1xuICAgIGcuZmlsbFJlY3QobWluWCwgdGhpcy50cmFja1kgKyA0LCBtYXhYIC0gbWluWCwgMik7XG5cbiAgICAvLyBEcmF3IGVhY2ggdmlzaWJsZSB0cmFjayBzZWdtZW50J3MgR2VvbWV0cnkgUHJvb2YgVHJ1c3MgJiBUdW5uZWwgQXJjaGl0ZWN0dXJlXG4gICAgZm9yIChjb25zdCB2aXMgb2YgdGhpcy5zZWdtZW50VmlzdWFscykge1xuICAgICAgY29uc3Qgc2VnID0gdmlzLnN0YXRlO1xuICAgICAgaWYgKHNlZy5lbmRYICsgMjYwIDwgbWluWCB8fCBzZWcuc3RhcnRYIC0gMjYwID4gbWF4WCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGlzQWxpZ25lZCA9IHNlZy5zdGF0dXMgPT09ICdhbGlnbmVkJztcbiAgICAgIGNvbnN0IGlzRGVsYXllZCA9IHNlZy5zdGF0dXMgPT09ICdkZWxheWVkJztcbiAgICAgIGNvbnN0IGdsb3dDb2xvciA9IGlzQWxpZ25lZCA/IDB4MzRlODllIDogaXNEZWxheWVkID8gMHhmZjUyNTIgOiAweGZmYjM0MDtcblxuICAgICAgLy8gVHVubmVsIHN0cnVjdHVyYWwgY2VpbGluZyByaWJzICYgc2lkZSBwb3J0YWxzXG4gICAgICBpZiAoc2VnLmlzVHVubmVsKSB7XG4gICAgICAgIGNvbnN0IHRTdGFydCA9IHNlZy5zdGFydFggLSAyMjA7XG4gICAgICAgIGNvbnN0IHRFbmQgPSBzZWcuZW5kWCArIDEyMDtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgwOTEwMWMsIDAuOSk7XG4gICAgICAgIGcuZmlsbFJlY3QodFN0YXJ0LCAwLCB0RW5kIC0gdFN0YXJ0LCA1NCk7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIDB4MjYzYzU5LCAwLjgpO1xuICAgICAgICBmb3IgKGxldCByeCA9IHRTdGFydDsgcnggPD0gdEVuZDsgcnggKz0gOTApIHtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHJ4LCAwLCByeCwgNTQpO1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4MzhkOWY1LCAwLjI1KTtcbiAgICAgICAgICBnLmZpbGxSZWN0KHJ4ICsgMjgsIDQ2LCAzNCwgNCk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gUG9ydGFsIGZyYW1lIGVkZ2VzXG4gICAgICAgIGcuZmlsbFN0eWxlKDB4MWMyYzQ0LCAxKTtcbiAgICAgICAgZy5maWxsUmVjdCh0U3RhcnQgLSAxMCwgMCwgMTQsIHRoaXMudHJhY2tZICsgMjApO1xuICAgICAgICBnLmZpbGxSZWN0KHRFbmQsIDAsIDE0LCB0aGlzLnRyYWNrWSArIDIwKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2VvbWV0cmljIFByb29mIFRydXNzIHVuZGVybmVhdGggc2VnbWVudCBiZWFtXG4gICAgICBjb25zdCB0cnVzc0ggPSAyNjtcbiAgICAgIGNvbnN0IHN0ZXAgPSA0ODtcbiAgICAgIGcubGluZVN0eWxlKDIsIGdsb3dDb2xvciwgaXNBbGlnbmVkID8gMC44NSA6IDAuNDUpO1xuICAgICAgZm9yIChsZXQgdHggPSBzZWcuc3RhcnRYOyB0eCA8IHNlZy5lbmRYIC0gc3RlcDsgdHggKz0gc3RlcCkge1xuICAgICAgICBpZiAoaXNBbGlnbmVkKSB7XG4gICAgICAgICAgLy8gQ2xlYW4gc3ltbWV0cmljIHRyaWFuZ2xlIHRydXNzXG4gICAgICAgICAgZy5saW5lQmV0d2Vlbih0eCwgdGhpcy50cmFja1kgKyAxOCwgdHggKyBzdGVwIC8gMiwgdGhpcy50cmFja1kgKyAxOCArIHRydXNzSCk7XG4gICAgICAgICAgZy5saW5lQmV0d2Vlbih0eCArIHN0ZXAgLyAyLCB0aGlzLnRyYWNrWSArIDE4ICsgdHJ1c3NILCB0eCArIHN0ZXAsIHRoaXMudHJhY2tZICsgMTgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNsaWdodGx5IGphZ2dlZCAvIGFzeW1tZXRyaWMgdHJ1c3MgdW50aWwgYWxpZ25lZFxuICAgICAgICAgIGNvbnN0IGppdHRlciA9ICgodHggLyBzdGVwKSAlIDIgPT09IDAgPyAtNSA6IDUpO1xuICAgICAgICAgIGcubGluZUJldHdlZW4odHgsIHRoaXMudHJhY2tZICsgMTgsIHR4ICsgc3RlcCAvIDIgKyBqaXR0ZXIsIHRoaXMudHJhY2tZICsgMTggKyB0cnVzc0ggLSA0KTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHR4ICsgc3RlcCAvIDIgKyBqaXR0ZXIsIHRoaXMudHJhY2tZICsgMTggKyB0cnVzc0ggLSA0LCB0eCArIHN0ZXAsIHRoaXMudHJhY2tZICsgMTgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBnLmxpbmVTdHlsZSgyLCBnbG93Q29sb3IsIGlzQWxpZ25lZCA/IDAuOSA6IDAuNSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHNlZy5zdGFydFgsIHRoaXMudHJhY2tZICsgMTggKyB0cnVzc0gsIHNlZy5lbmRYLCB0aGlzLnRyYWNrWSArIDE4ICsgdHJ1c3NIKTtcblxuICAgICAgLy8gR2xvd2luZyB0b3AgcmFpbCBpbmRpY2F0b3Igc3RyaXBcbiAgICAgIGcuZmlsbFN0eWxlKGdsb3dDb2xvciwgaXNBbGlnbmVkID8gMC45NSA6IDAuNzIpO1xuICAgICAgZy5maWxsUmVjdChzZWcuc3RhcnRYLCB0aGlzLnRyYWNrWSAtIDYsIHNlZy5lbmRYIC0gc2VnLnN0YXJ0WCwgaXNBbGlnbmVkID8gNSA6IDQpO1xuXG4gICAgICAvLyBFbnRyeSBnYXRlIHZlcnRpY2FsIGxhc2VyIG1hcmtlclxuICAgICAgZy5maWxsU3R5bGUoZ2xvd0NvbG9yLCAwLjkpO1xuICAgICAgZy5maWxsUmVjdChzZWcuc3RhcnRYIC0gMywgdGhpcy50cmFja1kgLSAyOCwgNiwgMzYpO1xuICAgIH1cblxuICAgIC8vIEZpbmlzaCB0ZXJtaW5hbCBtYXJrZXJcbiAgICBpZiAodGhpcy5yb3V0ZUVuZFggPj0gbWluWCAmJiB0aGlzLnJvdXRlRW5kWCA8PSBtYXhYKSB7XG4gICAgICBnLmZpbGxTdHlsZSgweDM0ZTg5ZSwgMC45NSk7XG4gICAgICBnLmZpbGxSZWN0KHRoaXMucm91dGVFbmRYIC0gNCwgdGhpcy50cmFja1kgLSA2NCwgOCwgODIpO1xuICAgIH1cblxuICAgIC8vIDMuIERyYXcgRlg6IFRyYWluIGhlYWRsaWdodCBjb25lLCB1bmRlcmdsb3csIGRpc3RhbmNlIGJlYW0sIHNwYXJrc1xuICAgIGNvbnN0IGZ4ID0gdGhpcy5meEdmeDtcbiAgICBmeC5jbGVhcigpO1xuXG4gICAgY29uc3Qgbm9zZVggPSB0aGlzLnRyYWluWCArIHRoaXMuZ2V0VHJhaW5IYWxmV2lkdGgoKTtcbiAgICBjb25zdCBub3NlWSA9IHRoaXMudHJhY2tZIC0gdGhpcy50cmFpblNwcml0ZS5kaXNwbGF5SGVpZ2h0ICogMC4zODtcblxuICAgIC8vIE1hZ2xldiB1bmRlcmdsb3cgYmVuZWF0aCB0cmFpblxuICAgIGNvbnN0IHVuZGVyQ29sb3IgPSB0aGlzLmhhbHRUaW1lciA+IDAgPyAweGZmNTI1MiA6IHRoaXMuYm9vc3RUaW1lciA+IDAgPyAweDM0ZTg5ZSA6IDB4MzhkOWY1O1xuICAgIGZ4LmZpbGxTdHlsZSh1bmRlckNvbG9yLCAwLjM4KTtcbiAgICBmeC5maWxsRWxsaXBzZSh0aGlzLnRyYWluWCwgdGhpcy50cmFja1kgLSAyLCB0aGlzLnRyYWluU3ByaXRlLmRpc3BsYXlXaWR0aCAqIDAuOTIsIDEyKTtcblxuICAgIC8vIEZvcndhcmQgY3lhbiBoZWFkbGlnaHQgY29uZVxuICAgIGZ4LmZpbGxTdHlsZSgweDM4ZDlmNSwgdGhpcy5pblR1bm5lbCA/IDAuMjQgOiAwLjExKTtcbiAgICBmeC5iZWdpblBhdGgoKTtcbiAgICBmeC5tb3ZlVG8obm9zZVggLSA2LCBub3NlWSAtIDQpO1xuICAgIGZ4LmxpbmVUbyhub3NlWCArIDI5MCwgbm9zZVkgLSA1OCk7XG4gICAgZngubGluZVRvKG5vc2VYICsgMjkwLCB0aGlzLnRyYWNrWSArIDE2KTtcbiAgICBmeC5saW5lVG8obm9zZVggLSA2LCBub3NlWSArIDgpO1xuICAgIGZ4LmNsb3NlUGF0aCgpO1xuICAgIGZ4LmZpbGxQYXRoKCk7XG5cbiAgICAvLyBTcGFya3NcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAocC5saWZlIC8gcC5tYXhMaWZlLCAwLCAxKTtcbiAgICAgIGZ4LmZpbGxTdHlsZShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBmeC5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnNpemUgKiBhbHBoYSk7XG4gICAgfVxuXG4gICAgLy8gNC4gVXBkYXRlIFR1bm5lbCBHbGl0Y2ggbGlnaHRtYXAgb3ZlcmxheVxuICAgIHRoaXMucmVuZGVyVHVubmVsTGlnaHRtYXAobm9zZVggLSBjYW1YLCBub3NlWSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1bm5lbExpZ2h0bWFwKG5vc2VTY3JlZW5YOiBudW1iZXIsIG5vc2VTY3JlZW5ZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dW5uZWxEYXJrbmVzcyA8PSAwLjAxKSB7XG4gICAgICB0aGlzLnR1bm5lbE92ZXJsYXlJbWcuc2V0QWxwaGEoMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50dW5uZWxPdmVybGF5SW1nLnNldEFscGhhKDEpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMudHVubmVsQ2FudmFzVGV4LmdldENvbnRleHQoKTtcbiAgICBjb25zdCBjdyA9IHRoaXMudHVubmVsQ2FudmFzVGV4LndpZHRoO1xuICAgIGNvbnN0IGNoID0gdGhpcy50dW5uZWxDYW52YXNUZXguaGVpZ2h0O1xuICAgIGNvbnN0IHN4ID0gY3cgLyB0aGlzLnZpZXdXO1xuICAgIGNvbnN0IHN5ID0gY2ggLyB0aGlzLnZpZXdIO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBjdywgY2gpO1xuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLW92ZXInO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSg0LCA4LCAxNiwgJHt0aGlzLnR1bm5lbERhcmtuZXNzLnRvRml4ZWQoMyl9KWA7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIGN3LCBjaCk7XG5cbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2Rlc3RpbmF0aW9uLW91dCc7XG5cbiAgICAvLyAxLiBUcmFpbiBoZWFkbGlnaHQgY3V0b3V0XG4gICAgY29uc3QgaHggPSAobm9zZVNjcmVlblggKyAxMTApICogc3g7XG4gICAgY29uc3QgaHkgPSBub3NlU2NyZWVuWSAqIHN5O1xuICAgIGNvbnN0IGhSYWQgPSBNYXRoLm1heCg0NiwgMjIwICogc3gpO1xuICAgIGNvbnN0IGhHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGh4LCBoeSwgNCwgaHgsIGh5LCBoUmFkKTtcbiAgICBoR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMCwwLDAsMC45NSknKTtcbiAgICBoR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMCwwLDAsMC41NSknKTtcbiAgICBoR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoaHgsIGh5LCBoUmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIDIuIEVuZ2luZWVyIGluc3BlY3Rpb24gc3BvdGxpZ2h0IGFyb3VuZCBjdXJzb3IgLyBsYXN0IHRvdWNoXG4gICAgY29uc3QgcHggPSB0aGlzLnBvaW50ZXJTY3JlZW5YICogc3g7XG4gICAgY29uc3QgcHkgPSB0aGlzLnBvaW50ZXJTY3JlZW5ZICogc3k7XG4gICAgY29uc3QgcFJhZCA9IE1hdGgubWF4KDM2LCAxNTUgKiBzeCk7XG4gICAgY29uc3QgcEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQocHgsIHB5LCAyLCBweCwgcHksIHBSYWQpO1xuICAgIHBHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgwLDAsMCwwLjkpJyk7XG4gICAgcEdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsICdyZ2JhKDAsMCwwLDAuNCknKTtcbiAgICBwR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcEdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocHgsIHB5LCBwUmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLW92ZXInO1xuICAgIHRoaXMudHVubmVsQ2FudmFzVGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvdW50OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGlmICh0aGlzLnNwYXJrcy5sZW5ndGggPiA5MCkgYnJlYWs7XG4gICAgICBjb25zdCBhbmdsZSA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtTWF0aC5QSSAqIDAuOSwgLU1hdGguUEkgKiAwLjEpO1xuICAgICAgY29uc3Qgc3BlZWQgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oNjAsIDIyMCk7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGxpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI4LCAwLjY1KSxcbiAgICAgICAgbWF4TGlmZTogMC42NSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigyLjIsIDQuNSksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNwYXJrcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eSArPSAzODAgKiBkdDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdUZXh0KHg6IG51bWJlciwgeTogbnVtYmVyLCBtZXNzYWdlOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZC50ZXh0KHgsIHksIG1lc3NhZ2UsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcixcbiAgICAgIHN0cm9rZTogJyMwNjBjMTQnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOSk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdHh0LFxuICAgICAgeTogeSAtIDQyLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGF0dXNlczogU2VnbWVudFN0YXR1c1tdID0gdGhpcy5zZWdtZW50VmlzdWFscy5tYXAoKHYpID0+IHYuc3RhdGUuc3RhdHVzKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdodWQnLCB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgd29uOiB0aGlzLndvbixcbiAgICAgIHRpbWVyOiB0aGlzLnRpbWVyLFxuICAgICAgbWF4VGltZXI6IElOSVRJQUxfVElNRVJfU0VDLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgY3VycmVudFN0YXRpb246IHRoaXMuY3VycmVudFN0YXRpb24sXG4gICAgICB0b3RhbFN0YXRpb25zOiBUT1RBTF9TVEFUSU9OUyxcbiAgICAgIGFsaWduZWRDb3VudDogdGhpcy5hbGlnbmVkQ291bnQsXG4gICAgICBkZWxheWVkQ291bnQ6IHRoaXMuZGVsYXllZENvdW50LFxuICAgICAgc2VnbWVudFN0YXR1c2VzOiBzdGF0dXNlcyxcbiAgICAgIGluVHVubmVsOiB0aGlzLmluVHVubmVsLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8gPyB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA6IGZhbHNlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnJlY29yZHMuaGlnaFNjb3JlLFxuICAgICAgcnVuc0NsZWFyZWQ6IHRoaXMucmVjb3Jkcy5ydW5zQ2xlYXJlZCxcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB7IFRyYWNrU2VnbWVudERlZmluaXRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbi8qKlxuICogQ3VyYXRlZCBHcmFkZSA3XHUyMDEzOCBQYXJhbGxlbCBTdHJ1Y3R1cmUgY3VycmljdWx1bSBiYW5rLlxuICogQ292ZXJzOlxuICogIC0gTElTVDogcGFyYWxsZWwgZ2VydW5kcywgaW5maW5pdGl2ZXMsIGJhc2UgdmVyYnMsIGFuZCBhZGplY3RpdmVzIGluIHNlcmllc1xuICogIC0gQ09SUkVMQVRJVkU6IG5vdCBvbmx5Li4uYnV0IGFsc28sIGVpdGhlci4uLm9yLCBib3RoLi4uYW5kLCBuZWl0aGVyLi4ubm9yXG4gKiAgLSBDT01QQVJJU09OOiBtb3JlLi4udGhhbiwgcmF0aGVyIHRoYW4sIGFzLi4uYXNcbiAqXG4gKiBFYWNoIHNsb3QgaGFzIDMgb3B0aW9ucyB3aXRoIGNvbnNpc3RlbnQgYHNoYXBlSWRgOlxuICogIC0gMDogR2VydW5kIC8gLWluZyBmb3JtIChvciBBZGplY3RpdmUpXG4gKiAgLSAxOiBJbmZpbml0aXZlICh0byArIHZlcmIpXG4gKiAgLSAyOiBDbGF1c2UgLyBtaXNtYXRjaGVkIGZpbml0ZSB2ZXJiIGZvcm1cbiAqIFdoZW4gYWxsIHNsb3RzIGluIGEgc2VnbWVudCBoYXZlIGBzbG90SW5kZXggPT09IHNsb3QuY29ycmVjdEluZGV4YCwgdGhleSBzaGFyZVxuICogaWRlbnRpY2FsIGdyYW1tYXRpY2FsIHNoYXBlIGFuZCB0aGUgcmFpbCBsb2NrcyBpbnRvIHBhcmFsbGVsIHN5bW1ldHJ5LlxuICovXG5leHBvcnQgY29uc3QgU0VHTUVOVF9CQU5LOiBUcmFja1NlZ21lbnREZWZpbml0aW9uW10gPSBbXG4gIC8vIC0tLSBMSVNUUyAoNikgLS0tXG4gIHtcbiAgICBpZDogJ2xpc3QtaGlraW5nJyxcbiAgICBjYXRlZ29yeTogJ0xJU1QnLFxuICAgIHJ1bGVIaW50OiAnUGFyYWxsZWwgR2VydW5kcyAoLWluZyknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICdUaGUgY2x1YiBlbmpveXMgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdoaWtpbmcnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gaGlrZScsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0aGV5IGhpa2UnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzd2ltbWluZycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBzd2ltJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3dlIHN3aW0nLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgYW5kICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnYmlraW5nJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIGJpa2UnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnYmlrZXMnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAxLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJy4nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGlzdC1pbmZpbml0aXZlLWVuZ2luZWVycycsXG4gICAgY2F0ZWdvcnk6ICdMSVNUJyxcbiAgICBydWxlSGludDogJ1BhcmFsbGVsIEluZmluaXRpdmVzICh0byArIHZlcmIpJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnRW5naW5lZXJzIHBsYW4gJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdpbnNwZWN0aW5nJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIGluc3BlY3QnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnaW5zcGVjdGVkJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGluaXRpYWxJbmRleDogMSxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgcmFpbHMsICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnY2FsaWJyYXRpbmcnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gY2FsaWJyYXRlJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2NhbGlicmF0ZWQnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAxLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBzZW5zb3JzLCBhbmQgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICd0ZXN0aW5nJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHRlc3QnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndGVzdGVkJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgYnJha2VzLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsaXN0LWJhc2UtcGFzc2VuZ2VycycsXG4gICAgY2F0ZWdvcnk6ICdMSVNUJyxcbiAgICBydWxlSGludDogJ1BhcmFsbGVsIEJhc2UgVmVyYnMnLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICdQYXNzZW5nZXJzIG11c3QgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzY2FubmluZyBwYXNzZXMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gc2NhbiBwYXNzZXMnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnc2NhbiBwYXNzZXMnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMixcbiAgICAgICAgaW5pdGlhbEluZGV4OiAyLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzdG93aW5nIGJhZ3MnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gc3RvdyBiYWdzJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3N0b3cgYmFncycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAyLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDAsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLCBhbmQgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdob2xkaW5nIHJhaWxzJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIGhvbGQgcmFpbHMnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnaG9sZCByYWlscycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAyLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDIsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsaXN0LWFkamVjdGl2ZXMtdHJhaW4nLFxuICAgIGNhdGVnb3J5OiAnTElTVCcsXG4gICAgcnVsZUhpbnQ6ICdQYXJhbGxlbCBBZGplY3RpdmVzJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnVGhlIG5ldyBleHByZXNzIGxpbmUgaXMgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzd2lmdCcsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBiZSBzd2lmdCcsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdydW5zIHN3aWZ0bHknLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdxdWlldCcsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBzdGF5IHF1aWV0Jywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3N0YXlzIHF1aWV0bHknLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgYW5kICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAncmVsaWFibGUnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gcmVseSBvbicsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdydW5zIHJlbGlhYmx5Jywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMixcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpc3QtZ2VydW5kcy13ZWVrZW5kJyxcbiAgICBjYXRlZ29yeTogJ0xJU1QnLFxuICAgIHJ1bGVIaW50OiAnUGFyYWxsZWwgR2VydW5kcyAoLWluZyknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICdIZXIgaG9iYmllcyBpbmNsdWRlICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnc2tldGNoaW5nJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHNrZXRjaCcsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdza2V0Y2hlcycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLCAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ2NvZGluZycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBjb2RlJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2NvZGVzJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcsIGFuZCAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ3N0YXJnYXppbmcnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gc3RhcmdhemUnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnc3RhcmdhemVzJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpc3QtaW5maW5pdGl2ZXMtcGFyaycsXG4gICAgY2F0ZWdvcnk6ICdMSVNUJyxcbiAgICBydWxlSGludDogJ1BhcmFsbGVsIEluZmluaXRpdmVzICh0byArIHZlcmIpJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnVm9sdW50ZWVycyBhcnJpdmVkICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnY2xlYXJpbmcgdHJhaWxzJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIGNsZWFyIHRyYWlscycsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdjbGVhcmVkIHRyYWlscycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLCAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ3BsYW50aW5nIHRyZWVzJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHBsYW50IHRyZWVzJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3BsYW50ZWQgdHJlZXMnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAyLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgYW5kICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnZml4aW5nIHNpZ25zJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIGZpeCBzaWducycsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdmaXhlZCBzaWducycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIC0tLSBDT1JSRUxBVElWRSBDT05KVU5DVElPTlMgKDYpIC0tLVxuICB7XG4gICAgaWQ6ICdjb3JyLWVpdGhlci1vcicsXG4gICAgY2F0ZWdvcnk6ICdDT1JSRUxBVElWRScsXG4gICAgcnVsZUhpbnQ6ICdlaXRoZXIgLi4uIG9yJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnUmlkZXJzIG1heSBlaXRoZXIgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICd0YXBwaW5nIGEgY2FyZCcsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byB0YXAgYSBjYXJkJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RhcCBhIGNhcmQnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMixcbiAgICAgICAgaW5pdGlhbEluZGV4OiAyLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBvciAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ3NjYW5uaW5nIGEgcGhvbmUnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gc2NhbiBhIHBob25lJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3NjYW4gYSBwaG9uZScsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAyLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDAsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3JyLW5vdC1vbmx5LWJ1dC1hbHNvJyxcbiAgICBjYXRlZ29yeTogJ0NPUlJFTEFUSVZFJyxcbiAgICBydWxlSGludDogJ25vdCBvbmx5IC4uLiBidXQgYWxzbycsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ1NoZSBob3BlcyBub3Qgb25seSAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ2Rlc2lnbmluZyB0cmFpbnMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gZGVzaWduIHRyYWlucycsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdkZXNpZ25zIHRyYWlucycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGJ1dCBhbHNvICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnYnVpbGRpbmcgc3RhdGlvbnMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gYnVpbGQgc3RhdGlvbnMnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnYnVpbGRzIHN0YXRpb25zJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvcnItYm90aC1hbmQnLFxuICAgIGNhdGVnb3J5OiAnQ09SUkVMQVRJVkUnLFxuICAgIHJ1bGVIaW50OiAnYm90aCAuLi4gYW5kJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnVGhlIGNvbmR1Y3RvciBzdGF5ZWQgYm90aCAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ2NhbG0nLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gc3RheSBjYWxtJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2FjdGVkIGNhbG1seScsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDAsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGFuZCAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ2NsZWFyJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHNwZWFrIGNsZWFybHknLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnc3Bva2UgY2xlYXJseScsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDIsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3JyLW5laXRoZXItbm9yJyxcbiAgICBjYXRlZ29yeTogJ0NPUlJFTEFUSVZFJyxcbiAgICBydWxlSGludDogJ25laXRoZXIgLi4uIG5vcicsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ1RoZSBzdG9ybSBoYXJtZWQgbmVpdGhlciAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ3RoZSBzdGVlbCBiZWFtcycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBiZW5kIGJlYW1zJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2JlbmRpbmcgYmVhbXMnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBub3IgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICd0aGUgc2lnbmFsIHRvd2VycycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBkaW0gdG93ZXJzJywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2RpbW1pbmcgdG93ZXJzJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMixcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvcnItZWl0aGVyLWdlcnVuZCcsXG4gICAgY2F0ZWdvcnk6ICdDT1JSRUxBVElWRScsXG4gICAgcnVsZUhpbnQ6ICdlaXRoZXIgLi4uIG9yIChHZXJ1bmRzKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ0NvbW11dGVycyBlbmpveSBlaXRoZXIgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdyaWRpbmcgZXhwcmVzcycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byByaWRlIGV4cHJlc3MnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncmlkZSBleHByZXNzJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMSxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgb3IgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICd0YWtpbmcgdGhlIGZlcnJ5Jywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHRha2UgdGhlIGZlcnJ5Jywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3Rha2UgdGhlIGZlcnJ5Jywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvcnItbm90LW9ubHktYWRqJyxcbiAgICBjYXRlZ29yeTogJ0NPUlJFTEFUSVZFJyxcbiAgICBydWxlSGludDogJ25vdCBvbmx5IC4uLiBidXQgYWxzbycsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ1RoZSBncmlkIGlzIG5vdCBvbmx5ICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnc29sYXItcG93ZXJlZCcsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byB1c2Ugc29sYXInLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndXNlcyBzb2xhcicsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDAsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGJ1dCBhbHNvICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnemVyby1lbWlzc2lvbicsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBjdXQgc21va2UnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnY3V0cyBzbW9rZScsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDIsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIC0tLSBDT01QQVJJU09OUyAoNikgLS0tXG4gIHtcbiAgICBpZDogJ2NvbXAtcmVhZGluZy13YXRjaGluZycsXG4gICAgY2F0ZWdvcnk6ICdDT01QQVJJU09OJyxcbiAgICBydWxlSGludDogJ0NvbXBhcmlzb24gKG1vcmUgLi4uIHRoYW4pJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnTWF5YSBwcmVmZXJzICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAncmVhZGluZyBub3ZlbHMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gcmVhZCBub3ZlbHMnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncmVhZHMgbm92ZWxzJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgbW9yZSB0aGFuICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnd2F0Y2hpbmcgbW92aWVzJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHdhdGNoIG1vdmllcycsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICd3YXRjaGVzIG1vdmllcycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21wLXNhZmVyLWluZmluaXRpdmUnLFxuICAgIGNhdGVnb3J5OiAnQ09NUEFSSVNPTicsXG4gICAgcnVsZUhpbnQ6ICdDb21wYXJpc29uIChzYWZlciAuLi4gdGhhbiknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICdJdCBpcyBzYWZlciAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ3dhaXRpbmcgaGVyZScsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byB3YWl0IGhlcmUnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnd2FpdHMgaGVyZScsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIHRoYW4gJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdydXNoaW5nIGFoZWFkJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvIHJ1c2ggYWhlYWQnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncnVzaGVzIGFoZWFkJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGluaXRpYWxJbmRleDogMCxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcuJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbXAtYXMtYXMtZ2VydW5kJyxcbiAgICBjYXRlZ29yeTogJ0NPTVBBUklTT04nLFxuICAgIHJ1bGVIaW50OiAnQ29tcGFyaXNvbiAoYXMgLi4uIGFzKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJycgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnVHJhdmVsaW5nIGJ5IHJhaWwnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnVG8gdHJhdmVsIGJ5IHJhaWwnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnVHJhdmVsIGJ5IHJhaWwnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBpcyBhcyBzY2VuaWMgYXMgJyB9LFxuICAgICAge1xuICAgICAgICB0eXBlOiAnc2xvdCcsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzYWlsaW5nIHRoZSBiYXknLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gc2FpbCB0aGUgYmF5Jywgc2hhcGVJZDogMSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3NhaWwgdGhlIGJheScsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21wLXJhdGhlci10aGFuJyxcbiAgICBjYXRlZ29yeTogJ0NPTVBBUklTT04nLFxuICAgIHJ1bGVIaW50OiAnQ29tcGFyaXNvbiAocmF0aGVyIHRoYW4pJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnQ3Jld3MgcHJlZmVyICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnY2hlY2tpbmcgYm9sdHMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gY2hlY2sgYm9sdHMnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnY2hlY2sgYm9sdHMnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBlYXJseSByYXRoZXIgdGhhbiAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ2ZpeGluZyBkZWxheXMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gZml4IGRlbGF5cycsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdmaXggZGVsYXlzJywgc2hhcGVJZDogMiB9LFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGluaXRpYWxJbmRleDogMSxcbiAgICAgIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgbGF0ZS4nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29tcC1iZXR0ZXItaW5maW5pdGl2ZScsXG4gICAgY2F0ZWdvcnk6ICdDT01QQVJJU09OJyxcbiAgICBydWxlSGludDogJ0NvbXBhcmlzb24gKGJldHRlciAuLi4gdGhhbiknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ0FsaWduaW5nIHRyYWNrcycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICdUbyBhbGlnbiB0cmFja3MnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnQWxpZ25lZCB0cmFja3MnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAxLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBjbGVhbmx5IGlzIGJldHRlciB0aGFuICcgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAncGF0Y2hpbmcgcmFpbHMnLCBzaGFwZUlkOiAwIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndG8gcGF0Y2ggcmFpbHMnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncGF0Y2hlZCByYWlscycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDAsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnLicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21wLW1vcmUtcmVsaWFibGUnLFxuICAgIGNhdGVnb3J5OiAnQ09NUEFSSVNPTicsXG4gICAgcnVsZUhpbnQ6ICdDb21wYXJpc29uIChtb3JlIC4uLiB0aGFuKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJycgfSxcbiAgICAgIHtcbiAgICAgICAgdHlwZTogJ3Nsb3QnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnVGVzdGluZyBzaWduYWxzJywgc2hhcGVJZDogMCB9LFxuICAgICAgICAgIHsgdGV4dDogJ1RvIHRlc3Qgc2lnbmFscycsIHNoYXBlSWQ6IDEgfSxcbiAgICAgICAgICB7IHRleHQ6ICdUZXN0ZWQgc2lnbmFscycsIHNoYXBlSWQ6IDIgfSxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBpbml0aWFsSW5kZXg6IDEsXG4gICAgICB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGlzIG1vcmUgcmVsaWFibGUgdGhhbiAnIH0sXG4gICAgICB7XG4gICAgICAgIHR5cGU6ICdzbG90JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHsgdGV4dDogJ2d1ZXNzaW5nIHRpbWluZycsIHNoYXBlSWQ6IDAgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0byBndWVzcyB0aW1pbmcnLCBzaGFwZUlkOiAxIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnZ3Vlc3NlZCB0aW1pbmcnLCBzaGFwZUlkOiAyIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgaW5pdGlhbEluZGV4OiAwLFxuICAgICAgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJy4nIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmZ1bmN0aW9uIHNodWZmbGU8VD4oYXJyOiBUW10pOiBUW10ge1xuICBjb25zdCBjb3B5ID0gWy4uLmFycl07XG4gIGZvciAobGV0IGkgPSBjb3B5Lmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICBjb25zdCBqID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKGkgKyAxKSk7XG4gICAgW2NvcHlbaV0sIGNvcHlbal1dID0gW2NvcHlbal0sIGNvcHlbaV1dO1xuICB9XG4gIHJldHVybiBjb3B5O1xufVxuXG4vKipcbiAqIEJ1aWxkcyBhIGJhbGFuY2VkIDEwLXNlZ21lbnQgcm91dGUgbWl4aW5nIExpc3RzLCBDb3JyZWxhdGl2ZSBDb25qdW5jdGlvbnMsXG4gKiBhbmQgQ29tcGFyaXNvbnMgaW4gYW4gZXNjYWxhdGluZyBhcmMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFJvdXRlKHRvdGFsU2VnbWVudHMgPSAxMCk6IFRyYWNrU2VnbWVudERlZmluaXRpb25bXSB7XG4gIGNvbnN0IGxpc3RzID0gc2h1ZmZsZShTRUdNRU5UX0JBTksuZmlsdGVyKChzKSA9PiBzLmNhdGVnb3J5ID09PSAnTElTVCcpKTtcbiAgY29uc3QgY29ycmVsYXRpdmVzID0gc2h1ZmZsZShTRUdNRU5UX0JBTksuZmlsdGVyKChzKSA9PiBzLmNhdGVnb3J5ID09PSAnQ09SUkVMQVRJVkUnKSk7XG4gIGNvbnN0IGNvbXBhcmlzb25zID0gc2h1ZmZsZShTRUdNRU5UX0JBTksuZmlsdGVyKChzKSA9PiBzLmNhdGVnb3J5ID09PSAnQ09NUEFSSVNPTicpKTtcblxuICBjb25zdCBwaWNrZWQ6IFRyYWNrU2VnbWVudERlZmluaXRpb25bXSA9IFtdO1xuICAvLyBPcmRlcjogMiBMaXN0cyAtPiAxIENvcnJlbGF0aXZlIC0+IDEgQ29tcGFyaXNvbiAtPiByZXBlYXQgYmFsYW5jZWQgbWl4XG4gIGNvbnN0IGJ1Y2tldHMgPSBbbGlzdHMsIGxpc3RzLCBjb3JyZWxhdGl2ZXMsIGNvbXBhcmlzb25zLCBsaXN0cywgY29ycmVsYXRpdmVzLCBjb21wYXJpc29ucywgbGlzdHMsIGNvcnJlbGF0aXZlcywgY29tcGFyaXNvbnNdO1xuICBjb25zdCBjdXJzb3JzID0gbmV3IE1hcDxUcmFja1NlZ21lbnREZWZpbml0aW9uW10sIG51bWJlcj4oW1xuICAgIFtsaXN0cywgMF0sXG4gICAgW2NvcnJlbGF0aXZlcywgMF0sXG4gICAgW2NvbXBhcmlzb25zLCAwXSxcbiAgXSk7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3RhbFNlZ21lbnRzOyBpKyspIHtcbiAgICBjb25zdCBidWNrZXQgPSBidWNrZXRzW2kgJSBidWNrZXRzLmxlbmd0aF07XG4gICAgY29uc3QgaWR4ID0gY3Vyc29ycy5nZXQoYnVja2V0KSA/PyAwO1xuICAgIHBpY2tlZC5wdXNoKGJ1Y2tldFtpZHggJSBidWNrZXQubGVuZ3RoXSk7XG4gICAgY3Vyc29ycy5zZXQoYnVja2V0LCBpZHggKyAxKTtcbiAgfVxuICByZXR1cm4gcGlja2VkO1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFRyYW5zaXRBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMyxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGFyYWxsZWxfcmFpbF9hbGlnbmVyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3RyYW5zaXQubXAzJyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIGdldEJ1cygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCBjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcGxheVVpQ2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDk4MCwgbm93ICsgMC4wNTUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA3KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA4KTtcbiAgfVxuXG4gIHBsYXlTd2FwKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBiYXNlRnJlcXMgPSBbNDQwLCA1MjMuMjUsIDYyMi4yNV07XG4gICAgY29uc3QgZnJlcSA9IGJhc2VGcmVxc1tvcHRpb25JbmRleCAlIGJhc2VGcmVxcy5sZW5ndGhdO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAxLjE4LCBub3cgKyAwLjA2KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wOSk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjEpO1xuICB9XG5cbiAgcGxheUFsaWduKHN0cmVhazogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgc2VtaXRvbmVCb29zdCA9IE1hdGgubWluKHN0cmVhaywgNik7XG4gICAgY29uc3QgbXVsdCA9IE1hdGgucG93KDIsIHNlbWl0b25lQm9vc3QgLyAxMik7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcblxuICAgIG5vdGVzLmZvckVhY2goKG4sIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDQ1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpZHggPT09IG5vdGVzLmxlbmd0aCAtIDEgPyAndHJpYW5nbGUnIDogJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShuICogbXVsdCwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIHQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMjgpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjMpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVdob29zaCgpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IGJ1ZmZlclNpemUgPSBNYXRoLmZsb29yKGN0eC5zYW1wbGVSYXRlICogMC4zNSk7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogTWF0aC5zaW4oKGkgLyBidWZmZXJTaXplKSAqIE1hdGguUEkpO1xuICAgIH1cblxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZmZlcjtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMjAsIG5vdyk7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE2MDAsIG5vdyArIDAuMTgpO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1MjAsIG5vdyArIDAuMzQpO1xuICAgIGZpbHRlci5RLnZhbHVlID0gMS44O1xuXG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjQsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMzUpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gICAgbm9pc2Uuc3RvcChub3cgKyAwLjM2KTtcbiAgfVxuXG4gIHBsYXlEZXJhaWwoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBNZXRhbGxpYyBicmFrZSBzY3JlZWNoXG4gICAgY29uc3Qgb3NjMSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgb3NjMiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgc2NyZWVjaEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYzEudHlwZSA9ICdzYXd0b290aCc7XG4gICAgb3NjMi50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MxLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg5MjAsIG5vdyk7XG4gICAgb3NjMS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgyMTAsIG5vdyArIDAuNDgpO1xuICAgIG9zYzIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDk2NSwgbm93KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE4OCwgbm93ICsgMC40OCk7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTIwMCwgbm93KTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDIwLCBub3cgKyAwLjQ4KTtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDMuMDtcblxuICAgIHNjcmVlY2hHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yMiwgbm93KTtcbiAgICBzY3JlZWNoR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuNTIpO1xuXG4gICAgb3NjMS5jb25uZWN0KGZpbHRlcik7XG4gICAgb3NjMi5jb25uZWN0KGZpbHRlcik7XG4gICAgZmlsdGVyLmNvbm5lY3Qoc2NyZWVjaEdhaW4pO1xuICAgIHNjcmVlY2hHYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2MxLnN0YXJ0KG5vdyk7XG4gICAgb3NjMi5zdGFydChub3cpO1xuICAgIG9zYzEuc3RvcChub3cgKyAwLjU0KTtcbiAgICBvc2MyLnN0b3Aobm93ICsgMC41NCk7XG5cbiAgICAvLyBEb3VibGUgd2FybmluZyBhbGFybSBiZWVwXG4gICAgWzAsIDAuMThdLmZvckVhY2goKG9mZnNldCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIG9mZnNldDtcbiAgICAgIGNvbnN0IGFsYXJtID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGFHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGFsYXJtLnR5cGUgPSAnc3F1YXJlJztcbiAgICAgIGFsYXJtLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMTAsIHQpO1xuICAgICAgYUdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjExLCB0KTtcbiAgICAgIGFHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTIpO1xuICAgICAgYWxhcm0uY29ubmVjdChhR2Fpbik7XG4gICAgICBhR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBhbGFybS5zdGFydCh0KTtcbiAgICAgIGFsYXJtLnN0b3AodCArIDAuMTMpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVR1bm5lbEVudGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxMTUsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDcyLCBub3cgKyAwLjU1KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjIsIG5vdyArIDAuMTIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjY1KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjY4KTtcbiAgfVxuXG4gIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGZhbmZhcmUgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41LCAxMzE4LjVdO1xuICAgIGZhbmZhcmUuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjA4NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMiwgdCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjUpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjUyKTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFszOTIuMCwgMzQ5LjIzLCAzMTEuMTMsIDI2MS42M107XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGkgKiAwLjEzO1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjM1KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4zOCk7XG4gICAgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3BhcmFsbGVsX3JhaWxfcmVjb3Jkc192MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgcnVuc0NsZWFyZWQ6IDAsXG4gIGJlc3RUaW1lTGVmdDogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUmVjb3JkcygpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihyYXcuaGlnaFNjb3JlIGFzIG51bWJlcikpIDogMCxcbiAgICBydW5zQ2xlYXJlZDogTnVtYmVyLmlzRmluaXRlKHJhdy5ydW5zQ2xlYXJlZCkgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHJhdy5ydW5zQ2xlYXJlZCBhcyBudW1iZXIpKSA6IDAsXG4gICAgYmVzdFRpbWVMZWZ0OiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RUaW1lTGVmdCkgPyBNYXRoLm1heCgwLCByYXcuYmVzdFRpbWVMZWZ0IGFzIG51bWJlcikgOiAwLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcGVyc2lzdFJ1blJlY29yZHMoXG4gIGN1cnJlbnQ6IFNhdmVEYXRhLFxuICBzY29yZTogbnVtYmVyLFxuICB3b246IGJvb2xlYW4sXG4gIHRpbWVMZWZ0OiBudW1iZXIsXG4pOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IG5leHQ6IFNhdmVEYXRhID0ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBNYXRoLm1heChjdXJyZW50LmhpZ2hTY29yZSwgTWF0aC5mbG9vcihzY29yZSkpLFxuICAgIHJ1bnNDbGVhcmVkOiBjdXJyZW50LnJ1bnNDbGVhcmVkICsgKHdvbiA/IDEgOiAwKSxcbiAgICBiZXN0VGltZUxlZnQ6IHdvbiA/IE1hdGgubWF4KGN1cnJlbnQuYmVzdFRpbWVMZWZ0LCBNYXRoLnJvdW5kKHRpbWVMZWZ0ICogMTApIC8gMTApIDogY3VycmVudC5iZXN0VGltZUxlZnQsXG4gIH07XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgbmV4dCk7XG4gIHJldHVybiBuZXh0O1xufVxuIiwgImltcG9ydCB7IEh1ZFNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUGxheUFnYWluOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdW1lOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnRGcm9tUGF1c2U6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRGb290ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZvb3RlcicpITtcbiAgcHJpdmF0ZSByZWFkb25seSBjb250cm9sSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWhpbnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGltZXJQbGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aW1lci1wbGF0ZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSB0aW1lclZhbHVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGF0aW9uVmFsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YXRpb24nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhdGlvblRyYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXRpb24tdHJhY2snKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2NvcmVWYWx1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RyZWFrVmFsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuUGF1c2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhdXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZVJlY29yZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1yZWNvcmQnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBwYXVzZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGF1c2Utb3ZlcmxheScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5SZXN1bWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3VtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlc3RhcnRQYXVzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydC1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc3VtbWFyeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bW1hcnlCYWRnZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1iYWRnZS10ZXh0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bW1hcnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpdGxlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bW1hcnlTdWJ0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN1YnRpdGxlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXRBbGlnbmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYWxpZ25lZCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGF0U3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc3RyZWFrJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXRUaW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtdGltZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdW1tYXJ5UmVjb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktcmVjb3JkJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blBsYXlBZ2FpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3RhdGlvbk5vZGVzOiBIVE1MRGl2RWxlbWVudFtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLnVwZGF0ZURldmljZUhpbnQoKTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TdGFydCgpKTtcbiAgICB0aGlzLmJ0blBsYXlBZ2Fpbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vblBsYXlBZ2FpbigpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVQYXVzZSgpKTtcbiAgICB0aGlzLmJ0blJlc3VtZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vblJlc3VtZSgpKTtcbiAgICB0aGlzLmJ0blJlc3RhcnRQYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vblJlc3RhcnRGcm9tUGF1c2UoKSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dCBvbiB0aXRsZS9zdW1tYXJ5IHNjcmVlbnNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgIT09ICdFbnRlcicgJiYgZS5rZXkgIT09ICcgJykgcmV0dXJuO1xuICAgICAgaWYgKCF0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpICYmICF0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgY2FsbGJhY2tzLm9uU3RhcnQoKTtcbiAgICAgIH0gZWxzZSBpZiAoIXRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNhbGxiYWNrcy5vblBsYXlBZ2FpbigpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlSGludCgpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIHRoaXMuY29udHJvbEhpbnQudGV4dENvbnRlbnQgPSBpc1RvdWNoXG4gICAgICA/ICdUYXAgYW55IHBocmFzZSBvbiB0aGUgYXBwcm9hY2hpbmcgdHJhY2sgdG8gY3ljbGUgaXRzIGZvcm0gdW50aWwgYWxsIHNsb3RzIG1hdGNoLidcbiAgICAgIDogJ0NsaWNrIGFueSBwaHJhc2UgKG9yIHByZXNzIDFcdTIwMTMzIC8gU3BhY2UpIHRvIGN5Y2xlIGl0cyBmb3JtIHVudGlsIGFsbCBzbG90cyBtYXRjaC4nO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzbmFwOiBIdWRTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHNuYXAuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgY29uc3QgaXNQYXVzZWQgPSBzbmFwLnNjcmVlbiA9PT0gJ3BhdXNlZCc7XG4gICAgY29uc3QgaXNUaXRsZSA9IHNuYXAuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzT3ZlciA9IHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMucGF1c2VPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BhdXNlZCk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNPdmVyKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZEZvb3Rlci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcblxuICAgIC8vIFRpbWVyXG4gICAgdGhpcy50aW1lclZhbHVlLnRleHRDb250ZW50ID0gYCR7c25hcC50aW1lci50b0ZpeGVkKDEpfXNgO1xuICAgIHRoaXMudGltZXJQbGF0ZS5jbGFzc0xpc3QudG9nZ2xlKCd0aW1lci1kYW5nZXInLCBzbmFwLnRpbWVyIDw9IDEyKTtcbiAgICB0aGlzLnRpbWVyUGxhdGUuY2xhc3NMaXN0LnRvZ2dsZSgndGltZXItd2FybicsIHNuYXAudGltZXIgPiAxMiAmJiBzbmFwLnRpbWVyIDw9IDI1KTtcblxuICAgIC8vIFN0YXRpb24gcHJvZ3Jlc3NcbiAgICB0aGlzLnN0YXRpb25WYWx1ZS50ZXh0Q29udGVudCA9IGAke3NuYXAuY3VycmVudFN0YXRpb259IC8gJHtzbmFwLnRvdGFsU3RhdGlvbnN9YDtcbiAgICBpZiAodGhpcy5zdGF0aW9uTm9kZXMubGVuZ3RoICE9PSBzbmFwLnRvdGFsU3RhdGlvbnMpIHtcbiAgICAgIHRoaXMuc3RhdGlvblRyYWNrLmlubmVySFRNTCA9ICcnO1xuICAgICAgdGhpcy5zdGF0aW9uTm9kZXMgPSBbXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc25hcC50b3RhbFN0YXRpb25zOyBpKyspIHtcbiAgICAgICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBub2RlLmNsYXNzTmFtZSA9ICdzdGF0aW9uLW5vZGUnO1xuICAgICAgICB0aGlzLnN0YXRpb25UcmFjay5hcHBlbmRDaGlsZChub2RlKTtcbiAgICAgICAgdGhpcy5zdGF0aW9uTm9kZXMucHVzaChub2RlKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zdGF0aW9uTm9kZXMuZm9yRWFjaCgobm9kZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzdGF0dXMgPSBzbmFwLnNlZ21lbnRTdGF0dXNlc1tpZHhdID8/ICd1cGNvbWluZyc7XG4gICAgICBub2RlLmNsYXNzTmFtZSA9ICdzdGF0aW9uLW5vZGUnO1xuICAgICAgaWYgKHN0YXR1cyA9PT0gJ2FsaWduZWQnKSB7XG4gICAgICAgIG5vZGUuY2xhc3NMaXN0LmFkZCgnYWxpZ25lZCcpO1xuICAgICAgfSBlbHNlIGlmIChzdGF0dXMgPT09ICdkZWxheWVkJykge1xuICAgICAgICBub2RlLmNsYXNzTGlzdC5hZGQoJ2RlbGF5ZWQnKTtcbiAgICAgIH0gZWxzZSBpZiAoaWR4ID09PSBzbmFwLmN1cnJlbnRTdGF0aW9uIC0gMSAmJiBpc1BsYXlpbmcpIHtcbiAgICAgICAgbm9kZS5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFNjb3JlLCBzdHJlYWssIG11dGVcbiAgICB0aGlzLnNjb3JlVmFsdWUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgdGhpcy5zdHJlYWtWYWx1ZS50ZXh0Q29udGVudCA9IGB4JHtzbmFwLnN0cmVha31gO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHNuYXAubXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IGlzUGF1c2VkID8gJ1JFU1VNRScgOiAnUEFVU0UnO1xuXG4gICAgLy8gVGl0bGUgcmVjb3Jkc1xuICAgIHRoaXMudGl0bGVSZWNvcmQuaW5uZXJIVE1MID0gYEJFU1QgU0NPUkU6IDxzdHJvbmc+JHtzbmFwLmhpZ2hTY29yZX08L3N0cm9uZz4gJm5ic3A7fCZuYnNwOyBST1VURVMgQ0xFQVJFRDogPHN0cm9uZz4ke3NuYXAucnVuc0NsZWFyZWR9PC9zdHJvbmc+YDtcblxuICAgIC8vIFN1bW1hcnkgY2FyZFxuICAgIGlmIChpc092ZXIpIHtcbiAgICAgIGlmIChzbmFwLndvbikge1xuICAgICAgICB0aGlzLnN1bW1hcnlCYWRnZVRleHQudGV4dENvbnRlbnQgPSAnVEVSTUlOQUwgQVJSSVZBTCAvLyBPTiBTQ0hFRFVMRSc7XG4gICAgICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gJ1JvdXRlIENvbXBsZXRlJztcbiAgICAgICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgICAgIHNuYXAuZGVsYXllZENvdW50ID09PSAwXG4gICAgICAgICAgICA/ICdGbGF3bGVzcyBzeW50YWN0aWMgZW5naW5lZXJpbmchIEV2ZXJ5IHJhaWwgc2VnbWVudCBsb2NrZWQgaW50byBwZXJmZWN0IHBhcmFsbGVsIHN5bW1ldHJ5LidcbiAgICAgICAgICAgIDogYE1vbm9yYWlsIHJlYWNoZWQgdGhlIHRlcm1pbmFsIHdpdGggJHtzbmFwLmFsaWduZWRDb3VudH0gb2YgJHtzbmFwLnRvdGFsU3RhdGlvbnN9IHNlZ21lbnRzIGFsaWduZWQgc21vb3RobHkuYDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3VtbWFyeUJhZGdlVGV4dC50ZXh0Q29udGVudCA9ICdTRVJWSUNFIEhBTFRFRCAvLyBTQ0hFRFVMRSBFWFBJUkVEJztcbiAgICAgICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSAnVGltZSBFeHBpcmVkJztcbiAgICAgICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdEZXJhaWxlZCBkZWxheXMgcmFuIGRvd24gdGhlIHJvdXRlIGNsb2NrLiBTcG90IG1pc21hdGNoZWQgZ2VydW5kcywgaW5maW5pdGl2ZXMsIGFuZCBjbGF1c2VzIGZhc3RlciBvbiB0aGUgbmV4dCBydW4hJztcbiAgICAgIH1cblxuICAgICAgdGhpcy5zdGF0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICB0aGlzLnN0YXRBbGlnbmVkLnRleHRDb250ZW50ID0gYCR7c25hcC5hbGlnbmVkQ291bnR9IC8gJHtzbmFwLnRvdGFsU3RhdGlvbnN9YDtcbiAgICAgIHRoaXMuc3RhdFN0cmVhay50ZXh0Q29udGVudCA9IGB4JHtzbmFwLmJlc3RTdHJlYWt9YDtcbiAgICAgIHRoaXMuc3RhdFRpbWUudGV4dENvbnRlbnQgPSBgJHtzbmFwLnRpbWVyLnRvRml4ZWQoMSl9c2A7XG4gICAgICB0aGlzLnN1bW1hcnlSZWNvcmQuaW5uZXJIVE1MID0gYEhJR0ggU0NPUkU6IDxzdHJvbmc+JHtNYXRoLm1heChzbmFwLmhpZ2hTY29yZSwgc25hcC5zY29yZSl9PC9zdHJvbmc+YDtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFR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LFdBQVc7QUFFakIsY0FBTSxjQUFjLE9BQU87QUFBQSxNQUM3QjtBQUFBLE1BQ0EsZUFBZSxNQUFNLE1BQU0sWUFBWTtBQUFBLE1BQ3ZDLFVBQVUsTUFBTSxNQUFNLFdBQVc7QUFBQSxNQUNqQyxvQkFBb0IsTUFBTSxNQUFNLFlBQVk7QUFBQSxJQUM5QyxDQUFDO0FBRUQsVUFBTSxJQUFJLEdBQUcsU0FBUyxNQUFNO0FBQzFCLFVBQUksU0FBUztBQUFBLElBQ2YsQ0FBQztBQUVELFVBQU0sSUFBSSxHQUFHLE9BQU8sQ0FBQyxhQUFhO0FBQ2hDLFVBQUksT0FBTyxRQUFRO0FBQUEsSUFDckIsQ0FBQztBQUVELFVBQU0sSUFBSSxHQUFHLFlBQVksT0FBTyxFQUFFLE9BQU8sS0FBSyxTQUFTLE1BQU07QUFDM0QsZ0JBQVUsTUFBTSxrQkFBa0IsU0FBUyxPQUFPLEtBQUssUUFBUTtBQUMvRCxZQUFNLGNBQWMsT0FBTztBQUFBLElBQzdCLENBQUM7QUFFRCxVQUFNLFNBQXVDO0FBQUEsTUFDM0MsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsV0FBVztBQUFBLFFBQ1QsVUFBVSxDQUFDLFNBQVM7QUFDbEIseUNBQStCLElBQUk7QUFDbkMsZ0JBQU0sU0FBUyxLQUFLO0FBQ3BCLGNBQUksUUFBUTtBQUNWLG1CQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ2pELGdCQUFFLGVBQWU7QUFBQSxZQUNuQixDQUFDO0FBQUEsVUFDSDtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxPQUFPLENBQUMsS0FBSztBQUFBLElBQ2Y7QUFFQSxRQUFJLGVBQUFBLFFBQU8sS0FBSyxNQUFNO0FBR3RCLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxNQUFNLGVBQWU7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLElBQUksT0FBTztBQUFBLE1BQ25CO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxVQUFVO0FBQUEsTUFDbEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxjQUFNLFdBQVc7QUFBQSxNQUNuQjtBQUFBLE1BQ0EsV0FBVztBQUNULGNBQU0sWUFBWTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxtQkFBbUI7QUFDakIsZUFBTyxNQUFNLGlCQUFpQjtBQUFBLE1BQ2hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
