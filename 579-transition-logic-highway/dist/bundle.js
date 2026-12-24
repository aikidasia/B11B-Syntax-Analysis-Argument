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

  // ../tmp/pf-build-phaser-shim-UM7pQ9/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-UM7pQ9/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/HighwayScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/types.ts
  var CATEGORY_META = {
    addition: {
      id: "addition",
      label: "Addition",
      shortLabel: "Addition",
      symbol: "\uFF0B",
      colorHex: "#0d9488",
      colorNum: 889992,
      lightBg: "#e6f7f5",
      carSprite: "car_teal"
    },
    contrast: {
      id: "contrast",
      label: "Contrast",
      shortLabel: "Contrast",
      symbol: "\u21C4",
      colorHex: "#ea580c",
      colorNum: 15357964,
      lightBg: "#fff1e6",
      carSprite: "car_coral"
    },
    cause_effect: {
      id: "cause_effect",
      label: "Cause / Effect",
      shortLabel: "Cause/Effect",
      symbol: "\u2794",
      colorHex: "#7c3aed",
      colorNum: 8141549,
      lightBg: "#f3ecff",
      carSprite: "car_purple"
    },
    example: {
      id: "example",
      label: "Example",
      shortLabel: "Example",
      symbol: "\u25CE",
      colorHex: "#16a34a",
      colorNum: 1483594,
      lightBg: "#eaf9ef",
      carSprite: "car_green"
    },
    concession: {
      id: "concession",
      label: "Concession",
      shortLabel: "Concession",
      symbol: "\u2934",
      colorHex: "#d97706",
      colorNum: 14251782,
      lightBg: "#fef6e4",
      carSprite: "car_amber"
    }
  };

  // src/scenes/HighwayScene.ts
  var CAR_KEYS = ["car_teal", "car_coral", "car_purple", "car_green", "car_amber"];
  var HighwayScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    backdrop;
    roadGraphics;
    bridgeContainer;
    bridgeDeckRect;
    bridgeBorderRect;
    bridgeStripeGraphics;
    bridgeLabel;
    gapPulseGraphics;
    rampLeftLabel;
    rampRightLabel;
    uturnLabel;
    vehicles = [];
    roadblock = null;
    spawnTimer = 0;
    gapPulsePhase = 0;
    // Layout geometry computed on resize
    roadY = 360;
    roadHeight = 168;
    laneSpacing = 52;
    gapLeftX = 520;
    gapRightX = 760;
    gapCenterX = 640;
    uturnRadius = 72;
    // Gameplay visual state
    demoMode = true;
    bridgeOpen = true;
    bridgeColor = 889992;
    surgeTimer = 0;
    pendingSurgeCallback = false;
    roadblockScheduleTimer = -1;
    pendingRoadblockText = "";
    constructor() {
      super("HighwayScene");
    }
    preload() {
      this.load.image("highway_backdrop", "assets/backgrounds/highway_backdrop.png");
      this.load.image("car_teal", "assets/sprites/car_teal.png");
      this.load.image("car_coral", "assets/sprites/car_coral.png");
      this.load.image("car_purple", "assets/sprites/car_purple.png");
      this.load.image("car_green", "assets/sprites/car_green.png");
      this.load.image("car_amber", "assets/sprites/car_amber.png");
      this.load.image("roadblock_hazard", "assets/sprites/roadblock_hazard.png");
    }
    create() {
      this.vehicles = [];
      this.roadblock = null;
      this.spawnTimer = 0;
      this.gapPulsePhase = 0;
      this.demoMode = true;
      this.bridgeOpen = true;
      this.surgeTimer = 0;
      this.pendingSurgeCallback = false;
      this.roadblockScheduleTimer = -1;
      if (!this.textures.exists("particle_dot")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        g.fillCircle(8, 8, 8);
        g.generateTexture("particle_dot", 16, 16);
        g.destroy();
      }
      const { width, height } = this.scale;
      this.backdrop = this.add.tileSprite(0, 0, width, height, "highway_backdrop").setOrigin(0, 0);
      this.backdrop.setAlpha(0.95);
      this.roadGraphics = this.add.graphics();
      this.gapPulseGraphics = this.add.graphics();
      const labelStyle = {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f8fafc",
        backgroundColor: "#1e293b",
        padding: { x: 8, y: 3 }
      };
      this.rampLeftLabel = this.add.text(0, 0, "P1 EXIT RAMP  \u25B6", labelStyle).setOrigin(1, 0.5).setDepth(5);
      this.rampRightLabel = this.add.text(0, 0, "\u25B6  P2 ENTRY RAMP", labelStyle).setOrigin(0, 0.5).setDepth(5);
      this.uturnLabel = this.add.text(0, 0, "\u21BA LOGICAL U-TURN LOOP", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#991b1b",
        backgroundColor: "#fee2e2",
        padding: { x: 7, y: 2 }
      }).setOrigin(0.5, 0.5).setDepth(5);
      this.bridgeContainer = this.add.container(0, 0).setDepth(6);
      this.bridgeBorderRect = this.add.rectangle(0, 0, 220, 164, 889992, 1);
      this.bridgeDeckRect = this.add.rectangle(0, 0, 212, 152, 2503751, 1);
      this.bridgeStripeGraphics = this.add.graphics();
      this.bridgeLabel = this.add.text(0, 0, "; moreover,", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#0d9488",
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5, 0.5);
      this.bridgeContainer.add([
        this.bridgeBorderRect,
        this.bridgeDeckRect,
        this.bridgeStripeGraphics,
        this.bridgeLabel
      ]);
      this.layoutScene(width, height);
      this.setDemoMode(true);
      for (let i = 0; i < 6; i++) {
        this.spawnVehicle(i % 3, width / 6 * i + 40);
      }
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.bus.emit("scene-ready");
    }
    handleResize(gameSize) {
      this.layoutScene(gameSize.width, gameSize.height);
    }
    layoutScene(width, height) {
      this.backdrop.setSize(width, height);
      const scaleBg = Math.max(width / 2048, height / 1024, 0.75);
      this.backdrop.setTileScale(scaleBg, scaleBg);
      const compact = height < 460;
      this.roadY = compact ? Math.round(height * 0.54) : Math.round(height * 0.53);
      this.roadHeight = compact ? 114 : Math.min(168, Math.max(126, Math.round(height * 0.23)));
      this.laneSpacing = this.roadHeight / 3;
      const gapWidth = Math.min(250, Math.max(150, Math.round(width * 0.2)));
      this.gapCenterX = Math.round(width * 0.5);
      this.gapLeftX = this.gapCenterX - Math.round(gapWidth / 2);
      this.gapRightX = this.gapCenterX + Math.round(gapWidth / 2);
      this.uturnRadius = compact ? 42 : Math.min(72, Math.max(48, Math.round(height * 0.095)));
      this.drawHighwayGeometry(width);
      this.rampLeftLabel.setPosition(this.gapLeftX - 12, this.roadY - this.roadHeight / 2 - 14);
      this.rampRightLabel.setPosition(this.gapRightX + 12, this.roadY - this.roadHeight / 2 - 14);
      this.uturnLabel.setPosition(
        this.gapLeftX - 16,
        this.roadY + this.roadHeight / 2 + this.uturnRadius + (compact ? 12 : 16)
      );
      this.bridgeContainer.setPosition(this.gapCenterX, this.roadY);
      this.bridgeBorderRect.setSize(gapWidth + 8, this.roadHeight + 10);
      this.bridgeDeckRect.setSize(gapWidth - 4, this.roadHeight - 4);
      this.bridgeLabel.setFontSize(compact ? "13px" : "16px");
      this.bridgeLabel.setPosition(0, -(this.roadHeight / 2) - (compact ? 12 : 14));
      this.redrawBridgeStripes(gapWidth - 8);
      for (const v of this.vehicles) {
        if (v.state !== "uturn" && v.state !== "returning") {
          v.sprite.y = this.getLaneY(v.lane);
        }
        const carScale = this.getCarScale();
        v.sprite.setScale(carScale);
      }
      if (this.roadblock) {
        this.roadblock.x = this.gapLeftX - Math.min(180, Math.max(95, width * 0.14));
        this.roadblock.y = this.getLaneY(this.roadblock.lane);
        this.roadblock.container.setPosition(this.roadblock.x, this.roadblock.y);
        const rbScale = this.getRoadblockScale();
        this.roadblock.sprite.setScale(rbScale);
      }
    }
    drawHighwayGeometry(width) {
      const g = this.roadGraphics;
      g.clear();
      const topY = this.roadY - this.roadHeight / 2;
      const botY = this.roadY + this.roadHeight / 2;
      const loopCenterX = this.gapLeftX - 18;
      const loopCenterY = botY + 10;
      const outerR = this.uturnRadius + 16;
      const innerR = Math.max(18, this.uturnRadius - 18);
      g.lineStyle(outerR - innerR, 3359061, 0.92);
      g.beginPath();
      g.arc(loopCenterX, loopCenterY, (outerR + innerR) / 2, 0, Math.PI, false);
      g.strokePath();
      g.lineStyle(3, 16281969, 0.75);
      g.beginPath();
      g.arc(loopCenterX, loopCenterY, outerR, 0, Math.PI, false);
      g.strokePath();
      g.lineStyle(2, 16707722, 0.75);
      const midR = (outerR + innerR) / 2;
      for (let deg = 12; deg < 170; deg += 22) {
        const a1 = import_phaser.default.Math.DegToRad(deg);
        const a2 = import_phaser.default.Math.DegToRad(deg + 10);
        g.beginPath();
        g.arc(loopCenterX, loopCenterY, midR, a1, a2, false);
        g.strokePath();
      }
      g.fillStyle(13358561, 0.75);
      g.fillRect(this.gapLeftX, topY - 4, this.gapRightX - this.gapLeftX, this.roadHeight + 8);
      g.lineStyle(2, 6583435, 0.6);
      g.strokeRect(this.gapLeftX, topY - 4, this.gapRightX - this.gapLeftX, this.roadHeight + 8);
      const drawRoadSegment = (x0, segW) => {
        g.fillStyle(988970, 0.16);
        g.fillRect(x0, topY + 6, segW, this.roadHeight + 4);
        g.fillStyle(14870768, 1);
        g.fillRect(x0, topY - 5, segW, this.roadHeight + 10);
        g.fillStyle(1976635, 1);
        g.fillRect(x0, topY, segW, this.roadHeight);
        g.fillStyle(16317180, 0.85);
        g.fillRect(x0, topY + 3, segW, 2);
        g.fillRect(x0, botY - 5, segW, 2);
        g.fillStyle(16498468, 0.85);
        for (let laneDiv = 1; laneDiv <= 2; laneDiv++) {
          const ly = topY + laneDiv * this.laneSpacing;
          for (let dx = x0 + 12; dx < x0 + segW - 18; dx += 36) {
            g.fillRect(dx, ly - 1.5, 20, 3);
          }
        }
        g.fillStyle(4674921, 0.6);
        for (let lane = 0; lane < 3; lane++) {
          const cy = this.getLaneY(lane);
          for (let cx = x0 + 60; cx < x0 + segW - 40; cx += 150) {
            g.fillTriangle(cx, cy - 6, cx + 10, cy, cx, cy + 6);
          }
        }
      };
      drawRoadSegment(0, this.gapLeftX);
      drawRoadSegment(this.gapRightX, width - this.gapRightX);
      g.fillStyle(2450411, 1);
      g.fillRect(this.gapLeftX - 5, topY - 6, 6, this.roadHeight + 12);
      g.fillStyle(1013358, 1);
      g.fillRect(this.gapRightX - 1, topY - 6, 6, this.roadHeight + 12);
    }
    redrawBridgeStripes(innerWidth) {
      const g = this.bridgeStripeGraphics;
      g.clear();
      g.fillStyle(16317180, 0.55);
      const halfH = this.roadHeight / 2;
      for (let laneDiv = 1; laneDiv <= 2; laneDiv++) {
        const ly = -halfH + laneDiv * this.laneSpacing;
        for (let dx = -innerWidth / 2 + 10; dx < innerWidth / 2 - 14; dx += 28) {
          g.fillRect(dx, ly - 1, 14, 2);
        }
      }
    }
    getLaneY(lane) {
      const topY = this.roadY - this.roadHeight / 2;
      return topY + (lane + 0.5) * this.laneSpacing;
    }
    getCarScale() {
      const targetCarHeight = this.laneSpacing * 0.62;
      return import_phaser.default.Math.Clamp(targetCarHeight / 148, 0.14, 0.34);
    }
    getRoadblockScale() {
      const targetH = this.laneSpacing * 0.78;
      return import_phaser.default.Math.Clamp(targetH / 92, 0.24, 0.56);
    }
    setDemoMode(enabled) {
      this.demoMode = enabled;
      if (enabled) {
        this.bridgeOpen = true;
        this.bridgeColor = 889992;
        this.bridgeBorderRect.setFillStyle(889992, 1);
        this.bridgeLabel.setText("; moreover,").setBackgroundColor("#0d9488");
        this.bridgeContainer.setVisible(true).setAlpha(1).setScale(1);
        this.clearRoadblock(false);
      }
    }
    prepareRound(hasRoadblock, roadblockExample) {
      this.demoMode = false;
      this.bridgeOpen = false;
      this.pendingSurgeCallback = false;
      this.surgeTimer = 0;
      this.bridgeContainer.setVisible(false);
      this.clearRoadblock(false);
      for (const v of this.vehicles) {
        if (v.sprite.x >= this.gapLeftX - 30 && v.sprite.x <= this.gapRightX + 16) {
          v.sprite.x = this.gapRightX + 36;
          v.state = "driving";
        }
      }
      if (hasRoadblock) {
        this.roadblockScheduleTimer = 1.6;
        this.pendingRoadblockText = roadblockExample || "Dangling Modifier Roadblock!";
      } else {
        this.roadblockScheduleTimer = -1;
      }
    }
    placeCorrectBridge(category, phrase) {
      const meta = CATEGORY_META[category];
      this.bridgeColor = meta.colorNum;
      this.bridgeOpen = true;
      this.bridgeBorderRect.setFillStyle(meta.colorNum, 1);
      this.bridgeLabel.setText(phrase).setBackgroundColor(meta.colorHex);
      this.bridgeContainer.setVisible(true).setAlpha(1).setScale(0.75);
      this.tweens.add({
        targets: this.bridgeContainer,
        scaleX: 1,
        scaleY: 1,
        duration: 240,
        ease: "Back.easeOut"
      });
      const emitter = this.add.particles(this.gapCenterX, this.roadY, "particle_dot", {
        speed: { min: 70, max: 210 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 520,
        tint: [meta.colorNum, 16777215, 16498468],
        quantity: 22,
        emitting: false
      }).setDepth(12);
      emitter.explode(22);
      this.time.delayedCall(600, () => emitter.destroy());
      for (const v of this.vehicles) {
        if (v.state === "waiting" || v.state === "driving") {
          v.state = "surging";
          v.speed = v.baseSpeed * 1.95;
        }
      }
      if (this.roadblock) {
        this.clearRoadblock(false);
      }
      this.surgeTimer = 1.35;
      this.pendingSurgeCallback = true;
    }
    triggerWrongBridge(phrase) {
      this.bridgeOpen = false;
      this.bridgeBorderRect.setFillStyle(14427686, 1);
      this.bridgeLabel.setText(phrase).setBackgroundColor("#dc2626");
      this.bridgeContainer.setVisible(true).setAlpha(0.95).setScale(1);
      this.tweens.add({
        targets: this.bridgeContainer,
        x: this.gapCenterX + 8,
        duration: 55,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          this.bridgeContainer.setPosition(this.gapCenterX, this.roadY);
          this.tweens.add({
            targets: this.bridgeContainer,
            alpha: 0,
            duration: 320,
            delay: 350,
            onComplete: () => {
              if (!this.bridgeOpen) {
                this.bridgeContainer.setVisible(false).setAlpha(1);
              }
            }
          });
        }
      });
      let diverted = 0;
      const sorted = [...this.vehicles].sort((a, b) => b.sprite.x - a.sprite.x);
      for (const v of sorted) {
        if ((v.state === "waiting" || v.state === "driving") && v.sprite.x > this.gapLeftX - 240 && v.sprite.x < this.gapLeftX + 10) {
          v.state = "uturn";
          v.uturnProgress = 0;
          v.uturnStartY = v.sprite.y;
          diverted++;
          if (diverted >= 3) break;
        }
      }
      if (diverted === 0) {
        const car = this.spawnVehicle(2, this.gapLeftX - 28);
        car.state = "uturn";
        car.uturnProgress = 0;
        car.uturnStartY = car.sprite.y;
      }
    }
    spawnRoadblock(exampleText) {
      if (this.roadblock || this.demoMode || this.bridgeOpen) return;
      const lane = import_phaser.default.Math.Between(0, 2);
      const x = this.gapLeftX - Math.min(180, Math.max(95, this.scale.width * 0.14));
      const y = this.getLaneY(lane);
      const container = this.add.container(x, y).setDepth(9);
      const ring = this.add.circle(0, 0, Math.max(28, this.laneSpacing * 0.54), 14427686, 0.22);
      ring.setStrokeStyle(3, 14427686, 0.9);
      const sprite = this.add.image(0, 0, "roadblock_hazard").setScale(this.getRoadblockScale());
      const badge = this.add.text(0, -this.laneSpacing * 0.56, "CLEAR!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#dc2626",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0.5);
      container.add([ring, sprite, badge]);
      const hitSize = Math.max(68, this.laneSpacing * 1.3);
      container.setSize(hitSize, hitSize);
      container.setInteractive({ useHandCursor: true });
      container.on("pointerdown", () => {
        this.clearRoadblock(true);
      });
      container.setScale(0.2);
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 240,
        ease: "Back.easeOut"
      });
      this.roadblock = {
        container,
        sprite,
        ring,
        lane,
        x,
        y,
        pulseTime: 0,
        exampleText
      };
      this.bus.emit("roadblock-spawned", exampleText);
    }
    clearRoadblock(awardBonus) {
      if (!this.roadblock) return false;
      const { container, x, y } = this.roadblock;
      this.roadblock = null;
      if (awardBonus) {
        const emitter = this.add.particles(x, y, "particle_dot", {
          speed: { min: 60, max: 160 },
          scale: { start: 0.65, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 400,
          tint: [16347926, 16707722, 16777215],
          quantity: 16,
          emitting: false
        }).setDepth(13);
        emitter.explode(16);
        this.time.delayedCall(450, () => emitter.destroy());
        const floatTxt = this.add.text(x, y - 10, "+25 CLEARED!", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "16px",
          fontStyle: "bold",
          color: "#ea580c",
          stroke: "#ffffff",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(14);
        this.tweens.add({
          targets: floatTxt,
          y: y - 48,
          alpha: 0,
          duration: 700,
          onComplete: () => floatTxt.destroy()
        });
      }
      container.destroy();
      if (awardBonus) {
        this.bus.emit("roadblock-cleared");
      }
      return true;
    }
    hasActiveRoadblock() {
      return this.roadblock !== null;
    }
    getVehicleCount() {
      return this.vehicles.length;
    }
    spawnVehicle(lane, startX) {
      const key = CAR_KEYS[import_phaser.default.Math.Between(0, CAR_KEYS.length - 1)];
      const x = startX ?? -60;
      const y = this.getLaneY(lane);
      const sprite = this.add.image(x, y, key).setScale(this.getCarScale()).setDepth(7);
      const brakeGlow = this.add.circle(x - 22, y, 5, 15680580, 0.9).setVisible(false).setDepth(8);
      const baseSpeed = import_phaser.default.Math.Between(125, 165);
      const entity = {
        sprite,
        brakeGlow,
        lane,
        speed: baseSpeed,
        baseSpeed,
        state: "driving",
        uturnProgress: 0,
        uturnStartY: y
      };
      this.vehicles.push(entity);
      return entity;
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      const width = this.scale.width;
      this.gapPulsePhase += dt * 3.4;
      this.gapPulseGraphics.clear();
      if (!this.bridgeOpen && !this.demoMode) {
        const alpha = 0.4 + 0.45 * Math.sin(this.gapPulsePhase);
        const topY = this.roadY - this.roadHeight / 2;
        this.gapPulseGraphics.lineStyle(3, 165063, alpha);
        this.gapPulseGraphics.strokeRoundedRect(
          this.gapLeftX + 4,
          topY + 4,
          this.gapRightX - this.gapLeftX - 8,
          this.roadHeight - 8,
          8
        );
      }
      if (this.roadblockScheduleTimer > 0) {
        this.roadblockScheduleTimer -= dt;
        if (this.roadblockScheduleTimer <= 0) {
          this.spawnRoadblock(this.pendingRoadblockText);
        }
      }
      if (this.roadblock) {
        this.roadblock.pulseTime += dt * 5;
        const s = 1 + 0.1 * Math.sin(this.roadblock.pulseTime);
        this.roadblock.ring.setScale(s);
      }
      if (this.pendingSurgeCallback) {
        this.surgeTimer -= dt;
        if (this.surgeTimer <= 0) {
          this.pendingSurgeCallback = false;
          this.bus.emit("traffic-surge-complete");
        }
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.vehicles.length < 11) {
        const lane = import_phaser.default.Math.Between(0, 2);
        const tooClose = this.vehicles.some((v) => v.lane === lane && v.sprite.x < 75 && v.state !== "returning");
        if (!tooClose) {
          this.spawnVehicle(lane);
        }
        this.spawnTimer = this.bridgeOpen ? 0.58 : 0.95;
      }
      const minSpacing = Math.max(66, this.scale.width * 0.068);
      const botY = this.roadY + this.roadHeight / 2;
      const loopCenterX = this.gapLeftX - 18;
      const loopCenterY = botY + 10;
      for (let i = this.vehicles.length - 1; i >= 0; i--) {
        const v = this.vehicles[i];
        if (v.state === "uturn") {
          v.uturnProgress += dt * 1.45;
          const t = Math.min(v.uturnProgress, 1);
          const angle = t * Math.PI;
          const r = this.uturnRadius;
          v.sprite.x = loopCenterX + Math.cos(angle) * r;
          v.sprite.y = loopCenterY + Math.sin(angle) * r;
          v.sprite.setRotation(angle + Math.PI / 2);
          v.brakeGlow.setVisible(false);
          if (t >= 1) {
            v.state = "returning";
            v.sprite.setRotation(Math.PI);
            v.speed = v.baseSpeed * 1.15;
          }
          continue;
        }
        if (v.state === "returning") {
          v.sprite.x -= v.speed * dt;
          v.brakeGlow.setVisible(false);
          if (v.sprite.x < -80) {
            v.sprite.destroy();
            v.brakeGlow.destroy();
            this.vehicles.splice(i, 1);
          }
          continue;
        }
        let stopX = width + 200;
        if (!this.bridgeOpen && v.sprite.x < this.gapLeftX - 8) {
          stopX = Math.min(stopX, this.gapLeftX - 36);
        }
        if (this.roadblock && this.roadblock.lane === v.lane && v.sprite.x < this.roadblock.x) {
          stopX = Math.min(stopX, this.roadblock.x - 48);
        }
        for (const other of this.vehicles) {
          if (other === v || other.lane !== v.lane || other.state === "uturn" || other.state === "returning") continue;
          if (other.sprite.x > v.sprite.x) {
            stopX = Math.min(stopX, other.sprite.x - minSpacing);
          }
        }
        const distToStop = stopX - v.sprite.x;
        if (distToStop <= 3) {
          v.speed = 0;
          if (v.state !== "surging") v.state = "waiting";
        } else {
          const targetSpeed = v.state === "surging" ? v.baseSpeed * 1.95 : v.baseSpeed;
          const approachFactor = distToStop < 60 ? Math.max(0.18, distToStop / 60) : 1;
          v.speed = import_phaser.default.Math.Linear(v.speed, targetSpeed * approachFactor, Math.min(1, dt * 8));
          v.sprite.x += v.speed * dt;
          if (v.state === "waiting" && v.speed > 20) v.state = "driving";
        }
        v.sprite.setRotation(0);
        v.sprite.y = this.getLaneY(v.lane);
        const braking = v.speed < 15;
        v.brakeGlow.setVisible(braking);
        if (braking) {
          v.brakeGlow.setPosition(v.sprite.x - 24, v.sprite.y);
        }
        if (v.sprite.x > width + 80) {
          v.sprite.destroy();
          v.brakeGlow.destroy();
          this.vehicles.splice(i, 1);
        }
      }
    }
  };

  // src/ui/HudController.ts
  var ALL_CATEGORIES = [
    "addition",
    "contrast",
    "cause_effect",
    "example",
    "concession"
  ];
  var HudController = class {
    bus = new eventemitter3_default();
    topHud = document.getElementById("top-hud");
    sentencePanel = document.getElementById("sentence-panel");
    bridgeDeck = document.getElementById("bridge-deck");
    titleModal = document.getElementById("title-modal");
    summaryModal = document.getElementById("summary-modal");
    hudRound = document.getElementById("hud-round");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudStreakPill = document.getElementById("hud-streak-pill");
    hudBest = document.getElementById("hud-best");
    topicTag = document.getElementById("topic-tag");
    p1Text = document.getElementById("p1-text");
    p2Text = document.getElementById("p2-text");
    bridgeSlotPill = document.getElementById("bridge-slot-pill");
    feedbackToast = document.getElementById("feedback-toast");
    roadblockAlert = document.getElementById("roadblock-alert");
    roadblockActionHint = document.getElementById("roadblock-action-hint");
    titleControlsHint = document.getElementById("title-controls-hint");
    btnStart = document.getElementById("btn-start");
    btnReplay = document.getElementById("btn-replay");
    btnMute = document.getElementById("btn-mute");
    iconSoundOn = document.getElementById("icon-sound-on");
    iconSoundOff = document.getElementById("icon-sound-off");
    sumScore = document.getElementById("sum-score");
    sumAccuracy = document.getElementById("sum-accuracy");
    sumStreak = document.getElementById("sum-streak");
    sumRoadblocks = document.getElementById("sum-roadblocks");
    sumHeadline = document.getElementById("summary-headline");
    sumMastery = document.getElementById("summary-mastery");
    optionButtons = [];
    toastTimeout = null;
    currentScreen = "title";
    gamepadPrevButtons = [];
    constructor() {
      this.setupDeviceCopy();
      this.bindEvents();
    }
    setupDeviceCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.titleControlsHint.innerHTML = "Tap a color-coded bridge sign to connect the highway. Tap any roadblock on the lanes to clear it.";
        this.roadblockActionHint.textContent = "Tap to Clear";
      } else {
        this.titleControlsHint.innerHTML = "Click a bridge sign (or press <strong>1\u20134</strong>) to connect the highway. Click roadblocks on the lanes (or press <strong>Space</strong>) to clear them.";
        this.roadblockActionHint.textContent = "Click or Press Space";
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.bus.emit("start-shift"));
      this.btnReplay.addEventListener("click", () => this.bus.emit("start-shift"));
      this.btnMute.addEventListener("click", () => this.bus.emit("toggle-mute"));
      this.roadblockAlert.addEventListener("click", () => this.bus.emit("clear-roadblock-click"));
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.code === "KeyM") {
          this.bus.emit("toggle-mute");
          return;
        }
        if (this.currentScreen === "title" || this.currentScreen === "gameover") {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.bus.emit("start-shift");
          }
          return;
        }
        if (this.currentScreen === "playing") {
          if (e.key >= "1" && e.key <= "4") {
            const idx = Number(e.key) - 1;
            this.bus.emit("select-option", idx);
          } else if (e.code === "Space") {
            e.preventDefault();
            this.bus.emit("clear-roadblock-click");
          }
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => {
        const cur = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.gamepadPrevButtons[idx]);
        return cur && !prev;
      };
      if (this.currentScreen === "title" || this.currentScreen === "gameover") {
        if (pressed(0) || pressed(9)) {
          this.bus.emit("start-shift");
        }
      } else if (this.currentScreen === "playing") {
        if (pressed(0)) this.bus.emit("select-option", 0);
        else if (pressed(1)) this.bus.emit("select-option", 1);
        else if (pressed(2)) this.bus.emit("select-option", 2);
        else if (pressed(3)) this.bus.emit("select-option", 3);
        else if (pressed(4) || pressed(5)) this.bus.emit("clear-roadblock-click");
      }
      this.gamepadPrevButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    }
    setScreen(screen) {
      this.currentScreen = screen;
      this.titleModal.classList.toggle("hidden", screen !== "title");
      this.summaryModal.classList.toggle("hidden", screen !== "gameover");
      const playing = screen === "playing";
      this.topHud.classList.toggle("hidden", !playing);
      this.sentencePanel.classList.toggle("hidden", !playing);
      this.bridgeDeck.classList.toggle("hidden", !playing);
      if (!playing) {
        this.roadblockAlert.classList.add("hidden");
        this.hideFeedback();
      }
    }
    setMutedIcon(muted) {
      this.iconSoundOn.classList.toggle("hidden", muted);
      this.iconSoundOff.classList.toggle("hidden", !muted);
    }
    updateStats(roundNum, totalRounds, score, streak, bestScore) {
      this.hudRound.textContent = `${roundNum} / ${totalRounds}`;
      this.hudScore.textContent = String(score);
      this.hudStreak.textContent = `${streak}x`;
      this.hudStreakPill.classList.toggle("streak-hot", streak >= 2);
      this.hudBest.textContent = String(Math.max(bestScore, score));
    }
    renderRound(round, shuffledOptions) {
      this.topicTag.textContent = round.topic;
      this.p1Text.textContent = round.p1Closing;
      this.p2Text.textContent = round.p2Opening;
      this.bridgeSlotPill.textContent = "[ Select Bridge ]";
      this.bridgeSlotPill.className = "bridge-slot-pill";
      this.bridgeSlotPill.style.background = "";
      this.bridgeSlotPill.style.borderColor = "";
      this.bridgeDeck.innerHTML = "";
      this.optionButtons = [];
      shuffledOptions.forEach((opt, idx) => {
        const meta = CATEGORY_META[opt.category];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bridge-btn";
        btn.style.setProperty("--cat-color", meta.colorHex);
        btn.dataset.index = String(idx);
        btn.innerHTML = `
        <div class="bridge-btn-head">
          <span class="cat-badge">${meta.symbol} ${meta.shortLabel}</span>
          <span class="key-hint">${idx + 1}</span>
        </div>
        <div class="bridge-phrase">${opt.text}</div>
      `;
        btn.addEventListener("click", () => {
          this.bus.emit("select-option", idx);
        });
        this.bridgeDeck.appendChild(btn);
        this.optionButtons.push(btn);
      });
    }
    markOptionResult(index, option, lockAll) {
      const meta = CATEGORY_META[option.category];
      const btn = this.optionButtons[index];
      if (option.isCorrect) {
        if (btn) btn.classList.add("selected-correct");
        this.bridgeSlotPill.textContent = option.text;
        this.bridgeSlotPill.className = "bridge-slot-pill filled";
        this.bridgeSlotPill.style.background = meta.colorHex;
        this.bridgeSlotPill.style.borderColor = meta.colorHex;
        if (lockAll) {
          this.optionButtons.forEach((b) => {
            b.disabled = true;
          });
        }
      } else {
        if (btn) {
          btn.classList.add("selected-wrong");
          btn.disabled = true;
        }
        this.bridgeSlotPill.textContent = `\u21BA ${option.text}`;
        this.bridgeSlotPill.className = "bridge-slot-pill wrong";
        this.bridgeSlotPill.style.background = "";
        this.bridgeSlotPill.style.borderColor = "";
      }
    }
    showFeedback(message, tone, durationMs = 2600) {
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
        this.toastTimeout = null;
      }
      this.feedbackToast.textContent = message;
      this.feedbackToast.className = `visible ${tone}`;
      this.toastTimeout = window.setTimeout(() => {
        this.hideFeedback();
      }, durationMs);
    }
    hideFeedback() {
      this.feedbackToast.className = "";
    }
    setRoadblockAlert(visible, exampleText) {
      this.roadblockAlert.classList.toggle("hidden", !visible);
      if (visible && exampleText) {
        this.showFeedback(exampleText, "hazard", 3200);
      }
    }
    renderSummary(score, accuracyPct, bestStreak, roadblocksCleared, categoryStats) {
      this.sumScore.textContent = String(score);
      this.sumAccuracy.textContent = `${accuracyPct}%`;
      this.sumStreak.textContent = `${bestStreak}x`;
      this.sumRoadblocks.textContent = String(roadblocksCleared);
      if (accuracyPct >= 90) {
        this.sumHeadline.textContent = "Master Discourse Engineer!";
      } else if (accuracyPct >= 75) {
        this.sumHeadline.textContent = "Highway Flowing Smoothly!";
      } else {
        this.sumHeadline.textContent = "Shift Complete \u2014 Keep Building!";
      }
      this.sumMastery.innerHTML = "";
      for (const cat of ALL_CATEGORIES) {
        const meta = CATEGORY_META[cat];
        const st = categoryStats[cat];
        const pct = st.attempts > 0 ? Math.round(st.correct / st.attempts * 100) : 100;
        const item = document.createElement("div");
        item.className = "mastery-item";
        item.style.borderColor = meta.colorHex;
        item.style.background = meta.lightBg;
        item.innerHTML = `
        <div style="color:${meta.colorHex}">${meta.symbol} ${meta.shortLabel}</div>
        <div class="m-score" style="color:#142033">${pct}%</div>
      `;
        this.sumMastery.appendChild(item);
      }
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

  // src/systems/audio.ts
  var SoundController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "tlh_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_highway.mp3",
        snap: "assets/audio/sfx_snap.wav",
        whoosh: "assets/audio/sfx_whoosh.wav",
        uturn: "assets/audio/sfx_uturn.wav",
        roadblockAppear: "assets/audio/sfx_roadblock_appear.wav",
        roadblockClear: "assets/audio/sfx_roadblock_clear.wav",
        streak: "assets/audio/sfx_streak.wav",
        click: "assets/audio/sfx_click.wav",
        complete: "assets/audio/sfx_complete.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    playSnap() {
      this.manager.playSfx("snap", { volume: 0.8 });
    }
    playWhoosh() {
      this.manager.playSfx("whoosh", { volume: 0.65, jitter: 0.06 });
    }
    playUturn() {
      this.manager.playSfx("uturn", { volume: 0.72 });
    }
    playRoadblockAppear() {
      this.manager.playSfx("roadblockAppear", { volume: 0.65 });
    }
    playRoadblockClear() {
      this.manager.playSfx("roadblockClear", { volume: 0.8 });
    }
    playStreak() {
      this.manager.playSfx("streak", { volume: 0.78 });
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.48, jitter: 0.04 });
    }
    playComplete() {
      this.manager.playSfx("complete", { volume: 0.82 });
    }
  };

  // src/data/puzzles.ts
  var PUZZLE_ROUNDS = [
    {
      id: "r1-contrast-however",
      topic: "School Robotics",
      targetCategory: "contrast",
      p1Closing: "The robotics team tested their sensor code twelve times before the regional finals",
      p2Opening: "the autonomous arm still stalled during the opening qualification round.",
      hasRoadblock: false,
      options: [
        {
          id: "r1-a",
          text: "; however,",
          category: "contrast",
          isCorrect: true,
          feedback: 'Spot on! "; however," cleanly joins two independent clauses with Contrast.'
        },
        {
          id: "r1-b",
          text: ", however,",
          category: "contrast",
          isCorrect: false,
          feedback: 'Comma splice! Use a semicolon before "however" to join two independent clauses.'
        },
        {
          id: "r1-c",
          text: "; moreover,",
          category: "addition",
          isCorrect: false,
          feedback: "Contrast needed, not Addition\u2014the arm stalled despite careful testing."
        },
        {
          id: "r1-d",
          text: "; consequently,",
          category: "cause_effect",
          isCorrect: false,
          feedback: "Contrast needed, not Cause/Effect\u2014testing twelve times did not cause the stall."
        }
      ]
    },
    {
      id: "r2-addition-moreover",
      topic: "Urban Rooftop Gardens",
      targetCategory: "addition",
      p1Closing: "Rooftop gardens absorb rainwater and reduce summer heat on city buildings",
      p2Opening: "they provide fresh produce for neighborhood cafeterias.",
      hasRoadblock: true,
      roadblockExample: 'Dangling Modifier: "Walking past the garden, the tomatoes looked ripe."',
      options: [
        {
          id: "r2-a",
          text: "; moreover,",
          category: "addition",
          isCorrect: true,
          feedback: 'Smooth flow! "; moreover," adds a second supporting benefit with proper punctuation.'
        },
        {
          id: "r2-b",
          text: "; moreover",
          category: "addition",
          isCorrect: false,
          feedback: 'Missing comma! Place a comma right after the conjunctive adverb "moreover".'
        },
        {
          id: "r2-c",
          text: "; in contrast,",
          category: "contrast",
          isCorrect: false,
          feedback: "Addition needed, not Contrast\u2014both clauses share positive benefits."
        },
        {
          id: "r2-d",
          text: "; nevertheless,",
          category: "concession",
          isCorrect: false,
          feedback: "Addition needed, not Concession\u2014the second idea reinforces the first."
        }
      ]
    },
    {
      id: "r3-cause-consequently",
      topic: "Ocean Currents",
      targetCategory: "cause_effect",
      p1Closing: "Warmer ocean currents shifted the main plankton blooms farther north this spring",
      p2Opening: "migrating whales altered their coastal feeding routes by nearly fifty miles.",
      hasRoadblock: false,
      options: [
        {
          id: "r3-a",
          text: "; consequently,",
          category: "cause_effect",
          isCorrect: true,
          feedback: 'Exact match! "; consequently," links the cause to its direct result.'
        },
        {
          id: "r3-b",
          text: ", consequently,",
          category: "cause_effect",
          isCorrect: false,
          feedback: 'Comma splice! Put a semicolon before "consequently" between complete clauses.'
        },
        {
          id: "r3-c",
          text: "; for instance,",
          category: "example",
          isCorrect: false,
          feedback: "Cause/Effect needed, not Example\u2014the whale shift is a result of the plankton shift."
        },
        {
          id: "r3-d",
          text: "; on the other hand,",
          category: "contrast",
          isCorrect: false,
          feedback: "Cause/Effect needed, not Contrast\u2014one event directly led to the next."
        }
      ]
    },
    {
      id: "r4-example-forexample",
      topic: "Biomimicry Design",
      targetCategory: "example",
      p1Closing: "Engineers frequently borrow clever structures from nature to solve modern design problems",
      p2Opening: "high-speed train noses were modeled after the streamlined beak of a kingfisher.",
      hasRoadblock: true,
      roadblockExample: 'Dangling Modifier: "Studying the bird, the train became quieter."',
      options: [
        {
          id: "r4-a",
          text: "; for example,",
          category: "example",
          isCorrect: true,
          feedback: 'Great bridge! "; for example," introduces a specific illustration cleanly.'
        },
        {
          id: "r4-b",
          text: ", for example,",
          category: "example",
          isCorrect: false,
          feedback: 'Comma splice! Two complete sentences need a semicolon before "for example".'
        },
        {
          id: "r4-c",
          text: "; therefore,",
          category: "cause_effect",
          isCorrect: false,
          feedback: "Example needed, not Cause/Effect\u2014the kingfisher train is one specific instance."
        },
        {
          id: "r4-d",
          text: "; nonetheless,",
          category: "concession",
          isCorrect: false,
          feedback: "Example needed, not Concession\u2014the second sentence illustrates the first."
        }
      ]
    },
    {
      id: "r5-concession-nevertheless",
      topic: "Mountain Weather",
      targetCategory: "concession",
      p1Closing: "The trail crew faced freezing drizzle and gusty winds along the upper ridge",
      p2Opening: "they finished repairing every footbridge before sunset.",
      hasRoadblock: false,
      options: [
        {
          id: "r5-a",
          text: "; nevertheless,",
          category: "concession",
          isCorrect: true,
          feedback: 'Well engineered! "; nevertheless," shows they succeeded despite the harsh weather.'
        },
        {
          id: "r5-b",
          text: "; nevertheless",
          category: "concession",
          isCorrect: false,
          feedback: 'Missing comma! Always add a comma after "nevertheless".'
        },
        {
          id: "r5-c",
          text: "; as a result,",
          category: "cause_effect",
          isCorrect: false,
          feedback: "Concession needed, not Cause/Effect\u2014bad weather did not cause them to finish."
        },
        {
          id: "r5-d",
          text: "; furthermore,",
          category: "addition",
          isCorrect: false,
          feedback: "Concession needed, not Addition\u2014finishing happened in spite of the obstacle."
        }
      ]
    },
    {
      id: "r6-addition-furthermore",
      topic: "Public Libraries",
      targetCategory: "addition",
      p1Closing: "Modern public libraries lend e-books, audiobooks, and portable Wi-Fi hotspots for free",
      p2Opening: "many branches host weekend coding clubs and 3D-printing workshops.",
      hasRoadblock: true,
      roadblockExample: 'Dangling Modifier: "Entering the library, the 3D printer hummed loudly."',
      options: [
        {
          id: "r6-a",
          text: "; furthermore,",
          category: "addition",
          isCorrect: true,
          feedback: 'Clean connection! "; furthermore," builds on the list of library services.'
        },
        {
          id: "r6-b",
          text: ", furthermore,",
          category: "addition",
          isCorrect: false,
          feedback: 'Comma splice! Use a semicolon before "furthermore" to link two independent clauses.'
        },
        {
          id: "r6-c",
          text: "; however,",
          category: "contrast",
          isCorrect: false,
          feedback: "Addition needed, not Contrast\u2014coding clubs add to the library\u2019s offerings."
        },
        {
          id: "r6-d",
          text: "; consequently,",
          category: "cause_effect",
          isCorrect: false,
          feedback: "Addition needed, not Cause/Effect\u2014lending e-books does not cause coding clubs."
        }
      ]
    },
    {
      id: "r7-contrast-otherhand",
      topic: "Solar vs. Wind",
      targetCategory: "contrast",
      p1Closing: "Solar panels generate peak electricity during bright midday afternoons",
      p2Opening: "coastal wind turbines often produce their strongest output overnight.",
      hasRoadblock: false,
      options: [
        {
          id: "r7-a",
          text: "; on the other hand,",
          category: "contrast",
          isCorrect: true,
          feedback: 'Sharp logic! "; on the other hand," compares two opposing schedules.'
        },
        {
          id: "r7-b",
          text: "; on the other hand",
          category: "contrast",
          isCorrect: false,
          feedback: 'Missing comma! Place a comma after the transitional phrase "on the other hand".'
        },
        {
          id: "r7-c",
          text: "; in addition,",
          category: "addition",
          isCorrect: false,
          feedback: "Contrast needed, not Addition\u2014midday solar and overnight wind are opposite patterns."
        },
        {
          id: "r7-d",
          text: "; for example,",
          category: "example",
          isCorrect: false,
          feedback: "Contrast needed, not Example\u2014wind turbines are not an example of solar panels."
        }
      ]
    },
    {
      id: "r8-cause-therefore",
      topic: "Pollinator Corridors",
      targetCategory: "cause_effect",
      p1Closing: "City planners replaced mowed highway medians with native milkweed and clover",
      p2Opening: "local monarch butterfly sightings doubled within two summers.",
      hasRoadblock: true,
      roadblockExample: 'Dangling Modifier: "Driving down the highway, the wildflowers bloomed."',
      options: [
        {
          id: "r8-a",
          text: "; therefore,",
          category: "cause_effect",
          isCorrect: true,
          feedback: 'Traffic surging! "; therefore," clearly connects the habitat planting to its outcome.'
        },
        {
          id: "r8-b",
          text: ", therefore,",
          category: "cause_effect",
          isCorrect: false,
          feedback: 'Comma splice! Join two complete clauses with a semicolon before "therefore".'
        },
        {
          id: "r8-c",
          text: "; in contrast,",
          category: "contrast",
          isCorrect: false,
          feedback: "Cause/Effect needed, not Contrast\u2014planting native flowers produced the butterfly rise."
        },
        {
          id: "r8-d",
          text: "; still,",
          category: "concession",
          isCorrect: false,
          feedback: "Cause/Effect needed, not Concession\u2014the result matches expectations directly."
        }
      ]
    },
    {
      id: "r9-example-forinstance",
      topic: "Ancient Inventions",
      targetCategory: "example",
      p1Closing: "Ancient civilizations engineered remarkably precise tools for tracking time and seasons",
      p2Opening: "Mayan astronomers calculated the solar year to within a fraction of a day.",
      hasRoadblock: false,
      options: [
        {
          id: "r9-a",
          text: "; for instance,",
          category: "example",
          isCorrect: true,
          feedback: 'Right on target! "; for instance," highlights a concrete historical example.'
        },
        {
          id: "r9-b",
          text: "; for instance",
          category: "example",
          isCorrect: false,
          feedback: 'Missing comma! Add a comma after "for instance".'
        },
        {
          id: "r9-c",
          text: "; however,",
          category: "contrast",
          isCorrect: false,
          feedback: "Example needed, not Contrast\u2014Mayan astronomy supports the opening claim."
        },
        {
          id: "r9-d",
          text: "; as a result,",
          category: "cause_effect",
          isCorrect: false,
          feedback: "Example needed, not Cause/Effect\u2014this is an illustration, not a consequence."
        }
      ]
    },
    {
      id: "r10-concession-nonetheless",
      topic: "Deep-Sea Exploration",
      targetCategory: "concession",
      p1Closing: "Hydrothermal vents sit under crushing ocean pressure in complete darkness",
      p2Opening: "vibrant colonies of tube worms and shrimp thrive right beside them.",
      hasRoadblock: true,
      roadblockExample: 'Dangling Modifier: "Diving to the ocean floor, the vents glowed faintly."',
      options: [
        {
          id: "r10-a",
          text: "; nonetheless,",
          category: "concession",
          isCorrect: true,
          feedback: 'Brilliant! "; nonetheless," shows life persists despite extreme conditions.'
        },
        {
          id: "r10-b",
          text: ", nonetheless,",
          category: "concession",
          isCorrect: false,
          feedback: 'Comma splice! Use a semicolon before "nonetheless" between independent clauses.'
        },
        {
          id: "r10-c",
          text: "; therefore,",
          category: "cause_effect",
          isCorrect: false,
          feedback: "Concession needed, not Cause/Effect\u2014crushing darkness does not normally cause life to thrive."
        },
        {
          id: "r10-d",
          text: "; moreover,",
          category: "addition",
          isCorrect: false,
          feedback: "Concession needed, not Addition\u2014the thriving ecosystem surprises after the harsh conditions."
        }
      ]
    },
    {
      id: "r11-cause-asaresult",
      topic: "Acoustic Architecture",
      targetCategory: "cause_effect",
      p1Closing: "The theater designers lined the curved ceiling with angled cedar baffles",
      p2Opening: "even a whisper from the stage reaches the back balcony clearly.",
      hasRoadblock: false,
      options: [
        {
          id: "r11-a",
          text: "; as a result,",
          category: "cause_effect",
          isCorrect: true,
          feedback: 'Crystal clear! "; as a result," links the acoustic baffles to the clear sound.'
        },
        {
          id: "r11-b",
          text: "; as a result",
          category: "cause_effect",
          isCorrect: false,
          feedback: 'Missing comma! Follow "as a result" with a comma.'
        },
        {
          id: "r11-c",
          text: "; in contrast,",
          category: "contrast",
          isCorrect: false,
          feedback: "Cause/Effect needed, not Contrast\u2014the clear sound is the intended outcome."
        },
        {
          id: "r11-d",
          text: "; nevertheless,",
          category: "concession",
          isCorrect: false,
          feedback: "Cause/Effect needed, not Concession\u2014the baffles directly created the clarity."
        }
      ]
    },
    {
      id: "r12-contrast-incontrast",
      topic: "Mars vs. Venus",
      targetCategory: "contrast",
      p1Closing: "Mars has a whisper-thin atmosphere that lets surface heat escape rapidly at night",
      p2Opening: "Venus traps scorching heat beneath dense clouds of carbon dioxide.",
      hasRoadblock: true,
      roadblockExample: 'Dangling Modifier: "Peering through the telescope, Mars looked rusty red."',
      options: [
        {
          id: "r12-a",
          text: "; in contrast,",
          category: "contrast",
          isCorrect: true,
          feedback: 'Final bridge locked! "; in contrast," sharply compares the two planetary atmospheres.'
        },
        {
          id: "r12-b",
          text: ", in contrast,",
          category: "contrast",
          isCorrect: false,
          feedback: 'Comma splice! Separate two independent clauses with a semicolon before "in contrast".'
        },
        {
          id: "r12-c",
          text: "; in addition,",
          category: "addition",
          isCorrect: false,
          feedback: "Contrast needed, not Addition\u2014the two planets behave in opposite ways."
        },
        {
          id: "r12-d",
          text: "; for example,",
          category: "example",
          isCorrect: false,
          feedback: "Contrast needed, not Example\u2014Venus is the opposite of Mars\u2019s thin atmosphere."
        }
      ]
    }
  ];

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
  function createEmptyCategoryStats() {
    return {
      addition: { correct: 0, attempts: 0 },
      contrast: { correct: 0, attempts: 0 },
      cause_effect: { correct: 0, attempts: 0 },
      example: { correct: 0, attempts: 0 },
      concession: { correct: 0, attempts: 0 }
    };
  }
  function deterministicShuffle(items, seed) {
    const arr = [...items];
    let s = seed;
    for (let i = arr.length - 1; i > 0; i--) {
      s = s * 1664525 + 1013904223 >>> 0;
      const j = s % (i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
  var TransitionHighwayGame = class {
    hud = new HudController();
    sound = new SoundController();
    highwayScene = new HighwayScene();
    phaserGame;
    screen = "title";
    score = 0;
    highScore = 0;
    roundIndex = 0;
    streak = 0;
    bestStreak = 0;
    firstTryCorrect = 0;
    totalAttempts = 0;
    roadblocksCleared = 0;
    bridgeLocked = false;
    wrongTriesThisRound = 0;
    runCount = 0;
    currentOptions = [];
    categoryStats = createEmptyCategoryStats();
    async boot() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const savedHigh = await loadState("tlh_high_score", 0);
      this.highScore = Number.isFinite(savedHigh) ? savedHigh : 0;
      void this.sound.preload();
      this.hud.setMutedIcon(this.sound.isMuted());
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-root",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#dce3ec",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        callbacks: {
          postBoot: enableTileSpriteHardwareRepeat
        },
        scene: [this.highwayScene]
      });
      this.bindEvents();
      this.registerWindowHandle();
      registerAutoSave(
        () => ({
          tlh_high_score: Math.max(this.highScore, this.score)
        }),
        { intervalMs: 12e3 }
      );
      const pollLoop = () => {
        this.hud.pollGamepad();
        requestAnimationFrame(pollLoop);
      };
      requestAnimationFrame(pollLoop);
    }
    bindEvents() {
      this.hud.bus.on("start-shift", () => this.startShift());
      this.hud.bus.on("select-option", (index) => this.selectOption(index));
      this.hud.bus.on("clear-roadblock-click", () => this.clearRoadblock());
      this.hud.bus.on("toggle-mute", () => {
        const muted = this.sound.toggleMute();
        this.hud.setMutedIcon(muted);
      });
      this.highwayScene.bus.on("roadblock-spawned", (exampleText) => {
        this.sound.playRoadblockAppear();
        this.hud.setRoadblockAlert(true, exampleText);
        this.syncWindowState();
      });
      this.highwayScene.bus.on("roadblock-cleared", () => {
        this.sound.playRoadblockClear();
        this.roadblocksCleared++;
        this.score += 25;
        this.hud.setRoadblockAlert(false);
        this.hud.showFeedback("Roadblock cleared! +25 bonus points \u2014 traffic resuming.", "correct", 1800);
        this.syncHudStats();
        this.syncWindowState();
      });
      this.highwayScene.bus.on("traffic-surge-complete", () => {
        if (this.screen !== "playing") return;
        this.advanceRound();
      });
      window.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    startShift() {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.runCount++;
      this.screen = "playing";
      this.score = 0;
      this.roundIndex = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.firstTryCorrect = 0;
      this.totalAttempts = 0;
      this.roadblocksCleared = 0;
      this.categoryStats = createEmptyCategoryStats();
      this.hud.setScreen("playing");
      this.loadRound(0);
      this.syncWindowState();
    }
    loadRound(index) {
      const round = PUZZLE_ROUNDS[index];
      this.roundIndex = index;
      this.bridgeLocked = false;
      this.wrongTriesThisRound = 0;
      this.currentOptions = deterministicShuffle(round.options, 1009 + index * 37 + this.runCount * 13);
      this.hud.renderRound(round, this.currentOptions);
      this.hud.setRoadblockAlert(false);
      this.syncHudStats();
      this.highwayScene.prepareRound(round.hasRoadblock, round.roadblockExample);
      this.syncWindowState();
    }
    selectOption(index) {
      if (this.screen !== "playing" || this.bridgeLocked) return;
      const option = this.currentOptions[index];
      if (!option) return;
      this.sound.unlockAndStartBgm();
      const round = PUZZLE_ROUNDS[this.roundIndex];
      const catStat = this.categoryStats[round.targetCategory];
      this.totalAttempts++;
      catStat.attempts++;
      if (option.isCorrect) {
        this.bridgeLocked = true;
        catStat.correct++;
        if (this.wrongTriesThisRound === 0) {
          this.firstTryCorrect++;
        }
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const basePts = this.wrongTriesThisRound === 0 ? 100 : 60;
        const streakBonus = this.streak >= 2 ? (this.streak - 1) * 25 : 0;
        const gained = basePts + streakBonus;
        this.score += gained;
        if (this.score > this.highScore) {
          this.highScore = this.score;
          void saveState("tlh_high_score", this.highScore);
        }
        this.sound.playSnap();
        this.sound.playWhoosh();
        if (this.streak >= 2) {
          this.sound.playStreak();
        }
        this.hud.markOptionResult(index, option, true);
        this.hud.setRoadblockAlert(false);
        const bonusNote = streakBonus > 0 ? ` (+${gained} \xB7 ${this.streak}x Streak!)` : ` (+${gained})`;
        this.hud.showFeedback(`${option.feedback}${bonusNote}`, "correct", 2200);
        this.syncHudStats();
        this.highwayScene.placeCorrectBridge(option.category, option.text);
      } else {
        this.wrongTriesThisRound++;
        this.streak = 0;
        this.sound.playUturn();
        this.hud.markOptionResult(index, option, false);
        this.hud.showFeedback(`Logical U-Turn! ${option.feedback}`, "wrong", 3200);
        this.syncHudStats();
        this.highwayScene.triggerWrongBridge(option.text);
      }
      this.syncWindowState();
    }
    clearRoadblock() {
      if (this.screen !== "playing") return false;
      this.sound.unlockAndStartBgm();
      return this.highwayScene.clearRoadblock(true);
    }
    advanceRound() {
      const next = this.roundIndex + 1;
      if (next >= PUZZLE_ROUNDS.length) {
        this.finishShift();
      } else {
        this.loadRound(next);
      }
    }
    finishShift() {
      this.screen = "gameover";
      this.bridgeLocked = true;
      this.sound.playComplete();
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState("tlh_high_score", this.highScore);
      }
      const accuracyPct = this.totalAttempts > 0 ? Math.round(PUZZLE_ROUNDS.length / this.totalAttempts * 100) : 100;
      this.highwayScene.setDemoMode(true);
      this.hud.renderSummary(
        this.score,
        Math.min(100, accuracyPct),
        this.bestStreak,
        this.roadblocksCleared,
        this.categoryStats
      );
      this.hud.setScreen("gameover");
      this.syncWindowState();
    }
    syncHudStats() {
      this.hud.updateStats(
        Math.min(this.roundIndex + 1, PUZZLE_ROUNDS.length),
        PUZZLE_ROUNDS.length,
        this.score,
        this.streak,
        this.highScore
      );
    }
    buildStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: 3,
        roundIndex: this.roundIndex,
        totalRounds: PUZZLE_ROUNDS.length,
        streak: this.streak,
        bestStreak: this.bestStreak,
        firstTryCorrect: this.firstTryCorrect,
        totalAttempts: this.totalAttempts,
        roadblocksCleared: this.roadblocksCleared,
        activeRoadblock: this.highwayScene.hasActiveRoadblock(),
        bridgeLocked: this.bridgeLocked,
        player: {
          x: Math.round(window.innerWidth / 2),
          y: Math.round(window.innerHeight * 0.53),
          vehiclesActive: this.highwayScene.getVehicleCount()
        }
      };
    }
    syncWindowState() {
      if (window.game) {
        window.game.state = this.buildStateSnapshot();
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.buildStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.highwayScene.stepSimulation(dt);
          }
          this.syncWindowState();
        },
        pause: () => {
          this.phaserGame.scene.pause("HighwayScene");
        },
        resume: () => {
          this.phaserGame.scene.resume("HighwayScene");
        },
        startShift: () => this.startShift(),
        selectOption: (index) => this.selectOption(index),
        clearRoadblock: () => this.clearRoadblock()
      };
    }
  };
  var app = new TransitionHighwayGame();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVVNN3BROS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9zY2VuZXMvSGlnaHdheVNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL3R5cGVzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvcHV6emxlcy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEhpZ2h3YXlTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0hpZ2h3YXlTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBQVVpaTEVfUk9VTkRTIH0gZnJvbSAnLi9kYXRhL3B1enpsZXMnO1xuaW1wb3J0IHtcbiAgQ2F0ZWdvcnlTY29yZSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExvZ2ljQ2F0ZWdvcnksXG4gIFRyYW5zaXRpb25PcHRpb24sXG59IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAobjogc3RyaW5nKSA9PiBhbnkgfSB9KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuZnVuY3Rpb24gY3JlYXRlRW1wdHlDYXRlZ29yeVN0YXRzKCk6IFJlY29yZDxMb2dpY0NhdGVnb3J5LCBDYXRlZ29yeVNjb3JlPiB7XG4gIHJldHVybiB7XG4gICAgYWRkaXRpb246IHsgY29ycmVjdDogMCwgYXR0ZW1wdHM6IDAgfSxcbiAgICBjb250cmFzdDogeyBjb3JyZWN0OiAwLCBhdHRlbXB0czogMCB9LFxuICAgIGNhdXNlX2VmZmVjdDogeyBjb3JyZWN0OiAwLCBhdHRlbXB0czogMCB9LFxuICAgIGV4YW1wbGU6IHsgY29ycmVjdDogMCwgYXR0ZW1wdHM6IDAgfSxcbiAgICBjb25jZXNzaW9uOiB7IGNvcnJlY3Q6IDAsIGF0dGVtcHRzOiAwIH0sXG4gIH07XG59XG5cbmZ1bmN0aW9uIGRldGVybWluaXN0aWNTaHVmZmxlPFQ+KGl0ZW1zOiBUW10sIHNlZWQ6IG51bWJlcik6IFRbXSB7XG4gIGNvbnN0IGFyciA9IFsuLi5pdGVtc107XG4gIGxldCBzID0gc2VlZDtcbiAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIGNvbnN0IGogPSBzICUgKGkgKyAxKTtcbiAgICBjb25zdCB0bXAgPSBhcnJbaV07XG4gICAgYXJyW2ldID0gYXJyW2pdO1xuICAgIGFycltqXSA9IHRtcDtcbiAgfVxuICByZXR1cm4gYXJyO1xufVxuXG5jbGFzcyBUcmFuc2l0aW9uSGlnaHdheUdhbWUge1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgaGlnaHdheVNjZW5lID0gbmV3IEhpZ2h3YXlTY2VuZSgpO1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgcm91bmRJbmRleCA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBmaXJzdFRyeUNvcnJlY3QgPSAwO1xuICBwcml2YXRlIHRvdGFsQXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIHJvYWRibG9ja3NDbGVhcmVkID0gMDtcbiAgcHJpdmF0ZSBicmlkZ2VMb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3cm9uZ1RyaWVzVGhpc1JvdW5kID0gMDtcbiAgcHJpdmF0ZSBydW5Db3VudCA9IDA7XG4gIHByaXZhdGUgY3VycmVudE9wdGlvbnM6IFRyYW5zaXRpb25PcHRpb25bXSA9IFtdO1xuICBwcml2YXRlIGNhdGVnb3J5U3RhdHMgPSBjcmVhdGVFbXB0eUNhdGVnb3J5U3RhdHMoKTtcblxuICBwdWJsaWMgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgZm9udCByZWFkaW5lc3MgZXJyb3JzIG9uIG9sZGVyIGVuZ2luZXNcbiAgICB9XG5cbiAgICBjb25zdCBzYXZlZEhpZ2ggPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPigndGxoX2hpZ2hfc2NvcmUnLCAwKTtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZEhpZ2gpID8gc2F2ZWRIaWdoIDogMDtcblxuICAgIHZvaWQgdGhpcy5zb3VuZC5wcmVsb2FkKCk7XG4gICAgdGhpcy5odWQuc2V0TXV0ZWRJY29uKHRoaXMuc291bmQuaXNNdXRlZCgpKTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyNkY2UzZWMnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgY2FsbGJhY2tzOiB7XG4gICAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLmhpZ2h3YXlTY2VuZV0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgdGxoX2hpZ2hfc2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG5cbiAgICAvLyBQb2xsIGhhcmR3YXJlIGdhbWVwYWQgZ2VudGx5IGVhY2ggYW5pbWF0aW9uIGZyYW1lXG4gICAgY29uc3QgcG9sbExvb3AgPSAoKSA9PiB7XG4gICAgICB0aGlzLmh1ZC5wb2xsR2FtZXBhZCgpO1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxMb29wKTtcbiAgICB9O1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsTG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5odWQuYnVzLm9uKCdzdGFydC1zaGlmdCcsICgpID0+IHRoaXMuc3RhcnRTaGlmdCgpKTtcbiAgICB0aGlzLmh1ZC5idXMub24oJ3NlbGVjdC1vcHRpb24nLCAoaW5kZXgpID0+IHRoaXMuc2VsZWN0T3B0aW9uKGluZGV4KSk7XG4gICAgdGhpcy5odWQuYnVzLm9uKCdjbGVhci1yb2FkYmxvY2stY2xpY2snLCAoKSA9PiB0aGlzLmNsZWFyUm9hZGJsb2NrKCkpO1xuICAgIHRoaXMuaHVkLmJ1cy5vbigndG9nZ2xlLW11dGUnLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5odWQuc2V0TXV0ZWRJY29uKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaGlnaHdheVNjZW5lLmJ1cy5vbigncm9hZGJsb2NrLXNwYXduZWQnLCAoZXhhbXBsZVRleHQpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVJvYWRibG9ja0FwcGVhcigpO1xuICAgICAgdGhpcy5odWQuc2V0Um9hZGJsb2NrQWxlcnQodHJ1ZSwgZXhhbXBsZVRleHQpO1xuICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaGlnaHdheVNjZW5lLmJ1cy5vbigncm9hZGJsb2NrLWNsZWFyZWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlSb2FkYmxvY2tDbGVhcigpO1xuICAgICAgdGhpcy5yb2FkYmxvY2tzQ2xlYXJlZCsrO1xuICAgICAgdGhpcy5zY29yZSArPSAyNTtcbiAgICAgIHRoaXMuaHVkLnNldFJvYWRibG9ja0FsZXJ0KGZhbHNlKTtcbiAgICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjaygnUm9hZGJsb2NrIGNsZWFyZWQhICsyNSBib251cyBwb2ludHMgXHUyMDE0IHRyYWZmaWMgcmVzdW1pbmcuJywgJ2NvcnJlY3QnLCAxODAwKTtcbiAgICAgIHRoaXMuc3luY0h1ZFN0YXRzKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5oaWdod2F5U2NlbmUuYnVzLm9uKCd0cmFmZmljLXN1cmdlLWNvbXBsZXRlJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMuYWR2YW5jZVJvdW5kKCk7XG4gICAgfSk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGNsZWFubHlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcblxuICAgIHRoaXMucnVuQ291bnQrKztcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnJvdW5kSW5kZXggPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuZmlyc3RUcnlDb3JyZWN0ID0gMDtcbiAgICB0aGlzLnRvdGFsQXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMucm9hZGJsb2Nrc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMuY2F0ZWdvcnlTdGF0cyA9IGNyZWF0ZUVtcHR5Q2F0ZWdvcnlTdGF0cygpO1xuXG4gICAgdGhpcy5odWQuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5sb2FkUm91bmQoMCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFJvdW5kKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCByb3VuZCA9IFBVWlpMRV9ST1VORFNbaW5kZXhdO1xuICAgIHRoaXMucm91bmRJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuYnJpZGdlTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy53cm9uZ1RyaWVzVGhpc1JvdW5kID0gMDtcblxuICAgIHRoaXMuY3VycmVudE9wdGlvbnMgPSBkZXRlcm1pbmlzdGljU2h1ZmZsZShyb3VuZC5vcHRpb25zLCAxMDA5ICsgaW5kZXggKiAzNyArIHRoaXMucnVuQ291bnQgKiAxMyk7XG4gICAgdGhpcy5odWQucmVuZGVyUm91bmQocm91bmQsIHRoaXMuY3VycmVudE9wdGlvbnMpO1xuICAgIHRoaXMuaHVkLnNldFJvYWRibG9ja0FsZXJ0KGZhbHNlKTtcbiAgICB0aGlzLnN5bmNIdWRTdGF0cygpO1xuXG4gICAgdGhpcy5oaWdod2F5U2NlbmUucHJlcGFyZVJvdW5kKHJvdW5kLmhhc1JvYWRibG9jaywgcm91bmQucm9hZGJsb2NrRXhhbXBsZSk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RPcHRpb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYnJpZGdlTG9ja2VkKSByZXR1cm47XG4gICAgY29uc3Qgb3B0aW9uID0gdGhpcy5jdXJyZW50T3B0aW9uc1tpbmRleF07XG4gICAgaWYgKCFvcHRpb24pIHJldHVybjtcblxuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCByb3VuZCA9IFBVWlpMRV9ST1VORFNbdGhpcy5yb3VuZEluZGV4XTtcbiAgICBjb25zdCBjYXRTdGF0ID0gdGhpcy5jYXRlZ29yeVN0YXRzW3JvdW5kLnRhcmdldENhdGVnb3J5XTtcblxuICAgIHRoaXMudG90YWxBdHRlbXB0cysrO1xuICAgIGNhdFN0YXQuYXR0ZW1wdHMrKztcblxuICAgIGlmIChvcHRpb24uaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmJyaWRnZUxvY2tlZCA9IHRydWU7XG4gICAgICBjYXRTdGF0LmNvcnJlY3QrKztcbiAgICAgIGlmICh0aGlzLndyb25nVHJpZXNUaGlzUm91bmQgPT09IDApIHtcbiAgICAgICAgdGhpcy5maXJzdFRyeUNvcnJlY3QrKztcbiAgICAgIH1cblxuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuXG4gICAgICBjb25zdCBiYXNlUHRzID0gdGhpcy53cm9uZ1RyaWVzVGhpc1JvdW5kID09PSAwID8gMTAwIDogNjA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IHRoaXMuc3RyZWFrID49IDIgPyAodGhpcy5zdHJlYWsgLSAxKSAqIDI1IDogMDtcbiAgICAgIGNvbnN0IGdhaW5lZCA9IGJhc2VQdHMgKyBzdHJlYWtCb251cztcbiAgICAgIHRoaXMuc2NvcmUgKz0gZ2FpbmVkO1xuXG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgICAgdm9pZCBzYXZlU3RhdGUoJ3RsaF9oaWdoX3Njb3JlJywgdGhpcy5oaWdoU2NvcmUpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnNvdW5kLnBsYXlTbmFwKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlXaG9vc2goKTtcbiAgICAgIGlmICh0aGlzLnN0cmVhayA+PSAyKSB7XG4gICAgICAgIHRoaXMuc291bmQucGxheVN0cmVhaygpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmh1ZC5tYXJrT3B0aW9uUmVzdWx0KGluZGV4LCBvcHRpb24sIHRydWUpO1xuICAgICAgdGhpcy5odWQuc2V0Um9hZGJsb2NrQWxlcnQoZmFsc2UpO1xuICAgICAgY29uc3QgYm9udXNOb3RlID0gc3RyZWFrQm9udXMgPiAwID8gYCAoKyR7Z2FpbmVkfSBcdTAwQjcgJHt0aGlzLnN0cmVha314IFN0cmVhayEpYCA6IGAgKCske2dhaW5lZH0pYDtcbiAgICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhgJHtvcHRpb24uZmVlZGJhY2t9JHtib251c05vdGV9YCwgJ2NvcnJlY3QnLCAyMjAwKTtcbiAgICAgIHRoaXMuc3luY0h1ZFN0YXRzKCk7XG5cbiAgICAgIHRoaXMuaGlnaHdheVNjZW5lLnBsYWNlQ29ycmVjdEJyaWRnZShvcHRpb24uY2F0ZWdvcnksIG9wdGlvbi50ZXh0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ1RyaWVzVGhpc1JvdW5kKys7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG5cbiAgICAgIHRoaXMuc291bmQucGxheVV0dXJuKCk7XG4gICAgICB0aGlzLmh1ZC5tYXJrT3B0aW9uUmVzdWx0KGluZGV4LCBvcHRpb24sIGZhbHNlKTtcbiAgICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhgTG9naWNhbCBVLVR1cm4hICR7b3B0aW9uLmZlZWRiYWNrfWAsICd3cm9uZycsIDMyMDApO1xuICAgICAgdGhpcy5zeW5jSHVkU3RhdHMoKTtcblxuICAgICAgdGhpcy5oaWdod2F5U2NlbmUudHJpZ2dlcldyb25nQnJpZGdlKG9wdGlvbi50ZXh0KTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGNsZWFyUm9hZGJsb2NrKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHJldHVybiB0aGlzLmhpZ2h3YXlTY2VuZS5jbGVhclJvYWRibG9jayh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVJvdW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLnJvdW5kSW5kZXggKyAxO1xuICAgIGlmIChuZXh0ID49IFBVWlpMRV9ST1VORFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9hZFJvdW5kKG5leHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYnJpZGdlTG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLnNvdW5kLnBsYXlDb21wbGV0ZSgpO1xuXG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ3RsaF9oaWdoX3Njb3JlJywgdGhpcy5oaWdoU2NvcmUpO1xuICAgIH1cblxuICAgIGNvbnN0IGFjY3VyYWN5UGN0ID1cbiAgICAgIHRoaXMudG90YWxBdHRlbXB0cyA+IDBcbiAgICAgICAgPyBNYXRoLnJvdW5kKChQVVpaTEVfUk9VTkRTLmxlbmd0aCAvIHRoaXMudG90YWxBdHRlbXB0cykgKiAxMDApXG4gICAgICAgIDogMTAwO1xuXG4gICAgdGhpcy5oaWdod2F5U2NlbmUuc2V0RGVtb01vZGUodHJ1ZSk7XG4gICAgdGhpcy5odWQucmVuZGVyU3VtbWFyeShcbiAgICAgIHRoaXMuc2NvcmUsXG4gICAgICBNYXRoLm1pbigxMDAsIGFjY3VyYWN5UGN0KSxcbiAgICAgIHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIHRoaXMucm9hZGJsb2Nrc0NsZWFyZWQsXG4gICAgICB0aGlzLmNhdGVnb3J5U3RhdHMsXG4gICAgKTtcbiAgICB0aGlzLmh1ZC5zZXRTY3JlZW4oJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZFN0YXRzKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkLnVwZGF0ZVN0YXRzKFxuICAgICAgTWF0aC5taW4odGhpcy5yb3VuZEluZGV4ICsgMSwgUFVaWkxFX1JPVU5EUy5sZW5ndGgpLFxuICAgICAgUFVaWkxFX1JPVU5EUy5sZW5ndGgsXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5zdHJlYWssXG4gICAgICB0aGlzLmhpZ2hTY29yZSxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMuaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICByb3VuZEluZGV4OiB0aGlzLnJvdW5kSW5kZXgsXG4gICAgICB0b3RhbFJvdW5kczogUFVaWkxFX1JPVU5EUy5sZW5ndGgsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgZmlyc3RUcnlDb3JyZWN0OiB0aGlzLmZpcnN0VHJ5Q29ycmVjdCxcbiAgICAgIHRvdGFsQXR0ZW1wdHM6IHRoaXMudG90YWxBdHRlbXB0cyxcbiAgICAgIHJvYWRibG9ja3NDbGVhcmVkOiB0aGlzLnJvYWRibG9ja3NDbGVhcmVkLFxuICAgICAgYWN0aXZlUm9hZGJsb2NrOiB0aGlzLmhpZ2h3YXlTY2VuZS5oYXNBY3RpdmVSb2FkYmxvY2soKSxcbiAgICAgIGJyaWRnZUxvY2tlZDogdGhpcy5icmlkZ2VMb2NrZWQsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh3aW5kb3cuaW5uZXJXaWR0aCAvIDIpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNTMpLFxuICAgICAgICB2ZWhpY2xlc0FjdGl2ZTogdGhpcy5oaWdod2F5U2NlbmUuZ2V0VmVoaWNsZUNvdW50KCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gdGhpcy5idWlsZFN0YXRlU25hcHNob3QoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHRoaXMuYnVpbGRTdGF0ZVNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5oaWdod2F5U2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5waGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdIaWdod2F5U2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5waGFzZXJHYW1lLnNjZW5lLnJlc3VtZSgnSGlnaHdheVNjZW5lJyk7XG4gICAgICB9LFxuICAgICAgc3RhcnRTaGlmdDogKCkgPT4gdGhpcy5zdGFydFNoaWZ0KCksXG4gICAgICBzZWxlY3RPcHRpb246IChpbmRleDogbnVtYmVyKSA9PiB0aGlzLnNlbGVjdE9wdGlvbihpbmRleCksXG4gICAgICBjbGVhclJvYWRibG9jazogKCkgPT4gdGhpcy5jbGVhclJvYWRibG9jaygpLFxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IFRyYW5zaXRpb25IaWdod2F5R2FtZSgpO1xudm9pZCBhcHAuYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDQVRFR09SWV9NRVRBLCBMb2dpY0NhdGVnb3J5IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEhpZ2h3YXlFdmVudHMge1xuICAnc2NlbmUtcmVhZHknOiAoKSA9PiB2b2lkO1xuICAncm9hZGJsb2NrLXNwYXduZWQnOiAoZXhhbXBsZVRleHQ6IHN0cmluZykgPT4gdm9pZDtcbiAgJ3JvYWRibG9jay1jbGVhcmVkJzogKCkgPT4gdm9pZDtcbiAgJ3RyYWZmaWMtc3VyZ2UtY29tcGxldGUnOiAoKSA9PiB2b2lkO1xufVxuXG50eXBlIFZlaGljbGVTdGF0ZSA9ICdkcml2aW5nJyB8ICd3YWl0aW5nJyB8ICdzdXJnaW5nJyB8ICd1dHVybicgfCAncmV0dXJuaW5nJztcblxuaW50ZXJmYWNlIFZlaGljbGVFbnRpdHkge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYnJha2VHbG93OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBsYW5lOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGJhc2VTcGVlZDogbnVtYmVyO1xuICBzdGF0ZTogVmVoaWNsZVN0YXRlO1xuICB1dHVyblByb2dyZXNzOiBudW1iZXI7XG4gIHV0dXJuU3RhcnRZOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBY3RpdmVSb2FkYmxvY2sge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICByaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBsYW5lOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBwdWxzZVRpbWU6IG51bWJlcjtcbiAgZXhhbXBsZVRleHQ6IHN0cmluZztcbn1cblxuY29uc3QgQ0FSX0tFWVMgPSBbJ2Nhcl90ZWFsJywgJ2Nhcl9jb3JhbCcsICdjYXJfcHVycGxlJywgJ2Nhcl9ncmVlbicsICdjYXJfYW1iZXInXTtcblxuZXhwb3J0IGNsYXNzIEhpZ2h3YXlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyByZWFkb25seSBidXMgPSBuZXcgRXZlbnRFbWl0dGVyPEhpZ2h3YXlFdmVudHM+KCk7XG5cbiAgcHJpdmF0ZSBiYWNrZHJvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIHJvYWRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBicmlkZ2VDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGJyaWRnZURlY2tSZWN0ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBicmlkZ2VCb3JkZXJSZWN0ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBicmlkZ2VTdHJpcGVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBicmlkZ2VMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGdhcFB1bHNlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmFtcExlZnRMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJhbXBSaWdodExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdXR1cm5MYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgdmVoaWNsZXM6IFZlaGljbGVFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIHJvYWRibG9jazogQWN0aXZlUm9hZGJsb2NrIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgZ2FwUHVsc2VQaGFzZSA9IDA7XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5IGNvbXB1dGVkIG9uIHJlc2l6ZVxuICBwcml2YXRlIHJvYWRZID0gMzYwO1xuICBwcml2YXRlIHJvYWRIZWlnaHQgPSAxNjg7XG4gIHByaXZhdGUgbGFuZVNwYWNpbmcgPSA1MjtcbiAgcHJpdmF0ZSBnYXBMZWZ0WCA9IDUyMDtcbiAgcHJpdmF0ZSBnYXBSaWdodFggPSA3NjA7XG4gIHByaXZhdGUgZ2FwQ2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSB1dHVyblJhZGl1cyA9IDcyO1xuXG4gIC8vIEdhbWVwbGF5IHZpc3VhbCBzdGF0ZVxuICBwcml2YXRlIGRlbW9Nb2RlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBicmlkZ2VPcGVuID0gdHJ1ZTtcbiAgcHJpdmF0ZSBicmlkZ2VDb2xvciA9IDB4MGQ5NDg4O1xuICBwcml2YXRlIHN1cmdlVGltZXIgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdTdXJnZUNhbGxiYWNrID0gZmFsc2U7XG4gIHByaXZhdGUgcm9hZGJsb2NrU2NoZWR1bGVUaW1lciA9IC0xO1xuICBwcml2YXRlIHBlbmRpbmdSb2FkYmxvY2tUZXh0ID0gJyc7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0hpZ2h3YXlTY2VuZScpO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdoaWdod2F5X2JhY2tkcm9wJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9oaWdod2F5X2JhY2tkcm9wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FyX3RlYWwnLCAnYXNzZXRzL3Nwcml0ZXMvY2FyX3RlYWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjYXJfY29yYWwnLCAnYXNzZXRzL3Nwcml0ZXMvY2FyX2NvcmFsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FyX3B1cnBsZScsICdhc3NldHMvc3ByaXRlcy9jYXJfcHVycGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FyX2dyZWVuJywgJ2Fzc2V0cy9zcHJpdGVzL2Nhcl9ncmVlbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Nhcl9hbWJlcicsICdhc3NldHMvc3ByaXRlcy9jYXJfYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyb2FkYmxvY2tfaGF6YXJkJywgJ2Fzc2V0cy9zcHJpdGVzL3JvYWRibG9ja19oYXphcmQucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmllbGRzIHNhZmVseSBmb3Igc2luZ2xldG9uIHNjZW5lIHJlc3RhcnRzXG4gICAgdGhpcy52ZWhpY2xlcyA9IFtdO1xuICAgIHRoaXMucm9hZGJsb2NrID0gbnVsbDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwO1xuICAgIHRoaXMuZ2FwUHVsc2VQaGFzZSA9IDA7XG4gICAgdGhpcy5kZW1vTW9kZSA9IHRydWU7XG4gICAgdGhpcy5icmlkZ2VPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLnN1cmdlVGltZXIgPSAwO1xuICAgIHRoaXMucGVuZGluZ1N1cmdlQ2FsbGJhY2sgPSBmYWxzZTtcbiAgICB0aGlzLnJvYWRibG9ja1NjaGVkdWxlVGltZXIgPSAtMTtcblxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3BhcnRpY2xlX2RvdCcpKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5tYWtlLmdyYXBoaWNzKHsgeDogMCwgeTogMCB9KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZSg4LCA4LCA4KTtcbiAgICAgIGcuZ2VuZXJhdGVUZXh0dXJlKCdwYXJ0aWNsZV9kb3QnLCAxNiwgMTYpO1xuICAgICAgZy5kZXN0cm95KCk7XG4gICAgfVxuXG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnNjYWxlO1xuXG4gICAgdGhpcy5iYWNrZHJvcCA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgd2lkdGgsIGhlaWdodCwgJ2hpZ2h3YXlfYmFja2Ryb3AnKS5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy5iYWNrZHJvcC5zZXRBbHBoYSgwLjk1KTtcblxuICAgIHRoaXMucm9hZEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmdhcFB1bHNlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gUmFtcCAmIFUtdHVybiBhcmNoaXRlY3R1cmFsIGxhYmVsc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNmOGZhZmMnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzFlMjkzYicsXG4gICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDMgfSxcbiAgICB9O1xuICAgIHRoaXMucmFtcExlZnRMYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1AxIEVYSVQgUkFNUCAgXHUyNUI2JywgbGFiZWxTdHlsZSkuc2V0T3JpZ2luKDEsIDAuNSkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5yYW1wUmlnaHRMYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1x1MjVCNiAgUDIgRU5UUlkgUkFNUCcsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDUpO1xuICAgIHRoaXMudXR1cm5MYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1x1MjFCQSBMT0dJQ0FMIFUtVFVSTiBMT09QJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzk5MWIxYicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZmVlMmUyJyxcbiAgICAgIHBhZGRpbmc6IHsgeDogNywgeTogMiB9LFxuICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyBEeW5hbWljIFRyYW5zaXRpb24gQnJpZGdlIERlY2tcbiAgICB0aGlzLmJyaWRnZUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmJyaWRnZUJvcmRlclJlY3QgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMjIwLCAxNjQsIDB4MGQ5NDg4LCAxKTtcbiAgICB0aGlzLmJyaWRnZURlY2tSZWN0ID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDAsIDIxMiwgMTUyLCAweDI2MzQ0NywgMSk7XG4gICAgdGhpcy5icmlkZ2VTdHJpcGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5icmlkZ2VMYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJzsgbW9yZW92ZXIsJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGQ5NDg4JyxcbiAgICAgIHBhZGRpbmc6IHsgeDogMTAsIHk6IDQgfSxcbiAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5icmlkZ2VDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMuYnJpZGdlQm9yZGVyUmVjdCxcbiAgICAgIHRoaXMuYnJpZGdlRGVja1JlY3QsXG4gICAgICB0aGlzLmJyaWRnZVN0cmlwZUdyYXBoaWNzLFxuICAgICAgdGhpcy5icmlkZ2VMYWJlbCxcbiAgICBdKTtcblxuICAgIHRoaXMubGF5b3V0U2NlbmUod2lkdGgsIGhlaWdodCk7XG4gICAgdGhpcy5zZXREZW1vTW9kZSh0cnVlKTtcblxuICAgIC8vIFNlZWQgaW5pdGlhbCB0cmFmZmljIHNvIHRoZSBsaXZlIHRpdGxlIHdvcmxkIGlzIGltbWVkaWF0ZWx5IGxpdmVseVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXduVmVoaWNsZShpICUgMywgKHdpZHRoIC8gNikgKiBpICsgNDApO1xuICAgIH1cblxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZS1yZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYmFja2Ryb3Auc2V0U2l6ZSh3aWR0aCwgaGVpZ2h0KTtcbiAgICBjb25zdCBzY2FsZUJnID0gTWF0aC5tYXgod2lkdGggLyAyMDQ4LCBoZWlnaHQgLyAxMDI0LCAwLjc1KTtcbiAgICB0aGlzLmJhY2tkcm9wLnNldFRpbGVTY2FsZShzY2FsZUJnLCBzY2FsZUJnKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSBoZWlnaHQgPCA0NjA7XG4gICAgdGhpcy5yb2FkWSA9IGNvbXBhY3QgPyBNYXRoLnJvdW5kKGhlaWdodCAqIDAuNTQpIDogTWF0aC5yb3VuZChoZWlnaHQgKiAwLjUzKTtcbiAgICB0aGlzLnJvYWRIZWlnaHQgPSBjb21wYWN0ID8gMTE0IDogTWF0aC5taW4oMTY4LCBNYXRoLm1heCgxMjYsIE1hdGgucm91bmQoaGVpZ2h0ICogMC4yMykpKTtcbiAgICB0aGlzLmxhbmVTcGFjaW5nID0gdGhpcy5yb2FkSGVpZ2h0IC8gMztcblxuICAgIGNvbnN0IGdhcFdpZHRoID0gTWF0aC5taW4oMjUwLCBNYXRoLm1heCgxNTAsIE1hdGgucm91bmQod2lkdGggKiAwLjIpKSk7XG4gICAgdGhpcy5nYXBDZW50ZXJYID0gTWF0aC5yb3VuZCh3aWR0aCAqIDAuNSk7XG4gICAgdGhpcy5nYXBMZWZ0WCA9IHRoaXMuZ2FwQ2VudGVyWCAtIE1hdGgucm91bmQoZ2FwV2lkdGggLyAyKTtcbiAgICB0aGlzLmdhcFJpZ2h0WCA9IHRoaXMuZ2FwQ2VudGVyWCArIE1hdGgucm91bmQoZ2FwV2lkdGggLyAyKTtcbiAgICB0aGlzLnV0dXJuUmFkaXVzID0gY29tcGFjdCA/IDQyIDogTWF0aC5taW4oNzIsIE1hdGgubWF4KDQ4LCBNYXRoLnJvdW5kKGhlaWdodCAqIDAuMDk1KSkpO1xuXG4gICAgdGhpcy5kcmF3SGlnaHdheUdlb21ldHJ5KHdpZHRoKTtcblxuICAgIHRoaXMucmFtcExlZnRMYWJlbC5zZXRQb3NpdGlvbih0aGlzLmdhcExlZnRYIC0gMTIsIHRoaXMucm9hZFkgLSB0aGlzLnJvYWRIZWlnaHQgLyAyIC0gMTQpO1xuICAgIHRoaXMucmFtcFJpZ2h0TGFiZWwuc2V0UG9zaXRpb24odGhpcy5nYXBSaWdodFggKyAxMiwgdGhpcy5yb2FkWSAtIHRoaXMucm9hZEhlaWdodCAvIDIgLSAxNCk7XG4gICAgdGhpcy51dHVybkxhYmVsLnNldFBvc2l0aW9uKFxuICAgICAgdGhpcy5nYXBMZWZ0WCAtIDE2LFxuICAgICAgdGhpcy5yb2FkWSArIHRoaXMucm9hZEhlaWdodCAvIDIgKyB0aGlzLnV0dXJuUmFkaXVzICsgKGNvbXBhY3QgPyAxMiA6IDE2KSxcbiAgICApO1xuXG4gICAgdGhpcy5icmlkZ2VDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5nYXBDZW50ZXJYLCB0aGlzLnJvYWRZKTtcbiAgICB0aGlzLmJyaWRnZUJvcmRlclJlY3Quc2V0U2l6ZShnYXBXaWR0aCArIDgsIHRoaXMucm9hZEhlaWdodCArIDEwKTtcbiAgICB0aGlzLmJyaWRnZURlY2tSZWN0LnNldFNpemUoZ2FwV2lkdGggLSA0LCB0aGlzLnJvYWRIZWlnaHQgLSA0KTtcbiAgICB0aGlzLmJyaWRnZUxhYmVsLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTNweCcgOiAnMTZweCcpO1xuICAgIHRoaXMuYnJpZGdlTGFiZWwuc2V0UG9zaXRpb24oMCwgLSh0aGlzLnJvYWRIZWlnaHQgLyAyKSAtIChjb21wYWN0ID8gMTIgOiAxNCkpO1xuICAgIHRoaXMucmVkcmF3QnJpZGdlU3RyaXBlcyhnYXBXaWR0aCAtIDgpO1xuXG4gICAgLy8gUmVwb3NpdGlvbiBhY3RpdmUgdmVoaWNsZXMgc21vb3RobHkgb250byB1cGRhdGVkIGxhbmUgWVxuICAgIGZvciAoY29uc3QgdiBvZiB0aGlzLnZlaGljbGVzKSB7XG4gICAgICBpZiAodi5zdGF0ZSAhPT0gJ3V0dXJuJyAmJiB2LnN0YXRlICE9PSAncmV0dXJuaW5nJykge1xuICAgICAgICB2LnNwcml0ZS55ID0gdGhpcy5nZXRMYW5lWSh2LmxhbmUpO1xuICAgICAgfVxuICAgICAgY29uc3QgY2FyU2NhbGUgPSB0aGlzLmdldENhclNjYWxlKCk7XG4gICAgICB2LnNwcml0ZS5zZXRTY2FsZShjYXJTY2FsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucm9hZGJsb2NrKSB7XG4gICAgICB0aGlzLnJvYWRibG9jay54ID0gdGhpcy5nYXBMZWZ0WCAtIE1hdGgubWluKDE4MCwgTWF0aC5tYXgoOTUsIHdpZHRoICogMC4xNCkpO1xuICAgICAgdGhpcy5yb2FkYmxvY2sueSA9IHRoaXMuZ2V0TGFuZVkodGhpcy5yb2FkYmxvY2subGFuZSk7XG4gICAgICB0aGlzLnJvYWRibG9jay5jb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5yb2FkYmxvY2sueCwgdGhpcy5yb2FkYmxvY2sueSk7XG4gICAgICBjb25zdCByYlNjYWxlID0gdGhpcy5nZXRSb2FkYmxvY2tTY2FsZSgpO1xuICAgICAgdGhpcy5yb2FkYmxvY2suc3ByaXRlLnNldFNjYWxlKHJiU2NhbGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hpZ2h3YXlHZW9tZXRyeSh3aWR0aDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucm9hZEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHRvcFkgPSB0aGlzLnJvYWRZIC0gdGhpcy5yb2FkSGVpZ2h0IC8gMjtcbiAgICBjb25zdCBib3RZID0gdGhpcy5yb2FkWSArIHRoaXMucm9hZEhlaWdodCAvIDI7XG5cbiAgICAvLyAxLiBDdXJ2ZWQgTG9naWNhbCBVLVR1cm4gTG9vcCBiZW5lYXRoIFBhcmFncmFwaCAxIGV4aXQgcmFtcFxuICAgIGNvbnN0IGxvb3BDZW50ZXJYID0gdGhpcy5nYXBMZWZ0WCAtIDE4O1xuICAgIGNvbnN0IGxvb3BDZW50ZXJZID0gYm90WSArIDEwO1xuICAgIGNvbnN0IG91dGVyUiA9IHRoaXMudXR1cm5SYWRpdXMgKyAxNjtcbiAgICBjb25zdCBpbm5lclIgPSBNYXRoLm1heCgxOCwgdGhpcy51dHVyblJhZGl1cyAtIDE4KTtcblxuICAgIC8vIEFzcGhhbHQgVS10dXJuIGFyY1xuICAgIGcubGluZVN0eWxlKG91dGVyUiAtIGlubmVyUiwgMHgzMzQxNTUsIDAuOTIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMobG9vcENlbnRlclgsIGxvb3BDZW50ZXJZLCAob3V0ZXJSICsgaW5uZXJSKSAvIDIsIDAsIE1hdGguUEksIGZhbHNlKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFJlZC1vcmFuZ2Ugd2FybmluZyBlZGdlIG9uIFUtdHVybiBsb29wXG4gICAgZy5saW5lU3R5bGUoMywgMHhmODcxNzEsIDAuNzUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMobG9vcENlbnRlclgsIGxvb3BDZW50ZXJZLCBvdXRlclIsIDAsIE1hdGguUEksIGZhbHNlKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIERhc2hlZCBjZW50ZXJsaW5lIG9uIFUtdHVybiBsb29wXG4gICAgZy5saW5lU3R5bGUoMiwgMHhmZWYwOGEsIDAuNzUpO1xuICAgIGNvbnN0IG1pZFIgPSAob3V0ZXJSICsgaW5uZXJSKSAvIDI7XG4gICAgZm9yIChsZXQgZGVnID0gMTI7IGRlZyA8IDE3MDsgZGVnICs9IDIyKSB7XG4gICAgICBjb25zdCBhMSA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKGRlZyk7XG4gICAgICBjb25zdCBhMiA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKGRlZyArIDEwKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLmFyYyhsb29wQ2VudGVyWCwgbG9vcENlbnRlclksIG1pZFIsIGExLCBhMiwgZmFsc2UpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gMi4gQnJpZGdlIEdhcCBjaGFzbSAoc3VidGxlIGFyY2hpdGVjdHVyYWwgYmx1ZXByaW50IHBpdClcbiAgICBnLmZpbGxTdHlsZSgweGNiZDVlMSwgMC43NSk7XG4gICAgZy5maWxsUmVjdCh0aGlzLmdhcExlZnRYLCB0b3BZIC0gNCwgdGhpcy5nYXBSaWdodFggLSB0aGlzLmdhcExlZnRYLCB0aGlzLnJvYWRIZWlnaHQgKyA4KTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDY0NzQ4YiwgMC42KTtcbiAgICBnLnN0cm9rZVJlY3QodGhpcy5nYXBMZWZ0WCwgdG9wWSAtIDQsIHRoaXMuZ2FwUmlnaHRYIC0gdGhpcy5nYXBMZWZ0WCwgdGhpcy5yb2FkSGVpZ2h0ICsgOCk7XG5cbiAgICAvLyAzLiBMZWZ0IEhpZ2h3YXkgKFBhcmFncmFwaCAxIEV4aXQgUmFtcCkgJiBSaWdodCBIaWdod2F5IChQYXJhZ3JhcGggMiBFbnRyeSBSYW1wKVxuICAgIGNvbnN0IGRyYXdSb2FkU2VnbWVudCA9ICh4MDogbnVtYmVyLCBzZWdXOiBudW1iZXIpID0+IHtcbiAgICAgIC8vIERyb3Agc2hhZG93XG4gICAgICBnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC4xNik7XG4gICAgICBnLmZpbGxSZWN0KHgwLCB0b3BZICsgNiwgc2VnVywgdGhpcy5yb2FkSGVpZ2h0ICsgNCk7XG5cbiAgICAgIC8vIFNob3VsZGVyIGJvcmRlcnNcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZTJlOGYwLCAxKTtcbiAgICAgIGcuZmlsbFJlY3QoeDAsIHRvcFkgLSA1LCBzZWdXLCB0aGlzLnJvYWRIZWlnaHQgKyAxMCk7XG5cbiAgICAgIC8vIEFzcGhhbHQgc3VyZmFjZVxuICAgICAgZy5maWxsU3R5bGUoMHgxZTI5M2IsIDEpO1xuICAgICAgZy5maWxsUmVjdCh4MCwgdG9wWSwgc2VnVywgdGhpcy5yb2FkSGVpZ2h0KTtcblxuICAgICAgLy8gRWRnZSBsaW5lc1xuICAgICAgZy5maWxsU3R5bGUoMHhmOGZhZmMsIDAuODUpO1xuICAgICAgZy5maWxsUmVjdCh4MCwgdG9wWSArIDMsIHNlZ1csIDIpO1xuICAgICAgZy5maWxsUmVjdCh4MCwgYm90WSAtIDUsIHNlZ1csIDIpO1xuXG4gICAgICAvLyBEYXNoZWQgbGFuZSBkaXZpZGVycyAoYmV0d2VlbiAzIGxhbmVzKVxuICAgICAgZy5maWxsU3R5bGUoMHhmYmJmMjQsIDAuODUpO1xuICAgICAgZm9yIChsZXQgbGFuZURpdiA9IDE7IGxhbmVEaXYgPD0gMjsgbGFuZURpdisrKSB7XG4gICAgICAgIGNvbnN0IGx5ID0gdG9wWSArIGxhbmVEaXYgKiB0aGlzLmxhbmVTcGFjaW5nO1xuICAgICAgICBmb3IgKGxldCBkeCA9IHgwICsgMTI7IGR4IDwgeDAgKyBzZWdXIC0gMTg7IGR4ICs9IDM2KSB7XG4gICAgICAgICAgZy5maWxsUmVjdChkeCwgbHkgLSAxLjUsIDIwLCAzKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBTdWJ0bGUgcGF2ZW1lbnQgY2hldnJvbnMgcG9pbnRpbmcgcmlnaHRcbiAgICAgIGcuZmlsbFN0eWxlKDB4NDc1NTY5LCAwLjYpO1xuICAgICAgZm9yIChsZXQgbGFuZSA9IDA7IGxhbmUgPCAzOyBsYW5lKyspIHtcbiAgICAgICAgY29uc3QgY3kgPSB0aGlzLmdldExhbmVZKGxhbmUpO1xuICAgICAgICBmb3IgKGxldCBjeCA9IHgwICsgNjA7IGN4IDwgeDAgKyBzZWdXIC0gNDA7IGN4ICs9IDE1MCkge1xuICAgICAgICAgIGcuZmlsbFRyaWFuZ2xlKGN4LCBjeSAtIDYsIGN4ICsgMTAsIGN5LCBjeCwgY3kgKyA2KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH07XG5cbiAgICBkcmF3Um9hZFNlZ21lbnQoMCwgdGhpcy5nYXBMZWZ0WCk7XG4gICAgZHJhd1JvYWRTZWdtZW50KHRoaXMuZ2FwUmlnaHRYLCB3aWR0aCAtIHRoaXMuZ2FwUmlnaHRYKTtcblxuICAgIC8vIFJhbXAgZWRnZSBidW1wZXIgcGlsbGFyc1xuICAgIGcuZmlsbFN0eWxlKDB4MjU2M2ViLCAxKTtcbiAgICBnLmZpbGxSZWN0KHRoaXMuZ2FwTGVmdFggLSA1LCB0b3BZIC0gNiwgNiwgdGhpcy5yb2FkSGVpZ2h0ICsgMTIpO1xuICAgIGcuZmlsbFN0eWxlKDB4MGY3NjZlLCAxKTtcbiAgICBnLmZpbGxSZWN0KHRoaXMuZ2FwUmlnaHRYIC0gMSwgdG9wWSAtIDYsIDYsIHRoaXMucm9hZEhlaWdodCArIDEyKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3QnJpZGdlU3RyaXBlcyhpbm5lcldpZHRoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5icmlkZ2VTdHJpcGVHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgZy5maWxsU3R5bGUoMHhmOGZhZmMsIDAuNTUpO1xuICAgIGNvbnN0IGhhbGZIID0gdGhpcy5yb2FkSGVpZ2h0IC8gMjtcbiAgICBmb3IgKGxldCBsYW5lRGl2ID0gMTsgbGFuZURpdiA8PSAyOyBsYW5lRGl2KyspIHtcbiAgICAgIGNvbnN0IGx5ID0gLWhhbGZIICsgbGFuZURpdiAqIHRoaXMubGFuZVNwYWNpbmc7XG4gICAgICBmb3IgKGxldCBkeCA9IC1pbm5lcldpZHRoIC8gMiArIDEwOyBkeCA8IGlubmVyV2lkdGggLyAyIC0gMTQ7IGR4ICs9IDI4KSB7XG4gICAgICAgIGcuZmlsbFJlY3QoZHgsIGx5IC0gMSwgMTQsIDIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0TGFuZVkobGFuZTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB0b3BZID0gdGhpcy5yb2FkWSAtIHRoaXMucm9hZEhlaWdodCAvIDI7XG4gICAgcmV0dXJuIHRvcFkgKyAobGFuZSArIDAuNSkgKiB0aGlzLmxhbmVTcGFjaW5nO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDYXJTY2FsZSgpOiBudW1iZXIge1xuICAgIC8vIENhciBzcHJpdGUgYm9keSBoZWlnaHQgaXMgfjE0OHB4IGluc2lkZSA1MTJ4MjU2IGNhbnZhc1xuICAgIGNvbnN0IHRhcmdldENhckhlaWdodCA9IHRoaXMubGFuZVNwYWNpbmcgKiAwLjYyO1xuICAgIHJldHVybiBQaGFzZXIuTWF0aC5DbGFtcCh0YXJnZXRDYXJIZWlnaHQgLyAxNDgsIDAuMTQsIDAuMzQpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRSb2FkYmxvY2tTY2FsZSgpOiBudW1iZXIge1xuICAgIC8vIFJvYWRibG9jayBzcHJpdGUgYm9keSBoZWlnaHQgaXMgfjkycHggaW5zaWRlIDI1NngxMjggY2FudmFzXG4gICAgY29uc3QgdGFyZ2V0SCA9IHRoaXMubGFuZVNwYWNpbmcgKiAwLjc4O1xuICAgIHJldHVybiBQaGFzZXIuTWF0aC5DbGFtcCh0YXJnZXRIIC8gOTIsIDAuMjQsIDAuNTYpO1xuICB9XG5cbiAgcHVibGljIHNldERlbW9Nb2RlKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmRlbW9Nb2RlID0gZW5hYmxlZDtcbiAgICBpZiAoZW5hYmxlZCkge1xuICAgICAgdGhpcy5icmlkZ2VPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnJpZGdlQ29sb3IgPSAweDBkOTQ4ODtcbiAgICAgIHRoaXMuYnJpZGdlQm9yZGVyUmVjdC5zZXRGaWxsU3R5bGUoMHgwZDk0ODgsIDEpO1xuICAgICAgdGhpcy5icmlkZ2VMYWJlbC5zZXRUZXh0KCc7IG1vcmVvdmVyLCcpLnNldEJhY2tncm91bmRDb2xvcignIzBkOTQ4OCcpO1xuICAgICAgdGhpcy5icmlkZ2VDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKS5zZXRBbHBoYSgxKS5zZXRTY2FsZSgxKTtcbiAgICAgIHRoaXMuY2xlYXJSb2FkYmxvY2soZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwcmVwYXJlUm91bmQoaGFzUm9hZGJsb2NrOiBib29sZWFuLCByb2FkYmxvY2tFeGFtcGxlPzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5kZW1vTW9kZSA9IGZhbHNlO1xuICAgIHRoaXMuYnJpZGdlT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMucGVuZGluZ1N1cmdlQ2FsbGJhY2sgPSBmYWxzZTtcbiAgICB0aGlzLnN1cmdlVGltZXIgPSAwO1xuICAgIHRoaXMuYnJpZGdlQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuY2xlYXJSb2FkYmxvY2soZmFsc2UpO1xuXG4gICAgLy8gRW5zdXJlIG5vIHZlaGljbGUgaXMgbGVmdCBmbG9hdGluZyBpbnNpZGUgdGhlIG5ld2x5IG9wZW5lZCBicmlkZ2UgZ2FwXG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMudmVoaWNsZXMpIHtcbiAgICAgIGlmICh2LnNwcml0ZS54ID49IHRoaXMuZ2FwTGVmdFggLSAzMCAmJiB2LnNwcml0ZS54IDw9IHRoaXMuZ2FwUmlnaHRYICsgMTYpIHtcbiAgICAgICAgdi5zcHJpdGUueCA9IHRoaXMuZ2FwUmlnaHRYICsgMzY7XG4gICAgICAgIHYuc3RhdGUgPSAnZHJpdmluZyc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU2NoZWR1bGUgcm9hZGJsb2NrIGEgbW9tZW50IGFmdGVyIHJvdW5kIHN0YXJ0cyBzbyBwbGF5ZXIgc2VlcyBpdCBkcm9wIG9udG8gYSBsYW5lXG4gICAgaWYgKGhhc1JvYWRibG9jaykge1xuICAgICAgdGhpcy5yb2FkYmxvY2tTY2hlZHVsZVRpbWVyID0gMS42O1xuICAgICAgdGhpcy5wZW5kaW5nUm9hZGJsb2NrVGV4dCA9IHJvYWRibG9ja0V4YW1wbGUgfHwgJ0RhbmdsaW5nIE1vZGlmaWVyIFJvYWRibG9jayEnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJvYWRibG9ja1NjaGVkdWxlVGltZXIgPSAtMTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxhY2VDb3JyZWN0QnJpZGdlKGNhdGVnb3J5OiBMb2dpY0NhdGVnb3J5LCBwaHJhc2U6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IG1ldGEgPSBDQVRFR09SWV9NRVRBW2NhdGVnb3J5XTtcbiAgICB0aGlzLmJyaWRnZUNvbG9yID0gbWV0YS5jb2xvck51bTtcbiAgICB0aGlzLmJyaWRnZU9wZW4gPSB0cnVlO1xuXG4gICAgdGhpcy5icmlkZ2VCb3JkZXJSZWN0LnNldEZpbGxTdHlsZShtZXRhLmNvbG9yTnVtLCAxKTtcbiAgICB0aGlzLmJyaWRnZUxhYmVsLnNldFRleHQocGhyYXNlKS5zZXRCYWNrZ3JvdW5kQ29sb3IobWV0YS5jb2xvckhleCk7XG4gICAgdGhpcy5icmlkZ2VDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKS5zZXRBbHBoYSgxKS5zZXRTY2FsZSgwLjc1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmJyaWRnZUNvbnRhaW5lcixcbiAgICAgIHNjYWxlWDogMSxcbiAgICAgIHNjYWxlWTogMSxcbiAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIC8vIENlbGVicmF0b3J5IHBhcnRpY2xlIGJ1cnN0IGF0IGJyaWRnZSBjZW50ZXJcbiAgICBjb25zdCBlbWl0dGVyID0gdGhpcy5hZGQucGFydGljbGVzKHRoaXMuZ2FwQ2VudGVyWCwgdGhpcy5yb2FkWSwgJ3BhcnRpY2xlX2RvdCcsIHtcbiAgICAgIHNwZWVkOiB7IG1pbjogNzAsIG1heDogMjEwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMC43LCBlbmQ6IDAgfSxcbiAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgIGxpZmVzcGFuOiA1MjAsXG4gICAgICB0aW50OiBbbWV0YS5jb2xvck51bSwgMHhmZmZmZmYsIDB4ZmJiZjI0XSxcbiAgICAgIHF1YW50aXR5OiAyMixcbiAgICAgIGVtaXR0aW5nOiBmYWxzZSxcbiAgICB9KS5zZXREZXB0aCgxMik7XG4gICAgZW1pdHRlci5leHBsb2RlKDIyKTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNjAwLCAoKSA9PiBlbWl0dGVyLmRlc3Ryb3koKSk7XG5cbiAgICAvLyBTdXJnZSBhbGwgd2FpdGluZy9kcml2aW5nIHZlaGljbGVzIHNtb290aGx5IGFjcm9zc1xuICAgIGZvciAoY29uc3QgdiBvZiB0aGlzLnZlaGljbGVzKSB7XG4gICAgICBpZiAodi5zdGF0ZSA9PT0gJ3dhaXRpbmcnIHx8IHYuc3RhdGUgPT09ICdkcml2aW5nJykge1xuICAgICAgICB2LnN0YXRlID0gJ3N1cmdpbmcnO1xuICAgICAgICB2LnNwZWVkID0gdi5iYXNlU3BlZWQgKiAxLjk1O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENsZWFyIGFueSBsZWZ0b3ZlciByb2FkYmxvY2sgZ3JhY2VmdWxseSB3aGVuIHJvdW5kIGNvbXBsZXRlc1xuICAgIGlmICh0aGlzLnJvYWRibG9jaykge1xuICAgICAgdGhpcy5jbGVhclJvYWRibG9jayhmYWxzZSk7XG4gICAgfVxuXG4gICAgdGhpcy5zdXJnZVRpbWVyID0gMS4zNTtcbiAgICB0aGlzLnBlbmRpbmdTdXJnZUNhbGxiYWNrID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyV3JvbmdCcmlkZ2UocGhyYXNlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmJyaWRnZU9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmJyaWRnZUJvcmRlclJlY3Quc2V0RmlsbFN0eWxlKDB4ZGMyNjI2LCAxKTtcbiAgICB0aGlzLmJyaWRnZUxhYmVsLnNldFRleHQocGhyYXNlKS5zZXRCYWNrZ3JvdW5kQ29sb3IoJyNkYzI2MjYnKTtcbiAgICB0aGlzLmJyaWRnZUNvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpLnNldEFscGhhKDAuOTUpLnNldFNjYWxlKDEpO1xuXG4gICAgLy8gUXVpY2sgc2hha2UgKyBmYWRlIG91dFxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmJyaWRnZUNvbnRhaW5lcixcbiAgICAgIHg6IHRoaXMuZ2FwQ2VudGVyWCArIDgsXG4gICAgICBkdXJhdGlvbjogNTUsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgICAgcmVwZWF0OiAzLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmJyaWRnZUNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLmdhcENlbnRlclgsIHRoaXMucm9hZFkpO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuYnJpZGdlQ29udGFpbmVyLFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiAzMjAsXG4gICAgICAgICAgZGVsYXk6IDM1MCxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICBpZiAoIXRoaXMuYnJpZGdlT3Blbikge1xuICAgICAgICAgICAgICB0aGlzLmJyaWRnZUNvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKS5zZXRBbHBoYSgxKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICAvLyBTZW5kIHVwIHRvIDMgbGVhZGluZyB2ZWhpY2xlcyBuZWFyIHRoZSBnYXAgaW50byB0aGUgTG9naWNhbCBVLVR1cm4gTG9vcFxuICAgIGxldCBkaXZlcnRlZCA9IDA7XG4gICAgY29uc3Qgc29ydGVkID0gWy4uLnRoaXMudmVoaWNsZXNdLnNvcnQoKGEsIGIpID0+IGIuc3ByaXRlLnggLSBhLnNwcml0ZS54KTtcbiAgICBmb3IgKGNvbnN0IHYgb2Ygc29ydGVkKSB7XG4gICAgICBpZiAoKHYuc3RhdGUgPT09ICd3YWl0aW5nJyB8fCB2LnN0YXRlID09PSAnZHJpdmluZycpICYmIHYuc3ByaXRlLnggPiB0aGlzLmdhcExlZnRYIC0gMjQwICYmIHYuc3ByaXRlLnggPCB0aGlzLmdhcExlZnRYICsgMTApIHtcbiAgICAgICAgdi5zdGF0ZSA9ICd1dHVybic7XG4gICAgICAgIHYudXR1cm5Qcm9ncmVzcyA9IDA7XG4gICAgICAgIHYudXR1cm5TdGFydFkgPSB2LnNwcml0ZS55O1xuICAgICAgICBkaXZlcnRlZCsrO1xuICAgICAgICBpZiAoZGl2ZXJ0ZWQgPj0gMykgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSWYgbm8gdmVoaWNsZSB3YXMgY2xvc2UgZW5vdWdoLCBzcGF3biBhIHZpc2libGUgVS10dXJuIGNhciBpbW1lZGlhdGVseSBzbyBmZWVkYmFjayBpcyB1bm1pc3Rha2FibGVcbiAgICBpZiAoZGl2ZXJ0ZWQgPT09IDApIHtcbiAgICAgIGNvbnN0IGNhciA9IHRoaXMuc3Bhd25WZWhpY2xlKDIsIHRoaXMuZ2FwTGVmdFggLSAyOCk7XG4gICAgICBjYXIuc3RhdGUgPSAndXR1cm4nO1xuICAgICAgY2FyLnV0dXJuUHJvZ3Jlc3MgPSAwO1xuICAgICAgY2FyLnV0dXJuU3RhcnRZID0gY2FyLnNwcml0ZS55O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzcGF3blJvYWRibG9jayhleGFtcGxlVGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucm9hZGJsb2NrIHx8IHRoaXMuZGVtb01vZGUgfHwgdGhpcy5icmlkZ2VPcGVuKSByZXR1cm47XG5cbiAgICBjb25zdCBsYW5lID0gUGhhc2VyLk1hdGguQmV0d2VlbigwLCAyKTtcbiAgICBjb25zdCB4ID0gdGhpcy5nYXBMZWZ0WCAtIE1hdGgubWluKDE4MCwgTWF0aC5tYXgoOTUsIHRoaXMuc2NhbGUud2lkdGggKiAwLjE0KSk7XG4gICAgY29uc3QgeSA9IHRoaXMuZ2V0TGFuZVkobGFuZSk7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoeCwgeSkuc2V0RGVwdGgoOSk7XG4gICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCBNYXRoLm1heCgyOCwgdGhpcy5sYW5lU3BhY2luZyAqIDAuNTQpLCAweGRjMjYyNiwgMC4yMik7XG4gICAgcmluZy5zZXRTdHJva2VTdHlsZSgzLCAweGRjMjYyNiwgMC45KTtcblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdyb2FkYmxvY2tfaGF6YXJkJykuc2V0U2NhbGUodGhpcy5nZXRSb2FkYmxvY2tTY2FsZSgpKTtcbiAgICBjb25zdCBiYWRnZSA9IHRoaXMuYWRkLnRleHQoMCwgLXRoaXMubGFuZVNwYWNpbmcgKiAwLjU2LCAnQ0xFQVIhJywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZGMyNjI2JyxcbiAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb250YWluZXIuYWRkKFtyaW5nLCBzcHJpdGUsIGJhZGdlXSk7XG5cbiAgICAvLyBHZW5lcm91cyBpbnRlcmFjdGl2ZSBoaXQgYXJlYSBmb3IgbW91c2UgYW5kIG1vYmlsZSB0b3VjaFxuICAgIGNvbnN0IGhpdFNpemUgPSBNYXRoLm1heCg2OCwgdGhpcy5sYW5lU3BhY2luZyAqIDEuMyk7XG4gICAgY29udGFpbmVyLnNldFNpemUoaGl0U2l6ZSwgaGl0U2l6ZSk7XG4gICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbGVhclJvYWRibG9jayh0cnVlKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5zZXRTY2FsZSgwLjIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBjb250YWluZXIsXG4gICAgICBzY2FsZVg6IDEsXG4gICAgICBzY2FsZVk6IDEsXG4gICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLnJvYWRibG9jayA9IHtcbiAgICAgIGNvbnRhaW5lcixcbiAgICAgIHNwcml0ZSxcbiAgICAgIHJpbmcsXG4gICAgICBsYW5lLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICBwdWxzZVRpbWU6IDAsXG4gICAgICBleGFtcGxlVGV4dCxcbiAgICB9O1xuXG4gICAgdGhpcy5idXMuZW1pdCgncm9hZGJsb2NrLXNwYXduZWQnLCBleGFtcGxlVGV4dCk7XG4gIH1cblxuICBwdWJsaWMgY2xlYXJSb2FkYmxvY2soYXdhcmRCb251czogYm9vbGVhbik6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5yb2FkYmxvY2spIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCB7IGNvbnRhaW5lciwgeCwgeSB9ID0gdGhpcy5yb2FkYmxvY2s7XG4gICAgdGhpcy5yb2FkYmxvY2sgPSBudWxsO1xuXG4gICAgaWYgKGF3YXJkQm9udXMpIHtcbiAgICAgIGNvbnN0IGVtaXR0ZXIgPSB0aGlzLmFkZC5wYXJ0aWNsZXMoeCwgeSwgJ3BhcnRpY2xlX2RvdCcsIHtcbiAgICAgICAgc3BlZWQ6IHsgbWluOiA2MCwgbWF4OiAxNjAgfSxcbiAgICAgICAgc2NhbGU6IHsgc3RhcnQ6IDAuNjUsIGVuZDogMCB9LFxuICAgICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICAgIGxpZmVzcGFuOiA0MDAsXG4gICAgICAgIHRpbnQ6IFsweGY5NzMxNiwgMHhmZWYwOGEsIDB4ZmZmZmZmXSxcbiAgICAgICAgcXVhbnRpdHk6IDE2LFxuICAgICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgICB9KS5zZXREZXB0aCgxMyk7XG4gICAgICBlbWl0dGVyLmV4cGxvZGUoMTYpO1xuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDQ1MCwgKCkgPT4gZW1pdHRlci5kZXN0cm95KCkpO1xuXG4gICAgICBjb25zdCBmbG9hdFR4dCA9IHRoaXMuYWRkLnRleHQoeCwgeSAtIDEwLCAnKzI1IENMRUFSRUQhJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZWE1ODBjJyxcbiAgICAgICAgc3Ryb2tlOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDE0KTtcblxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogZmxvYXRUeHQsXG4gICAgICAgIHk6IHkgLSA0OCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiA3MDAsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IGZsb2F0VHh0LmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgaWYgKGF3YXJkQm9udXMpIHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3JvYWRibG9jay1jbGVhcmVkJyk7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGhhc0FjdGl2ZVJvYWRibG9jaygpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5yb2FkYmxvY2sgIT09IG51bGw7XG4gIH1cblxuICBwdWJsaWMgZ2V0VmVoaWNsZUNvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMudmVoaWNsZXMubGVuZ3RoO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blZlaGljbGUobGFuZTogbnVtYmVyLCBzdGFydFg/OiBudW1iZXIpOiBWZWhpY2xlRW50aXR5IHtcbiAgICBjb25zdCBrZXkgPSBDQVJfS0VZU1tQaGFzZXIuTWF0aC5CZXR3ZWVuKDAsIENBUl9LRVlTLmxlbmd0aCAtIDEpXTtcbiAgICBjb25zdCB4ID0gc3RhcnRYID8/IC02MDtcbiAgICBjb25zdCB5ID0gdGhpcy5nZXRMYW5lWShsYW5lKTtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCBrZXkpLnNldFNjYWxlKHRoaXMuZ2V0Q2FyU2NhbGUoKSkuc2V0RGVwdGgoNyk7XG4gICAgY29uc3QgYnJha2VHbG93ID0gdGhpcy5hZGQuY2lyY2xlKHggLSAyMiwgeSwgNSwgMHhlZjQ0NDQsIDAuOSkuc2V0VmlzaWJsZShmYWxzZSkuc2V0RGVwdGgoOCk7XG5cbiAgICBjb25zdCBiYXNlU3BlZWQgPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDEyNSwgMTY1KTtcbiAgICBjb25zdCBlbnRpdHk6IFZlaGljbGVFbnRpdHkgPSB7XG4gICAgICBzcHJpdGUsXG4gICAgICBicmFrZUdsb3csXG4gICAgICBsYW5lLFxuICAgICAgc3BlZWQ6IGJhc2VTcGVlZCxcbiAgICAgIGJhc2VTcGVlZCxcbiAgICAgIHN0YXRlOiAnZHJpdmluZycsXG4gICAgICB1dHVyblByb2dyZXNzOiAwLFxuICAgICAgdXR1cm5TdGFydFk6IHksXG4gICAgfTtcbiAgICB0aGlzLnZlaGljbGVzLnB1c2goZW50aXR5KTtcbiAgICByZXR1cm4gZW50aXR5O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3aWR0aCA9IHRoaXMuc2NhbGUud2lkdGg7XG5cbiAgICAvLyAxLiBQdWxzaW5nIGJyaWRnZSBnYXAgb3V0bGluZSB3aGVuIHdhaXRpbmcgZm9yIHBsYXllciBjaG9pY2VcbiAgICB0aGlzLmdhcFB1bHNlUGhhc2UgKz0gZHQgKiAzLjQ7XG4gICAgdGhpcy5nYXBQdWxzZUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgaWYgKCF0aGlzLmJyaWRnZU9wZW4gJiYgIXRoaXMuZGVtb01vZGUpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMC40ICsgMC40NSAqIE1hdGguc2luKHRoaXMuZ2FwUHVsc2VQaGFzZSk7XG4gICAgICBjb25zdCB0b3BZID0gdGhpcy5yb2FkWSAtIHRoaXMucm9hZEhlaWdodCAvIDI7XG4gICAgICB0aGlzLmdhcFB1bHNlR3JhcGhpY3MubGluZVN0eWxlKDMsIDB4MDI4NGM3LCBhbHBoYSk7XG4gICAgICB0aGlzLmdhcFB1bHNlR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICAgIHRoaXMuZ2FwTGVmdFggKyA0LFxuICAgICAgICB0b3BZICsgNCxcbiAgICAgICAgdGhpcy5nYXBSaWdodFggLSB0aGlzLmdhcExlZnRYIC0gOCxcbiAgICAgICAgdGhpcy5yb2FkSGVpZ2h0IC0gOCxcbiAgICAgICAgOCxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gMi4gU2NoZWR1bGVkIHJvYWRibG9jayBkcm9wXG4gICAgaWYgKHRoaXMucm9hZGJsb2NrU2NoZWR1bGVUaW1lciA+IDApIHtcbiAgICAgIHRoaXMucm9hZGJsb2NrU2NoZWR1bGVUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnJvYWRibG9ja1NjaGVkdWxlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXduUm9hZGJsb2NrKHRoaXMucGVuZGluZ1JvYWRibG9ja1RleHQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIFJvYWRibG9jayBwdWxzZSBhbmltYXRpb25cbiAgICBpZiAodGhpcy5yb2FkYmxvY2spIHtcbiAgICAgIHRoaXMucm9hZGJsb2NrLnB1bHNlVGltZSArPSBkdCAqIDU7XG4gICAgICBjb25zdCBzID0gMSArIDAuMSAqIE1hdGguc2luKHRoaXMucm9hZGJsb2NrLnB1bHNlVGltZSk7XG4gICAgICB0aGlzLnJvYWRibG9jay5yaW5nLnNldFNjYWxlKHMpO1xuICAgIH1cblxuICAgIC8vIDQuIFN1cmdlIGNvbXBsZXRpb24gdGltZXIgKGFkdmFuY2VzIHRvIG5leHQgcm91bmQgYWZ0ZXIgdHJhZmZpYyBmbG93cyBjbGVhbmx5IGFjcm9zcylcbiAgICBpZiAodGhpcy5wZW5kaW5nU3VyZ2VDYWxsYmFjaykge1xuICAgICAgdGhpcy5zdXJnZVRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3VyZ2VUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMucGVuZGluZ1N1cmdlQ2FsbGJhY2sgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndHJhZmZpYy1zdXJnZS1jb21wbGV0ZScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIFZlaGljbGUgc3Bhd25pbmdcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwICYmIHRoaXMudmVoaWNsZXMubGVuZ3RoIDwgMTEpIHtcbiAgICAgIGNvbnN0IGxhbmUgPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDAsIDIpO1xuICAgICAgY29uc3QgdG9vQ2xvc2UgPSB0aGlzLnZlaGljbGVzLnNvbWUoKHYpID0+IHYubGFuZSA9PT0gbGFuZSAmJiB2LnNwcml0ZS54IDwgNzUgJiYgdi5zdGF0ZSAhPT0gJ3JldHVybmluZycpO1xuICAgICAgaWYgKCF0b29DbG9zZSkge1xuICAgICAgICB0aGlzLnNwYXduVmVoaWNsZShsYW5lKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25UaW1lciA9IHRoaXMuYnJpZGdlT3BlbiA/IDAuNTggOiAwLjk1O1xuICAgIH1cblxuICAgIC8vIDYuIFZlaGljbGUgbW92ZW1lbnQgJiBsYW5lIHNwYWNpbmdcbiAgICBjb25zdCBtaW5TcGFjaW5nID0gTWF0aC5tYXgoNjYsIHRoaXMuc2NhbGUud2lkdGggKiAwLjA2OCk7XG4gICAgY29uc3QgYm90WSA9IHRoaXMucm9hZFkgKyB0aGlzLnJvYWRIZWlnaHQgLyAyO1xuICAgIGNvbnN0IGxvb3BDZW50ZXJYID0gdGhpcy5nYXBMZWZ0WCAtIDE4O1xuICAgIGNvbnN0IGxvb3BDZW50ZXJZID0gYm90WSArIDEwO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMudmVoaWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHYgPSB0aGlzLnZlaGljbGVzW2ldO1xuXG4gICAgICBpZiAodi5zdGF0ZSA9PT0gJ3V0dXJuJykge1xuICAgICAgICB2LnV0dXJuUHJvZ3Jlc3MgKz0gZHQgKiAxLjQ1O1xuICAgICAgICBjb25zdCB0ID0gTWF0aC5taW4odi51dHVyblByb2dyZXNzLCAxKTtcbiAgICAgICAgY29uc3QgYW5nbGUgPSB0ICogTWF0aC5QSTsgLy8gMCAocmlnaHQpIC0+IFBJLzIgKGJvdHRvbSkgLT4gUEkgKGxlZnQpXG4gICAgICAgIGNvbnN0IHIgPSB0aGlzLnV0dXJuUmFkaXVzO1xuICAgICAgICB2LnNwcml0ZS54ID0gbG9vcENlbnRlclggKyBNYXRoLmNvcyhhbmdsZSkgKiByO1xuICAgICAgICB2LnNwcml0ZS55ID0gbG9vcENlbnRlclkgKyBNYXRoLnNpbihhbmdsZSkgKiByO1xuICAgICAgICB2LnNwcml0ZS5zZXRSb3RhdGlvbihhbmdsZSArIE1hdGguUEkgLyAyKTtcbiAgICAgICAgdi5icmFrZUdsb3cuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICAgIHYuc3RhdGUgPSAncmV0dXJuaW5nJztcbiAgICAgICAgICB2LnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLlBJKTtcbiAgICAgICAgICB2LnNwZWVkID0gdi5iYXNlU3BlZWQgKiAxLjE1O1xuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAodi5zdGF0ZSA9PT0gJ3JldHVybmluZycpIHtcbiAgICAgICAgdi5zcHJpdGUueCAtPSB2LnNwZWVkICogZHQ7XG4gICAgICAgIHYuYnJha2VHbG93LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBpZiAodi5zcHJpdGUueCA8IC04MCkge1xuICAgICAgICAgIHYuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICB2LmJyYWtlR2xvdy5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy52ZWhpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIH1cbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbXB1dGUgc3RvcHBpbmcgcG9pbnQgZm9yIHRoaXMgdmVoaWNsZSBpbiBpdHMgbGFuZVxuICAgICAgbGV0IHN0b3BYID0gd2lkdGggKyAyMDA7XG5cbiAgICAgIC8vIFN0b3AgYmVmb3JlIG9wZW4gZ2FwIGlmIGJyaWRnZSBub3QgcGxhY2VkXG4gICAgICBpZiAoIXRoaXMuYnJpZGdlT3BlbiAmJiB2LnNwcml0ZS54IDwgdGhpcy5nYXBMZWZ0WCAtIDgpIHtcbiAgICAgICAgc3RvcFggPSBNYXRoLm1pbihzdG9wWCwgdGhpcy5nYXBMZWZ0WCAtIDM2KTtcbiAgICAgIH1cblxuICAgICAgLy8gU3RvcCBiZWZvcmUgYWN0aXZlIHJvYWRibG9jayBpbiBzYW1lIGxhbmVcbiAgICAgIGlmICh0aGlzLnJvYWRibG9jayAmJiB0aGlzLnJvYWRibG9jay5sYW5lID09PSB2LmxhbmUgJiYgdi5zcHJpdGUueCA8IHRoaXMucm9hZGJsb2NrLngpIHtcbiAgICAgICAgc3RvcFggPSBNYXRoLm1pbihzdG9wWCwgdGhpcy5yb2FkYmxvY2sueCAtIDQ4KTtcbiAgICAgIH1cblxuICAgICAgLy8gTWFpbnRhaW4gc2FmZSBmb2xsb3dpbmcgZGlzdGFuY2UgYmVoaW5kIGFueSBjYXIgYWhlYWQgaW4gc2FtZSBsYW5lXG4gICAgICBmb3IgKGNvbnN0IG90aGVyIG9mIHRoaXMudmVoaWNsZXMpIHtcbiAgICAgICAgaWYgKG90aGVyID09PSB2IHx8IG90aGVyLmxhbmUgIT09IHYubGFuZSB8fCBvdGhlci5zdGF0ZSA9PT0gJ3V0dXJuJyB8fCBvdGhlci5zdGF0ZSA9PT0gJ3JldHVybmluZycpIGNvbnRpbnVlO1xuICAgICAgICBpZiAob3RoZXIuc3ByaXRlLnggPiB2LnNwcml0ZS54KSB7XG4gICAgICAgICAgc3RvcFggPSBNYXRoLm1pbihzdG9wWCwgb3RoZXIuc3ByaXRlLnggLSBtaW5TcGFjaW5nKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjb25zdCBkaXN0VG9TdG9wID0gc3RvcFggLSB2LnNwcml0ZS54O1xuICAgICAgaWYgKGRpc3RUb1N0b3AgPD0gMykge1xuICAgICAgICB2LnNwZWVkID0gMDtcbiAgICAgICAgaWYgKHYuc3RhdGUgIT09ICdzdXJnaW5nJykgdi5zdGF0ZSA9ICd3YWl0aW5nJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFNwZWVkID0gdi5zdGF0ZSA9PT0gJ3N1cmdpbmcnID8gdi5iYXNlU3BlZWQgKiAxLjk1IDogdi5iYXNlU3BlZWQ7XG4gICAgICAgIGNvbnN0IGFwcHJvYWNoRmFjdG9yID0gZGlzdFRvU3RvcCA8IDYwID8gTWF0aC5tYXgoMC4xOCwgZGlzdFRvU3RvcCAvIDYwKSA6IDE7XG4gICAgICAgIHYuc3BlZWQgPSBQaGFzZXIuTWF0aC5MaW5lYXIodi5zcGVlZCwgdGFyZ2V0U3BlZWQgKiBhcHByb2FjaEZhY3RvciwgTWF0aC5taW4oMSwgZHQgKiA4KSk7XG4gICAgICAgIHYuc3ByaXRlLnggKz0gdi5zcGVlZCAqIGR0O1xuICAgICAgICBpZiAodi5zdGF0ZSA9PT0gJ3dhaXRpbmcnICYmIHYuc3BlZWQgPiAyMCkgdi5zdGF0ZSA9ICdkcml2aW5nJztcbiAgICAgIH1cblxuICAgICAgdi5zcHJpdGUuc2V0Um90YXRpb24oMCk7XG4gICAgICB2LnNwcml0ZS55ID0gdGhpcy5nZXRMYW5lWSh2LmxhbmUpO1xuXG4gICAgICAvLyBTaG93IGJyYWtlIGxpZ2h0IHdoZW4gc3RvcHBlZC93YWl0aW5nXG4gICAgICBjb25zdCBicmFraW5nID0gdi5zcGVlZCA8IDE1O1xuICAgICAgdi5icmFrZUdsb3cuc2V0VmlzaWJsZShicmFraW5nKTtcbiAgICAgIGlmIChicmFraW5nKSB7XG4gICAgICAgIHYuYnJha2VHbG93LnNldFBvc2l0aW9uKHYuc3ByaXRlLnggLSAyNCwgdi5zcHJpdGUueSk7XG4gICAgICB9XG5cbiAgICAgIC8vIERlc3Bhd24gY2xlYW5seSBwYXN0IHJpZ2h0IGVkZ2VcbiAgICAgIGlmICh2LnNwcml0ZS54ID4gd2lkdGggKyA4MCkge1xuICAgICAgICB2LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHYuYnJha2VHbG93LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy52ZWhpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiZXhwb3J0IHR5cGUgTG9naWNDYXRlZ29yeSA9XG4gIHwgJ2FkZGl0aW9uJ1xuICB8ICdjb250cmFzdCdcbiAgfCAnY2F1c2VfZWZmZWN0J1xuICB8ICdleGFtcGxlJ1xuICB8ICdjb25jZXNzaW9uJztcblxuZXhwb3J0IGludGVyZmFjZSBDYXRlZ29yeU1ldGEge1xuICBpZDogTG9naWNDYXRlZ29yeTtcbiAgbGFiZWw6IHN0cmluZztcbiAgc2hvcnRMYWJlbDogc3RyaW5nO1xuICBzeW1ib2w6IHN0cmluZztcbiAgY29sb3JIZXg6IHN0cmluZztcbiAgY29sb3JOdW06IG51bWJlcjtcbiAgbGlnaHRCZzogc3RyaW5nO1xuICBjYXJTcHJpdGU6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IENBVEVHT1JZX01FVEE6IFJlY29yZDxMb2dpY0NhdGVnb3J5LCBDYXRlZ29yeU1ldGE+ID0ge1xuICBhZGRpdGlvbjoge1xuICAgIGlkOiAnYWRkaXRpb24nLFxuICAgIGxhYmVsOiAnQWRkaXRpb24nLFxuICAgIHNob3J0TGFiZWw6ICdBZGRpdGlvbicsXG4gICAgc3ltYm9sOiAnXHVGRjBCJyxcbiAgICBjb2xvckhleDogJyMwZDk0ODgnLFxuICAgIGNvbG9yTnVtOiAweDBkOTQ4OCxcbiAgICBsaWdodEJnOiAnI2U2ZjdmNScsXG4gICAgY2FyU3ByaXRlOiAnY2FyX3RlYWwnLFxuICB9LFxuICBjb250cmFzdDoge1xuICAgIGlkOiAnY29udHJhc3QnLFxuICAgIGxhYmVsOiAnQ29udHJhc3QnLFxuICAgIHNob3J0TGFiZWw6ICdDb250cmFzdCcsXG4gICAgc3ltYm9sOiAnXHUyMUM0JyxcbiAgICBjb2xvckhleDogJyNlYTU4MGMnLFxuICAgIGNvbG9yTnVtOiAweGVhNTgwYyxcbiAgICBsaWdodEJnOiAnI2ZmZjFlNicsXG4gICAgY2FyU3ByaXRlOiAnY2FyX2NvcmFsJyxcbiAgfSxcbiAgY2F1c2VfZWZmZWN0OiB7XG4gICAgaWQ6ICdjYXVzZV9lZmZlY3QnLFxuICAgIGxhYmVsOiAnQ2F1c2UgLyBFZmZlY3QnLFxuICAgIHNob3J0TGFiZWw6ICdDYXVzZS9FZmZlY3QnLFxuICAgIHN5bWJvbDogJ1x1Mjc5NCcsXG4gICAgY29sb3JIZXg6ICcjN2MzYWVkJyxcbiAgICBjb2xvck51bTogMHg3YzNhZWQsXG4gICAgbGlnaHRCZzogJyNmM2VjZmYnLFxuICAgIGNhclNwcml0ZTogJ2Nhcl9wdXJwbGUnLFxuICB9LFxuICBleGFtcGxlOiB7XG4gICAgaWQ6ICdleGFtcGxlJyxcbiAgICBsYWJlbDogJ0V4YW1wbGUnLFxuICAgIHNob3J0TGFiZWw6ICdFeGFtcGxlJyxcbiAgICBzeW1ib2w6ICdcdTI1Q0UnLFxuICAgIGNvbG9ySGV4OiAnIzE2YTM0YScsXG4gICAgY29sb3JOdW06IDB4MTZhMzRhLFxuICAgIGxpZ2h0Qmc6ICcjZWFmOWVmJyxcbiAgICBjYXJTcHJpdGU6ICdjYXJfZ3JlZW4nLFxuICB9LFxuICBjb25jZXNzaW9uOiB7XG4gICAgaWQ6ICdjb25jZXNzaW9uJyxcbiAgICBsYWJlbDogJ0NvbmNlc3Npb24nLFxuICAgIHNob3J0TGFiZWw6ICdDb25jZXNzaW9uJyxcbiAgICBzeW1ib2w6ICdcdTI5MzQnLFxuICAgIGNvbG9ySGV4OiAnI2Q5NzcwNicsXG4gICAgY29sb3JOdW06IDB4ZDk3NzA2LFxuICAgIGxpZ2h0Qmc6ICcjZmVmNmU0JyxcbiAgICBjYXJTcHJpdGU6ICdjYXJfYW1iZXInLFxuICB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBUcmFuc2l0aW9uT3B0aW9uIHtcbiAgaWQ6IHN0cmluZztcbiAgdGV4dDogc3RyaW5nO1xuICBjYXRlZ29yeTogTG9naWNDYXRlZ29yeTtcbiAgaXNDb3JyZWN0OiBib29sZWFuO1xuICBmZWVkYmFjazogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFB1enpsZVJvdW5kIHtcbiAgaWQ6IHN0cmluZztcbiAgdG9waWM6IHN0cmluZztcbiAgdGFyZ2V0Q2F0ZWdvcnk6IExvZ2ljQ2F0ZWdvcnk7XG4gIHAxQ2xvc2luZzogc3RyaW5nO1xuICBwMk9wZW5pbmc6IHN0cmluZztcbiAgb3B0aW9uczogVHJhbnNpdGlvbk9wdGlvbltdO1xuICBoYXNSb2FkYmxvY2s6IGJvb2xlYW47XG4gIHJvYWRibG9ja0V4YW1wbGU/OiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2F0ZWdvcnlTY29yZSB7XG4gIGNvcnJlY3Q6IG51bWJlcjtcbiAgYXR0ZW1wdHM6IG51bWJlcjtcbn1cblxuZXhwb3J0IHR5cGUgR2FtZVNjcmVlbiA9ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBzY29yZTogbnVtYmVyO1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgbGl2ZXM6IG51bWJlcjtcbiAgcm91bmRJbmRleDogbnVtYmVyO1xuICB0b3RhbFJvdW5kczogbnVtYmVyO1xuICBzdHJlYWs6IG51bWJlcjtcbiAgYmVzdFN0cmVhazogbnVtYmVyO1xuICBmaXJzdFRyeUNvcnJlY3Q6IG51bWJlcjtcbiAgdG90YWxBdHRlbXB0czogbnVtYmVyO1xuICByb2FkYmxvY2tzQ2xlYXJlZDogbnVtYmVyO1xuICBhY3RpdmVSb2FkYmxvY2s6IGJvb2xlYW47XG4gIGJyaWRnZUxvY2tlZDogYm9vbGVhbjtcbiAgcGxheWVyOiB7XG4gICAgeDogbnVtYmVyO1xuICAgIHk6IG51bWJlcjtcbiAgICB2ZWhpY2xlc0FjdGl2ZTogbnVtYmVyO1xuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3Q7XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgc3RhcnRTaGlmdCgpOiB2b2lkO1xuICBzZWxlY3RPcHRpb24oaW5kZXg6IG51bWJlcik6IHZvaWQ7XG4gIGNsZWFyUm9hZGJsb2NrKCk6IGJvb2xlYW47XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgQ0FURUdPUllfTUVUQSxcbiAgQ2F0ZWdvcnlTY29yZSxcbiAgR2FtZVNjcmVlbixcbiAgTG9naWNDYXRlZ29yeSxcbiAgUHV6emxlUm91bmQsXG4gIFRyYW5zaXRpb25PcHRpb24sXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRFdmVudHMge1xuICAnc3RhcnQtc2hpZnQnOiAoKSA9PiB2b2lkO1xuICAnc2VsZWN0LW9wdGlvbic6IChpbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICAnY2xlYXItcm9hZGJsb2NrLWNsaWNrJzogKCkgPT4gdm9pZDtcbiAgJ3RvZ2dsZS1tdXRlJzogKCkgPT4gdm9pZDtcbn1cblxuY29uc3QgQUxMX0NBVEVHT1JJRVM6IExvZ2ljQ2F0ZWdvcnlbXSA9IFtcbiAgJ2FkZGl0aW9uJyxcbiAgJ2NvbnRyYXN0JyxcbiAgJ2NhdXNlX2VmZmVjdCcsXG4gICdleGFtcGxlJyxcbiAgJ2NvbmNlc3Npb24nLFxuXTtcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzID0gbmV3IEV2ZW50RW1pdHRlcjxIdWRFdmVudHM+KCk7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzZW50ZW5jZVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbnRlbmNlLXBhbmVsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJyaWRnZURlY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZGdlLWRlY2snKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1tb2RhbCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFJvdW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb3VuZCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU3RyZWFrUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrLXBpbGwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmVzdCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IHRvcGljVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcGljLXRhZycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBwMVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncDEtdGV4dCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBwMlRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncDItdGV4dCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBicmlkZ2VTbG90UGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmlkZ2Utc2xvdC1waWxsJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZmVlZGJhY2tUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10b2FzdCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSByb2FkYmxvY2tBbGVydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb2FkYmxvY2stYWxlcnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgcm9hZGJsb2NrQWN0aW9uSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb2FkYmxvY2stYWN0aW9uLWhpbnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVDb250cm9sc0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtaGludCcpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGljb25Tb3VuZE9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ljb24tc291bmQtb24nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaWNvblNvdW5kT2ZmID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ljb24tc291bmQtb2ZmJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgc3VtU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bUFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1hY2N1cmFjeScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdW1TdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXN0cmVhaycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdW1Sb2FkYmxvY2tzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1yb2FkYmxvY2tzJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1bUhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktaGVhZGxpbmUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3VtTWFzdGVyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1hc3RlcnknKSE7XG5cbiAgcHJpdmF0ZSBvcHRpb25CdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdID0gW107XG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjdXJyZW50U2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldkJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc2V0dXBEZXZpY2VDb3B5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwRGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sc0hpbnQuaW5uZXJIVE1MID1cbiAgICAgICAgJ1RhcCBhIGNvbG9yLWNvZGVkIGJyaWRnZSBzaWduIHRvIGNvbm5lY3QgdGhlIGhpZ2h3YXkuIFRhcCBhbnkgcm9hZGJsb2NrIG9uIHRoZSBsYW5lcyB0byBjbGVhciBpdC4nO1xuICAgICAgdGhpcy5yb2FkYmxvY2tBY3Rpb25IaW50LnRleHRDb250ZW50ID0gJ1RhcCB0byBDbGVhcic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sc0hpbnQuaW5uZXJIVE1MID1cbiAgICAgICAgJ0NsaWNrIGEgYnJpZGdlIHNpZ24gKG9yIHByZXNzIDxzdHJvbmc+MVx1MjAxMzQ8L3N0cm9uZz4pIHRvIGNvbm5lY3QgdGhlIGhpZ2h3YXkuIENsaWNrIHJvYWRibG9ja3Mgb24gdGhlIGxhbmVzIChvciBwcmVzcyA8c3Ryb25nPlNwYWNlPC9zdHJvbmc+KSB0byBjbGVhciB0aGVtLic7XG4gICAgICB0aGlzLnJvYWRibG9ja0FjdGlvbkhpbnQudGV4dENvbnRlbnQgPSAnQ2xpY2sgb3IgUHJlc3MgU3BhY2UnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5idXMuZW1pdCgnc3RhcnQtc2hpZnQnKSk7XG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCdzdGFydC1zaGlmdCcpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd0b2dnbGUtbXV0ZScpKTtcbiAgICB0aGlzLnJvYWRibG9ja0FsZXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5idXMuZW1pdCgnY2xlYXItcm9hZGJsb2NrLWNsaWNrJykpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgICBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndG9nZ2xlLW11dGUnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuY3VycmVudFNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLmN1cnJlbnRTY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnc3RhcnQtc2hpZnQnKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jdXJyZW50U2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNCcpIHtcbiAgICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzZWxlY3Qtb3B0aW9uJywgaWR4KTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnY2xlYXItcm9hZGJsb2NrLWNsaWNrJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiB7XG4gICAgICBjb25zdCBjdXIgPSBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQpO1xuICAgICAgY29uc3QgcHJldiA9IEJvb2xlYW4odGhpcy5nYW1lcGFkUHJldkJ1dHRvbnNbaWR4XSk7XG4gICAgICByZXR1cm4gY3VyICYmICFwcmV2O1xuICAgIH07XG5cbiAgICBpZiAodGhpcy5jdXJyZW50U2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuY3VycmVudFNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKHByZXNzZWQoMCkgfHwgcHJlc3NlZCg5KSkge1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzdGFydC1zaGlmdCcpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50U2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIC8vIFN0YW5kYXJkIEFCWFkgLyBmYWNlIGJ1dHRvbnMgbWFwIHRvIG9wdGlvbnMgMS00OyBMQi9SQiBjbGVhcnMgcm9hZGJsb2NrXG4gICAgICBpZiAocHJlc3NlZCgwKSkgdGhpcy5idXMuZW1pdCgnc2VsZWN0LW9wdGlvbicsIDApO1xuICAgICAgZWxzZSBpZiAocHJlc3NlZCgxKSkgdGhpcy5idXMuZW1pdCgnc2VsZWN0LW9wdGlvbicsIDEpO1xuICAgICAgZWxzZSBpZiAocHJlc3NlZCgyKSkgdGhpcy5idXMuZW1pdCgnc2VsZWN0LW9wdGlvbicsIDIpO1xuICAgICAgZWxzZSBpZiAocHJlc3NlZCgzKSkgdGhpcy5idXMuZW1pdCgnc2VsZWN0LW9wdGlvbicsIDMpO1xuICAgICAgZWxzZSBpZiAocHJlc3NlZCg0KSB8fCBwcmVzc2VkKDUpKSB0aGlzLmJ1cy5lbWl0KCdjbGVhci1yb2FkYmxvY2stY2xpY2snKTtcbiAgICB9XG5cbiAgICB0aGlzLmdhbWVwYWRQcmV2QnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gQm9vbGVhbihiPy5wcmVzc2VkKSk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NyZWVuKHNjcmVlbjogR2FtZVNjcmVlbik6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFNjcmVlbiA9IHNjcmVlbjtcbiAgICB0aGlzLnRpdGxlTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgY29uc3QgcGxheWluZyA9IHNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFwbGF5aW5nKTtcbiAgICB0aGlzLnNlbnRlbmNlUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXBsYXlpbmcpO1xuICAgIHRoaXMuYnJpZGdlRGVjay5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcGxheWluZyk7XG4gICAgaWYgKCFwbGF5aW5nKSB7XG4gICAgICB0aGlzLnJvYWRibG9ja0FsZXJ0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5oaWRlRmVlZGJhY2soKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRJY29uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pY29uU291bmRPbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBtdXRlZCk7XG4gICAgdGhpcy5pY29uU291bmRPZmYuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVTdGF0cyhcbiAgICByb3VuZE51bTogbnVtYmVyLFxuICAgIHRvdGFsUm91bmRzOiBudW1iZXIsXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICBzdHJlYWs6IG51bWJlcixcbiAgICBiZXN0U2NvcmU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5odWRSb3VuZC50ZXh0Q29udGVudCA9IGAke3JvdW5kTnVtfSAvICR7dG90YWxSb3VuZHN9YDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNjb3JlKTtcbiAgICB0aGlzLmh1ZFN0cmVhay50ZXh0Q29udGVudCA9IGAke3N0cmVha314YDtcbiAgICB0aGlzLmh1ZFN0cmVha1BpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnc3RyZWFrLWhvdCcsIHN0cmVhayA+PSAyKTtcbiAgICB0aGlzLmh1ZEJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5tYXgoYmVzdFNjb3JlLCBzY29yZSkpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlclJvdW5kKHJvdW5kOiBQdXp6bGVSb3VuZCwgc2h1ZmZsZWRPcHRpb25zOiBUcmFuc2l0aW9uT3B0aW9uW10pOiB2b2lkIHtcbiAgICB0aGlzLnRvcGljVGFnLnRleHRDb250ZW50ID0gcm91bmQudG9waWM7XG4gICAgdGhpcy5wMVRleHQudGV4dENvbnRlbnQgPSByb3VuZC5wMUNsb3Npbmc7XG4gICAgdGhpcy5wMlRleHQudGV4dENvbnRlbnQgPSByb3VuZC5wMk9wZW5pbmc7XG5cbiAgICB0aGlzLmJyaWRnZVNsb3RQaWxsLnRleHRDb250ZW50ID0gJ1sgU2VsZWN0IEJyaWRnZSBdJztcbiAgICB0aGlzLmJyaWRnZVNsb3RQaWxsLmNsYXNzTmFtZSA9ICdicmlkZ2Utc2xvdC1waWxsJztcbiAgICB0aGlzLmJyaWRnZVNsb3RQaWxsLnN0eWxlLmJhY2tncm91bmQgPSAnJztcbiAgICB0aGlzLmJyaWRnZVNsb3RQaWxsLnN0eWxlLmJvcmRlckNvbG9yID0gJyc7XG5cbiAgICB0aGlzLmJyaWRnZURlY2suaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5vcHRpb25CdXR0b25zID0gW107XG5cbiAgICBzaHVmZmxlZE9wdGlvbnMuZm9yRWFjaCgob3B0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG1ldGEgPSBDQVRFR09SWV9NRVRBW29wdC5jYXRlZ29yeV07XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2JyaWRnZS1idG4nO1xuICAgICAgYnRuLnN0eWxlLnNldFByb3BlcnR5KCctLWNhdC1jb2xvcicsIG1ldGEuY29sb3JIZXgpO1xuICAgICAgYnRuLmRhdGFzZXQuaW5kZXggPSBTdHJpbmcoaWR4KTtcblxuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImJyaWRnZS1idG4taGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2F0LWJhZGdlXCI+JHttZXRhLnN5bWJvbH0gJHttZXRhLnNob3J0TGFiZWx9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj4ke2lkeCArIDF9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJyaWRnZS1waHJhc2VcIj4ke29wdC50ZXh0fTwvZGl2PlxuICAgICAgYDtcblxuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzZWxlY3Qtb3B0aW9uJywgaWR4KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmJyaWRnZURlY2suYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMub3B0aW9uQnV0dG9ucy5wdXNoKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgbWFya09wdGlvblJlc3VsdChpbmRleDogbnVtYmVyLCBvcHRpb246IFRyYW5zaXRpb25PcHRpb24sIGxvY2tBbGw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gQ0FURUdPUllfTUVUQVtvcHRpb24uY2F0ZWdvcnldO1xuICAgIGNvbnN0IGJ0biA9IHRoaXMub3B0aW9uQnV0dG9uc1tpbmRleF07XG5cbiAgICBpZiAob3B0aW9uLmlzQ29ycmVjdCkge1xuICAgICAgaWYgKGJ0bikgYnRuLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkLWNvcnJlY3QnKTtcbiAgICAgIHRoaXMuYnJpZGdlU2xvdFBpbGwudGV4dENvbnRlbnQgPSBvcHRpb24udGV4dDtcbiAgICAgIHRoaXMuYnJpZGdlU2xvdFBpbGwuY2xhc3NOYW1lID0gJ2JyaWRnZS1zbG90LXBpbGwgZmlsbGVkJztcbiAgICAgIHRoaXMuYnJpZGdlU2xvdFBpbGwuc3R5bGUuYmFja2dyb3VuZCA9IG1ldGEuY29sb3JIZXg7XG4gICAgICB0aGlzLmJyaWRnZVNsb3RQaWxsLnN0eWxlLmJvcmRlckNvbG9yID0gbWV0YS5jb2xvckhleDtcbiAgICAgIGlmIChsb2NrQWxsKSB7XG4gICAgICAgIHRoaXMub3B0aW9uQnV0dG9ucy5mb3JFYWNoKChiKSA9PiB7XG4gICAgICAgICAgYi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAoYnRuKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZC13cm9uZycpO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgdGhpcy5icmlkZ2VTbG90UGlsbC50ZXh0Q29udGVudCA9IGBcdTIxQkEgJHtvcHRpb24udGV4dH1gO1xuICAgICAgdGhpcy5icmlkZ2VTbG90UGlsbC5jbGFzc05hbWUgPSAnYnJpZGdlLXNsb3QtcGlsbCB3cm9uZyc7XG4gICAgICB0aGlzLmJyaWRnZVNsb3RQaWxsLnN0eWxlLmJhY2tncm91bmQgPSAnJztcbiAgICAgIHRoaXMuYnJpZGdlU2xvdFBpbGwuc3R5bGUuYm9yZGVyQ29sb3IgPSAnJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKG1lc3NhZ2U6IHN0cmluZywgdG9uZTogJ2NvcnJlY3QnIHwgJ3dyb25nJyB8ICdoYXphcmQnLCBkdXJhdGlvbk1zID0gMjYwMCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgICB0aGlzLnRvYXN0VGltZW91dCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7dG9uZX1gO1xuICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlRmVlZGJhY2soKTtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlRmVlZGJhY2soKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTmFtZSA9ICcnO1xuICB9XG5cbiAgcHVibGljIHNldFJvYWRibG9ja0FsZXJ0KHZpc2libGU6IGJvb2xlYW4sIGV4YW1wbGVUZXh0Pzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5yb2FkYmxvY2tBbGVydC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdmlzaWJsZSk7XG4gICAgaWYgKHZpc2libGUgJiYgZXhhbXBsZVRleHQpIHtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKGV4YW1wbGVUZXh0LCAnaGF6YXJkJywgMzIwMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlclN1bW1hcnkoXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICBhY2N1cmFjeVBjdDogbnVtYmVyLFxuICAgIGJlc3RTdHJlYWs6IG51bWJlcixcbiAgICByb2FkYmxvY2tzQ2xlYXJlZDogbnVtYmVyLFxuICAgIGNhdGVnb3J5U3RhdHM6IFJlY29yZDxMb2dpY0NhdGVnb3J5LCBDYXRlZ29yeVNjb3JlPixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zdW1TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gICAgdGhpcy5zdW1BY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5UGN0fSVgO1xuICAgIHRoaXMuc3VtU3RyZWFrLnRleHRDb250ZW50ID0gYCR7YmVzdFN0cmVha314YDtcbiAgICB0aGlzLnN1bVJvYWRibG9ja3MudGV4dENvbnRlbnQgPSBTdHJpbmcocm9hZGJsb2Nrc0NsZWFyZWQpO1xuXG4gICAgaWYgKGFjY3VyYWN5UGN0ID49IDkwKSB7XG4gICAgICB0aGlzLnN1bUhlYWRsaW5lLnRleHRDb250ZW50ID0gJ01hc3RlciBEaXNjb3Vyc2UgRW5naW5lZXIhJztcbiAgICB9IGVsc2UgaWYgKGFjY3VyYWN5UGN0ID49IDc1KSB7XG4gICAgICB0aGlzLnN1bUhlYWRsaW5lLnRleHRDb250ZW50ID0gJ0hpZ2h3YXkgRmxvd2luZyBTbW9vdGhseSEnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1bUhlYWRsaW5lLnRleHRDb250ZW50ID0gJ1NoaWZ0IENvbXBsZXRlIFx1MjAxNCBLZWVwIEJ1aWxkaW5nISc7XG4gICAgfVxuXG4gICAgdGhpcy5zdW1NYXN0ZXJ5LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgY2F0IG9mIEFMTF9DQVRFR09SSUVTKSB7XG4gICAgICBjb25zdCBtZXRhID0gQ0FURUdPUllfTUVUQVtjYXRdO1xuICAgICAgY29uc3Qgc3QgPSBjYXRlZ29yeVN0YXRzW2NhdF07XG4gICAgICBjb25zdCBwY3QgPSBzdC5hdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKChzdC5jb3JyZWN0IC8gc3QuYXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ21hc3RlcnktaXRlbSc7XG4gICAgICBpdGVtLnN0eWxlLmJvcmRlckNvbG9yID0gbWV0YS5jb2xvckhleDtcbiAgICAgIGl0ZW0uc3R5bGUuYmFja2dyb3VuZCA9IG1ldGEubGlnaHRCZztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IHN0eWxlPVwiY29sb3I6JHttZXRhLmNvbG9ySGV4fVwiPiR7bWV0YS5zeW1ib2x9ICR7bWV0YS5zaG9ydExhYmVsfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibS1zY29yZVwiIHN0eWxlPVwiY29sb3I6IzE0MjAzM1wiPiR7cGN0fSU8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLnN1bU1hc3RlcnkuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RsaF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21faGlnaHdheS5tcDMnLFxuICAgICAgc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcC53YXYnLFxuICAgICAgd2hvb3NoOiAnYXNzZXRzL2F1ZGlvL3NmeF93aG9vc2gud2F2JyxcbiAgICAgIHV0dXJuOiAnYXNzZXRzL2F1ZGlvL3NmeF91dHVybi53YXYnLFxuICAgICAgcm9hZGJsb2NrQXBwZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb2FkYmxvY2tfYXBwZWFyLndhdicsXG4gICAgICByb2FkYmxvY2tDbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfcm9hZGJsb2NrX2NsZWFyLndhdicsXG4gICAgICBzdHJlYWs6ICdhc3NldHMvYXVkaW8vc2Z4X3N0cmVhay53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGxldGUud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTbmFwKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzbmFwJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5V2hvb3NoKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd3aG9vc2gnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlVdHVybigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndXR1cm4nLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Um9hZGJsb2NrQXBwZWFyKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdyb2FkYmxvY2tBcHBlYXInLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Um9hZGJsb2NrQ2xlYXIoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3JvYWRibG9ja0NsZWFyJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RyZWFrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzdHJlYWsnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDgsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NvbXBsZXRlJywgeyB2b2x1bWU6IDAuODIgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBQdXp6bGVSb3VuZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBVWlpMRV9ST1VORFM6IFB1enpsZVJvdW5kW10gPSBbXG4gIHtcbiAgICBpZDogJ3IxLWNvbnRyYXN0LWhvd2V2ZXInLFxuICAgIHRvcGljOiAnU2Nob29sIFJvYm90aWNzJyxcbiAgICB0YXJnZXRDYXRlZ29yeTogJ2NvbnRyYXN0JyxcbiAgICBwMUNsb3Npbmc6ICdUaGUgcm9ib3RpY3MgdGVhbSB0ZXN0ZWQgdGhlaXIgc2Vuc29yIGNvZGUgdHdlbHZlIHRpbWVzIGJlZm9yZSB0aGUgcmVnaW9uYWwgZmluYWxzJyxcbiAgICBwMk9wZW5pbmc6ICd0aGUgYXV0b25vbW91cyBhcm0gc3RpbGwgc3RhbGxlZCBkdXJpbmcgdGhlIG9wZW5pbmcgcXVhbGlmaWNhdGlvbiByb3VuZC4nLFxuICAgIGhhc1JvYWRibG9jazogZmFsc2UsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3IxLWEnLFxuICAgICAgICB0ZXh0OiAnOyBob3dldmVyLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY29udHJhc3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnU3BvdCBvbiEgXCI7IGhvd2V2ZXIsXCIgY2xlYW5seSBqb2lucyB0d28gaW5kZXBlbmRlbnQgY2xhdXNlcyB3aXRoIENvbnRyYXN0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3IxLWInLFxuICAgICAgICB0ZXh0OiAnLCBob3dldmVyLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY29udHJhc3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbW1hIHNwbGljZSEgVXNlIGEgc2VtaWNvbG9uIGJlZm9yZSBcImhvd2V2ZXJcIiB0byBqb2luIHR3byBpbmRlcGVuZGVudCBjbGF1c2VzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3IxLWMnLFxuICAgICAgICB0ZXh0OiAnOyBtb3Jlb3ZlciwnLFxuICAgICAgICBjYXRlZ29yeTogJ2FkZGl0aW9uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb250cmFzdCBuZWVkZWQsIG5vdCBBZGRpdGlvblx1MjAxNHRoZSBhcm0gc3RhbGxlZCBkZXNwaXRlIGNhcmVmdWwgdGVzdGluZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMS1kJyxcbiAgICAgICAgdGV4dDogJzsgY29uc2VxdWVudGx5LCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb250cmFzdCBuZWVkZWQsIG5vdCBDYXVzZS9FZmZlY3RcdTIwMTR0ZXN0aW5nIHR3ZWx2ZSB0aW1lcyBkaWQgbm90IGNhdXNlIHRoZSBzdGFsbC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyMi1hZGRpdGlvbi1tb3Jlb3ZlcicsXG4gICAgdG9waWM6ICdVcmJhbiBSb29mdG9wIEdhcmRlbnMnLFxuICAgIHRhcmdldENhdGVnb3J5OiAnYWRkaXRpb24nLFxuICAgIHAxQ2xvc2luZzogJ1Jvb2Z0b3AgZ2FyZGVucyBhYnNvcmIgcmFpbndhdGVyIGFuZCByZWR1Y2Ugc3VtbWVyIGhlYXQgb24gY2l0eSBidWlsZGluZ3MnLFxuICAgIHAyT3BlbmluZzogJ3RoZXkgcHJvdmlkZSBmcmVzaCBwcm9kdWNlIGZvciBuZWlnaGJvcmhvb2QgY2FmZXRlcmlhcy4nLFxuICAgIGhhc1JvYWRibG9jazogdHJ1ZSxcbiAgICByb2FkYmxvY2tFeGFtcGxlOiAnRGFuZ2xpbmcgTW9kaWZpZXI6IFwiV2Fsa2luZyBwYXN0IHRoZSBnYXJkZW4sIHRoZSB0b21hdG9lcyBsb29rZWQgcmlwZS5cIicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3IyLWEnLFxuICAgICAgICB0ZXh0OiAnOyBtb3Jlb3ZlciwnLFxuICAgICAgICBjYXRlZ29yeTogJ2FkZGl0aW9uJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazogJ1Ntb290aCBmbG93ISBcIjsgbW9yZW92ZXIsXCIgYWRkcyBhIHNlY29uZCBzdXBwb3J0aW5nIGJlbmVmaXQgd2l0aCBwcm9wZXIgcHVuY3R1YXRpb24uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjItYicsXG4gICAgICAgIHRleHQ6ICc7IG1vcmVvdmVyJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdhZGRpdGlvbicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzc2luZyBjb21tYSEgUGxhY2UgYSBjb21tYSByaWdodCBhZnRlciB0aGUgY29uanVuY3RpdmUgYWR2ZXJiIFwibW9yZW92ZXJcIi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMi1jJyxcbiAgICAgICAgdGV4dDogJzsgaW4gY29udHJhc3QsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb250cmFzdCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQWRkaXRpb24gbmVlZGVkLCBub3QgQ29udHJhc3RcdTIwMTRib3RoIGNsYXVzZXMgc2hhcmUgcG9zaXRpdmUgYmVuZWZpdHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjItZCcsXG4gICAgICAgIHRleHQ6ICc7IG5ldmVydGhlbGVzcywnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbmNlc3Npb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0FkZGl0aW9uIG5lZWRlZCwgbm90IENvbmNlc3Npb25cdTIwMTR0aGUgc2Vjb25kIGlkZWEgcmVpbmZvcmNlcyB0aGUgZmlyc3QuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncjMtY2F1c2UtY29uc2VxdWVudGx5JyxcbiAgICB0b3BpYzogJ09jZWFuIEN1cnJlbnRzJyxcbiAgICB0YXJnZXRDYXRlZ29yeTogJ2NhdXNlX2VmZmVjdCcsXG4gICAgcDFDbG9zaW5nOiAnV2FybWVyIG9jZWFuIGN1cnJlbnRzIHNoaWZ0ZWQgdGhlIG1haW4gcGxhbmt0b24gYmxvb21zIGZhcnRoZXIgbm9ydGggdGhpcyBzcHJpbmcnLFxuICAgIHAyT3BlbmluZzogJ21pZ3JhdGluZyB3aGFsZXMgYWx0ZXJlZCB0aGVpciBjb2FzdGFsIGZlZWRpbmcgcm91dGVzIGJ5IG5lYXJseSBmaWZ0eSBtaWxlcy4nLFxuICAgIGhhc1JvYWRibG9jazogZmFsc2UsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3IzLWEnLFxuICAgICAgICB0ZXh0OiAnOyBjb25zZXF1ZW50bHksJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzZV9lZmZlY3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnRXhhY3QgbWF0Y2ghIFwiOyBjb25zZXF1ZW50bHksXCIgbGlua3MgdGhlIGNhdXNlIHRvIGl0cyBkaXJlY3QgcmVzdWx0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3IzLWInLFxuICAgICAgICB0ZXh0OiAnLCBjb25zZXF1ZW50bHksJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzZV9lZmZlY3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbW1hIHNwbGljZSEgUHV0IGEgc2VtaWNvbG9uIGJlZm9yZSBcImNvbnNlcXVlbnRseVwiIGJldHdlZW4gY29tcGxldGUgY2xhdXNlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMy1jJyxcbiAgICAgICAgdGV4dDogJzsgZm9yIGluc3RhbmNlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZXhhbXBsZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQ2F1c2UvRWZmZWN0IG5lZWRlZCwgbm90IEV4YW1wbGVcdTIwMTR0aGUgd2hhbGUgc2hpZnQgaXMgYSByZXN1bHQgb2YgdGhlIHBsYW5rdG9uIHNoaWZ0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3IzLWQnLFxuICAgICAgICB0ZXh0OiAnOyBvbiB0aGUgb3RoZXIgaGFuZCwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbnRyYXN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDYXVzZS9FZmZlY3QgbmVlZGVkLCBub3QgQ29udHJhc3RcdTIwMTRvbmUgZXZlbnQgZGlyZWN0bHkgbGVkIHRvIHRoZSBuZXh0LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3I0LWV4YW1wbGUtZm9yZXhhbXBsZScsXG4gICAgdG9waWM6ICdCaW9taW1pY3J5IERlc2lnbicsXG4gICAgdGFyZ2V0Q2F0ZWdvcnk6ICdleGFtcGxlJyxcbiAgICBwMUNsb3Npbmc6ICdFbmdpbmVlcnMgZnJlcXVlbnRseSBib3Jyb3cgY2xldmVyIHN0cnVjdHVyZXMgZnJvbSBuYXR1cmUgdG8gc29sdmUgbW9kZXJuIGRlc2lnbiBwcm9ibGVtcycsXG4gICAgcDJPcGVuaW5nOiAnaGlnaC1zcGVlZCB0cmFpbiBub3NlcyB3ZXJlIG1vZGVsZWQgYWZ0ZXIgdGhlIHN0cmVhbWxpbmVkIGJlYWsgb2YgYSBraW5nZmlzaGVyLicsXG4gICAgaGFzUm9hZGJsb2NrOiB0cnVlLFxuICAgIHJvYWRibG9ja0V4YW1wbGU6ICdEYW5nbGluZyBNb2RpZmllcjogXCJTdHVkeWluZyB0aGUgYmlyZCwgdGhlIHRyYWluIGJlY2FtZSBxdWlldGVyLlwiJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncjQtYScsXG4gICAgICAgIHRleHQ6ICc7IGZvciBleGFtcGxlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZXhhbXBsZScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBicmlkZ2UhIFwiOyBmb3IgZXhhbXBsZSxcIiBpbnRyb2R1Y2VzIGEgc3BlY2lmaWMgaWxsdXN0cmF0aW9uIGNsZWFubHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjQtYicsXG4gICAgICAgIHRleHQ6ICcsIGZvciBleGFtcGxlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZXhhbXBsZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQ29tbWEgc3BsaWNlISBUd28gY29tcGxldGUgc2VudGVuY2VzIG5lZWQgYSBzZW1pY29sb24gYmVmb3JlIFwiZm9yIGV4YW1wbGVcIi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyNC1jJyxcbiAgICAgICAgdGV4dDogJzsgdGhlcmVmb3JlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdFeGFtcGxlIG5lZWRlZCwgbm90IENhdXNlL0VmZmVjdFx1MjAxNHRoZSBraW5nZmlzaGVyIHRyYWluIGlzIG9uZSBzcGVjaWZpYyBpbnN0YW5jZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyNC1kJyxcbiAgICAgICAgdGV4dDogJzsgbm9uZXRoZWxlc3MsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb25jZXNzaW9uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdFeGFtcGxlIG5lZWRlZCwgbm90IENvbmNlc3Npb25cdTIwMTR0aGUgc2Vjb25kIHNlbnRlbmNlIGlsbHVzdHJhdGVzIHRoZSBmaXJzdC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyNS1jb25jZXNzaW9uLW5ldmVydGhlbGVzcycsXG4gICAgdG9waWM6ICdNb3VudGFpbiBXZWF0aGVyJyxcbiAgICB0YXJnZXRDYXRlZ29yeTogJ2NvbmNlc3Npb24nLFxuICAgIHAxQ2xvc2luZzogJ1RoZSB0cmFpbCBjcmV3IGZhY2VkIGZyZWV6aW5nIGRyaXp6bGUgYW5kIGd1c3R5IHdpbmRzIGFsb25nIHRoZSB1cHBlciByaWRnZScsXG4gICAgcDJPcGVuaW5nOiAndGhleSBmaW5pc2hlZCByZXBhaXJpbmcgZXZlcnkgZm9vdGJyaWRnZSBiZWZvcmUgc3Vuc2V0LicsXG4gICAgaGFzUm9hZGJsb2NrOiBmYWxzZSxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncjUtYScsXG4gICAgICAgIHRleHQ6ICc7IG5ldmVydGhlbGVzcywnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbmNlc3Npb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnV2VsbCBlbmdpbmVlcmVkISBcIjsgbmV2ZXJ0aGVsZXNzLFwiIHNob3dzIHRoZXkgc3VjY2VlZGVkIGRlc3BpdGUgdGhlIGhhcnNoIHdlYXRoZXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjUtYicsXG4gICAgICAgIHRleHQ6ICc7IG5ldmVydGhlbGVzcycsXG4gICAgICAgIGNhdGVnb3J5OiAnY29uY2Vzc2lvbicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzc2luZyBjb21tYSEgQWx3YXlzIGFkZCBhIGNvbW1hIGFmdGVyIFwibmV2ZXJ0aGVsZXNzXCIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjUtYycsXG4gICAgICAgIHRleHQ6ICc7IGFzIGEgcmVzdWx0LCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb25jZXNzaW9uIG5lZWRlZCwgbm90IENhdXNlL0VmZmVjdFx1MjAxNGJhZCB3ZWF0aGVyIGRpZCBub3QgY2F1c2UgdGhlbSB0byBmaW5pc2guJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjUtZCcsXG4gICAgICAgIHRleHQ6ICc7IGZ1cnRoZXJtb3JlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnYWRkaXRpb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbmNlc3Npb24gbmVlZGVkLCBub3QgQWRkaXRpb25cdTIwMTRmaW5pc2hpbmcgaGFwcGVuZWQgaW4gc3BpdGUgb2YgdGhlIG9ic3RhY2xlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3I2LWFkZGl0aW9uLWZ1cnRoZXJtb3JlJyxcbiAgICB0b3BpYzogJ1B1YmxpYyBMaWJyYXJpZXMnLFxuICAgIHRhcmdldENhdGVnb3J5OiAnYWRkaXRpb24nLFxuICAgIHAxQ2xvc2luZzogJ01vZGVybiBwdWJsaWMgbGlicmFyaWVzIGxlbmQgZS1ib29rcywgYXVkaW9ib29rcywgYW5kIHBvcnRhYmxlIFdpLUZpIGhvdHNwb3RzIGZvciBmcmVlJyxcbiAgICBwMk9wZW5pbmc6ICdtYW55IGJyYW5jaGVzIGhvc3Qgd2Vla2VuZCBjb2RpbmcgY2x1YnMgYW5kIDNELXByaW50aW5nIHdvcmtzaG9wcy4nLFxuICAgIGhhc1JvYWRibG9jazogdHJ1ZSxcbiAgICByb2FkYmxvY2tFeGFtcGxlOiAnRGFuZ2xpbmcgTW9kaWZpZXI6IFwiRW50ZXJpbmcgdGhlIGxpYnJhcnksIHRoZSAzRCBwcmludGVyIGh1bW1lZCBsb3VkbHkuXCInLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyNi1hJyxcbiAgICAgICAgdGV4dDogJzsgZnVydGhlcm1vcmUsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdhZGRpdGlvbicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDbGVhbiBjb25uZWN0aW9uISBcIjsgZnVydGhlcm1vcmUsXCIgYnVpbGRzIG9uIHRoZSBsaXN0IG9mIGxpYnJhcnkgc2VydmljZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjYtYicsXG4gICAgICAgIHRleHQ6ICcsIGZ1cnRoZXJtb3JlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnYWRkaXRpb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbW1hIHNwbGljZSEgVXNlIGEgc2VtaWNvbG9uIGJlZm9yZSBcImZ1cnRoZXJtb3JlXCIgdG8gbGluayB0d28gaW5kZXBlbmRlbnQgY2xhdXNlcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyNi1jJyxcbiAgICAgICAgdGV4dDogJzsgaG93ZXZlciwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbnRyYXN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdBZGRpdGlvbiBuZWVkZWQsIG5vdCBDb250cmFzdFx1MjAxNGNvZGluZyBjbHVicyBhZGQgdG8gdGhlIGxpYnJhcnlcdTIwMTlzIG9mZmVyaW5ncy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyNi1kJyxcbiAgICAgICAgdGV4dDogJzsgY29uc2VxdWVudGx5LCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdBZGRpdGlvbiBuZWVkZWQsIG5vdCBDYXVzZS9FZmZlY3RcdTIwMTRsZW5kaW5nIGUtYm9va3MgZG9lcyBub3QgY2F1c2UgY29kaW5nIGNsdWJzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3I3LWNvbnRyYXN0LW90aGVyaGFuZCcsXG4gICAgdG9waWM6ICdTb2xhciB2cy4gV2luZCcsXG4gICAgdGFyZ2V0Q2F0ZWdvcnk6ICdjb250cmFzdCcsXG4gICAgcDFDbG9zaW5nOiAnU29sYXIgcGFuZWxzIGdlbmVyYXRlIHBlYWsgZWxlY3RyaWNpdHkgZHVyaW5nIGJyaWdodCBtaWRkYXkgYWZ0ZXJub29ucycsXG4gICAgcDJPcGVuaW5nOiAnY29hc3RhbCB3aW5kIHR1cmJpbmVzIG9mdGVuIHByb2R1Y2UgdGhlaXIgc3Ryb25nZXN0IG91dHB1dCBvdmVybmlnaHQuJyxcbiAgICBoYXNSb2FkYmxvY2s6IGZhbHNlLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyNy1hJyxcbiAgICAgICAgdGV4dDogJzsgb24gdGhlIG90aGVyIGhhbmQsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb250cmFzdCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdTaGFycCBsb2dpYyEgXCI7IG9uIHRoZSBvdGhlciBoYW5kLFwiIGNvbXBhcmVzIHR3byBvcHBvc2luZyBzY2hlZHVsZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjctYicsXG4gICAgICAgIHRleHQ6ICc7IG9uIHRoZSBvdGhlciBoYW5kJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb250cmFzdCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzc2luZyBjb21tYSEgUGxhY2UgYSBjb21tYSBhZnRlciB0aGUgdHJhbnNpdGlvbmFsIHBocmFzZSBcIm9uIHRoZSBvdGhlciBoYW5kXCIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjctYycsXG4gICAgICAgIHRleHQ6ICc7IGluIGFkZGl0aW9uLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnYWRkaXRpb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbnRyYXN0IG5lZWRlZCwgbm90IEFkZGl0aW9uXHUyMDE0bWlkZGF5IHNvbGFyIGFuZCBvdmVybmlnaHQgd2luZCBhcmUgb3Bwb3NpdGUgcGF0dGVybnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjctZCcsXG4gICAgICAgIHRleHQ6ICc7IGZvciBleGFtcGxlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZXhhbXBsZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQ29udHJhc3QgbmVlZGVkLCBub3QgRXhhbXBsZVx1MjAxNHdpbmQgdHVyYmluZXMgYXJlIG5vdCBhbiBleGFtcGxlIG9mIHNvbGFyIHBhbmVscy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyOC1jYXVzZS10aGVyZWZvcmUnLFxuICAgIHRvcGljOiAnUG9sbGluYXRvciBDb3JyaWRvcnMnLFxuICAgIHRhcmdldENhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICBwMUNsb3Npbmc6ICdDaXR5IHBsYW5uZXJzIHJlcGxhY2VkIG1vd2VkIGhpZ2h3YXkgbWVkaWFucyB3aXRoIG5hdGl2ZSBtaWxrd2VlZCBhbmQgY2xvdmVyJyxcbiAgICBwMk9wZW5pbmc6ICdsb2NhbCBtb25hcmNoIGJ1dHRlcmZseSBzaWdodGluZ3MgZG91YmxlZCB3aXRoaW4gdHdvIHN1bW1lcnMuJyxcbiAgICBoYXNSb2FkYmxvY2s6IHRydWUsXG4gICAgcm9hZGJsb2NrRXhhbXBsZTogJ0RhbmdsaW5nIE1vZGlmaWVyOiBcIkRyaXZpbmcgZG93biB0aGUgaGlnaHdheSwgdGhlIHdpbGRmbG93ZXJzIGJsb29tZWQuXCInLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyOC1hJyxcbiAgICAgICAgdGV4dDogJzsgdGhlcmVmb3JlLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazogJ1RyYWZmaWMgc3VyZ2luZyEgXCI7IHRoZXJlZm9yZSxcIiBjbGVhcmx5IGNvbm5lY3RzIHRoZSBoYWJpdGF0IHBsYW50aW5nIHRvIGl0cyBvdXRjb21lLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3I4LWInLFxuICAgICAgICB0ZXh0OiAnLCB0aGVyZWZvcmUsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzZV9lZmZlY3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbW1hIHNwbGljZSEgSm9pbiB0d28gY29tcGxldGUgY2xhdXNlcyB3aXRoIGEgc2VtaWNvbG9uIGJlZm9yZSBcInRoZXJlZm9yZVwiLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3I4LWMnLFxuICAgICAgICB0ZXh0OiAnOyBpbiBjb250cmFzdCwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbnRyYXN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDYXVzZS9FZmZlY3QgbmVlZGVkLCBub3QgQ29udHJhc3RcdTIwMTRwbGFudGluZyBuYXRpdmUgZmxvd2VycyBwcm9kdWNlZCB0aGUgYnV0dGVyZmx5IHJpc2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjgtZCcsXG4gICAgICAgIHRleHQ6ICc7IHN0aWxsLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY29uY2Vzc2lvbicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQ2F1c2UvRWZmZWN0IG5lZWRlZCwgbm90IENvbmNlc3Npb25cdTIwMTR0aGUgcmVzdWx0IG1hdGNoZXMgZXhwZWN0YXRpb25zIGRpcmVjdGx5LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3I5LWV4YW1wbGUtZm9yaW5zdGFuY2UnLFxuICAgIHRvcGljOiAnQW5jaWVudCBJbnZlbnRpb25zJyxcbiAgICB0YXJnZXRDYXRlZ29yeTogJ2V4YW1wbGUnLFxuICAgIHAxQ2xvc2luZzogJ0FuY2llbnQgY2l2aWxpemF0aW9ucyBlbmdpbmVlcmVkIHJlbWFya2FibHkgcHJlY2lzZSB0b29scyBmb3IgdHJhY2tpbmcgdGltZSBhbmQgc2Vhc29ucycsXG4gICAgcDJPcGVuaW5nOiAnTWF5YW4gYXN0cm9ub21lcnMgY2FsY3VsYXRlZCB0aGUgc29sYXIgeWVhciB0byB3aXRoaW4gYSBmcmFjdGlvbiBvZiBhIGRheS4nLFxuICAgIGhhc1JvYWRibG9jazogZmFsc2UsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3I5LWEnLFxuICAgICAgICB0ZXh0OiAnOyBmb3IgaW5zdGFuY2UsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdleGFtcGxlJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazogJ1JpZ2h0IG9uIHRhcmdldCEgXCI7IGZvciBpbnN0YW5jZSxcIiBoaWdobGlnaHRzIGEgY29uY3JldGUgaGlzdG9yaWNhbCBleGFtcGxlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3I5LWInLFxuICAgICAgICB0ZXh0OiAnOyBmb3IgaW5zdGFuY2UnLFxuICAgICAgICBjYXRlZ29yeTogJ2V4YW1wbGUnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ01pc3NpbmcgY29tbWEhIEFkZCBhIGNvbW1hIGFmdGVyIFwiZm9yIGluc3RhbmNlXCIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjktYycsXG4gICAgICAgIHRleHQ6ICc7IGhvd2V2ZXIsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb250cmFzdCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnRXhhbXBsZSBuZWVkZWQsIG5vdCBDb250cmFzdFx1MjAxNE1heWFuIGFzdHJvbm9teSBzdXBwb3J0cyB0aGUgb3BlbmluZyBjbGFpbS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyOS1kJyxcbiAgICAgICAgdGV4dDogJzsgYXMgYSByZXN1bHQsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzZV9lZmZlY3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0V4YW1wbGUgbmVlZGVkLCBub3QgQ2F1c2UvRWZmZWN0XHUyMDE0dGhpcyBpcyBhbiBpbGx1c3RyYXRpb24sIG5vdCBhIGNvbnNlcXVlbmNlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3IxMC1jb25jZXNzaW9uLW5vbmV0aGVsZXNzJyxcbiAgICB0b3BpYzogJ0RlZXAtU2VhIEV4cGxvcmF0aW9uJyxcbiAgICB0YXJnZXRDYXRlZ29yeTogJ2NvbmNlc3Npb24nLFxuICAgIHAxQ2xvc2luZzogJ0h5ZHJvdGhlcm1hbCB2ZW50cyBzaXQgdW5kZXIgY3J1c2hpbmcgb2NlYW4gcHJlc3N1cmUgaW4gY29tcGxldGUgZGFya25lc3MnLFxuICAgIHAyT3BlbmluZzogJ3ZpYnJhbnQgY29sb25pZXMgb2YgdHViZSB3b3JtcyBhbmQgc2hyaW1wIHRocml2ZSByaWdodCBiZXNpZGUgdGhlbS4nLFxuICAgIGhhc1JvYWRibG9jazogdHJ1ZSxcbiAgICByb2FkYmxvY2tFeGFtcGxlOiAnRGFuZ2xpbmcgTW9kaWZpZXI6IFwiRGl2aW5nIHRvIHRoZSBvY2VhbiBmbG9vciwgdGhlIHZlbnRzIGdsb3dlZCBmYWludGx5LlwiJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncjEwLWEnLFxuICAgICAgICB0ZXh0OiAnOyBub25ldGhlbGVzcywnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbmNlc3Npb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnQnJpbGxpYW50ISBcIjsgbm9uZXRoZWxlc3MsXCIgc2hvd3MgbGlmZSBwZXJzaXN0cyBkZXNwaXRlIGV4dHJlbWUgY29uZGl0aW9ucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMTAtYicsXG4gICAgICAgIHRleHQ6ICcsIG5vbmV0aGVsZXNzLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY29uY2Vzc2lvbicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnQ29tbWEgc3BsaWNlISBVc2UgYSBzZW1pY29sb24gYmVmb3JlIFwibm9uZXRoZWxlc3NcIiBiZXR3ZWVuIGluZGVwZW5kZW50IGNsYXVzZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjEwLWMnLFxuICAgICAgICB0ZXh0OiAnOyB0aGVyZWZvcmUsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzZV9lZmZlY3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbmNlc3Npb24gbmVlZGVkLCBub3QgQ2F1c2UvRWZmZWN0XHUyMDE0Y3J1c2hpbmcgZGFya25lc3MgZG9lcyBub3Qgbm9ybWFsbHkgY2F1c2UgbGlmZSB0byB0aHJpdmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjEwLWQnLFxuICAgICAgICB0ZXh0OiAnOyBtb3Jlb3ZlciwnLFxuICAgICAgICBjYXRlZ29yeTogJ2FkZGl0aW9uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb25jZXNzaW9uIG5lZWRlZCwgbm90IEFkZGl0aW9uXHUyMDE0dGhlIHRocml2aW5nIGVjb3N5c3RlbSBzdXJwcmlzZXMgYWZ0ZXIgdGhlIGhhcnNoIGNvbmRpdGlvbnMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncjExLWNhdXNlLWFzYXJlc3VsdCcsXG4gICAgdG9waWM6ICdBY291c3RpYyBBcmNoaXRlY3R1cmUnLFxuICAgIHRhcmdldENhdGVnb3J5OiAnY2F1c2VfZWZmZWN0JyxcbiAgICBwMUNsb3Npbmc6ICdUaGUgdGhlYXRlciBkZXNpZ25lcnMgbGluZWQgdGhlIGN1cnZlZCBjZWlsaW5nIHdpdGggYW5nbGVkIGNlZGFyIGJhZmZsZXMnLFxuICAgIHAyT3BlbmluZzogJ2V2ZW4gYSB3aGlzcGVyIGZyb20gdGhlIHN0YWdlIHJlYWNoZXMgdGhlIGJhY2sgYmFsY29ueSBjbGVhcmx5LicsXG4gICAgaGFzUm9hZGJsb2NrOiBmYWxzZSxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncjExLWEnLFxuICAgICAgICB0ZXh0OiAnOyBhcyBhIHJlc3VsdCwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNlX2VmZmVjdCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDcnlzdGFsIGNsZWFyISBcIjsgYXMgYSByZXN1bHQsXCIgbGlua3MgdGhlIGFjb3VzdGljIGJhZmZsZXMgdG8gdGhlIGNsZWFyIHNvdW5kLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3IxMS1iJyxcbiAgICAgICAgdGV4dDogJzsgYXMgYSByZXN1bHQnLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNlX2VmZmVjdCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzc2luZyBjb21tYSEgRm9sbG93IFwiYXMgYSByZXN1bHRcIiB3aXRoIGEgY29tbWEuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjExLWMnLFxuICAgICAgICB0ZXh0OiAnOyBpbiBjb250cmFzdCwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbnRyYXN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDYXVzZS9FZmZlY3QgbmVlZGVkLCBub3QgQ29udHJhc3RcdTIwMTR0aGUgY2xlYXIgc291bmQgaXMgdGhlIGludGVuZGVkIG91dGNvbWUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjExLWQnLFxuICAgICAgICB0ZXh0OiAnOyBuZXZlcnRoZWxlc3MsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb25jZXNzaW9uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDYXVzZS9FZmZlY3QgbmVlZGVkLCBub3QgQ29uY2Vzc2lvblx1MjAxNHRoZSBiYWZmbGVzIGRpcmVjdGx5IGNyZWF0ZWQgdGhlIGNsYXJpdHkuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncjEyLWNvbnRyYXN0LWluY29udHJhc3QnLFxuICAgIHRvcGljOiAnTWFycyB2cy4gVmVudXMnLFxuICAgIHRhcmdldENhdGVnb3J5OiAnY29udHJhc3QnLFxuICAgIHAxQ2xvc2luZzogJ01hcnMgaGFzIGEgd2hpc3Blci10aGluIGF0bW9zcGhlcmUgdGhhdCBsZXRzIHN1cmZhY2UgaGVhdCBlc2NhcGUgcmFwaWRseSBhdCBuaWdodCcsXG4gICAgcDJPcGVuaW5nOiAnVmVudXMgdHJhcHMgc2NvcmNoaW5nIGhlYXQgYmVuZWF0aCBkZW5zZSBjbG91ZHMgb2YgY2FyYm9uIGRpb3hpZGUuJyxcbiAgICBoYXNSb2FkYmxvY2s6IHRydWUsXG4gICAgcm9hZGJsb2NrRXhhbXBsZTogJ0RhbmdsaW5nIE1vZGlmaWVyOiBcIlBlZXJpbmcgdGhyb3VnaCB0aGUgdGVsZXNjb3BlLCBNYXJzIGxvb2tlZCBydXN0eSByZWQuXCInLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMTItYScsXG4gICAgICAgIHRleHQ6ICc7IGluIGNvbnRyYXN0LCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY29udHJhc3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnRmluYWwgYnJpZGdlIGxvY2tlZCEgXCI7IGluIGNvbnRyYXN0LFwiIHNoYXJwbHkgY29tcGFyZXMgdGhlIHR3byBwbGFuZXRhcnkgYXRtb3NwaGVyZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjEyLWInLFxuICAgICAgICB0ZXh0OiAnLCBpbiBjb250cmFzdCwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvbnRyYXN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb21tYSBzcGxpY2UhIFNlcGFyYXRlIHR3byBpbmRlcGVuZGVudCBjbGF1c2VzIHdpdGggYSBzZW1pY29sb24gYmVmb3JlIFwiaW4gY29udHJhc3RcIi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMTItYycsXG4gICAgICAgIHRleHQ6ICc7IGluIGFkZGl0aW9uLCcsXG4gICAgICAgIGNhdGVnb3J5OiAnYWRkaXRpb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0NvbnRyYXN0IG5lZWRlZCwgbm90IEFkZGl0aW9uXHUyMDE0dGhlIHR3byBwbGFuZXRzIGJlaGF2ZSBpbiBvcHBvc2l0ZSB3YXlzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3IxMi1kJyxcbiAgICAgICAgdGV4dDogJzsgZm9yIGV4YW1wbGUsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdleGFtcGxlJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDb250cmFzdCBuZWVkZWQsIG5vdCBFeGFtcGxlXHUyMDE0VmVudXMgaXMgdGhlIG9wcG9zaXRlIG9mIE1hcnNcdTIwMTlzIHRoaW4gYXRtb3NwaGVyZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlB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
