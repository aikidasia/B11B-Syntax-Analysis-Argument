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

  // ../tmp/pf-build-phaser-shim-Q2MR2Y/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Q2MR2Y/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/StudioScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var deskBus = new eventemitter3_default();

  // src/scenes/StudioScene.ts
  var LEVEL_COLORS = {
    [-2]: 959977,
    [-1]: 3718648,
    [0]: 13935690,
    [1]: 16096779,
    [2]: 16347926
  };
  var StudioScene = class extends import_phaser.default.Scene {
    bgImage;
    ambientWash;
    vignetteTop;
    avatarGroup;
    avatarOuterGlow;
    avatarInnerGlow;
    avatarBackDisc;
    avatarSprite;
    avatarRim;
    avatarMaskShape;
    stampSprite;
    stampLabel;
    dustMotes = [];
    bubbles = [];
    currentLevel = 0;
    currentScreen = "title";
    pulseTime = 0;
    onResizeBound;
    onScreenChangeBound;
    onSliderChangeBound;
    onRoundStartBound;
    onPublishBound;
    constructor() {
      super({ key: "StudioScene" });
    }
    preload() {
      this.load.image("editorial_desk", "assets/backgrounds/editorial_desk.png");
      this.load.spritesheet("editor_avatar", "assets/sprites/editor_avatar_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.image("rubber_stamp", "assets/sprites/rubber_stamp.png");
    }
    create() {
      this.dustMotes = [];
      this.bubbles = [];
      this.currentLevel = 0;
      this.currentScreen = "title";
      this.pulseTime = 0;
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgImage = this.add.image(w / 2, h / 2, "editorial_desk").setDepth(0);
      this.ambientWash = this.add.rectangle(w / 2, h / 2, w, h, LEVEL_COLORS[0], 0.1).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(1);
      this.vignetteTop = this.add.rectangle(w / 2, h / 2, w, h, 725532, 0.24).setDepth(2);
      for (let i = 0; i < 20; i++) {
        const bx = import_phaser.default.Math.Between(30, Math.max(100, w - 30));
        const by = import_phaser.default.Math.Between(30, Math.max(100, h - 30));
        const radius = import_phaser.default.Math.FloatBetween(1.4, 3.2);
        const alpha = import_phaser.default.Math.FloatBetween(0.14, 0.42);
        const mote = this.add.circle(bx, by, radius, 16639626, alpha).setDepth(3);
        this.dustMotes.push({
          gfx: mote,
          baseX: bx / Math.max(1, w),
          baseY: by / Math.max(1, h),
          speed: import_phaser.default.Math.FloatBetween(0.45, 1.1),
          amp: import_phaser.default.Math.FloatBetween(8, 22),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.avatarGroup = this.add.container(120, h * 0.5).setDepth(10);
      this.avatarOuterGlow = this.add.circle(0, 0, 96, LEVEL_COLORS[0], 0.2);
      this.avatarInnerGlow = this.add.circle(0, 0, 78, LEVEL_COLORS[0], 0.34);
      this.avatarBackDisc = this.add.circle(0, 0, 68, 1450291, 1);
      this.avatarSprite = this.add.sprite(0, -50, "editor_avatar", 0).setOrigin(0.5, 0.5);
      this.avatarSprite.setScale(0.45);
      this.avatarRim = this.add.circle(0, 0, 68, 0, 0).setStrokeStyle(4, 13935690, 1);
      this.avatarGroup.add([
        this.avatarOuterGlow,
        this.avatarInnerGlow,
        this.avatarBackDisc,
        this.avatarSprite,
        this.avatarRim
      ]);
      this.avatarMaskShape = this.make.graphics({ x: 0, y: 0 }, false);
      const mask = this.avatarMaskShape.createGeometryMask();
      this.avatarSprite.setMask(mask);
      this.avatarGroup.setVisible(false);
      this.stampSprite = this.add.image(w * 0.85, h * 0.25, "rubber_stamp").setDepth(25).setScale(0.55).setAlpha(0);
      this.stampLabel = this.add.text(w * 0.5, h * 0.45, "PUBLISHED", {
        fontFamily: "EditorialSerif, Georgia, serif",
        fontSize: "36px",
        color: "#10b981",
        stroke: "#0f172a",
        strokeThickness: 6
      }).setOrigin(0.5).setDepth(24).setAlpha(0).setAngle(-8);
      this.onResizeBound = () => this.layoutScene();
      this.scale.on("resize", this.onResizeBound);
      this.onScreenChangeBound = (screen) => {
        this.currentScreen = screen;
        this.layoutScene();
        requestAnimationFrame(() => this.layoutScene());
      };
      this.onSliderChangeBound = (level) => {
        this.setToneLevel(level, true);
      };
      this.onRoundStartBound = (_idx, initialLevel) => {
        this.setToneLevel(initialLevel, false);
        this.avatarSprite.setFrame(0);
      };
      this.onPublishBound = (result) => {
        this.playPublishJuice(result);
      };
      deskBus.on("screen:change", this.onScreenChangeBound);
      deskBus.on("slider:change", this.onSliderChangeBound);
      deskBus.on("round:start", this.onRoundStartBound);
      deskBus.on("headline:publish", this.onPublishBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onScreenChangeBound) deskBus.off("screen:change", this.onScreenChangeBound);
        if (this.onSliderChangeBound) deskBus.off("slider:change", this.onSliderChangeBound);
        if (this.onRoundStartBound) deskBus.off("round:start", this.onRoundStartBound);
        if (this.onPublishBound) deskBus.off("headline:publish", this.onPublishBound);
        this.avatarMaskShape?.destroy();
      });
      this.layoutScene();
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgImage && this.bgImage.width > 0) {
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
      }
      this.ambientWash?.setPosition(w / 2, h / 2).setSize(w, h);
      this.vignetteTop?.setPosition(w / 2, h / 2).setSize(w, h);
      const slotEl = document.getElementById("avatar-slot");
      const showAvatar = this.currentScreen === "playing" && slotEl && slotEl.offsetParent !== null;
      if (showAvatar && slotEl) {
        const rect = slotEl.getBoundingClientRect();
        const compact = h <= 480;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const badgeScale = compact ? 0.62 : Math.min(1, Math.max(0.75, rect.width / 170));
        this.avatarGroup.setVisible(true);
        this.avatarGroup.setPosition(cx, cy).setScale(badgeScale);
        this.avatarMaskShape.clear();
        this.avatarMaskShape.fillStyle(16777215, 1);
        this.avatarMaskShape.fillCircle(cx, cy, 66 * badgeScale);
      } else {
        this.avatarGroup?.setVisible(false);
      }
    }
    setToneLevel(level, animate) {
      this.currentLevel = level;
      const color = LEVEL_COLORS[level];
      this.ambientWash.setFillStyle(color, level === 0 ? 0.06 : 0.14);
      this.avatarOuterGlow.setFillStyle(color, 0.22);
      this.avatarInnerGlow.setFillStyle(color, 0.36);
      this.avatarRim.setStrokeStyle(4, color, 1);
      if (level <= -1) {
        this.avatarSprite.setFrame(2);
      } else if (level >= 2) {
        this.avatarSprite.setFrame(1);
      } else {
        this.avatarSprite.setFrame(0);
      }
      if (animate && this.avatarGroup.visible) {
        this.tweens.killTweensOf(this.avatarSprite);
        this.avatarSprite.setScale(0.45);
        this.tweens.add({
          targets: this.avatarSprite,
          scale: 0.42,
          duration: 150,
          ease: "Back.easeOut"
        });
        const previewEmoji = level <= -1 ? "\u2744\uFE0F" : level >= 1 ? "\u2600\uFE0F" : "\u2696\uFE0F";
        this.spawnReactionBubble(
          this.avatarGroup.x + import_phaser.default.Math.Between(-35, 35),
          this.avatarGroup.y - 52,
          previewEmoji,
          color
        );
      }
    }
    playPublishJuice(result) {
      const w = this.scale.width;
      const h = this.scale.height;
      const feedbackColor = result.hit ? 1096065 : 15680580;
      this.avatarOuterGlow.setFillStyle(feedbackColor, 0.32);
      this.avatarInnerGlow.setFillStyle(feedbackColor, 0.48);
      this.avatarRim.setStrokeStyle(5, feedbackColor, 1);
      this.avatarSprite.setFrame(result.hit ? 1 : 3);
      if (this.avatarGroup.visible) {
        this.tweens.add({
          targets: this.avatarGroup,
          y: this.avatarGroup.y + (result.hit ? -10 : 8),
          duration: 120,
          yoyo: true,
          ease: "Quad.easeOut"
        });
      }
      const stampX = w * 0.84;
      const stampY = h * 0.28;
      this.tweens.killTweensOf(this.stampSprite);
      this.stampSprite.setPosition(stampX, stampY - 70).setScale(0.75).setAlpha(1).setAngle(14);
      this.tweens.add({
        targets: this.stampSprite,
        y: stampY,
        scale: 0.52,
        angle: -6,
        duration: 140,
        ease: "Cubic.easeIn",
        onComplete: () => {
          this.tweens.killTweensOf(this.stampLabel);
          this.stampLabel.setText(result.hit ? result.exactPeak ? "PERFECT!" : "PUBLISHED" : "BACKLASH!").setColor(result.hit ? "#34d399" : "#f87171").setPosition(stampX - 24, stampY + 46).setScale(1.25).setAlpha(0.95);
          this.tweens.add({
            targets: this.stampLabel,
            scale: 1,
            alpha: 0,
            y: stampY + 26,
            duration: 1050,
            delay: 260,
            ease: "Cubic.easeOut"
          });
          this.tweens.add({
            targets: this.stampSprite,
            y: stampY - 35,
            alpha: 0,
            duration: 360,
            delay: 220,
            ease: "Quad.easeOut"
          });
        }
      });
      if (!result.hit) {
        this.cameras.main.shake(220, 45e-4);
      }
      const emojis = result.hit ? ["\u{1F44F}", "\u{1F4F0}", "\u2B50", "\u{1F525}", "\u{1F4A1}"] : ["\u{1F620}", "\u{1F4C9}", "\u{1F928}", "\u{1F4A2}", "\u{1F62C}"];
      const originX = this.avatarGroup.visible ? this.avatarGroup.x : w * 0.22;
      const originY = this.avatarGroup.visible ? this.avatarGroup.y - 40 : h * 0.35;
      for (let i = 0; i < 6; i++) {
        const emoji = emojis[i % emojis.length];
        this.time.delayedCall(i * 65, () => {
          this.spawnReactionBubble(
            originX + import_phaser.default.Math.Between(-55, 75),
            originY + import_phaser.default.Math.Between(-25, 25),
            emoji,
            feedbackColor
          );
        });
      }
    }
    spawnReactionBubble(x, y, emoji, borderColor) {
      const container = this.add.container(x, y).setDepth(22);
      const bg = this.add.circle(0, 0, 20, 988970, 0.88).setStrokeStyle(2, borderColor, 0.9);
      const label = this.add.text(0, 1, emoji, {
        fontSize: "20px"
      }).setOrigin(0.5);
      container.add([bg, label]);
      container.setScale(0.2);
      this.tweens.add({
        targets: container,
        scale: 1,
        duration: 180,
        ease: "Back.easeOut"
      });
      this.bubbles.push({
        container,
        vx: import_phaser.default.Math.FloatBetween(-18, 18),
        vy: import_phaser.default.Math.FloatBetween(-65, -42),
        age: 0,
        maxAge: import_phaser.default.Math.FloatBetween(1.1, 1.55),
        phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
      });
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.pulseTime += dt;
      if (this.avatarGroup?.visible) {
        const pulse = 1 + Math.sin(this.pulseTime * 2.8) * 0.06;
        this.avatarOuterGlow.setScale(pulse);
        this.avatarInnerGlow.setScale(1 + Math.sin(this.pulseTime * 2.8 + 0.8) * 0.04);
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        m.gfx.x = m.baseX * w + Math.sin(this.pulseTime * m.speed + m.phase) * m.amp;
        m.gfx.y = m.baseY * h + Math.cos(this.pulseTime * m.speed * 0.8 + m.phase) * (m.amp * 0.6);
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.age += dt;
        b.container.x += (b.vx + Math.sin(this.pulseTime * 4 + b.phase) * 14) * dt;
        b.container.y += b.vy * dt;
        const t = b.age / b.maxAge;
        if (t > 0.6) {
          b.container.setAlpha(Math.max(0, 1 - (t - 0.6) / 0.4));
        }
        if (b.age >= b.maxAge) {
          b.container.destroy();
          this.bubbles.splice(i, 1);
        }
      }
    }
  };

  // src/scenarios.ts
  var SCENARIOS = [
    {
      id: "budget-mayor",
      publication: "Civic Business Weekly",
      coreFact: "The mayor spent less money than the city budget allowed this year.",
      briefType: "positive",
      briefTitle: "Flattering Profile",
      briefDescription: "Praise the mayor\u2019s smart, disciplined stewardship of taxpayer funds.",
      headlineBefore: "Mayor\u2019s",
      headlineAfter: "Budget Plan Saves City Millions",
      words: [
        { word: "miserly", level: -2, nuance: "Strongly negative \u2014 implies greedy hoarding" },
        { word: "stingy", level: -1, nuance: "Negative \u2014 suggests unwilling to spend fairly" },
        { word: "economical", level: 0, nuance: "Neutral \u2014 factual and cost-efficient" },
        { word: "frugal", level: 1, nuance: "Positive \u2014 careful and disciplined with money" },
        { word: "thrifty", level: 2, nuance: "Warm positive \u2014 clever, admirable resourcefulness" }
      ]
    },
    {
      id: "curious-reporter",
      publication: "City Arts Review",
      coreFact: "A columnist asked detailed questions about the director\u2019s private studio notes.",
      briefType: "negative",
      briefTitle: "Critical Review",
      briefDescription: "Criticize the columnist for overstepping boundaries during the interview.",
      headlineBefore: "Critics Call Out",
      headlineAfter: "Columnist Over Backstage Questions",
      words: [
        { word: "prying", level: -2, nuance: "Strongly negative \u2014 intrusive and invasive" },
        { word: "nosy", level: -1, nuance: "Negative \u2014 meddlesome and overly curious" },
        { word: "interested", level: 0, nuance: "Neutral \u2014 simply paying attention" },
        { word: "curious", level: 1, nuance: "Positive \u2014 eager to learn and explore" },
        { word: "inquisitive", level: 2, nuance: "Warm positive \u2014 sharp, thoughtful curiosity" }
      ]
    },
    {
      id: "confident-captain",
      publication: "The Metro Chronicle",
      coreFact: "The robotics team captain spoke firmly about their design before finals.",
      briefType: "neutral",
      briefTitle: "Objective Report",
      briefDescription: "Deliver a balanced, matter-of-fact news report without praising or judging.",
      headlineBefore: "Robotics Captain Remains",
      headlineAfter: "Ahead of Regional Finals",
      words: [
        { word: "conceited", level: -2, nuance: "Strongly negative \u2014 vain and full of oneself" },
        { word: "arrogant", level: -1, nuance: "Negative \u2014 overly proud and dismissive" },
        { word: "assertive", level: 0, nuance: "Neutral \u2014 direct and clear without ego" },
        { word: "confident", level: 1, nuance: "Positive \u2014 steady self-belief" },
        { word: "self-assured", level: 2, nuance: "Warm positive \u2014 poised, admirable composure" }
      ]
    },
    {
      id: "youthful-inventor",
      publication: "Tech & Tomorrow",
      coreFact: "A 14-year-old student built a solar water filter for her neighborhood park.",
      briefType: "positive",
      briefTitle: "Flattering Profile",
      briefDescription: "Celebrate the student\u2019s fresh spirit and inspiring innovation.",
      headlineBefore: "Meet the",
      headlineAfter: "Inventor Powering Park Clean-Water Stations",
      words: [
        { word: "childish", level: -2, nuance: "Strongly negative \u2014 foolishly immature" },
        { word: "immature", level: -1, nuance: "Negative \u2014 lacking experience or judgment" },
        { word: "young", level: 0, nuance: "Neutral \u2014 plain statement of age" },
        { word: "energetic", level: 1, nuance: "Positive \u2014 lively and full of drive" },
        { word: "youthful", level: 2, nuance: "Warm positive \u2014 fresh, vibrant, inspiring" }
      ]
    },
    {
      id: "unique-museum",
      publication: "Architecture Today",
      coreFact: "The new science museum features a spiral glass roof unlike nearby buildings.",
      briefType: "negative",
      briefTitle: "Critical Review",
      briefDescription: "Question the museum\u2019s unusual design as jarring and out of place.",
      headlineBefore: "Residents Debate Downtown\u2019s",
      headlineAfter: "New Spiral Glass Museum",
      words: [
        { word: "bizarre", level: -2, nuance: "Strongly negative \u2014 shockingly strange" },
        { word: "weird", level: -1, nuance: "Negative \u2014 odd and off-putting" },
        { word: "unconventional", level: 0, nuance: "Neutral \u2014 simply departs from tradition" },
        { word: "distinctive", level: 1, nuance: "Positive \u2014 memorably original" },
        { word: "unique", level: 2, nuance: "Warm positive \u2014 rare and one of a kind" }
      ]
    },
    {
      id: "relaxed-chef",
      publication: "Evening Dispatch",
      coreFact: "The bakery owner works at a slow, steady pace and takes no rush orders.",
      briefType: "neutral",
      briefTitle: "Objective Report",
      briefDescription: "Describe the bakery\u2019s pace neutrally for a neighborhood business brief.",
      headlineBefore: "Corner Bakery Keeps an",
      headlineAfter: "Schedule Despite Morning Lines",
      words: [
        { word: "lazy", level: -2, nuance: "Strongly negative \u2014 unwilling to put in effort" },
        { word: "careless", level: -1, nuance: "Negative \u2014 sloppy or inattentive" },
        { word: "unhurried", level: 0, nuance: "Neutral \u2014 calm and deliberate pace" },
        { word: "easygoing", level: 1, nuance: "Positive \u2014 friendly and pleasant manner" },
        { word: "relaxed", level: 2, nuance: "Warm positive \u2014 peaceful, inviting atmosphere" }
      ]
    },
    {
      id: "persistent-activist",
      publication: "Green City Magazine",
      coreFact: "A neighborhood volunteer attended six council meetings to protect the oak grove.",
      briefType: "positive",
      briefTitle: "Flattering Profile",
      briefDescription: "Spotlight the volunteer\u2019s admirable grit and dedication to local parks.",
      headlineBefore: "Oak Grove Saved Thanks to",
      headlineAfter: "Neighborhood Volunteer",
      words: [
        { word: "obstinate", level: -2, nuance: "Strongly negative \u2014 unreasonably refuses to listen" },
        { word: "stubborn", level: -1, nuance: "Negative \u2014 inflexible and hardheaded" },
        { word: "firm", level: 0, nuance: "Neutral \u2014 steady and unchanging" },
        { word: "determined", level: 1, nuance: "Positive \u2014 focused and committed" },
        { word: "resolute", level: 2, nuance: "Warm positive \u2014 noble, unwavering courage" }
      ]
    },
    {
      id: "lean-marathoner",
      publication: "Metro Sports Wire",
      coreFact: "The marathon winner has a narrow, light athletic frame after winter training.",
      briefType: "neutral",
      briefTitle: "Objective Report",
      briefDescription: "Report the runner\u2019s physical conditioning factually with zero bias.",
      headlineBefore: "Spring Marathon Winner Credits",
      headlineAfter: "Build for Record Finish",
      words: [
        { word: "scrawny", level: -2, nuance: "Strongly negative \u2014 unhealthily thin and weak" },
        { word: "gaunt", level: -1, nuance: "Negative \u2014 drained or overly worn down" },
        { word: "lean", level: 0, nuance: "Neutral \u2014 factual athletic conditioning" },
        { word: "slim", level: 1, nuance: "Positive \u2014 trim and well-proportioned" },
        { word: "slender", level: 2, nuance: "Warm positive \u2014 graceful and poised" }
      ]
    },
    {
      id: "crowded-festival",
      publication: "Transit & City Beat",
      coreFact: "Over ten thousand visitors filled the riverfront street fair on Saturday.",
      briefType: "negative",
      briefTitle: "Critical Review",
      briefDescription: "Highlight overcrowding and chaotic walkways in a tough event review.",
      headlineBefore: "Riverfront Street Fair Left",
      headlineAfter: "by Record Weekend Turnout",
      words: [
        { word: "mobbed", level: -2, nuance: "Strongly negative \u2014 chaotic and overwhelming" },
        { word: "crowded", level: -1, nuance: "Negative \u2014 uncomfortably tight for space" },
        { word: "packed", level: 0, nuance: "Neutral \u2014 filled to full capacity" },
        { word: "lively", level: 1, nuance: "Positive \u2014 upbeat and bustling" },
        { word: "vibrant", level: 2, nuance: "Warm positive \u2014 electric, joyful energy" }
      ]
    },
    {
      id: "historic-theater",
      publication: "Culture & Heritage",
      coreFact: "The 1928 downtown cinema still uses its original brass lobby fixtures.",
      briefType: "positive",
      briefTitle: "Flattering Profile",
      briefDescription: "Celebrate the theater\u2019s enduring charm for a weekend heritage feature.",
      headlineBefore: "Restored",
      headlineAfter: "Cinema Reopens Downtown Doors",
      words: [
        { word: "decrepit", level: -2, nuance: "Strongly negative \u2014 crumbling and run-down" },
        { word: "outdated", level: -1, nuance: "Negative \u2014 behind the times" },
        { word: "historic", level: 0, nuance: "Neutral \u2014 factually from an earlier era" },
        { word: "classic", level: 1, nuance: "Positive \u2014 respected and well-loved style" },
        { word: "timeless", level: 2, nuance: "Warm positive \u2014 forever elegant and cherished" }
      ]
    },
    {
      id: "vocal-debate",
      publication: "Campus Dispatch",
      coreFact: "The guest speaker raised her voice sharply during the town hall debate.",
      briefType: "negative",
      briefTitle: "Critical Review",
      briefDescription: "Critique the speaker\u2019s harsh delivery in an opinion column.",
      headlineBefore: "Town Hall Audience Reacts to",
      headlineAfter: "Keynote Debate Remarks",
      words: [
        { word: "shrill", level: -2, nuance: "Strongly negative \u2014 piercing and grating" },
        { word: "loud", level: -1, nuance: "Negative \u2014 noisy and overpowering" },
        { word: "vocal", level: 0, nuance: "Neutral \u2014 outspoken and audible" },
        { word: "passionate", level: 1, nuance: "Positive \u2014 heartfelt and enthusiastic" },
        { word: "eloquent", level: 2, nuance: "Warm positive \u2014 persuasive and articulate" }
      ]
    },
    {
      id: "compact-cafe",
      publication: "Neighborhood Guide",
      coreFact: "The new espresso bar has six stools inside a 200-square-foot storefront.",
      briefType: "neutral",
      briefTitle: "Objective Report",
      briefDescription: "Give readers an accurate, neutral description of the cafe\u2019s footprint.",
      headlineBefore: "New",
      headlineAfter: "Espresso Bar Opens Near Train Station",
      words: [
        { word: "cramped", level: -2, nuance: "Strongly negative \u2014 uncomfortably tight" },
        { word: "tiny", level: -1, nuance: "Negative \u2014 very small, possibly limiting" },
        { word: "compact", level: 0, nuance: "Neutral \u2014 efficiently small footprint" },
        { word: "snug", level: 1, nuance: "Positive \u2014 pleasantly tucked-in" },
        { word: "cozy", level: 2, nuance: "Warm positive \u2014 warm, charming, welcoming" }
      ]
    }
  ];
  function buildShiftDeck(count = 8) {
    const positives = SCENARIOS.filter((s) => s.briefType === "positive");
    const neutrals = SCENARIOS.filter((s) => s.briefType === "neutral");
    const negatives = SCENARIOS.filter((s) => s.briefType === "negative");
    const shuffle = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    const p = shuffle(positives);
    const n = shuffle(neutrals);
    const neg = shuffle(negatives);
    const picked = [
      ...p.slice(0, 3),
      ...n.slice(0, 2),
      ...neg.slice(0, 3)
    ].slice(0, count);
    return shuffle(picked);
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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.32,
    sfxVolume: 0.85,
    muteStorageKey: "headline_thermostat_muted",
    defaultSfxMinGapMs: 35
  });
  var loaded = false;
  var bgmStarted = false;
  async function initAudio() {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: "assets/audio/newsroom_lofi.mp3",
      click: "assets/audio/sfx_typewriter_click.wav",
      thud: "assets/audio/sfx_ink_thud.wav",
      match: "assets/audio/sfx_match_chime.wav",
      mismatch: "assets/audio/sfx_mismatch_thud.wav",
      complete: "assets/audio/sfx_shift_complete.wav"
    });
  }
  function unlockAndStartBgm() {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
    }
  }
  function playTypewriterClick(levelOffset = 0) {
    audio.unlock();
    const rate = 0.94 + (levelOffset + 2) * 0.035;
    audio.playSfx("click", { volume: 0.72, rate, jitter: 0.02, minGapMs: 28 });
  }
  function playPublishFeedback(hit) {
    audio.unlock();
    audio.playSfx("thud", { volume: 0.88, rate: 1, minGapMs: 60 });
    window.setTimeout(() => {
      audio.playSfx(hit ? "match" : "mismatch", { volume: 0.8, minGapMs: 60 });
    }, 110);
  }
  function playShiftComplete() {
    audio.unlock();
    audio.playSfx("complete", { volume: 0.85, minGapMs: 120 });
  }
  function toggleMute() {
    const muted = audio.toggleMute();
    deskBus.emit("audio:mute", muted);
    return muted;
  }
  function isMuted() {
    return audio.isMuted();
  }

  // src/ui/DeskUI.ts
  var TOTAL_ROUNDS = 8;
  var STARTING_TRUST = 100;
  var STARTING_CIRCULATION = 5e4;
  var LEVEL_META = {
    [-2]: { label: "-2 \u2022 ICY CRITICAL", color: "#38bdf8", mood: "Sharp & Critical", cssClass: "lvl-neg2" },
    [-1]: { label: "-1 \u2022 COOL SKEPTICAL", color: "#7dd3fc", mood: "Skeptical Edge", cssClass: "lvl-neg1" },
    [0]: { label: "0 \u2022 BALANCED NEUTRAL", color: "#e2e8f0", mood: "Just the Facts", cssClass: "lvl-0" },
    [1]: { label: "+1 \u2022 WARM FAVORABLE", color: "#fbbf24", mood: "Warm & Upbeat", cssClass: "lvl-pos1" },
    [2]: { label: "+2 \u2022 GLOWING PRAISE", color: "#fb923c", mood: "Glowing Praise", cssClass: "lvl-pos2" }
  };
  var DeskUI = class {
    screen = "title";
    deck = [];
    roundIndex = 0;
    selectedIndex = 2;
    roundResolved = false;
    shiftOutcome = "none";
    trust = STARTING_TRUST;
    circulation = STARTING_CIRCULATION;
    score = 0;
    streak = 0;
    bestStreak = 0;
    hits = 0;
    draggingSlider = false;
    paused = false;
    // Gamepad polling state
    gpPrevLeft = false;
    gpPrevRight = false;
    gpPrevA = false;
    // DOM references
    hudBar;
    deskStage;
    titleModal;
    summaryModal;
    hudRound;
    hudTrust;
    hudTrustBar;
    hudCirc;
    hudScore;
    btnMute;
    avatarMood;
    briefBadge;
    briefPub;
    briefGoal;
    coreFact;
    proofEdition;
    proofHeadline;
    proofNuance;
    thermoReadout;
    sliderZone;
    targetBracket;
    sliderThumb;
    wordStopsEl;
    feedbackBanner;
    controlHint;
    btnPublish;
    btnStart;
    btnReplay;
    summaryKicker;
    summaryGrade;
    summaryTitle;
    summarySubtitle;
    sumTrust;
    sumCirc;
    sumAcc;
    sumScore;
    constructor() {
      this.cacheDom();
      this.bindEvents();
      this.updateDevicePrompt();
      this.syncMuteIcon();
    }
    cacheDom() {
      const get = (id) => {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing DOM element #${id}`);
        return el;
      };
      this.hudBar = get("hud-bar");
      this.deskStage = get("desk-stage");
      this.titleModal = get("title-modal");
      this.summaryModal = get("summary-modal");
      this.hudRound = get("hud-round");
      this.hudTrust = get("hud-trust");
      this.hudTrustBar = get("hud-trust-bar");
      this.hudCirc = get("hud-circ");
      this.hudScore = get("hud-score");
      this.btnMute = get("btn-mute");
      this.avatarMood = get("avatar-mood");
      this.briefBadge = get("brief-badge");
      this.briefPub = get("brief-pub");
      this.briefGoal = get("brief-goal");
      this.coreFact = get("core-fact");
      this.proofEdition = get("proof-edition");
      this.proofHeadline = get("proof-headline");
      this.proofNuance = get("proof-nuance");
      this.thermoReadout = get("thermo-readout");
      this.sliderZone = get("slider-zone");
      this.targetBracket = get("target-bracket");
      this.sliderThumb = get("slider-thumb");
      this.wordStopsEl = get("word-stops");
      this.feedbackBanner = get("feedback-banner");
      this.controlHint = get("control-hint");
      this.btnPublish = get("btn-publish");
      this.btnStart = get("btn-start");
      this.btnReplay = get("btn-replay");
      this.summaryKicker = get("summary-kicker");
      this.summaryGrade = get("summary-grade");
      this.summaryTitle = get("summary-title");
      this.summarySubtitle = get("summary-subtitle");
      this.sumTrust = get("sum-trust");
      this.sumCirc = get("sum-circ");
      this.sumAcc = get("sum-acc");
      this.sumScore = get("sum-score");
    }
    updateDevicePrompt() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.controlHint.textContent = isCoarse ? "Drag spectrum bar or tap any word stop" : "Drag slider or \u2190 / \u2192 keys \u2022 Enter to Publish";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        unlockAndStartBgm();
        playTypewriterClick(1);
        this.startShift();
      });
      this.btnReplay.addEventListener("click", () => {
        unlockAndStartBgm();
        playTypewriterClick(1);
        this.startShift();
      });
      this.btnMute.addEventListener("click", () => {
        unlockAndStartBgm();
        toggleMute();
        this.syncMuteIcon();
      });
      this.btnPublish.addEventListener("click", () => {
        unlockAndStartBgm();
        if (this.screen !== "playing") return;
        if (this.roundResolved) {
          this.nextRound();
        } else {
          this.publish();
        }
      });
      const updateFromClientX = (clientX) => {
        if (this.screen !== "playing" || this.roundResolved) return;
        const rect = this.sliderZone.getBoundingClientRect();
        const pad = 14;
        const usableW = Math.max(1, rect.width - pad * 2);
        const ratio = Math.max(0, Math.min(1, (clientX - (rect.left + pad)) / usableW));
        const idx = Math.round(ratio * 4);
        this.selectIndex(idx);
      };
      this.sliderZone.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.roundResolved) return;
        unlockAndStartBgm();
        this.draggingSlider = true;
        this.sliderZone.setPointerCapture?.(e.pointerId);
        updateFromClientX(e.clientX);
      });
      this.sliderZone.addEventListener("pointermove", (e) => {
        if (!this.draggingSlider) return;
        updateFromClientX(e.clientX);
      });
      const endDrag = () => {
        this.draggingSlider = false;
      };
      this.sliderZone.addEventListener("pointerup", endDrag);
      this.sliderZone.addEventListener("pointercancel", endDrag);
      window.addEventListener("keydown", (e) => {
        if (this.paused) return;
        if (e.key === "m" || e.key === "M") {
          toggleMute();
          this.syncMuteIcon();
          return;
        }
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            unlockAndStartBgm();
            this.startShift();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            unlockAndStartBgm();
            this.startShift();
          }
          return;
        }
        if (!this.roundResolved) {
          if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            e.preventDefault();
            unlockAndStartBgm();
            this.selectIndex(Math.max(0, this.selectedIndex - 1));
          } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            e.preventDefault();
            unlockAndStartBgm();
            this.selectIndex(Math.min(4, this.selectedIndex + 1));
          } else if (e.key >= "1" && e.key <= "5") {
            e.preventDefault();
            unlockAndStartBgm();
            this.selectIndex(Number(e.key) - 1);
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            unlockAndStartBgm();
            this.publish();
          }
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.nextRound();
        }
      });
    }
    pollGamepad() {
      if (this.paused || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads && (pads[0] || pads[1]);
      if (!gp) return;
      const axisX = gp.axes[0] ?? 0;
      const left = (gp.buttons[14]?.pressed ?? false) || axisX < -0.55;
      const right = (gp.buttons[15]?.pressed ?? false) || axisX > 0.55;
      const btnA = gp.buttons[0]?.pressed ?? false;
      if (this.screen === "playing" && !this.roundResolved) {
        if (left && !this.gpPrevLeft) this.selectIndex(Math.max(0, this.selectedIndex - 1));
        if (right && !this.gpPrevRight) this.selectIndex(Math.min(4, this.selectedIndex + 1));
      }
      if (btnA && !this.gpPrevA) {
        unlockAndStartBgm();
        if (this.screen === "title" || this.screen === "gameover") {
          this.startShift();
        } else if (this.roundResolved) {
          this.nextRound();
        } else {
          this.publish();
        }
      }
      this.gpPrevLeft = left;
      this.gpPrevRight = right;
      this.gpPrevA = btnA;
    }
    syncMuteIcon() {
      const muted = isMuted();
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    startShift() {
      this.deck = buildShiftDeck(TOTAL_ROUNDS);
      this.roundIndex = 0;
      this.trust = STARTING_TRUST;
      this.circulation = STARTING_CIRCULATION;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.hits = 0;
      this.shiftOutcome = "none";
      this.roundResolved = false;
      this.screen = "playing";
      this.titleModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.deskStage.classList.remove("hidden");
      deskBus.emit("screen:change", "playing");
      this.loadCurrentRound();
    }
    get currentScenario() {
      return this.deck[this.roundIndex] ?? null;
    }
    loadCurrentRound() {
      const sc = this.currentScenario;
      if (!sc) return;
      this.roundResolved = false;
      this.feedbackBanner.classList.add("hidden");
      this.btnPublish.textContent = "Publish Headline";
      this.btnPublish.classList.remove("next-mode");
      if (sc.briefType === "positive") {
        this.selectedIndex = 1;
      } else if (sc.briefType === "negative") {
        this.selectedIndex = 3;
      } else {
        this.selectedIndex = this.roundIndex % 2 === 0 ? 0 : 4;
      }
      const toneLabel = sc.briefType === "positive" ? "Positive Tone" : sc.briefType === "negative" ? "Negative Tone" : "Neutral Tone";
      this.briefBadge.textContent = `${sc.briefTitle} \u2022 ${toneLabel}`;
      this.briefBadge.className = `brief-badge tone-${sc.briefType}`;
      this.briefPub.textContent = sc.publication;
      this.briefGoal.textContent = sc.briefDescription;
      this.coreFact.textContent = sc.coreFact;
      this.proofEdition.textContent = `Edition #${this.roundIndex + 1}`;
      this.targetBracket.className = `target-zone-bracket tone-${sc.briefType}`;
      if (sc.briefType === "negative") {
        this.targetBracket.style.left = "2%";
        this.targetBracket.style.width = "34%";
        this.targetBracket.textContent = "Target: Critical (-2 to -1)";
      } else if (sc.briefType === "neutral") {
        this.targetBracket.style.left = "39%";
        this.targetBracket.style.width = "22%";
        this.targetBracket.textContent = "Target: Neutral (0)";
      } else {
        this.targetBracket.style.left = "64%";
        this.targetBracket.style.width = "34%";
        this.targetBracket.textContent = "Target: Flattering (+1 to +2)";
      }
      this.wordStopsEl.innerHTML = "";
      sc.words.forEach((choice, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "word-stop-btn";
        btn.dataset.index = String(idx);
        const sign = choice.level > 0 ? `+${choice.level}` : String(choice.level);
        btn.innerHTML = `<span class="word-stop-num">${sign}</span><span>${choice.word}</span>`;
        btn.addEventListener("click", () => {
          if (this.roundResolved) return;
          unlockAndStartBgm();
          this.selectIndex(idx);
        });
        this.wordStopsEl.appendChild(btn);
      });
      const initialLevel = sc.words[this.selectedIndex].level;
      this.renderSelection(false);
      this.updateHud();
      deskBus.emit("round:start", this.roundIndex, initialLevel);
    }
    selectIndex(index) {
      const clamped = Math.max(0, Math.min(4, index));
      if (clamped === this.selectedIndex || this.roundResolved) return;
      this.selectedIndex = clamped;
      const sc = this.currentScenario;
      if (!sc) return;
      const choice = sc.words[this.selectedIndex];
      playTypewriterClick(choice.level);
      this.renderSelection(true);
      deskBus.emit("slider:change", choice.level, this.selectedIndex);
    }
    renderSelection(animatePop) {
      const sc = this.currentScenario;
      if (!sc) return;
      const choice = sc.words[this.selectedIndex];
      const meta = LEVEL_META[choice.level];
      const pct = this.selectedIndex / 4 * 100;
      this.sliderThumb.style.left = `${pct}%`;
      this.sliderThumb.style.borderColor = meta.color;
      this.sliderZone.setAttribute("aria-valuenow", String(choice.level));
      this.thermoReadout.textContent = meta.label;
      this.thermoReadout.style.color = meta.color;
      this.thermoReadout.style.borderColor = meta.color;
      this.avatarMood.textContent = meta.mood;
      const wordSpan = document.createElement("span");
      wordSpan.className = `headline-word ${meta.cssClass}${animatePop ? " pop" : ""}`;
      wordSpan.textContent = choice.word;
      this.proofHeadline.innerHTML = "";
      this.proofHeadline.append(
        document.createTextNode(`${sc.headlineBefore} `),
        wordSpan,
        document.createTextNode(` ${sc.headlineAfter}`)
      );
      if (animatePop) {
        window.setTimeout(() => wordSpan.classList.remove("pop"), 150);
      }
      this.proofNuance.textContent = `Nuance: ${choice.nuance}`;
      const buttons = this.wordStopsEl.querySelectorAll(".word-stop-btn");
      buttons.forEach((btn, idx) => {
        btn.classList.toggle("active", idx === this.selectedIndex);
      });
    }
    evaluateChoice(level, target) {
      if (target === "positive") {
        return { hit: level >= 1, exactPeak: level === 2 };
      }
      if (target === "negative") {
        return { hit: level <= -1, exactPeak: level === -2 };
      }
      return { hit: level === 0, exactPeak: level === 0 };
    }
    publish() {
      if (this.screen !== "playing" || this.roundResolved) return;
      const sc = this.currentScenario;
      if (!sc) return;
      this.roundResolved = true;
      const choice = sc.words[this.selectedIndex];
      const { hit, exactPeak } = this.evaluateChoice(choice.level, sc.briefType);
      let trustDelta = 0;
      let circDelta = 0;
      let scoreDelta = 0;
      let explanation = "";
      if (hit) {
        this.hits += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        trustDelta = Math.min(100 - this.trust, 5);
        circDelta = (exactPeak ? 8500 : 6e3) + (this.streak - 1) * 1e3;
        scoreDelta = (exactPeak ? 150 : 110) + (this.streak - 1) * 25;
        this.trust = Math.min(100, this.trust + 5);
        this.circulation += circDelta;
        this.score += scoreDelta;
        explanation = exactPeak ? `Spot-on! "${choice.word}" hits the ideal ${sc.briefType} connotation for a ${sc.briefTitle} (+${circDelta.toLocaleString()} readers).` : `Nice fit! "${choice.word}" matches the ${sc.briefTitle} tone while preserving the core fact (+${circDelta.toLocaleString()} readers).`;
        this.avatarMood.textContent = exactPeak ? "Front-page gold!" : "Solid calibration!";
      } else {
        this.streak = 0;
        trustDelta = -25;
        circDelta = -9e3;
        scoreDelta = 0;
        this.trust = Math.max(0, this.trust - 25);
        this.circulation = Math.max(5e3, this.circulation - 9e3);
        const suggested = sc.briefType === "positive" ? `"${sc.words[3].word}" or "${sc.words[4].word}"` : sc.briefType === "negative" ? `"${sc.words[0].word}" or "${sc.words[1].word}"` : `"${sc.words[2].word}"`;
        const actualTone = choice.level > 0 ? "positive" : choice.level < 0 ? "negative" : "neutral";
        explanation = `Tone mismatch! "${choice.word}" feels ${actualTone}, which clashes with a ${sc.briefTitle}. Try ${suggested}. (-25% Trust)`;
        this.avatarMood.textContent = "Reader backlash!";
      }
      const result = {
        hit,
        exactPeak,
        chosenWord: choice,
        targetTone: sc.briefType,
        trustDelta,
        circDelta,
        scoreDelta,
        explanation
      };
      playPublishFeedback(hit);
      deskBus.emit("headline:publish", result);
      const stampText = hit ? exactPeak ? "PERFECT!" : "PUBLISHED" : "BACKLASH!";
      this.feedbackBanner.innerHTML = `<span class="stamp-pill">${stampText}</span><span>${explanation}</span>`;
      this.feedbackBanner.className = `feedback-banner ${hit ? "hit" : "miss"}`;
      this.updateHud();
      const shiftEnded = this.trust <= 0 || this.roundIndex >= this.deck.length - 1;
      this.btnPublish.textContent = shiftEnded ? "View Shift Report \u2192" : "Next Brief \u2192";
      this.btnPublish.classList.add("next-mode");
    }
    nextRound() {
      if (this.screen !== "playing" || !this.roundResolved) return;
      if (this.trust <= 0) {
        this.finishShift("failed");
        return;
      }
      if (this.roundIndex >= this.deck.length - 1) {
        this.finishShift("complete");
        return;
      }
      this.roundIndex += 1;
      playTypewriterClick(0);
      this.loadCurrentRound();
    }
    finishShift(outcome) {
      this.screen = "gameover";
      this.shiftOutcome = outcome;
      this.deskStage.classList.add("hidden");
      this.summaryModal.classList.remove("hidden");
      const accuracy = this.hits / Math.max(1, this.roundIndex + 1);
      let grade = "C";
      if (outcome === "failed") {
        grade = "F";
      } else if (accuracy >= 0.9 && this.trust >= 85) {
        grade = "S";
      } else if (accuracy >= 0.75) {
        grade = "A";
      } else if (accuracy >= 0.5) {
        grade = "B";
      }
      this.summaryKicker.textContent = outcome === "complete" ? "Editorial Shift Complete" : "Public Trust Collapsed";
      this.summaryGrade.textContent = grade;
      this.summaryTitle.textContent = outcome === "complete" ? "Edition Sent to Press!" : "Presses Halted!";
      this.summarySubtitle.textContent = outcome === "complete" ? "Your connotation calibration kept readers engaged and every brief on target." : "Too many tone mismatches eroded public trust. Recalibrate your connotation meter and try another shift!";
      this.sumTrust.textContent = `${this.trust}%`;
      this.sumCirc.textContent = this.circulation.toLocaleString();
      this.sumAcc.textContent = `${this.hits} / ${this.roundIndex + 1}`;
      this.sumScore.textContent = this.score.toLocaleString();
      if (outcome === "complete") {
        playShiftComplete();
      }
      deskBus.emit("shift:end", outcome);
      deskBus.emit("screen:change", "gameover");
    }
    updateHud() {
      this.hudRound.textContent = `${Math.min(this.roundIndex + 1, TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}`;
      this.hudTrust.textContent = `${this.trust}%`;
      this.hudTrustBar.style.width = `${this.trust}%`;
      this.hudTrustBar.style.backgroundColor = this.trust >= 70 ? "#10b981" : this.trust >= 40 ? "#f59e0b" : "#ef4444";
      this.hudCirc.textContent = this.circulation.toLocaleString();
      this.hudScore.textContent = this.score.toLocaleString();
    }
    setPaused(paused) {
      this.paused = paused;
    }
    getSnapshot() {
      const sc = this.currentScenario;
      const choice = sc ? sc.words[this.selectedIndex] : null;
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.ceil(this.trust / 25),
        trust: this.trust,
        circulation: this.circulation,
        round: this.roundIndex + 1,
        totalRounds: TOTAL_ROUNDS,
        streak: this.streak,
        bestStreak: this.bestStreak,
        hits: this.hits,
        selectedIndex: this.selectedIndex,
        selectedLevel: choice ? choice.level : 0,
        roundResolved: this.roundResolved,
        shiftOutcome: this.shiftOutcome,
        player: {
          selectedWord: choice ? choice.word : "",
          targetTone: sc ? sc.briefType : null,
          muted: isMuted()
        }
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void initAudio();
    const deskUI = new DeskUI();
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0f1722",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [StudioScene]
    };
    const phaserGame = new import_phaser2.default.Game(config);
    phaserGame.events.once("ready", () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const pollLoop = () => {
      deskUI.pollGamepad();
      requestAnimationFrame(pollLoop);
    };
    requestAnimationFrame(pollLoop);
    window.game = {
      get state() {
        return deskUI.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dtMs = seconds * 1e3 / steps;
        const scene = phaserGame.scene.getScene("StudioScene");
        for (let i = 0; i < steps; i++) {
          scene?.update?.(performance.now(), dtMs);
        }
      },
      pause() {
        deskUI.setPaused(true);
        phaserGame.scene.pause("StudioScene");
      },
      resume() {
        deskUI.setPaused(false);
        phaserGame.scene.resume("StudioScene");
      },
      startShift() {
        deskUI.startShift();
      },
      selectIndex(index) {
        deskUI.selectIndex(index);
      },
      publish() {
        deskUI.publish();
      },
      nextRound() {
        deskUI.nextRound();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVEyTVIyWS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL1N0dWRpb1NjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi9zcmMvc2NlbmFyaW9zLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3VpL0Rlc2tVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU3R1ZGlvU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9TdHVkaW9TY2VuZSc7XG5pbXBvcnQgeyBEZXNrVUkgfSBmcm9tICcuL3VpL0Rlc2tVSSc7XG5pbXBvcnQgeyBpbml0QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBFbnN1cmUgb2ZmbGluZSBlZGl0b3JpYWwgZm9udHMgYXJlIHJlYWR5IGJlZm9yZSBjYW52YXMgdGV4dCBkcmF3c1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGdyYWNlZnVsbHkgd2l0aCBmYWxsYmFjayBmb250cyBpZiBuZWVkZWRcbiAgICB9XG4gIH1cblxuICB2b2lkIGluaXRBdWRpbygpO1xuXG4gIGNvbnN0IGRlc2tVSSA9IG5ldyBEZXNrVUkoKTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGYxNzIyJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbU3R1ZGlvU2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgcGhhc2VyR2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gcGhhc2VyR2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIFBvbGwgaGFyZHdhcmUgZ2FtZXBhZCBzbW9vdGhseSBvbiByQUZcbiAgY29uc3QgcG9sbExvb3AgPSAoKSA9PiB7XG4gICAgZGVza1VJLnBvbGxHYW1lcGFkKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxMb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxMb29wKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyBkZWJ1Zy9wbGF5dGVzdCBoYW5kbGUgb24gd2luZG93LmdhbWVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGRlc2tVSS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHRNcyA9IChzZWNvbmRzICogMTAwMCkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHNjZW5lID0gcGhhc2VyR2FtZS5zY2VuZS5nZXRTY2VuZSgnU3R1ZGlvU2NlbmUnKSBhcyBTdHVkaW9TY2VuZSB8IHVuZGVmaW5lZDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZT8udXBkYXRlPy4ocGVyZm9ybWFuY2Uubm93KCksIGR0TXMpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBkZXNrVUkuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgcGhhc2VyR2FtZS5zY2VuZS5wYXVzZSgnU3R1ZGlvU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGRlc2tVSS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgcGhhc2VyR2FtZS5zY2VuZS5yZXN1bWUoJ1N0dWRpb1NjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydFNoaWZ0KCkge1xuICAgICAgZGVza1VJLnN0YXJ0U2hpZnQoKTtcbiAgICB9LFxuICAgIHNlbGVjdEluZGV4KGluZGV4OiBudW1iZXIpIHtcbiAgICAgIGRlc2tVSS5zZWxlY3RJbmRleChpbmRleCk7XG4gICAgfSxcbiAgICBwdWJsaXNoKCkge1xuICAgICAgZGVza1VJLnB1Ymxpc2goKTtcbiAgICB9LFxuICAgIG5leHRSb3VuZCgpIHtcbiAgICAgIGRlc2tVSS5uZXh0Um91bmQoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGRlc2tCdXMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBDb25ub3RhdGlvbkxldmVsLCBQdWJsaXNoUmVzdWx0LCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRmxvYXRpbmdCdWJibGUge1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgZ2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBiYXNlWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBhbXA6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuY29uc3QgTEVWRUxfQ09MT1JTOiBSZWNvcmQ8Q29ubm90YXRpb25MZXZlbCwgbnVtYmVyPiA9IHtcbiAgWy0yXTogMHgwZWE1ZTksXG4gIFstMV06IDB4MzhiZGY4LFxuICBbMF06IDB4ZDRhNDRhLFxuICBbMV06IDB4ZjU5ZTBiLFxuICBbMl06IDB4Zjk3MzE2LFxufTtcblxuZXhwb3J0IGNsYXNzIFN0dWRpb1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFtYmllbnRXYXNoITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSB2aWduZXR0ZVRvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG5cbiAgcHJpdmF0ZSBhdmF0YXJHcm91cCE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgYXZhdGFyT3V0ZXJHbG93ITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBhdmF0YXJJbm5lckdsb3chOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIGF2YXRhckJhY2tEaXNjITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBhdmF0YXJTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIGF2YXRhclJpbSE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgYXZhdGFyTWFza1NoYXBlITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgc3RhbXBTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3RhbXBMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgZHVzdE1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgYnViYmxlczogRmxvYXRpbmdCdWJibGVbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRMZXZlbDogQ29ubm90YXRpb25MZXZlbCA9IDA7XG4gIHByaXZhdGUgY3VycmVudFNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcHVsc2VUaW1lID0gMDtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TY3JlZW5DaGFuZ2VCb3VuZD86IChzY3JlZW46IFNjcmVlbk1vZGUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TbGlkZXJDaGFuZ2VCb3VuZD86IChsZXZlbDogQ29ubm90YXRpb25MZXZlbCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblJvdW5kU3RhcnRCb3VuZD86IChfaWR4OiBudW1iZXIsIGluaXRpYWxMZXZlbDogQ29ubm90YXRpb25MZXZlbCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblB1Ymxpc2hCb3VuZD86IChyZXN1bHQ6IFB1Ymxpc2hSZXN1bHQpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdTdHVkaW9TY2VuZScgfSk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZWRpdG9yaWFsX2Rlc2snLCAnYXNzZXRzL2JhY2tncm91bmRzL2VkaXRvcmlhbF9kZXNrLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnZWRpdG9yX2F2YXRhcicsICdhc3NldHMvc3ByaXRlcy9lZGl0b3JfYXZhdGFyX3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncnViYmVyX3N0YW1wJywgJ2Fzc2V0cy9zcHJpdGVzL3J1YmJlcl9zdGFtcC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmR1c3RNb3RlcyA9IFtdO1xuICAgIHRoaXMuYnViYmxlcyA9IFtdO1xuICAgIHRoaXMuY3VycmVudExldmVsID0gMDtcbiAgICB0aGlzLmN1cnJlbnRTY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucHVsc2VUaW1lID0gMDtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIDEuIEJhY2tncm91bmQgZGVzayBpbWFnZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKHcgLyAyLCBoIC8gMiwgJ2VkaXRvcmlhbF9kZXNrJykuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBEeW5hbWljIHdhcm0tdG8tY29vbCBhbWJpZW50IHdhc2hcbiAgICB0aGlzLmFtYmllbnRXYXNoID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUodyAvIDIsIGggLyAyLCB3LCBoLCBMRVZFTF9DT0xPUlNbMF0sIDAuMSlcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgc2NyaW0gZm9yIGNyaXNwIFVJIGxlZ2liaWxpdHlcbiAgICB0aGlzLnZpZ25ldHRlVG9wID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUodyAvIDIsIGggLyAyLCB3LCBoLCAweDBiMTIxYywgMC4yNClcbiAgICAgIC5zZXREZXB0aCgyKTtcblxuICAgIC8vIDMuIEFtYmllbnQgZmxvYXRpbmcgbGFtcCBkdXN0IG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICBjb25zdCBieCA9IFBoYXNlci5NYXRoLkJldHdlZW4oMzAsIE1hdGgubWF4KDEwMCwgdyAtIDMwKSk7XG4gICAgICBjb25zdCBieSA9IFBoYXNlci5NYXRoLkJldHdlZW4oMzAsIE1hdGgubWF4KDEwMCwgaCAtIDMwKSk7XG4gICAgICBjb25zdCByYWRpdXMgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS40LCAzLjIpO1xuICAgICAgY29uc3QgYWxwaGEgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4xNCwgMC40Mik7XG4gICAgICBjb25zdCBtb3RlID0gdGhpcy5hZGQuY2lyY2xlKGJ4LCBieSwgcmFkaXVzLCAweGZkZTY4YSwgYWxwaGEpLnNldERlcHRoKDMpO1xuICAgICAgdGhpcy5kdXN0TW90ZXMucHVzaCh7XG4gICAgICAgIGdmeDogbW90ZSxcbiAgICAgICAgYmFzZVg6IGJ4IC8gTWF0aC5tYXgoMSwgdyksXG4gICAgICAgIGJhc2VZOiBieSAvIE1hdGgubWF4KDEsIGgpLFxuICAgICAgICBzcGVlZDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuNDUsIDEuMSksXG4gICAgICAgIGFtcDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDgsIDIyKSxcbiAgICAgICAgcGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA0LiBFZGl0b3JpYWwgQ29weSBDaGllZiBHbG93aW5nIEF2YXRhciBCYWRnZVxuICAgIHRoaXMuYXZhdGFyR3JvdXAgPSB0aGlzLmFkZC5jb250YWluZXIoMTIwLCBoICogMC41KS5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy5hdmF0YXJPdXRlckdsb3cgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgOTYsIExFVkVMX0NPTE9SU1swXSwgMC4yKTtcbiAgICB0aGlzLmF2YXRhcklubmVyR2xvdyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA3OCwgTEVWRUxfQ09MT1JTWzBdLCAwLjM0KTtcbiAgICB0aGlzLmF2YXRhckJhY2tEaXNjID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDY4LCAweDE2MjEzMywgMSk7XG5cbiAgICAvLyBCdXN0IHNpdHMgaW4gbG93ZXIgaGFsZiBvZiA1MTJ4NTEyIGNlbGwsIHNvIHNoaWZ0IHkgdXB3YXJkIHRvIGNlbnRlciBoZWFkICYgc2hvdWxkZXJzIGluc2lkZSBjaXJjdWxhciBmcmFtZVxuICAgIHRoaXMuYXZhdGFyU3ByaXRlID0gdGhpcy5hZGQuc3ByaXRlKDAsIC01MCwgJ2VkaXRvcl9hdmF0YXInLCAwKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMuYXZhdGFyU3ByaXRlLnNldFNjYWxlKDAuNDUpO1xuXG4gICAgdGhpcy5hdmF0YXJSaW0gPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgNjgsIDB4MDAwMDAwLCAwKS5zZXRTdHJva2VTdHlsZSg0LCAweGQ0YTQ0YSwgMSk7XG5cbiAgICB0aGlzLmF2YXRhckdyb3VwLmFkZChbXG4gICAgICB0aGlzLmF2YXRhck91dGVyR2xvdyxcbiAgICAgIHRoaXMuYXZhdGFySW5uZXJHbG93LFxuICAgICAgdGhpcy5hdmF0YXJCYWNrRGlzYyxcbiAgICAgIHRoaXMuYXZhdGFyU3ByaXRlLFxuICAgICAgdGhpcy5hdmF0YXJSaW0sXG4gICAgXSk7XG5cbiAgICAvLyBDaXJjdWxhciBtYXNrIHNvIHRoZSBidXN0IHBvcnRyYWl0IGZpdHMgY2xlYW5seSBpbnNpZGUgdGhlIGVkaXRvcmlhbCBtZWRhbGxpb25cbiAgICB0aGlzLmF2YXRhck1hc2tTaGFwZSA9IHRoaXMubWFrZS5ncmFwaGljcyh7IHg6IDAsIHk6IDAgfSwgZmFsc2UpO1xuICAgIGNvbnN0IG1hc2sgPSB0aGlzLmF2YXRhck1hc2tTaGFwZS5jcmVhdGVHZW9tZXRyeU1hc2soKTtcbiAgICB0aGlzLmF2YXRhclNwcml0ZS5zZXRNYXNrKG1hc2spO1xuXG4gICAgdGhpcy5hdmF0YXJHcm91cC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDUuIFJ1YmJlciBTdGFtcCBwcm9wICsgaW1wcmludCBsYWJlbCAoYW5pbWF0ZWQgb24gcHVibGlzaClcbiAgICB0aGlzLnN0YW1wU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh3ICogMC44NSwgaCAqIDAuMjUsICdydWJiZXJfc3RhbXAnKVxuICAgICAgLnNldERlcHRoKDI1KVxuICAgICAgLnNldFNjYWxlKDAuNTUpXG4gICAgICAuc2V0QWxwaGEoMCk7XG5cbiAgICB0aGlzLnN0YW1wTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQodyAqIDAuNSwgaCAqIDAuNDUsICdQVUJMSVNIRUQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdFZGl0b3JpYWxTZXJpZiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzM2cHgnLFxuICAgICAgICBjb2xvcjogJyMxMGI5ODEnLFxuICAgICAgICBzdHJva2U6ICcjMGYxNzJhJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA2LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDI0KVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0QW5nbGUoLTgpO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIGV2ZW50c1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9ICgpID0+IHRoaXMubGF5b3V0U2NlbmUoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5vblNjcmVlbkNoYW5nZUJvdW5kID0gKHNjcmVlbikgPT4ge1xuICAgICAgdGhpcy5jdXJyZW50U2NyZWVuID0gc2NyZWVuO1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMubGF5b3V0U2NlbmUoKSk7XG4gICAgfTtcbiAgICB0aGlzLm9uU2xpZGVyQ2hhbmdlQm91bmQgPSAobGV2ZWwpID0+IHtcbiAgICAgIHRoaXMuc2V0VG9uZUxldmVsKGxldmVsLCB0cnVlKTtcbiAgICB9O1xuICAgIHRoaXMub25Sb3VuZFN0YXJ0Qm91bmQgPSAoX2lkeCwgaW5pdGlhbExldmVsKSA9PiB7XG4gICAgICB0aGlzLnNldFRvbmVMZXZlbChpbml0aWFsTGV2ZWwsIGZhbHNlKTtcbiAgICAgIHRoaXMuYXZhdGFyU3ByaXRlLnNldEZyYW1lKDApO1xuICAgIH07XG4gICAgdGhpcy5vblB1Ymxpc2hCb3VuZCA9IChyZXN1bHQpID0+IHtcbiAgICAgIHRoaXMucGxheVB1Ymxpc2hKdWljZShyZXN1bHQpO1xuICAgIH07XG5cbiAgICBkZXNrQnVzLm9uKCdzY3JlZW46Y2hhbmdlJywgdGhpcy5vblNjcmVlbkNoYW5nZUJvdW5kKTtcbiAgICBkZXNrQnVzLm9uKCdzbGlkZXI6Y2hhbmdlJywgdGhpcy5vblNsaWRlckNoYW5nZUJvdW5kKTtcbiAgICBkZXNrQnVzLm9uKCdyb3VuZDpzdGFydCcsIHRoaXMub25Sb3VuZFN0YXJ0Qm91bmQpO1xuICAgIGRlc2tCdXMub24oJ2hlYWRsaW5lOnB1Ymxpc2gnLCB0aGlzLm9uUHVibGlzaEJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblNjcmVlbkNoYW5nZUJvdW5kKSBkZXNrQnVzLm9mZignc2NyZWVuOmNoYW5nZScsIHRoaXMub25TY3JlZW5DaGFuZ2VCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblNsaWRlckNoYW5nZUJvdW5kKSBkZXNrQnVzLm9mZignc2xpZGVyOmNoYW5nZScsIHRoaXMub25TbGlkZXJDaGFuZ2VCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblJvdW5kU3RhcnRCb3VuZCkgZGVza0J1cy5vZmYoJ3JvdW5kOnN0YXJ0JywgdGhpcy5vblJvdW5kU3RhcnRCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vblB1Ymxpc2hCb3VuZCkgZGVza0J1cy5vZmYoJ2hlYWRsaW5lOnB1Ymxpc2gnLCB0aGlzLm9uUHVibGlzaEJvdW5kKTtcbiAgICAgIHRoaXMuYXZhdGFyTWFza1NoYXBlPy5kZXN0cm95KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIENvdmVyLXNjYWxlIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5iZ0ltYWdlICYmIHRoaXMuYmdJbWFnZS53aWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmdJbWFnZS53aWR0aCwgaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoc2NhbGUpO1xuICAgIH1cblxuICAgIHRoaXMuYW1iaWVudFdhc2g/LnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2l6ZSh3LCBoKTtcbiAgICB0aGlzLnZpZ25ldHRlVG9wPy5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNpemUodywgaCk7XG5cbiAgICAvLyBQb3NpdGlvbiBDb3B5IENoaWVmIEF2YXRhciBjZW50ZXJlZCBpbnNpZGUgI2F2YXRhci1zbG90IHdoZW4gcGxheWluZ1xuICAgIGNvbnN0IHNsb3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhdmF0YXItc2xvdCcpO1xuICAgIGNvbnN0IHNob3dBdmF0YXIgPSB0aGlzLmN1cnJlbnRTY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzbG90RWwgJiYgc2xvdEVsLm9mZnNldFBhcmVudCAhPT0gbnVsbDtcblxuICAgIGlmIChzaG93QXZhdGFyICYmIHNsb3RFbCkge1xuICAgICAgY29uc3QgcmVjdCA9IHNsb3RFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IGNvbXBhY3QgPSBoIDw9IDQ4MDtcbiAgICAgIGNvbnN0IGN4ID0gcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAvIDI7XG4gICAgICBjb25zdCBjeSA9IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgLyAyO1xuICAgICAgY29uc3QgYmFkZ2VTY2FsZSA9IGNvbXBhY3QgPyAwLjYyIDogTWF0aC5taW4oMS4wLCBNYXRoLm1heCgwLjc1LCByZWN0LndpZHRoIC8gMTcwKSk7XG5cbiAgICAgIHRoaXMuYXZhdGFyR3JvdXAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMuYXZhdGFyR3JvdXAuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXRTY2FsZShiYWRnZVNjYWxlKTtcblxuICAgICAgLy8gS2VlcCBjaXJjdWxhciBnZW9tZXRyeSBtYXNrIGFsaWduZWQgd2l0aCBhdmF0YXIgY29udGFpbmVyXG4gICAgICB0aGlzLmF2YXRhck1hc2tTaGFwZS5jbGVhcigpO1xuICAgICAgdGhpcy5hdmF0YXJNYXNrU2hhcGUuZmlsbFN0eWxlKDB4ZmZmZmZmLCAxKTtcbiAgICAgIHRoaXMuYXZhdGFyTWFza1NoYXBlLmZpbGxDaXJjbGUoY3gsIGN5LCA2NiAqIGJhZGdlU2NhbGUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF2YXRhckdyb3VwPy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldFRvbmVMZXZlbChsZXZlbDogQ29ubm90YXRpb25MZXZlbCwgYW5pbWF0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudExldmVsID0gbGV2ZWw7XG4gICAgY29uc3QgY29sb3IgPSBMRVZFTF9DT0xPUlNbbGV2ZWxdO1xuXG4gICAgdGhpcy5hbWJpZW50V2FzaC5zZXRGaWxsU3R5bGUoY29sb3IsIGxldmVsID09PSAwID8gMC4wNiA6IDAuMTQpO1xuICAgIHRoaXMuYXZhdGFyT3V0ZXJHbG93LnNldEZpbGxTdHlsZShjb2xvciwgMC4yMik7XG4gICAgdGhpcy5hdmF0YXJJbm5lckdsb3cuc2V0RmlsbFN0eWxlKGNvbG9yLCAwLjM2KTtcbiAgICB0aGlzLmF2YXRhclJpbS5zZXRTdHJva2VTdHlsZSg0LCBjb2xvciwgMSk7XG5cbiAgICAvLyBTdWJ0bGUgZXhwcmVzc2lvbiBwcmV2aWV3IHdoaWxlIGNhbGlicmF0aW5nXG4gICAgaWYgKGxldmVsIDw9IC0xKSB7XG4gICAgICB0aGlzLmF2YXRhclNwcml0ZS5zZXRGcmFtZSgyKTsgLy8gYW5hbHl0aWNhbCAvIHJhaXNlZCBleWVicm93XG4gICAgfSBlbHNlIGlmIChsZXZlbCA+PSAyKSB7XG4gICAgICB0aGlzLmF2YXRhclNwcml0ZS5zZXRGcmFtZSgxKTsgLy8gd2FybSBiZWFtaW5nIHNtaWxlXG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXZhdGFyU3ByaXRlLnNldEZyYW1lKDApOyAvLyBjYWxtIGZvY3VzZWRcbiAgICB9XG5cbiAgICBpZiAoYW5pbWF0ZSAmJiB0aGlzLmF2YXRhckdyb3VwLnZpc2libGUpIHtcbiAgICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmF2YXRhclNwcml0ZSk7XG4gICAgICB0aGlzLmF2YXRhclNwcml0ZS5zZXRTY2FsZSgwLjQ1KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuYXZhdGFyU3ByaXRlLFxuICAgICAgICBzY2FsZTogMC40MixcbiAgICAgICAgZHVyYXRpb246IDE1MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICB9KTtcblxuICAgICAgY29uc3QgcHJldmlld0Vtb2ppID0gbGV2ZWwgPD0gLTEgPyAnXHUyNzQ0XHVGRTBGJyA6IGxldmVsID49IDEgPyAnXHUyNjAwXHVGRTBGJyA6ICdcdTI2OTZcdUZFMEYnO1xuICAgICAgdGhpcy5zcGF3blJlYWN0aW9uQnViYmxlKFxuICAgICAgICB0aGlzLmF2YXRhckdyb3VwLnggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0zNSwgMzUpLFxuICAgICAgICB0aGlzLmF2YXRhckdyb3VwLnkgLSA1MixcbiAgICAgICAgcHJldmlld0Vtb2ppLFxuICAgICAgICBjb2xvclxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlQdWJsaXNoSnVpY2UocmVzdWx0OiBQdWJsaXNoUmVzdWx0KTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgY29uc3QgZmVlZGJhY2tDb2xvciA9IHJlc3VsdC5oaXQgPyAweDEwYjk4MSA6IDB4ZWY0NDQ0O1xuICAgIHRoaXMuYXZhdGFyT3V0ZXJHbG93LnNldEZpbGxTdHlsZShmZWVkYmFja0NvbG9yLCAwLjMyKTtcbiAgICB0aGlzLmF2YXRhcklubmVyR2xvdy5zZXRGaWxsU3R5bGUoZmVlZGJhY2tDb2xvciwgMC40OCk7XG4gICAgdGhpcy5hdmF0YXJSaW0uc2V0U3Ryb2tlU3R5bGUoNSwgZmVlZGJhY2tDb2xvciwgMSk7XG4gICAgdGhpcy5hdmF0YXJTcHJpdGUuc2V0RnJhbWUocmVzdWx0LmhpdCA/IDEgOiAzKTtcblxuICAgIC8vIEF2YXRhciBwb3AgLyByZWNvaWxcbiAgICBpZiAodGhpcy5hdmF0YXJHcm91cC52aXNpYmxlKSB7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmF2YXRhckdyb3VwLFxuICAgICAgICB5OiB0aGlzLmF2YXRhckdyb3VwLnkgKyAocmVzdWx0LmhpdCA/IC0xMCA6IDgpLFxuICAgICAgICBkdXJhdGlvbjogMTIwLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFJ1YmJlciBzdGFtcCBzbGFtXG4gICAgY29uc3Qgc3RhbXBYID0gdyAqIDAuODQ7XG4gICAgY29uc3Qgc3RhbXBZID0gaCAqIDAuMjg7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuc3RhbXBTcHJpdGUpO1xuICAgIHRoaXMuc3RhbXBTcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbihzdGFtcFgsIHN0YW1wWSAtIDcwKVxuICAgICAgLnNldFNjYWxlKDAuNzUpXG4gICAgICAuc2V0QWxwaGEoMSlcbiAgICAgIC5zZXRBbmdsZSgxNCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5zdGFtcFNwcml0ZSxcbiAgICAgIHk6IHN0YW1wWSxcbiAgICAgIHNjYWxlOiAwLjUyLFxuICAgICAgYW5nbGU6IC02LFxuICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAvLyBJbmsgaW1wcmludCBwb3BcbiAgICAgICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuc3RhbXBMYWJlbCk7XG4gICAgICAgIHRoaXMuc3RhbXBMYWJlbFxuICAgICAgICAgIC5zZXRUZXh0KHJlc3VsdC5oaXQgPyAocmVzdWx0LmV4YWN0UGVhayA/ICdQRVJGRUNUIScgOiAnUFVCTElTSEVEJykgOiAnQkFDS0xBU0ghJylcbiAgICAgICAgICAuc2V0Q29sb3IocmVzdWx0LmhpdCA/ICcjMzRkMzk5JyA6ICcjZjg3MTcxJylcbiAgICAgICAgICAuc2V0UG9zaXRpb24oc3RhbXBYIC0gMjQsIHN0YW1wWSArIDQ2KVxuICAgICAgICAgIC5zZXRTY2FsZSgxLjI1KVxuICAgICAgICAgIC5zZXRBbHBoYSgwLjk1KTtcblxuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuc3RhbXBMYWJlbCxcbiAgICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICB5OiBzdGFtcFkgKyAyNixcbiAgICAgICAgICBkdXJhdGlvbjogMTA1MCxcbiAgICAgICAgICBkZWxheTogMjYwLFxuICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgfSk7XG5cbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wU3ByaXRlLFxuICAgICAgICAgIHk6IHN0YW1wWSAtIDM1LFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiAzNjAsXG4gICAgICAgICAgZGVsYXk6IDIyMCxcbiAgICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gU3VidGxlIGNhbWVyYSBzaGFrZSBvbiBtaXNtYXRjaFxuICAgIGlmICghcmVzdWx0LmhpdCkge1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNDUpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIGJ1cnN0IG9mIGZsb2F0aW5nIGVtb2ppIHJlYWN0aW9uIGJ1YmJsZXNcbiAgICBjb25zdCBlbW9qaXMgPSByZXN1bHQuaGl0XG4gICAgICA/IFsnXHVEODNEXHVEQzRGJywgJ1x1RDgzRFx1RENGMCcsICdcdTJCNTAnLCAnXHVEODNEXHVERDI1JywgJ1x1RDgzRFx1RENBMSddXG4gICAgICA6IFsnXHVEODNEXHVERTIwJywgJ1x1RDgzRFx1RENDOScsICdcdUQ4M0VcdUREMjgnLCAnXHVEODNEXHVEQ0EyJywgJ1x1RDgzRFx1REUyQyddO1xuXG4gICAgY29uc3Qgb3JpZ2luWCA9IHRoaXMuYXZhdGFyR3JvdXAudmlzaWJsZSA/IHRoaXMuYXZhdGFyR3JvdXAueCA6IHcgKiAwLjIyO1xuICAgIGNvbnN0IG9yaWdpblkgPSB0aGlzLmF2YXRhckdyb3VwLnZpc2libGUgPyB0aGlzLmF2YXRhckdyb3VwLnkgLSA0MCA6IGggKiAwLjM1O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGVtb2ppID0gZW1vamlzW2kgJSBlbW9qaXMubGVuZ3RoXTtcbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbChpICogNjUsICgpID0+IHtcbiAgICAgICAgdGhpcy5zcGF3blJlYWN0aW9uQnViYmxlKFxuICAgICAgICAgIG9yaWdpblggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC01NSwgNzUpLFxuICAgICAgICAgIG9yaWdpblkgKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0yNSwgMjUpLFxuICAgICAgICAgIGVtb2ppLFxuICAgICAgICAgIGZlZWRiYWNrQ29sb3JcbiAgICAgICAgKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SZWFjdGlvbkJ1YmJsZSh4OiBudW1iZXIsIHk6IG51bWJlciwgZW1vamk6IHN0cmluZywgYm9yZGVyQ29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcih4LCB5KS5zZXREZXB0aCgyMik7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMjAsIDB4MGYxNzJhLCAwLjg4KS5zZXRTdHJva2VTdHlsZSgyLCBib3JkZXJDb2xvciwgMC45KTtcbiAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAxLCBlbW9qaSwge1xuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2JnLCBsYWJlbF0pO1xuICAgIGNvbnRhaW5lci5zZXRTY2FsZSgwLjIpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgIHNjYWxlOiAxLFxuICAgICAgZHVyYXRpb246IDE4MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5idWJibGVzLnB1c2goe1xuICAgICAgY29udGFpbmVyLFxuICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTgsIDE4KSxcbiAgICAgIHZ5OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTY1LCAtNDIpLFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS4xLCAxLjU1KSxcbiAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgIH0pO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5wdWxzZVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgYXVyYSBwdWxzZSBvbiBDb3B5IENoaWVmIGF2YXRhclxuICAgIGlmICh0aGlzLmF2YXRhckdyb3VwPy52aXNpYmxlKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDIuOCkgKiAwLjA2O1xuICAgICAgdGhpcy5hdmF0YXJPdXRlckdsb3cuc2V0U2NhbGUocHVsc2UpO1xuICAgICAgdGhpcy5hdmF0YXJJbm5lckdsb3cuc2V0U2NhbGUoMSArIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogMi44ICsgMC44KSAqIDAuMDQpO1xuICAgIH1cblxuICAgIC8vIERyaWZ0IGR1c3QgbW90ZXNcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBtLmdmeC54ID0gbS5iYXNlWCAqIHcgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIG0uc3BlZWQgKyBtLnBoYXNlKSAqIG0uYW1wO1xuICAgICAgbS5nZngueSA9IG0uYmFzZVkgKiBoICsgTWF0aC5jb3ModGhpcy5wdWxzZVRpbWUgKiBtLnNwZWVkICogMC44ICsgbS5waGFzZSkgKiAobS5hbXAgKiAwLjYpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyBlbW9qaSBidWJibGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYnViYmxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYnViYmxlc1tpXTtcbiAgICAgIGIuYWdlICs9IGR0O1xuICAgICAgYi5jb250YWluZXIueCArPSAoYi52eCArIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogNCArIGIucGhhc2UpICogMTQpICogZHQ7XG4gICAgICBiLmNvbnRhaW5lci55ICs9IGIudnkgKiBkdDtcblxuICAgICAgY29uc3QgdCA9IGIuYWdlIC8gYi5tYXhBZ2U7XG4gICAgICBpZiAodCA+IDAuNikge1xuICAgICAgICBiLmNvbnRhaW5lci5zZXRBbHBoYShNYXRoLm1heCgwLCAxIC0gKHQgLSAwLjYpIC8gMC40KSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChiLmFnZSA+PSBiLm1heEFnZSkge1xuICAgICAgICBiLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYnViYmxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgQ29ubm90YXRpb25MZXZlbCwgUHVibGlzaFJlc3VsdCwgU2NyZWVuTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIERlc2tFdmVudHMge1xuICAnc2NyZWVuOmNoYW5nZSc6IChzY3JlZW46IFNjcmVlbk1vZGUpID0+IHZvaWQ7XG4gICdzbGlkZXI6Y2hhbmdlJzogKGxldmVsOiBDb25ub3RhdGlvbkxldmVsLCBpbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICAncm91bmQ6c3RhcnQnOiAocm91bmRJbmRleDogbnVtYmVyLCBpbml0aWFsTGV2ZWw6IENvbm5vdGF0aW9uTGV2ZWwpID0+IHZvaWQ7XG4gICdoZWFkbGluZTpwdWJsaXNoJzogKHJlc3VsdDogUHVibGlzaFJlc3VsdCkgPT4gdm9pZDtcbiAgJ3NoaWZ0OmVuZCc6IChvdXRjb21lOiAnY29tcGxldGUnIHwgJ2ZhaWxlZCcpID0+IHZvaWQ7XG4gICdhdWRpbzptdXRlJzogKG11dGVkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZGVza0J1cyA9IG5ldyBFdmVudEVtaXR0ZXI8RGVza0V2ZW50cz4oKTtcbiIsICJpbXBvcnQgdHlwZSB7IEhlYWRsaW5lU2NlbmFyaW8gfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNDRU5BUklPUzogSGVhZGxpbmVTY2VuYXJpb1tdID0gW1xuICB7XG4gICAgaWQ6ICdidWRnZXQtbWF5b3InLFxuICAgIHB1YmxpY2F0aW9uOiAnQ2l2aWMgQnVzaW5lc3MgV2Vla2x5JyxcbiAgICBjb3JlRmFjdDogJ1RoZSBtYXlvciBzcGVudCBsZXNzIG1vbmV5IHRoYW4gdGhlIGNpdHkgYnVkZ2V0IGFsbG93ZWQgdGhpcyB5ZWFyLicsXG4gICAgYnJpZWZUeXBlOiAncG9zaXRpdmUnLFxuICAgIGJyaWVmVGl0bGU6ICdGbGF0dGVyaW5nIFByb2ZpbGUnLFxuICAgIGJyaWVmRGVzY3JpcHRpb246ICdQcmFpc2UgdGhlIG1heW9yXHUyMDE5cyBzbWFydCwgZGlzY2lwbGluZWQgc3Rld2FyZHNoaXAgb2YgdGF4cGF5ZXIgZnVuZHMuJyxcbiAgICBoZWFkbGluZUJlZm9yZTogJ01heW9yXHUyMDE5cycsXG4gICAgaGVhZGxpbmVBZnRlcjogJ0J1ZGdldCBQbGFuIFNhdmVzIENpdHkgTWlsbGlvbnMnLFxuICAgIHdvcmRzOiBbXG4gICAgICB7IHdvcmQ6ICdtaXNlcmx5JywgbGV2ZWw6IC0yLCBudWFuY2U6ICdTdHJvbmdseSBuZWdhdGl2ZSBcdTIwMTQgaW1wbGllcyBncmVlZHkgaG9hcmRpbmcnIH0sXG4gICAgICB7IHdvcmQ6ICdzdGluZ3knLCBsZXZlbDogLTEsIG51YW5jZTogJ05lZ2F0aXZlIFx1MjAxNCBzdWdnZXN0cyB1bndpbGxpbmcgdG8gc3BlbmQgZmFpcmx5JyB9LFxuICAgICAgeyB3b3JkOiAnZWNvbm9taWNhbCcsIGxldmVsOiAwLCBudWFuY2U6ICdOZXV0cmFsIFx1MjAxNCBmYWN0dWFsIGFuZCBjb3N0LWVmZmljaWVudCcgfSxcbiAgICAgIHsgd29yZDogJ2ZydWdhbCcsIGxldmVsOiAxLCBudWFuY2U6ICdQb3NpdGl2ZSBcdTIwMTQgY2FyZWZ1bCBhbmQgZGlzY2lwbGluZWQgd2l0aCBtb25leScgfSxcbiAgICAgIHsgd29yZDogJ3RocmlmdHknLCBsZXZlbDogMiwgbnVhbmNlOiAnV2FybSBwb3NpdGl2ZSBcdTIwMTQgY2xldmVyLCBhZG1pcmFibGUgcmVzb3VyY2VmdWxuZXNzJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2N1cmlvdXMtcmVwb3J0ZXInLFxuICAgIHB1YmxpY2F0aW9uOiAnQ2l0eSBBcnRzIFJldmlldycsXG4gICAgY29yZUZhY3Q6ICdBIGNvbHVtbmlzdCBhc2tlZCBkZXRhaWxlZCBxdWVzdGlvbnMgYWJvdXQgdGhlIGRpcmVjdG9yXHUyMDE5cyBwcml2YXRlIHN0dWRpbyBub3Rlcy4nLFxuICAgIGJyaWVmVHlwZTogJ25lZ2F0aXZlJyxcbiAgICBicmllZlRpdGxlOiAnQ3JpdGljYWwgUmV2aWV3JyxcbiAgICBicmllZkRlc2NyaXB0aW9uOiAnQ3JpdGljaXplIHRoZSBjb2x1bW5pc3QgZm9yIG92ZXJzdGVwcGluZyBib3VuZGFyaWVzIGR1cmluZyB0aGUgaW50ZXJ2aWV3LicsXG4gICAgaGVhZGxpbmVCZWZvcmU6ICdDcml0aWNzIENhbGwgT3V0JyxcbiAgICBoZWFkbGluZUFmdGVyOiAnQ29sdW1uaXN0IE92ZXIgQmFja3N0YWdlIFF1ZXN0aW9ucycsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ3ByeWluZycsIGxldmVsOiAtMiwgbnVhbmNlOiAnU3Ryb25nbHkgbmVnYXRpdmUgXHUyMDE0IGludHJ1c2l2ZSBhbmQgaW52YXNpdmUnIH0sXG4gICAgICB7IHdvcmQ6ICdub3N5JywgbGV2ZWw6IC0xLCBudWFuY2U6ICdOZWdhdGl2ZSBcdTIwMTQgbWVkZGxlc29tZSBhbmQgb3Zlcmx5IGN1cmlvdXMnIH0sXG4gICAgICB7IHdvcmQ6ICdpbnRlcmVzdGVkJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IHNpbXBseSBwYXlpbmcgYXR0ZW50aW9uJyB9LFxuICAgICAgeyB3b3JkOiAnY3VyaW91cycsIGxldmVsOiAxLCBudWFuY2U6ICdQb3NpdGl2ZSBcdTIwMTQgZWFnZXIgdG8gbGVhcm4gYW5kIGV4cGxvcmUnIH0sXG4gICAgICB7IHdvcmQ6ICdpbnF1aXNpdGl2ZScsIGxldmVsOiAyLCBudWFuY2U6ICdXYXJtIHBvc2l0aXZlIFx1MjAxNCBzaGFycCwgdGhvdWdodGZ1bCBjdXJpb3NpdHknIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29uZmlkZW50LWNhcHRhaW4nLFxuICAgIHB1YmxpY2F0aW9uOiAnVGhlIE1ldHJvIENocm9uaWNsZScsXG4gICAgY29yZUZhY3Q6ICdUaGUgcm9ib3RpY3MgdGVhbSBjYXB0YWluIHNwb2tlIGZpcm1seSBhYm91dCB0aGVpciBkZXNpZ24gYmVmb3JlIGZpbmFscy4nLFxuICAgIGJyaWVmVHlwZTogJ25ldXRyYWwnLFxuICAgIGJyaWVmVGl0bGU6ICdPYmplY3RpdmUgUmVwb3J0JyxcbiAgICBicmllZkRlc2NyaXB0aW9uOiAnRGVsaXZlciBhIGJhbGFuY2VkLCBtYXR0ZXItb2YtZmFjdCBuZXdzIHJlcG9ydCB3aXRob3V0IHByYWlzaW5nIG9yIGp1ZGdpbmcuJyxcbiAgICBoZWFkbGluZUJlZm9yZTogJ1JvYm90aWNzIENhcHRhaW4gUmVtYWlucycsXG4gICAgaGVhZGxpbmVBZnRlcjogJ0FoZWFkIG9mIFJlZ2lvbmFsIEZpbmFscycsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2NvbmNlaXRlZCcsIGxldmVsOiAtMiwgbnVhbmNlOiAnU3Ryb25nbHkgbmVnYXRpdmUgXHUyMDE0IHZhaW4gYW5kIGZ1bGwgb2Ygb25lc2VsZicgfSxcbiAgICAgIHsgd29yZDogJ2Fycm9nYW50JywgbGV2ZWw6IC0xLCBudWFuY2U6ICdOZWdhdGl2ZSBcdTIwMTQgb3Zlcmx5IHByb3VkIGFuZCBkaXNtaXNzaXZlJyB9LFxuICAgICAgeyB3b3JkOiAnYXNzZXJ0aXZlJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IGRpcmVjdCBhbmQgY2xlYXIgd2l0aG91dCBlZ28nIH0sXG4gICAgICB7IHdvcmQ6ICdjb25maWRlbnQnLCBsZXZlbDogMSwgbnVhbmNlOiAnUG9zaXRpdmUgXHUyMDE0IHN0ZWFkeSBzZWxmLWJlbGllZicgfSxcbiAgICAgIHsgd29yZDogJ3NlbGYtYXNzdXJlZCcsIGxldmVsOiAyLCBudWFuY2U6ICdXYXJtIHBvc2l0aXZlIFx1MjAxNCBwb2lzZWQsIGFkbWlyYWJsZSBjb21wb3N1cmUnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAneW91dGhmdWwtaW52ZW50b3InLFxuICAgIHB1YmxpY2F0aW9uOiAnVGVjaCAmIFRvbW9ycm93JyxcbiAgICBjb3JlRmFjdDogJ0EgMTQteWVhci1vbGQgc3R1ZGVudCBidWlsdCBhIHNvbGFyIHdhdGVyIGZpbHRlciBmb3IgaGVyIG5laWdoYm9yaG9vZCBwYXJrLicsXG4gICAgYnJpZWZUeXBlOiAncG9zaXRpdmUnLFxuICAgIGJyaWVmVGl0bGU6ICdGbGF0dGVyaW5nIFByb2ZpbGUnLFxuICAgIGJyaWVmRGVzY3JpcHRpb246ICdDZWxlYnJhdGUgdGhlIHN0dWRlbnRcdTIwMTlzIGZyZXNoIHNwaXJpdCBhbmQgaW5zcGlyaW5nIGlubm92YXRpb24uJyxcbiAgICBoZWFkbGluZUJlZm9yZTogJ01lZXQgdGhlJyxcbiAgICBoZWFkbGluZUFmdGVyOiAnSW52ZW50b3IgUG93ZXJpbmcgUGFyayBDbGVhbi1XYXRlciBTdGF0aW9ucycsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2NoaWxkaXNoJywgbGV2ZWw6IC0yLCBudWFuY2U6ICdTdHJvbmdseSBuZWdhdGl2ZSBcdTIwMTQgZm9vbGlzaGx5IGltbWF0dXJlJyB9LFxuICAgICAgeyB3b3JkOiAnaW1tYXR1cmUnLCBsZXZlbDogLTEsIG51YW5jZTogJ05lZ2F0aXZlIFx1MjAxNCBsYWNraW5nIGV4cGVyaWVuY2Ugb3IganVkZ21lbnQnIH0sXG4gICAgICB7IHdvcmQ6ICd5b3VuZycsIGxldmVsOiAwLCBudWFuY2U6ICdOZXV0cmFsIFx1MjAxNCBwbGFpbiBzdGF0ZW1lbnQgb2YgYWdlJyB9LFxuICAgICAgeyB3b3JkOiAnZW5lcmdldGljJywgbGV2ZWw6IDEsIG51YW5jZTogJ1Bvc2l0aXZlIFx1MjAxNCBsaXZlbHkgYW5kIGZ1bGwgb2YgZHJpdmUnIH0sXG4gICAgICB7IHdvcmQ6ICd5b3V0aGZ1bCcsIGxldmVsOiAyLCBudWFuY2U6ICdXYXJtIHBvc2l0aXZlIFx1MjAxNCBmcmVzaCwgdmlicmFudCwgaW5zcGlyaW5nJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VuaXF1ZS1tdXNldW0nLFxuICAgIHB1YmxpY2F0aW9uOiAnQXJjaGl0ZWN0dXJlIFRvZGF5JyxcbiAgICBjb3JlRmFjdDogJ1RoZSBuZXcgc2NpZW5jZSBtdXNldW0gZmVhdHVyZXMgYSBzcGlyYWwgZ2xhc3Mgcm9vZiB1bmxpa2UgbmVhcmJ5IGJ1aWxkaW5ncy4nLFxuICAgIGJyaWVmVHlwZTogJ25lZ2F0aXZlJyxcbiAgICBicmllZlRpdGxlOiAnQ3JpdGljYWwgUmV2aWV3JyxcbiAgICBicmllZkRlc2NyaXB0aW9uOiAnUXVlc3Rpb24gdGhlIG11c2V1bVx1MjAxOXMgdW51c3VhbCBkZXNpZ24gYXMgamFycmluZyBhbmQgb3V0IG9mIHBsYWNlLicsXG4gICAgaGVhZGxpbmVCZWZvcmU6ICdSZXNpZGVudHMgRGViYXRlIERvd250b3duXHUyMDE5cycsXG4gICAgaGVhZGxpbmVBZnRlcjogJ05ldyBTcGlyYWwgR2xhc3MgTXVzZXVtJyxcbiAgICB3b3JkczogW1xuICAgICAgeyB3b3JkOiAnYml6YXJyZScsIGxldmVsOiAtMiwgbnVhbmNlOiAnU3Ryb25nbHkgbmVnYXRpdmUgXHUyMDE0IHNob2NraW5nbHkgc3RyYW5nZScgfSxcbiAgICAgIHsgd29yZDogJ3dlaXJkJywgbGV2ZWw6IC0xLCBudWFuY2U6ICdOZWdhdGl2ZSBcdTIwMTQgb2RkIGFuZCBvZmYtcHV0dGluZycgfSxcbiAgICAgIHsgd29yZDogJ3VuY29udmVudGlvbmFsJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IHNpbXBseSBkZXBhcnRzIGZyb20gdHJhZGl0aW9uJyB9LFxuICAgICAgeyB3b3JkOiAnZGlzdGluY3RpdmUnLCBsZXZlbDogMSwgbnVhbmNlOiAnUG9zaXRpdmUgXHUyMDE0IG1lbW9yYWJseSBvcmlnaW5hbCcgfSxcbiAgICAgIHsgd29yZDogJ3VuaXF1ZScsIGxldmVsOiAyLCBudWFuY2U6ICdXYXJtIHBvc2l0aXZlIFx1MjAxNCByYXJlIGFuZCBvbmUgb2YgYSBraW5kJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlbGF4ZWQtY2hlZicsXG4gICAgcHVibGljYXRpb246ICdFdmVuaW5nIERpc3BhdGNoJyxcbiAgICBjb3JlRmFjdDogJ1RoZSBiYWtlcnkgb3duZXIgd29ya3MgYXQgYSBzbG93LCBzdGVhZHkgcGFjZSBhbmQgdGFrZXMgbm8gcnVzaCBvcmRlcnMuJyxcbiAgICBicmllZlR5cGU6ICduZXV0cmFsJyxcbiAgICBicmllZlRpdGxlOiAnT2JqZWN0aXZlIFJlcG9ydCcsXG4gICAgYnJpZWZEZXNjcmlwdGlvbjogJ0Rlc2NyaWJlIHRoZSBiYWtlcnlcdTIwMTlzIHBhY2UgbmV1dHJhbGx5IGZvciBhIG5laWdoYm9yaG9vZCBidXNpbmVzcyBicmllZi4nLFxuICAgIGhlYWRsaW5lQmVmb3JlOiAnQ29ybmVyIEJha2VyeSBLZWVwcyBhbicsXG4gICAgaGVhZGxpbmVBZnRlcjogJ1NjaGVkdWxlIERlc3BpdGUgTW9ybmluZyBMaW5lcycsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2xhenknLCBsZXZlbDogLTIsIG51YW5jZTogJ1N0cm9uZ2x5IG5lZ2F0aXZlIFx1MjAxNCB1bndpbGxpbmcgdG8gcHV0IGluIGVmZm9ydCcgfSxcbiAgICAgIHsgd29yZDogJ2NhcmVsZXNzJywgbGV2ZWw6IC0xLCBudWFuY2U6ICdOZWdhdGl2ZSBcdTIwMTQgc2xvcHB5IG9yIGluYXR0ZW50aXZlJyB9LFxuICAgICAgeyB3b3JkOiAndW5odXJyaWVkJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IGNhbG0gYW5kIGRlbGliZXJhdGUgcGFjZScgfSxcbiAgICAgIHsgd29yZDogJ2Vhc3lnb2luZycsIGxldmVsOiAxLCBudWFuY2U6ICdQb3NpdGl2ZSBcdTIwMTQgZnJpZW5kbHkgYW5kIHBsZWFzYW50IG1hbm5lcicgfSxcbiAgICAgIHsgd29yZDogJ3JlbGF4ZWQnLCBsZXZlbDogMiwgbnVhbmNlOiAnV2FybSBwb3NpdGl2ZSBcdTIwMTQgcGVhY2VmdWwsIGludml0aW5nIGF0bW9zcGhlcmUnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncGVyc2lzdGVudC1hY3RpdmlzdCcsXG4gICAgcHVibGljYXRpb246ICdHcmVlbiBDaXR5IE1hZ2F6aW5lJyxcbiAgICBjb3JlRmFjdDogJ0EgbmVpZ2hib3Job29kIHZvbHVudGVlciBhdHRlbmRlZCBzaXggY291bmNpbCBtZWV0aW5ncyB0byBwcm90ZWN0IHRoZSBvYWsgZ3JvdmUuJyxcbiAgICBicmllZlR5cGU6ICdwb3NpdGl2ZScsXG4gICAgYnJpZWZUaXRsZTogJ0ZsYXR0ZXJpbmcgUHJvZmlsZScsXG4gICAgYnJpZWZEZXNjcmlwdGlvbjogJ1Nwb3RsaWdodCB0aGUgdm9sdW50ZWVyXHUyMDE5cyBhZG1pcmFibGUgZ3JpdCBhbmQgZGVkaWNhdGlvbiB0byBsb2NhbCBwYXJrcy4nLFxuICAgIGhlYWRsaW5lQmVmb3JlOiAnT2FrIEdyb3ZlIFNhdmVkIFRoYW5rcyB0bycsXG4gICAgaGVhZGxpbmVBZnRlcjogJ05laWdoYm9yaG9vZCBWb2x1bnRlZXInLFxuICAgIHdvcmRzOiBbXG4gICAgICB7IHdvcmQ6ICdvYnN0aW5hdGUnLCBsZXZlbDogLTIsIG51YW5jZTogJ1N0cm9uZ2x5IG5lZ2F0aXZlIFx1MjAxNCB1bnJlYXNvbmFibHkgcmVmdXNlcyB0byBsaXN0ZW4nIH0sXG4gICAgICB7IHdvcmQ6ICdzdHViYm9ybicsIGxldmVsOiAtMSwgbnVhbmNlOiAnTmVnYXRpdmUgXHUyMDE0IGluZmxleGlibGUgYW5kIGhhcmRoZWFkZWQnIH0sXG4gICAgICB7IHdvcmQ6ICdmaXJtJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IHN0ZWFkeSBhbmQgdW5jaGFuZ2luZycgfSxcbiAgICAgIHsgd29yZDogJ2RldGVybWluZWQnLCBsZXZlbDogMSwgbnVhbmNlOiAnUG9zaXRpdmUgXHUyMDE0IGZvY3VzZWQgYW5kIGNvbW1pdHRlZCcgfSxcbiAgICAgIHsgd29yZDogJ3Jlc29sdXRlJywgbGV2ZWw6IDIsIG51YW5jZTogJ1dhcm0gcG9zaXRpdmUgXHUyMDE0IG5vYmxlLCB1bndhdmVyaW5nIGNvdXJhZ2UnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGVhbi1tYXJhdGhvbmVyJyxcbiAgICBwdWJsaWNhdGlvbjogJ01ldHJvIFNwb3J0cyBXaXJlJyxcbiAgICBjb3JlRmFjdDogJ1RoZSBtYXJhdGhvbiB3aW5uZXIgaGFzIGEgbmFycm93LCBsaWdodCBhdGhsZXRpYyBmcmFtZSBhZnRlciB3aW50ZXIgdHJhaW5pbmcuJyxcbiAgICBicmllZlR5cGU6ICduZXV0cmFsJyxcbiAgICBicmllZlRpdGxlOiAnT2JqZWN0aXZlIFJlcG9ydCcsXG4gICAgYnJpZWZEZXNjcmlwdGlvbjogJ1JlcG9ydCB0aGUgcnVubmVyXHUyMDE5cyBwaHlzaWNhbCBjb25kaXRpb25pbmcgZmFjdHVhbGx5IHdpdGggemVybyBiaWFzLicsXG4gICAgaGVhZGxpbmVCZWZvcmU6ICdTcHJpbmcgTWFyYXRob24gV2lubmVyIENyZWRpdHMnLFxuICAgIGhlYWRsaW5lQWZ0ZXI6ICdCdWlsZCBmb3IgUmVjb3JkIEZpbmlzaCcsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ3NjcmF3bnknLCBsZXZlbDogLTIsIG51YW5jZTogJ1N0cm9uZ2x5IG5lZ2F0aXZlIFx1MjAxNCB1bmhlYWx0aGlseSB0aGluIGFuZCB3ZWFrJyB9LFxuICAgICAgeyB3b3JkOiAnZ2F1bnQnLCBsZXZlbDogLTEsIG51YW5jZTogJ05lZ2F0aXZlIFx1MjAxNCBkcmFpbmVkIG9yIG92ZXJseSB3b3JuIGRvd24nIH0sXG4gICAgICB7IHdvcmQ6ICdsZWFuJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IGZhY3R1YWwgYXRobGV0aWMgY29uZGl0aW9uaW5nJyB9LFxuICAgICAgeyB3b3JkOiAnc2xpbScsIGxldmVsOiAxLCBudWFuY2U6ICdQb3NpdGl2ZSBcdTIwMTQgdHJpbSBhbmQgd2VsbC1wcm9wb3J0aW9uZWQnIH0sXG4gICAgICB7IHdvcmQ6ICdzbGVuZGVyJywgbGV2ZWw6IDIsIG51YW5jZTogJ1dhcm0gcG9zaXRpdmUgXHUyMDE0IGdyYWNlZnVsIGFuZCBwb2lzZWQnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY3Jvd2RlZC1mZXN0aXZhbCcsXG4gICAgcHVibGljYXRpb246ICdUcmFuc2l0ICYgQ2l0eSBCZWF0JyxcbiAgICBjb3JlRmFjdDogJ092ZXIgdGVuIHRob3VzYW5kIHZpc2l0b3JzIGZpbGxlZCB0aGUgcml2ZXJmcm9udCBzdHJlZXQgZmFpciBvbiBTYXR1cmRheS4nLFxuICAgIGJyaWVmVHlwZTogJ25lZ2F0aXZlJyxcbiAgICBicmllZlRpdGxlOiAnQ3JpdGljYWwgUmV2aWV3JyxcbiAgICBicmllZkRlc2NyaXB0aW9uOiAnSGlnaGxpZ2h0IG92ZXJjcm93ZGluZyBhbmQgY2hhb3RpYyB3YWxrd2F5cyBpbiBhIHRvdWdoIGV2ZW50IHJldmlldy4nLFxuICAgIGhlYWRsaW5lQmVmb3JlOiAnUml2ZXJmcm9udCBTdHJlZXQgRmFpciBMZWZ0JyxcbiAgICBoZWFkbGluZUFmdGVyOiAnYnkgUmVjb3JkIFdlZWtlbmQgVHVybm91dCcsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ21vYmJlZCcsIGxldmVsOiAtMiwgbnVhbmNlOiAnU3Ryb25nbHkgbmVnYXRpdmUgXHUyMDE0IGNoYW90aWMgYW5kIG92ZXJ3aGVsbWluZycgfSxcbiAgICAgIHsgd29yZDogJ2Nyb3dkZWQnLCBsZXZlbDogLTEsIG51YW5jZTogJ05lZ2F0aXZlIFx1MjAxNCB1bmNvbWZvcnRhYmx5IHRpZ2h0IGZvciBzcGFjZScgfSxcbiAgICAgIHsgd29yZDogJ3BhY2tlZCcsIGxldmVsOiAwLCBudWFuY2U6ICdOZXV0cmFsIFx1MjAxNCBmaWxsZWQgdG8gZnVsbCBjYXBhY2l0eScgfSxcbiAgICAgIHsgd29yZDogJ2xpdmVseScsIGxldmVsOiAxLCBudWFuY2U6ICdQb3NpdGl2ZSBcdTIwMTQgdXBiZWF0IGFuZCBidXN0bGluZycgfSxcbiAgICAgIHsgd29yZDogJ3ZpYnJhbnQnLCBsZXZlbDogMiwgbnVhbmNlOiAnV2FybSBwb3NpdGl2ZSBcdTIwMTQgZWxlY3RyaWMsIGpveWZ1bCBlbmVyZ3knIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGlzdG9yaWMtdGhlYXRlcicsXG4gICAgcHVibGljYXRpb246ICdDdWx0dXJlICYgSGVyaXRhZ2UnLFxuICAgIGNvcmVGYWN0OiAnVGhlIDE5MjggZG93bnRvd24gY2luZW1hIHN0aWxsIHVzZXMgaXRzIG9yaWdpbmFsIGJyYXNzIGxvYmJ5IGZpeHR1cmVzLicsXG4gICAgYnJpZWZUeXBlOiAncG9zaXRpdmUnLFxuICAgIGJyaWVmVGl0bGU6ICdGbGF0dGVyaW5nIFByb2ZpbGUnLFxuICAgIGJyaWVmRGVzY3JpcHRpb246ICdDZWxlYnJhdGUgdGhlIHRoZWF0ZXJcdTIwMTlzIGVuZHVyaW5nIGNoYXJtIGZvciBhIHdlZWtlbmQgaGVyaXRhZ2UgZmVhdHVyZS4nLFxuICAgIGhlYWRsaW5lQmVmb3JlOiAnUmVzdG9yZWQnLFxuICAgIGhlYWRsaW5lQWZ0ZXI6ICdDaW5lbWEgUmVvcGVucyBEb3dudG93biBEb29ycycsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2RlY3JlcGl0JywgbGV2ZWw6IC0yLCBudWFuY2U6ICdTdHJvbmdseSBuZWdhdGl2ZSBcdTIwMTQgY3J1bWJsaW5nIGFuZCBydW4tZG93bicgfSxcbiAgICAgIHsgd29yZDogJ291dGRhdGVkJywgbGV2ZWw6IC0xLCBudWFuY2U6ICdOZWdhdGl2ZSBcdTIwMTQgYmVoaW5kIHRoZSB0aW1lcycgfSxcbiAgICAgIHsgd29yZDogJ2hpc3RvcmljJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IGZhY3R1YWxseSBmcm9tIGFuIGVhcmxpZXIgZXJhJyB9LFxuICAgICAgeyB3b3JkOiAnY2xhc3NpYycsIGxldmVsOiAxLCBudWFuY2U6ICdQb3NpdGl2ZSBcdTIwMTQgcmVzcGVjdGVkIGFuZCB3ZWxsLWxvdmVkIHN0eWxlJyB9LFxuICAgICAgeyB3b3JkOiAndGltZWxlc3MnLCBsZXZlbDogMiwgbnVhbmNlOiAnV2FybSBwb3NpdGl2ZSBcdTIwMTQgZm9yZXZlciBlbGVnYW50IGFuZCBjaGVyaXNoZWQnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndm9jYWwtZGViYXRlJyxcbiAgICBwdWJsaWNhdGlvbjogJ0NhbXB1cyBEaXNwYXRjaCcsXG4gICAgY29yZUZhY3Q6ICdUaGUgZ3Vlc3Qgc3BlYWtlciByYWlzZWQgaGVyIHZvaWNlIHNoYXJwbHkgZHVyaW5nIHRoZSB0b3duIGhhbGwgZGViYXRlLicsXG4gICAgYnJpZWZUeXBlOiAnbmVnYXRpdmUnLFxuICAgIGJyaWVmVGl0bGU6ICdDcml0aWNhbCBSZXZpZXcnLFxuICAgIGJyaWVmRGVzY3JpcHRpb246ICdDcml0aXF1ZSB0aGUgc3BlYWtlclx1MjAxOXMgaGFyc2ggZGVsaXZlcnkgaW4gYW4gb3BpbmlvbiBjb2x1bW4uJyxcbiAgICBoZWFkbGluZUJlZm9yZTogJ1Rvd24gSGFsbCBBdWRpZW5jZSBSZWFjdHMgdG8nLFxuICAgIGhlYWRsaW5lQWZ0ZXI6ICdLZXlub3RlIERlYmF0ZSBSZW1hcmtzJyxcbiAgICB3b3JkczogW1xuICAgICAgeyB3b3JkOiAnc2hyaWxsJywgbGV2ZWw6IC0yLCBudWFuY2U6ICdTdHJvbmdseSBuZWdhdGl2ZSBcdTIwMTQgcGllcmNpbmcgYW5kIGdyYXRpbmcnIH0sXG4gICAgICB7IHdvcmQ6ICdsb3VkJywgbGV2ZWw6IC0xLCBudWFuY2U6ICdOZWdhdGl2ZSBcdTIwMTQgbm9pc3kgYW5kIG92ZXJwb3dlcmluZycgfSxcbiAgICAgIHsgd29yZDogJ3ZvY2FsJywgbGV2ZWw6IDAsIG51YW5jZTogJ05ldXRyYWwgXHUyMDE0IG91dHNwb2tlbiBhbmQgYXVkaWJsZScgfSxcbiAgICAgIHsgd29yZDogJ3Bhc3Npb25hdGUnLCBsZXZlbDogMSwgbnVhbmNlOiAnUG9zaXRpdmUgXHUyMDE0IGhlYXJ0ZmVsdCBhbmQgZW50aHVzaWFzdGljJyB9LFxuICAgICAgeyB3b3JkOiAnZWxvcXVlbnQnLCBsZXZlbDogMiwgbnVhbmNlOiAnV2FybSBwb3NpdGl2ZSBcdTIwMTQgcGVyc3Vhc2l2ZSBhbmQgYXJ0aWN1bGF0ZScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21wYWN0LWNhZmUnLFxuICAgIHB1YmxpY2F0aW9uOiAnTmVpZ2hib3Job29kIEd1aWRlJyxcbiAgICBjb3JlRmFjdDogJ1RoZSBuZXcgZXNwcmVzc28gYmFyIGhhcyBzaXggc3Rvb2xzIGluc2lkZSBhIDIwMC1zcXVhcmUtZm9vdCBzdG9yZWZyb250LicsXG4gICAgYnJpZWZUeXBlOiAnbmV1dHJhbCcsXG4gICAgYnJpZWZUaXRsZTogJ09iamVjdGl2ZSBSZXBvcnQnLFxuICAgIGJyaWVmRGVzY3JpcHRpb246ICdHaXZlIHJlYWRlcnMgYW4gYWNjdXJhdGUsIG5ldXRyYWwgZGVzY3JpcHRpb24gb2YgdGhlIGNhZmVcdTIwMTlzIGZvb3RwcmludC4nLFxuICAgIGhlYWRsaW5lQmVmb3JlOiAnTmV3JyxcbiAgICBoZWFkbGluZUFmdGVyOiAnRXNwcmVzc28gQmFyIE9wZW5zIE5lYXIgVHJhaW4gU3RhdGlvbicsXG4gICAgd29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2NyYW1wZWQnLCBsZXZlbDogLTIsIG51YW5jZTogJ1N0cm9uZ2x5IG5lZ2F0aXZlIFx1MjAxNCB1bmNvbWZvcnRhYmx5IHRpZ2h0JyB9LFxuICAgICAgeyB3b3JkOiAndGlueScsIGxldmVsOiAtMSwgbnVhbmNlOiAnTmVnYXRpdmUgXHUyMDE0IHZlcnkgc21hbGwsIHBvc3NpYmx5IGxpbWl0aW5nJyB9LFxuICAgICAgeyB3b3JkOiAnY29tcGFjdCcsIGxldmVsOiAwLCBudWFuY2U6ICdOZXV0cmFsIFx1MjAxNCBlZmZpY2llbnRseSBzbWFsbCBmb290cHJpbnQnIH0sXG4gICAgICB7IHdvcmQ6ICdzbnVnJywgbGV2ZWw6IDEsIG51YW5jZTogJ1Bvc2l0aXZlIFx1MjAxNCBwbGVhc2FudGx5IHR1Y2tlZC1pbicgfSxcbiAgICAgIHsgd29yZDogJ2NvenknLCBsZXZlbDogMiwgbnVhbmNlOiAnV2FybSBwb3NpdGl2ZSBcdTIwMTQgd2FybSwgY2hhcm1pbmcsIHdlbGNvbWluZycgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkU2hpZnREZWNrKGNvdW50ID0gOCk6IEhlYWRsaW5lU2NlbmFyaW9bXSB7XG4gIGNvbnN0IHBvc2l0aXZlcyA9IFNDRU5BUklPUy5maWx0ZXIoKHMpID0+IHMuYnJpZWZUeXBlID09PSAncG9zaXRpdmUnKTtcbiAgY29uc3QgbmV1dHJhbHMgPSBTQ0VOQVJJT1MuZmlsdGVyKChzKSA9PiBzLmJyaWVmVHlwZSA9PT0gJ25ldXRyYWwnKTtcbiAgY29uc3QgbmVnYXRpdmVzID0gU0NFTkFSSU9TLmZpbHRlcigocykgPT4gcy5icmllZlR5cGUgPT09ICduZWdhdGl2ZScpO1xuXG4gIGNvbnN0IHNodWZmbGUgPSA8VCw+KGFycjogVFtdKTogVFtdID0+IHtcbiAgICBjb25zdCBjb3B5ID0gWy4uLmFycl07XG4gICAgZm9yIChsZXQgaSA9IGNvcHkubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgICAgY29uc3QgaiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChpICsgMSkpO1xuICAgICAgW2NvcHlbaV0sIGNvcHlbal1dID0gW2NvcHlbal0sIGNvcHlbaV1dO1xuICAgIH1cbiAgICByZXR1cm4gY29weTtcbiAgfTtcblxuICBjb25zdCBwID0gc2h1ZmZsZShwb3NpdGl2ZXMpO1xuICBjb25zdCBuID0gc2h1ZmZsZShuZXV0cmFscyk7XG4gIGNvbnN0IG5lZyA9IHNodWZmbGUobmVnYXRpdmVzKTtcblxuICAvLyBQaWNrIGEgYmFsYW5jZWQgbWl4IG9mIDMgcG9zaXRpdmUsIDIgbmV1dHJhbCwgMyBuZWdhdGl2ZSAob3IgcHJvcG9ydGlvbmFsIGZvciBjb3VudClcbiAgY29uc3QgcGlja2VkOiBIZWFkbGluZVNjZW5hcmlvW10gPSBbXG4gICAgLi4ucC5zbGljZSgwLCAzKSxcbiAgICAuLi5uLnNsaWNlKDAsIDIpLFxuICAgIC4uLm5lZy5zbGljZSgwLCAzKSxcbiAgXS5zbGljZSgwLCBjb3VudCk7XG5cbiAgcmV0dXJuIHNodWZmbGUocGlja2VkKTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGRlc2tCdXMgfSBmcm9tICcuL2V2ZW50cyc7XG5cbmNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMzIsXG4gIHNmeFZvbHVtZTogMC44NSxcbiAgbXV0ZVN0b3JhZ2VLZXk6ICdoZWFkbGluZV90aGVybW9zdGF0X211dGVkJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbn0pO1xuXG5sZXQgbG9hZGVkID0gZmFsc2U7XG5sZXQgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaW5pdEF1ZGlvKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAobG9hZGVkKSByZXR1cm47XG4gIGxvYWRlZCA9IHRydWU7XG4gIGF3YWl0IGF1ZGlvLmxvYWQoe1xuICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9uZXdzcm9vbV9sb2ZpLm1wMycsXG4gICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3R5cGV3cml0ZXJfY2xpY2sud2F2JyxcbiAgICB0aHVkOiAnYXNzZXRzL2F1ZGlvL3NmeF9pbmtfdGh1ZC53YXYnLFxuICAgIG1hdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9tYXRjaF9jaGltZS53YXYnLFxuICAgIG1pc21hdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9taXNtYXRjaF90aHVkLndhdicsXG4gICAgY29tcGxldGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWZ0X2NvbXBsZXRlLndhdicsXG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gIGF1ZGlvLnVubG9jaygpO1xuICBpZiAoIWJnbVN0YXJ0ZWQpIHtcbiAgICBiZ21TdGFydGVkID0gdHJ1ZTtcbiAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zLCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxheVR5cGV3cml0ZXJDbGljayhsZXZlbE9mZnNldCA9IDApOiB2b2lkIHtcbiAgYXVkaW8udW5sb2NrKCk7XG4gIC8vIFN1YnRsZSBwaXRjaCBzaGlmdCBhY3Jvc3MgdGhlIGNvbm5vdGF0aW9uIHNwZWN0cnVtICgtMi4uKzIpXG4gIGNvbnN0IHJhdGUgPSAwLjk0ICsgKGxldmVsT2Zmc2V0ICsgMikgKiAwLjAzNTtcbiAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC43MiwgcmF0ZSwgaml0dGVyOiAwLjAyLCBtaW5HYXBNczogMjggfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwbGF5UHVibGlzaEZlZWRiYWNrKGhpdDogYm9vbGVhbik6IHZvaWQge1xuICBhdWRpby51bmxvY2soKTtcbiAgYXVkaW8ucGxheVNmeCgndGh1ZCcsIHsgdm9sdW1lOiAwLjg4LCByYXRlOiAxLjAsIG1pbkdhcE1zOiA2MCB9KTtcbiAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgIGF1ZGlvLnBsYXlTZngoaGl0ID8gJ21hdGNoJyA6ICdtaXNtYXRjaCcsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiA2MCB9KTtcbiAgfSwgMTEwKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlTaGlmdENvbXBsZXRlKCk6IHZvaWQge1xuICBhdWRpby51bmxvY2soKTtcbiAgYXVkaW8ucGxheVNmeCgnY29tcGxldGUnLCB7IHZvbHVtZTogMC44NSwgbWluR2FwTXM6IDEyMCB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gIGNvbnN0IG11dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICBkZXNrQnVzLmVtaXQoJ2F1ZGlvOm11dGUnLCBtdXRlZCk7XG4gIHJldHVybiBtdXRlZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gIHJldHVybiBhdWRpby5pc011dGVkKCk7XG59XG4iLCAiaW1wb3J0IHsgZGVza0J1cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBidWlsZFNoaWZ0RGVjayB9IGZyb20gJy4uL3NjZW5hcmlvcyc7XG5pbXBvcnQge1xuICBpc011dGVkLFxuICBwbGF5UHVibGlzaEZlZWRiYWNrLFxuICBwbGF5U2hpZnRDb21wbGV0ZSxcbiAgcGxheVR5cGV3cml0ZXJDbGljayxcbiAgdG9nZ2xlTXV0ZSxcbiAgdW5sb2NrQW5kU3RhcnRCZ20sXG59IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQ29ubm90YXRpb25MZXZlbCxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEhlYWRsaW5lU2NlbmFyaW8sXG4gIFB1Ymxpc2hSZXN1bHQsXG4gIFNjcmVlbk1vZGUsXG4gIFRvbmVDYXRlZ29yeSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBUT1RBTF9ST1VORFMgPSA4O1xuY29uc3QgU1RBUlRJTkdfVFJVU1QgPSAxMDA7XG5jb25zdCBTVEFSVElOR19DSVJDVUxBVElPTiA9IDUwMDAwO1xuXG5jb25zdCBMRVZFTF9NRVRBOiBSZWNvcmQ8XG4gIENvbm5vdGF0aW9uTGV2ZWwsXG4gIHsgbGFiZWw6IHN0cmluZzsgY29sb3I6IHN0cmluZzsgbW9vZDogc3RyaW5nOyBjc3NDbGFzczogc3RyaW5nIH1cbj4gPSB7XG4gIFstMl06IHsgbGFiZWw6ICctMiBcdTIwMjIgSUNZIENSSVRJQ0FMJywgY29sb3I6ICcjMzhiZGY4JywgbW9vZDogJ1NoYXJwICYgQ3JpdGljYWwnLCBjc3NDbGFzczogJ2x2bC1uZWcyJyB9LFxuICBbLTFdOiB7IGxhYmVsOiAnLTEgXHUyMDIyIENPT0wgU0tFUFRJQ0FMJywgY29sb3I6ICcjN2RkM2ZjJywgbW9vZDogJ1NrZXB0aWNhbCBFZGdlJywgY3NzQ2xhc3M6ICdsdmwtbmVnMScgfSxcbiAgWzBdOiB7IGxhYmVsOiAnMCBcdTIwMjIgQkFMQU5DRUQgTkVVVFJBTCcsIGNvbG9yOiAnI2UyZThmMCcsIG1vb2Q6ICdKdXN0IHRoZSBGYWN0cycsIGNzc0NsYXNzOiAnbHZsLTAnIH0sXG4gIFsxXTogeyBsYWJlbDogJysxIFx1MjAyMiBXQVJNIEZBVk9SQUJMRScsIGNvbG9yOiAnI2ZiYmYyNCcsIG1vb2Q6ICdXYXJtICYgVXBiZWF0JywgY3NzQ2xhc3M6ICdsdmwtcG9zMScgfSxcbiAgWzJdOiB7IGxhYmVsOiAnKzIgXHUyMDIyIEdMT1dJTkcgUFJBSVNFJywgY29sb3I6ICcjZmI5MjNjJywgbW9vZDogJ0dsb3dpbmcgUHJhaXNlJywgY3NzQ2xhc3M6ICdsdmwtcG9zMicgfSxcbn07XG5cbmV4cG9ydCBjbGFzcyBEZXNrVUkge1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgZGVjazogSGVhZGxpbmVTY2VuYXJpb1tdID0gW107XG4gIHByaXZhdGUgcm91bmRJbmRleCA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWRJbmRleCA9IDI7XG4gIHByaXZhdGUgcm91bmRSZXNvbHZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNoaWZ0T3V0Y29tZTogJ25vbmUnIHwgJ2NvbXBsZXRlJyB8ICdmYWlsZWQnID0gJ25vbmUnO1xuXG4gIHByaXZhdGUgdHJ1c3QgPSBTVEFSVElOR19UUlVTVDtcbiAgcHJpdmF0ZSBjaXJjdWxhdGlvbiA9IFNUQVJUSU5HX0NJUkNVTEFUSU9OO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGhpdHMgPSAwO1xuICBwcml2YXRlIGRyYWdnaW5nU2xpZGVyID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gR2FtZXBhZCBwb2xsaW5nIHN0YXRlXG4gIHByaXZhdGUgZ3BQcmV2TGVmdCA9IGZhbHNlO1xuICBwcml2YXRlIGdwUHJldlJpZ2h0ID0gZmFsc2U7XG4gIHByaXZhdGUgZ3BQcmV2QSA9IGZhbHNlO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgaHVkQmFyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGVza1N0YWdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlNb2RhbCE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgaHVkUm91bmQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUcnVzdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRydXN0QmFyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ2lyYyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYXZhdGFyTW9vZCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmQmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBicmllZlB1YiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmR29hbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvcmVGYWN0ITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwcm9vZkVkaXRpb24hOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9vZkhlYWRsaW5lITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvb2ZOdWFuY2UhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRoZXJtb1JlYWRvdXQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJab25lITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFyZ2V0QnJhY2tldCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlclRodW1iITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd29yZFN0b3BzRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xIaW50ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUHVibGlzaCE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuU3RhcnQhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXkhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5S2lja2VyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUdyYWRlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVN1YnRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtVHJ1c3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1DaXJjITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtQWNjITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtU2NvcmUhOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhY2hlRG9tKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVEZXZpY2VQcm9tcHQoKTtcbiAgICB0aGlzLnN5bmNNdXRlSWNvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSBjYWNoZURvbSgpOiB2b2lkIHtcbiAgICBjb25zdCBnZXQgPSA8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCA9PiB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgICAgIHJldHVybiBlbCBhcyBUO1xuICAgIH07XG5cbiAgICB0aGlzLmh1ZEJhciA9IGdldCgnaHVkLWJhcicpO1xuICAgIHRoaXMuZGVza1N0YWdlID0gZ2V0KCdkZXNrLXN0YWdlJyk7XG4gICAgdGhpcy50aXRsZU1vZGFsID0gZ2V0KCd0aXRsZS1tb2RhbCcpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsID0gZ2V0KCdzdW1tYXJ5LW1vZGFsJyk7XG5cbiAgICB0aGlzLmh1ZFJvdW5kID0gZ2V0KCdodWQtcm91bmQnKTtcbiAgICB0aGlzLmh1ZFRydXN0ID0gZ2V0KCdodWQtdHJ1c3QnKTtcbiAgICB0aGlzLmh1ZFRydXN0QmFyID0gZ2V0KCdodWQtdHJ1c3QtYmFyJyk7XG4gICAgdGhpcy5odWRDaXJjID0gZ2V0KCdodWQtY2lyYycpO1xuICAgIHRoaXMuaHVkU2NvcmUgPSBnZXQoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG5cbiAgICB0aGlzLmF2YXRhck1vb2QgPSBnZXQoJ2F2YXRhci1tb29kJyk7XG4gICAgdGhpcy5icmllZkJhZGdlID0gZ2V0KCdicmllZi1iYWRnZScpO1xuICAgIHRoaXMuYnJpZWZQdWIgPSBnZXQoJ2JyaWVmLXB1YicpO1xuICAgIHRoaXMuYnJpZWZHb2FsID0gZ2V0KCdicmllZi1nb2FsJyk7XG4gICAgdGhpcy5jb3JlRmFjdCA9IGdldCgnY29yZS1mYWN0Jyk7XG5cbiAgICB0aGlzLnByb29mRWRpdGlvbiA9IGdldCgncHJvb2YtZWRpdGlvbicpO1xuICAgIHRoaXMucHJvb2ZIZWFkbGluZSA9IGdldCgncHJvb2YtaGVhZGxpbmUnKTtcbiAgICB0aGlzLnByb29mTnVhbmNlID0gZ2V0KCdwcm9vZi1udWFuY2UnKTtcblxuICAgIHRoaXMudGhlcm1vUmVhZG91dCA9IGdldCgndGhlcm1vLXJlYWRvdXQnKTtcbiAgICB0aGlzLnNsaWRlclpvbmUgPSBnZXQoJ3NsaWRlci16b25lJyk7XG4gICAgdGhpcy50YXJnZXRCcmFja2V0ID0gZ2V0KCd0YXJnZXQtYnJhY2tldCcpO1xuICAgIHRoaXMuc2xpZGVyVGh1bWIgPSBnZXQoJ3NsaWRlci10aHVtYicpO1xuICAgIHRoaXMud29yZFN0b3BzRWwgPSBnZXQoJ3dvcmQtc3RvcHMnKTtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyID0gZ2V0KCdmZWVkYmFjay1iYW5uZXInKTtcbiAgICB0aGlzLmNvbnRyb2xIaW50ID0gZ2V0KCdjb250cm9sLWhpbnQnKTtcbiAgICB0aGlzLmJ0blB1Ymxpc2ggPSBnZXQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcHVibGlzaCcpO1xuXG4gICAgdGhpcy5idG5TdGFydCA9IGdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpO1xuICAgIHRoaXMuYnRuUmVwbGF5ID0gZ2V0PEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlcGxheScpO1xuICAgIHRoaXMuc3VtbWFyeUtpY2tlciA9IGdldCgnc3VtbWFyeS1raWNrZXInKTtcbiAgICB0aGlzLnN1bW1hcnlHcmFkZSA9IGdldCgnc3VtbWFyeS1ncmFkZScpO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlID0gZ2V0KCdzdW1tYXJ5LXRpdGxlJyk7XG4gICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUgPSBnZXQoJ3N1bW1hcnktc3VidGl0bGUnKTtcbiAgICB0aGlzLnN1bVRydXN0ID0gZ2V0KCdzdW0tdHJ1c3QnKTtcbiAgICB0aGlzLnN1bUNpcmMgPSBnZXQoJ3N1bS1jaXJjJyk7XG4gICAgdGhpcy5zdW1BY2MgPSBnZXQoJ3N1bS1hY2MnKTtcbiAgICB0aGlzLnN1bVNjb3JlID0gZ2V0KCdzdW0tc2NvcmUnKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlUHJvbXB0KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIHRoaXMuY29udHJvbEhpbnQudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnRHJhZyBzcGVjdHJ1bSBiYXIgb3IgdGFwIGFueSB3b3JkIHN0b3AnXG4gICAgICA6ICdEcmFnIHNsaWRlciBvciBcdTIxOTAgLyBcdTIxOTIga2V5cyBcdTIwMjIgRW50ZXIgdG8gUHVibGlzaCc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5VHlwZXdyaXRlckNsaWNrKDEpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5VHlwZXdyaXRlckNsaWNrKDEpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUHVibGlzaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMucm91bmRSZXNvbHZlZCkge1xuICAgICAgICB0aGlzLm5leHRSb3VuZCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wdWJsaXNoKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBUYWN0aWxlIFBvaW50ZXIgRHJhZyAmIFRhcCBvbiBTcGVjdHJ1bSBTbGlkZXJcbiAgICBjb25zdCB1cGRhdGVGcm9tQ2xpZW50WCA9IChjbGllbnRYOiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucm91bmRSZXNvbHZlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuc2xpZGVyWm9uZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHBhZCA9IDE0O1xuICAgICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDEsIHJlY3Qud2lkdGggLSBwYWQgKiAyKTtcbiAgICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGNsaWVudFggLSAocmVjdC5sZWZ0ICsgcGFkKSkgLyB1c2FibGVXKSk7XG4gICAgICBjb25zdCBpZHggPSBNYXRoLnJvdW5kKHJhdGlvICogNCk7XG4gICAgICB0aGlzLnNlbGVjdEluZGV4KGlkeCk7XG4gICAgfTtcblxuICAgIHRoaXMuc2xpZGVyWm9uZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnJvdW5kUmVzb2x2ZWQpIHJldHVybjtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmRyYWdnaW5nU2xpZGVyID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2xpZGVyWm9uZS5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICAgIHVwZGF0ZUZyb21DbGllbnRYKGUuY2xpZW50WCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlclpvbmUuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nU2xpZGVyKSByZXR1cm47XG4gICAgICB1cGRhdGVGcm9tQ2xpZW50WChlLmNsaWVudFgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9ICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdTbGlkZXIgPSBmYWxzZTtcbiAgICB9O1xuICAgIHRoaXMuc2xpZGVyWm9uZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmREcmFnKTtcbiAgICB0aGlzLnNsaWRlclpvbmUuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnN5bmNNdXRlSWNvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBQbGF5aW5nIHNjcmVlblxuICAgICAgaWYgKCF0aGlzLnJvdW5kUmVzb2x2ZWQpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdEluZGV4KE1hdGgubWF4KDAsIHRoaXMuc2VsZWN0ZWRJbmRleCAtIDEpKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0SW5kZXgoTWF0aC5taW4oNCwgdGhpcy5zZWxlY3RlZEluZGV4ICsgMSkpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdEluZGV4KE51bWJlcihlLmtleSkgLSAxKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5wdWJsaXNoKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMubmV4dFJvdW5kKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzICYmIChwYWRzWzBdIHx8IHBhZHNbMV0pO1xuICAgIGlmICghZ3ApIHJldHVybjtcblxuICAgIGNvbnN0IGF4aXNYID0gZ3AuYXhlc1swXSA/PyAwO1xuICAgIGNvbnN0IGxlZnQgPSAoZ3AuYnV0dG9uc1sxNF0/LnByZXNzZWQgPz8gZmFsc2UpIHx8IGF4aXNYIDwgLTAuNTU7XG4gICAgY29uc3QgcmlnaHQgPSAoZ3AuYnV0dG9uc1sxNV0/LnByZXNzZWQgPz8gZmFsc2UpIHx8IGF4aXNYID4gMC41NTtcbiAgICBjb25zdCBidG5BID0gZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCA/PyBmYWxzZTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnJvdW5kUmVzb2x2ZWQpIHtcbiAgICAgIGlmIChsZWZ0ICYmICF0aGlzLmdwUHJldkxlZnQpIHRoaXMuc2VsZWN0SW5kZXgoTWF0aC5tYXgoMCwgdGhpcy5zZWxlY3RlZEluZGV4IC0gMSkpO1xuICAgICAgaWYgKHJpZ2h0ICYmICF0aGlzLmdwUHJldlJpZ2h0KSB0aGlzLnNlbGVjdEluZGV4KE1hdGgubWluKDQsIHRoaXMuc2VsZWN0ZWRJbmRleCArIDEpKTtcbiAgICB9XG5cbiAgICBpZiAoYnRuQSAmJiAhdGhpcy5ncFByZXZBKSB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnJvdW5kUmVzb2x2ZWQpIHtcbiAgICAgICAgdGhpcy5uZXh0Um91bmQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucHVibGlzaCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZ3BQcmV2TGVmdCA9IGxlZnQ7XG4gICAgdGhpcy5ncFByZXZSaWdodCA9IHJpZ2h0O1xuICAgIHRoaXMuZ3BQcmV2QSA9IGJ0bkE7XG4gIH1cblxuICBwcml2YXRlIHN5bmNNdXRlSWNvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IGlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLmRlY2sgPSBidWlsZFNoaWZ0RGVjayhUT1RBTF9ST1VORFMpO1xuICAgIHRoaXMucm91bmRJbmRleCA9IDA7XG4gICAgdGhpcy50cnVzdCA9IFNUQVJUSU5HX1RSVVNUO1xuICAgIHRoaXMuY2lyY3VsYXRpb24gPSBTVEFSVElOR19DSVJDVUxBVElPTjtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLmhpdHMgPSAwO1xuICAgIHRoaXMuc2hpZnRPdXRjb21lID0gJ25vbmUnO1xuICAgIHRoaXMucm91bmRSZXNvbHZlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZGVza1N0YWdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgZGVza0J1cy5lbWl0KCdzY3JlZW46Y2hhbmdlJywgJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmxvYWRDdXJyZW50Um91bmQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0IGN1cnJlbnRTY2VuYXJpbygpOiBIZWFkbGluZVNjZW5hcmlvIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMuZGVja1t0aGlzLnJvdW5kSW5kZXhdID8/IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDdXJyZW50Um91bmQoKTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSB0aGlzLmN1cnJlbnRTY2VuYXJpbztcbiAgICBpZiAoIXNjKSByZXR1cm47XG5cbiAgICB0aGlzLnJvdW5kUmVzb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnRuUHVibGlzaC50ZXh0Q29udGVudCA9ICdQdWJsaXNoIEhlYWRsaW5lJztcbiAgICB0aGlzLmJ0blB1Ymxpc2guY2xhc3NMaXN0LnJlbW92ZSgnbmV4dC1tb2RlJyk7XG5cbiAgICAvLyBTdGFydCBzbGlkZXIgb24gYSBub24tdGFyZ2V0IHN0b3Agc28gdGhlIHBsYXllciBtdXN0IGFjdGl2ZWx5IGNhbGlicmF0ZVxuICAgIGlmIChzYy5icmllZlR5cGUgPT09ICdwb3NpdGl2ZScpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRJbmRleCA9IDE7IC8vIC0xIChjb29sKVxuICAgIH0gZWxzZSBpZiAoc2MuYnJpZWZUeXBlID09PSAnbmVnYXRpdmUnKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkSW5kZXggPSAzOyAvLyArMSAod2FybSlcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZWxlY3RlZEluZGV4ID0gdGhpcy5yb3VuZEluZGV4ICUgMiA9PT0gMCA/IDAgOiA0OyAvLyAtMiBvciArMlxuICAgIH1cblxuICAgIC8vIFBvcHVsYXRlIGJyaWVmICYgZmFjdFxuICAgIGNvbnN0IHRvbmVMYWJlbCA9XG4gICAgICBzYy5icmllZlR5cGUgPT09ICdwb3NpdGl2ZSdcbiAgICAgICAgPyAnUG9zaXRpdmUgVG9uZSdcbiAgICAgICAgOiBzYy5icmllZlR5cGUgPT09ICduZWdhdGl2ZSdcbiAgICAgICAgICA/ICdOZWdhdGl2ZSBUb25lJ1xuICAgICAgICAgIDogJ05ldXRyYWwgVG9uZSc7XG4gICAgdGhpcy5icmllZkJhZGdlLnRleHRDb250ZW50ID0gYCR7c2MuYnJpZWZUaXRsZX0gXHUyMDIyICR7dG9uZUxhYmVsfWA7XG4gICAgdGhpcy5icmllZkJhZGdlLmNsYXNzTmFtZSA9IGBicmllZi1iYWRnZSB0b25lLSR7c2MuYnJpZWZUeXBlfWA7XG4gICAgdGhpcy5icmllZlB1Yi50ZXh0Q29udGVudCA9IHNjLnB1YmxpY2F0aW9uO1xuICAgIHRoaXMuYnJpZWZHb2FsLnRleHRDb250ZW50ID0gc2MuYnJpZWZEZXNjcmlwdGlvbjtcbiAgICB0aGlzLmNvcmVGYWN0LnRleHRDb250ZW50ID0gc2MuY29yZUZhY3Q7XG4gICAgdGhpcy5wcm9vZkVkaXRpb24udGV4dENvbnRlbnQgPSBgRWRpdGlvbiAjJHt0aGlzLnJvdW5kSW5kZXggKyAxfWA7XG5cbiAgICAvLyBQb3NpdGlvbiBUYXJnZXQgWm9uZSBicmFja2V0IG92ZXIgdGhlIGNvbm5vdGF0aW9uIHNwZWN0cnVtXG4gICAgdGhpcy50YXJnZXRCcmFja2V0LmNsYXNzTmFtZSA9IGB0YXJnZXQtem9uZS1icmFja2V0IHRvbmUtJHtzYy5icmllZlR5cGV9YDtcbiAgICBpZiAoc2MuYnJpZWZUeXBlID09PSAnbmVnYXRpdmUnKSB7XG4gICAgICB0aGlzLnRhcmdldEJyYWNrZXQuc3R5bGUubGVmdCA9ICcyJSc7XG4gICAgICB0aGlzLnRhcmdldEJyYWNrZXQuc3R5bGUud2lkdGggPSAnMzQlJztcbiAgICAgIHRoaXMudGFyZ2V0QnJhY2tldC50ZXh0Q29udGVudCA9ICdUYXJnZXQ6IENyaXRpY2FsICgtMiB0byAtMSknO1xuICAgIH0gZWxzZSBpZiAoc2MuYnJpZWZUeXBlID09PSAnbmV1dHJhbCcpIHtcbiAgICAgIHRoaXMudGFyZ2V0QnJhY2tldC5zdHlsZS5sZWZ0ID0gJzM5JSc7XG4gICAgICB0aGlzLnRhcmdldEJyYWNrZXQuc3R5bGUud2lkdGggPSAnMjIlJztcbiAgICAgIHRoaXMudGFyZ2V0QnJhY2tldC50ZXh0Q29udGVudCA9ICdUYXJnZXQ6IE5ldXRyYWwgKDApJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50YXJnZXRCcmFja2V0LnN0eWxlLmxlZnQgPSAnNjQlJztcbiAgICAgIHRoaXMudGFyZ2V0QnJhY2tldC5zdHlsZS53aWR0aCA9ICczNCUnO1xuICAgICAgdGhpcy50YXJnZXRCcmFja2V0LnRleHRDb250ZW50ID0gJ1RhcmdldDogRmxhdHRlcmluZyAoKzEgdG8gKzIpJztcbiAgICB9XG5cbiAgICAvLyBCdWlsZCA1IGludGVyYWN0aXZlIHdvcmQtc3RvcCBidXR0b25zXG4gICAgdGhpcy53b3JkU3RvcHNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBzYy53b3Jkcy5mb3JFYWNoKChjaG9pY2UsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd3b3JkLXN0b3AtYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0LmluZGV4ID0gU3RyaW5nKGlkeCk7XG4gICAgICBjb25zdCBzaWduID0gY2hvaWNlLmxldmVsID4gMCA/IGArJHtjaG9pY2UubGV2ZWx9YCA6IFN0cmluZyhjaG9pY2UubGV2ZWwpO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cIndvcmQtc3RvcC1udW1cIj4ke3NpZ259PC9zcGFuPjxzcGFuPiR7Y2hvaWNlLndvcmR9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnJvdW5kUmVzb2x2ZWQpIHJldHVybjtcbiAgICAgICAgdW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RJbmRleChpZHgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLndvcmRTdG9wc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICBjb25zdCBpbml0aWFsTGV2ZWwgPSBzYy53b3Jkc1t0aGlzLnNlbGVjdGVkSW5kZXhdLmxldmVsO1xuICAgIHRoaXMucmVuZGVyU2VsZWN0aW9uKGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIGRlc2tCdXMuZW1pdCgncm91bmQ6c3RhcnQnLCB0aGlzLnJvdW5kSW5kZXgsIGluaXRpYWxMZXZlbCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0SW5kZXgoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig0LCBpbmRleCkpO1xuICAgIGlmIChjbGFtcGVkID09PSB0aGlzLnNlbGVjdGVkSW5kZXggfHwgdGhpcy5yb3VuZFJlc29sdmVkKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZEluZGV4ID0gY2xhbXBlZDtcblxuICAgIGNvbnN0IHNjID0gdGhpcy5jdXJyZW50U2NlbmFyaW87XG4gICAgaWYgKCFzYykgcmV0dXJuO1xuICAgIGNvbnN0IGNob2ljZSA9IHNjLndvcmRzW3RoaXMuc2VsZWN0ZWRJbmRleF07XG4gICAgcGxheVR5cGV3cml0ZXJDbGljayhjaG9pY2UubGV2ZWwpO1xuICAgIHRoaXMucmVuZGVyU2VsZWN0aW9uKHRydWUpO1xuICAgIGRlc2tCdXMuZW1pdCgnc2xpZGVyOmNoYW5nZScsIGNob2ljZS5sZXZlbCwgdGhpcy5zZWxlY3RlZEluZGV4KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2VsZWN0aW9uKGFuaW1hdGVQb3A6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzYyA9IHRoaXMuY3VycmVudFNjZW5hcmlvO1xuICAgIGlmICghc2MpIHJldHVybjtcblxuICAgIGNvbnN0IGNob2ljZSA9IHNjLndvcmRzW3RoaXMuc2VsZWN0ZWRJbmRleF07XG4gICAgY29uc3QgbWV0YSA9IExFVkVMX01FVEFbY2hvaWNlLmxldmVsXTtcblxuICAgIC8vIE1vdmUgc2xpZGVyIHRodW1iICgwLi40IC0+IDIlLi45OCUpXG4gICAgY29uc3QgcGN0ID0gKHRoaXMuc2VsZWN0ZWRJbmRleCAvIDQpICogMTAwO1xuICAgIHRoaXMuc2xpZGVyVGh1bWIuc3R5bGUubGVmdCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLnNsaWRlclRodW1iLnN0eWxlLmJvcmRlckNvbG9yID0gbWV0YS5jb2xvcjtcbiAgICB0aGlzLnNsaWRlclpvbmUuc2V0QXR0cmlidXRlKCdhcmlhLXZhbHVlbm93JywgU3RyaW5nKGNob2ljZS5sZXZlbCkpO1xuXG4gICAgdGhpcy50aGVybW9SZWFkb3V0LnRleHRDb250ZW50ID0gbWV0YS5sYWJlbDtcbiAgICB0aGlzLnRoZXJtb1JlYWRvdXQuc3R5bGUuY29sb3IgPSBtZXRhLmNvbG9yO1xuICAgIHRoaXMudGhlcm1vUmVhZG91dC5zdHlsZS5ib3JkZXJDb2xvciA9IG1ldGEuY29sb3I7XG4gICAgdGhpcy5hdmF0YXJNb29kLnRleHRDb250ZW50ID0gbWV0YS5tb29kO1xuXG4gICAgLy8gVXBkYXRlIGxpdmUgaGVhZGxpbmUgcHJvb2ZcbiAgICBjb25zdCB3b3JkU3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICB3b3JkU3Bhbi5jbGFzc05hbWUgPSBgaGVhZGxpbmUtd29yZCAke21ldGEuY3NzQ2xhc3N9JHthbmltYXRlUG9wID8gJyBwb3AnIDogJyd9YDtcbiAgICB3b3JkU3Bhbi50ZXh0Q29udGVudCA9IGNob2ljZS53b3JkO1xuXG4gICAgdGhpcy5wcm9vZkhlYWRsaW5lLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMucHJvb2ZIZWFkbGluZS5hcHBlbmQoXG4gICAgICBkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShgJHtzYy5oZWFkbGluZUJlZm9yZX0gYCksXG4gICAgICB3b3JkU3BhbixcbiAgICAgIGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKGAgJHtzYy5oZWFkbGluZUFmdGVyfWApXG4gICAgKTtcblxuICAgIGlmIChhbmltYXRlUG9wKSB7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB3b3JkU3Bhbi5jbGFzc0xpc3QucmVtb3ZlKCdwb3AnKSwgMTUwKTtcbiAgICB9XG5cbiAgICB0aGlzLnByb29mTnVhbmNlLnRleHRDb250ZW50ID0gYE51YW5jZTogJHtjaG9pY2UubnVhbmNlfWA7XG5cbiAgICAvLyBIaWdobGlnaHQgYWN0aXZlIHdvcmQgc3RvcCBidXR0b25cbiAgICBjb25zdCBidXR0b25zID0gdGhpcy53b3JkU3RvcHNFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLndvcmQtc3RvcC1idG4nKTtcbiAgICBidXR0b25zLmZvckVhY2goKGJ0biwgaWR4KSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWR4ID09PSB0aGlzLnNlbGVjdGVkSW5kZXgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZUNob2ljZShsZXZlbDogQ29ubm90YXRpb25MZXZlbCwgdGFyZ2V0OiBUb25lQ2F0ZWdvcnkpOiB7IGhpdDogYm9vbGVhbjsgZXhhY3RQZWFrOiBib29sZWFuIH0ge1xuICAgIGlmICh0YXJnZXQgPT09ICdwb3NpdGl2ZScpIHtcbiAgICAgIHJldHVybiB7IGhpdDogbGV2ZWwgPj0gMSwgZXhhY3RQZWFrOiBsZXZlbCA9PT0gMiB9O1xuICAgIH1cbiAgICBpZiAodGFyZ2V0ID09PSAnbmVnYXRpdmUnKSB7XG4gICAgICByZXR1cm4geyBoaXQ6IGxldmVsIDw9IC0xLCBleGFjdFBlYWs6IGxldmVsID09PSAtMiB9O1xuICAgIH1cbiAgICByZXR1cm4geyBoaXQ6IGxldmVsID09PSAwLCBleGFjdFBlYWs6IGxldmVsID09PSAwIH07XG4gIH1cblxuICBwdWJsaWMgcHVibGlzaCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnJvdW5kUmVzb2x2ZWQpIHJldHVybjtcbiAgICBjb25zdCBzYyA9IHRoaXMuY3VycmVudFNjZW5hcmlvO1xuICAgIGlmICghc2MpIHJldHVybjtcblxuICAgIHRoaXMucm91bmRSZXNvbHZlZCA9IHRydWU7XG4gICAgY29uc3QgY2hvaWNlID0gc2Mud29yZHNbdGhpcy5zZWxlY3RlZEluZGV4XTtcbiAgICBjb25zdCB7IGhpdCwgZXhhY3RQZWFrIH0gPSB0aGlzLmV2YWx1YXRlQ2hvaWNlKGNob2ljZS5sZXZlbCwgc2MuYnJpZWZUeXBlKTtcblxuICAgIGxldCB0cnVzdERlbHRhID0gMDtcbiAgICBsZXQgY2lyY0RlbHRhID0gMDtcbiAgICBsZXQgc2NvcmVEZWx0YSA9IDA7XG4gICAgbGV0IGV4cGxhbmF0aW9uID0gJyc7XG5cbiAgICBpZiAoaGl0KSB7XG4gICAgICB0aGlzLmhpdHMgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcbiAgICAgIHRydXN0RGVsdGEgPSBNYXRoLm1pbigxMDAgLSB0aGlzLnRydXN0LCA1KTtcbiAgICAgIGNpcmNEZWx0YSA9IChleGFjdFBlYWsgPyA4NTAwIDogNjAwMCkgKyAodGhpcy5zdHJlYWsgLSAxKSAqIDEwMDA7XG4gICAgICBzY29yZURlbHRhID0gKGV4YWN0UGVhayA/IDE1MCA6IDExMCkgKyAodGhpcy5zdHJlYWsgLSAxKSAqIDI1O1xuXG4gICAgICB0aGlzLnRydXN0ID0gTWF0aC5taW4oMTAwLCB0aGlzLnRydXN0ICsgNSk7XG4gICAgICB0aGlzLmNpcmN1bGF0aW9uICs9IGNpcmNEZWx0YTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gc2NvcmVEZWx0YTtcblxuICAgICAgZXhwbGFuYXRpb24gPSBleGFjdFBlYWtcbiAgICAgICAgPyBgU3BvdC1vbiEgXCIke2Nob2ljZS53b3JkfVwiIGhpdHMgdGhlIGlkZWFsICR7c2MuYnJpZWZUeXBlfSBjb25ub3RhdGlvbiBmb3IgYSAke3NjLmJyaWVmVGl0bGV9ICgrJHtjaXJjRGVsdGEudG9Mb2NhbGVTdHJpbmcoKX0gcmVhZGVycykuYFxuICAgICAgICA6IGBOaWNlIGZpdCEgXCIke2Nob2ljZS53b3JkfVwiIG1hdGNoZXMgdGhlICR7c2MuYnJpZWZUaXRsZX0gdG9uZSB3aGlsZSBwcmVzZXJ2aW5nIHRoZSBjb3JlIGZhY3QgKCske2NpcmNEZWx0YS50b0xvY2FsZVN0cmluZygpfSByZWFkZXJzKS5gO1xuICAgICAgdGhpcy5hdmF0YXJNb29kLnRleHRDb250ZW50ID0gZXhhY3RQZWFrID8gJ0Zyb250LXBhZ2UgZ29sZCEnIDogJ1NvbGlkIGNhbGlicmF0aW9uISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRydXN0RGVsdGEgPSAtMjU7XG4gICAgICBjaXJjRGVsdGEgPSAtOTAwMDtcbiAgICAgIHNjb3JlRGVsdGEgPSAwO1xuXG4gICAgICB0aGlzLnRydXN0ID0gTWF0aC5tYXgoMCwgdGhpcy50cnVzdCAtIDI1KTtcbiAgICAgIHRoaXMuY2lyY3VsYXRpb24gPSBNYXRoLm1heCg1MDAwLCB0aGlzLmNpcmN1bGF0aW9uIC0gOTAwMCk7XG5cbiAgICAgIGNvbnN0IHN1Z2dlc3RlZCA9XG4gICAgICAgIHNjLmJyaWVmVHlwZSA9PT0gJ3Bvc2l0aXZlJ1xuICAgICAgICAgID8gYFwiJHtzYy53b3Jkc1szXS53b3JkfVwiIG9yIFwiJHtzYy53b3Jkc1s0XS53b3JkfVwiYFxuICAgICAgICAgIDogc2MuYnJpZWZUeXBlID09PSAnbmVnYXRpdmUnXG4gICAgICAgICAgICA/IGBcIiR7c2Mud29yZHNbMF0ud29yZH1cIiBvciBcIiR7c2Mud29yZHNbMV0ud29yZH1cImBcbiAgICAgICAgICAgIDogYFwiJHtzYy53b3Jkc1syXS53b3JkfVwiYDtcblxuICAgICAgY29uc3QgYWN0dWFsVG9uZSA9XG4gICAgICAgIGNob2ljZS5sZXZlbCA+IDAgPyAncG9zaXRpdmUnIDogY2hvaWNlLmxldmVsIDwgMCA/ICduZWdhdGl2ZScgOiAnbmV1dHJhbCc7XG5cbiAgICAgIGV4cGxhbmF0aW9uID0gYFRvbmUgbWlzbWF0Y2ghIFwiJHtjaG9pY2Uud29yZH1cIiBmZWVscyAke2FjdHVhbFRvbmV9LCB3aGljaCBjbGFzaGVzIHdpdGggYSAke3NjLmJyaWVmVGl0bGV9LiBUcnkgJHtzdWdnZXN0ZWR9LiAoLTI1JSBUcnVzdClgO1xuICAgICAgdGhpcy5hdmF0YXJNb29kLnRleHRDb250ZW50ID0gJ1JlYWRlciBiYWNrbGFzaCEnO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc3VsdDogUHVibGlzaFJlc3VsdCA9IHtcbiAgICAgIGhpdCxcbiAgICAgIGV4YWN0UGVhayxcbiAgICAgIGNob3NlbldvcmQ6IGNob2ljZSxcbiAgICAgIHRhcmdldFRvbmU6IHNjLmJyaWVmVHlwZSxcbiAgICAgIHRydXN0RGVsdGEsXG4gICAgICBjaXJjRGVsdGEsXG4gICAgICBzY29yZURlbHRhLFxuICAgICAgZXhwbGFuYXRpb24sXG4gICAgfTtcblxuICAgIHBsYXlQdWJsaXNoRmVlZGJhY2soaGl0KTtcbiAgICBkZXNrQnVzLmVtaXQoJ2hlYWRsaW5lOnB1Ymxpc2gnLCByZXN1bHQpO1xuXG4gICAgY29uc3Qgc3RhbXBUZXh0ID0gaGl0ID8gKGV4YWN0UGVhayA/ICdQRVJGRUNUIScgOiAnUFVCTElTSEVEJykgOiAnQkFDS0xBU0ghJztcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInN0YW1wLXBpbGxcIj4ke3N0YW1wVGV4dH08L3NwYW4+PHNwYW4+JHtleHBsYW5hdGlvbn08L3NwYW4+YDtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1iYW5uZXIgJHtoaXQgPyAnaGl0JyA6ICdtaXNzJ31gO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICBjb25zdCBzaGlmdEVuZGVkID0gdGhpcy50cnVzdCA8PSAwIHx8IHRoaXMucm91bmRJbmRleCA+PSB0aGlzLmRlY2subGVuZ3RoIC0gMTtcbiAgICB0aGlzLmJ0blB1Ymxpc2gudGV4dENvbnRlbnQgPSBzaGlmdEVuZGVkID8gJ1ZpZXcgU2hpZnQgUmVwb3J0IFx1MjE5MicgOiAnTmV4dCBCcmllZiBcdTIxOTInO1xuICAgIHRoaXMuYnRuUHVibGlzaC5jbGFzc0xpc3QuYWRkKCduZXh0LW1vZGUnKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0Um91bmQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMucm91bmRSZXNvbHZlZCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMudHJ1c3QgPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hTaGlmdCgnZmFpbGVkJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucm91bmRJbmRleCA+PSB0aGlzLmRlY2subGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5maW5pc2hTaGlmdCgnY29tcGxldGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJvdW5kSW5kZXggKz0gMTtcbiAgICBwbGF5VHlwZXdyaXRlckNsaWNrKDApO1xuICAgIHRoaXMubG9hZEN1cnJlbnRSb3VuZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hTaGlmdChvdXRjb21lOiAnY29tcGxldGUnIHwgJ2ZhaWxlZCcpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zaGlmdE91dGNvbWUgPSBvdXRjb21lO1xuXG4gICAgdGhpcy5kZXNrU3RhZ2UuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBhY2N1cmFjeSA9IHRoaXMuaGl0cyAvIE1hdGgubWF4KDEsIHRoaXMucm91bmRJbmRleCArIDEpO1xuICAgIGxldCBncmFkZSA9ICdDJztcbiAgICBpZiAob3V0Y29tZSA9PT0gJ2ZhaWxlZCcpIHtcbiAgICAgIGdyYWRlID0gJ0YnO1xuICAgIH0gZWxzZSBpZiAoYWNjdXJhY3kgPj0gMC45ICYmIHRoaXMudHJ1c3QgPj0gODUpIHtcbiAgICAgIGdyYWRlID0gJ1MnO1xuICAgIH0gZWxzZSBpZiAoYWNjdXJhY3kgPj0gMC43NSkge1xuICAgICAgZ3JhZGUgPSAnQSc7XG4gICAgfSBlbHNlIGlmIChhY2N1cmFjeSA+PSAwLjUpIHtcbiAgICAgIGdyYWRlID0gJ0InO1xuICAgIH1cblxuICAgIHRoaXMuc3VtbWFyeUtpY2tlci50ZXh0Q29udGVudCA9XG4gICAgICBvdXRjb21lID09PSAnY29tcGxldGUnID8gJ0VkaXRvcmlhbCBTaGlmdCBDb21wbGV0ZScgOiAnUHVibGljIFRydXN0IENvbGxhcHNlZCc7XG4gICAgdGhpcy5zdW1tYXJ5R3JhZGUudGV4dENvbnRlbnQgPSBncmFkZTtcbiAgICB0aGlzLnN1bW1hcnlUaXRsZS50ZXh0Q29udGVudCA9XG4gICAgICBvdXRjb21lID09PSAnY29tcGxldGUnID8gJ0VkaXRpb24gU2VudCB0byBQcmVzcyEnIDogJ1ByZXNzZXMgSGFsdGVkISc7XG4gICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgb3V0Y29tZSA9PT0gJ2NvbXBsZXRlJ1xuICAgICAgICA/ICdZb3VyIGNvbm5vdGF0aW9uIGNhbGlicmF0aW9uIGtlcHQgcmVhZGVycyBlbmdhZ2VkIGFuZCBldmVyeSBicmllZiBvbiB0YXJnZXQuJ1xuICAgICAgICA6ICdUb28gbWFueSB0b25lIG1pc21hdGNoZXMgZXJvZGVkIHB1YmxpYyB0cnVzdC4gUmVjYWxpYnJhdGUgeW91ciBjb25ub3RhdGlvbiBtZXRlciBhbmQgdHJ5IGFub3RoZXIgc2hpZnQhJztcblxuICAgIHRoaXMuc3VtVHJ1c3QudGV4dENvbnRlbnQgPSBgJHt0aGlzLnRydXN0fSVgO1xuICAgIHRoaXMuc3VtQ2lyYy50ZXh0Q29udGVudCA9IHRoaXMuY2lyY3VsYXRpb24udG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLnN1bUFjYy50ZXh0Q29udGVudCA9IGAke3RoaXMuaGl0c30gLyAke3RoaXMucm91bmRJbmRleCArIDF9YDtcbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gdGhpcy5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuXG4gICAgaWYgKG91dGNvbWUgPT09ICdjb21wbGV0ZScpIHtcbiAgICAgIHBsYXlTaGlmdENvbXBsZXRlKCk7XG4gICAgfVxuXG4gICAgZGVza0J1cy5lbWl0KCdzaGlmdDplbmQnLCBvdXRjb21lKTtcbiAgICBkZXNrQnVzLmVtaXQoJ3NjcmVlbjpjaGFuZ2UnLCAnZ2FtZW92ZXInKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkUm91bmQudGV4dENvbnRlbnQgPSBgJHtNYXRoLm1pbih0aGlzLnJvdW5kSW5kZXggKyAxLCBUT1RBTF9ST1VORFMpfSAvICR7VE9UQUxfUk9VTkRTfWA7XG4gICAgdGhpcy5odWRUcnVzdC50ZXh0Q29udGVudCA9IGAke3RoaXMudHJ1c3R9JWA7XG4gICAgdGhpcy5odWRUcnVzdEJhci5zdHlsZS53aWR0aCA9IGAke3RoaXMudHJ1c3R9JWA7XG4gICAgdGhpcy5odWRUcnVzdEJhci5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPVxuICAgICAgdGhpcy50cnVzdCA+PSA3MCA/ICcjMTBiOTgxJyA6IHRoaXMudHJ1c3QgPj0gNDAgPyAnI2Y1OWUwYicgOiAnI2VmNDQ0NCc7XG4gICAgdGhpcy5odWRDaXJjLnRleHRDb250ZW50ID0gdGhpcy5jaXJjdWxhdGlvbi50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSB0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcGF1c2VkO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzYyA9IHRoaXMuY3VycmVudFNjZW5hcmlvO1xuICAgIGNvbnN0IGNob2ljZSA9IHNjID8gc2Mud29yZHNbdGhpcy5zZWxlY3RlZEluZGV4XSA6IG51bGw7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy50cnVzdCAvIDI1KSxcbiAgICAgIHRydXN0OiB0aGlzLnRydXN0LFxuICAgICAgY2lyY3VsYXRpb246IHRoaXMuY2lyY3VsYXRpb24sXG4gICAgICByb3VuZDogdGhpcy5yb3VuZEluZGV4ICsgMSxcbiAgICAgIHRvdGFsUm91bmRzOiBUT1RBTF9ST1VORFMsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgaGl0czogdGhpcy5oaXRzLFxuICAgICAgc2VsZWN0ZWRJbmRleDogdGhpcy5zZWxlY3RlZEluZGV4LFxuICAgICAgc2VsZWN0ZWRMZXZlbDogY2hvaWNlID8gY2hvaWNlLmxldmVsIDogMCxcbiAgICAgIHJvdW5kUmVzb2x2ZWQ6IHRoaXMucm91bmRSZXNvbHZlZCxcbiAgICAgIHNoaWZ0T3V0Y29tZTogdGhpcy5zaGlmdE91dGNvbWUsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgc2VsZWN0ZWRXb3JkOiBjaG9pY2UgPyBjaG9pY2Uud29yZCA6ICcnLFxuICAgICAgICB0YXJnZXRUb25lOiBzYyA/IHNjLmJyaWVmVHlwZSA6IG51bGwsXG4gICAgICAgIG11dGVkOiBpc011dGVkKCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FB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LFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsV0FBVztBQUFBLElBQ3JCO0FBRUEsVUFBTSxhQUFhLElBQUksZUFBQUEsUUFBTyxLQUFLLE1BQU07QUFHekMsZUFBVyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQ3BDLFlBQU0sU0FBUyxXQUFXO0FBQzFCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQUEsUUFDbkIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFHRCxVQUFNLFdBQVcsTUFBTTtBQUNyQixhQUFPLFlBQVk7QUFDbkIsNEJBQXNCLFFBQVE7QUFBQSxJQUNoQztBQUNBLDBCQUFzQixRQUFRO0FBRzlCLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxPQUFPLFlBQVk7QUFBQSxNQUM1QjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sT0FBUSxVQUFVLE1BQVE7QUFDaEMsY0FBTSxRQUFRLFdBQVcsTUFBTSxTQUFTLGFBQWE7QUFDckQsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFPLFNBQVMsWUFBWSxJQUFJLEdBQUcsSUFBSTtBQUFBLFFBQ3pDO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGVBQU8sVUFBVSxJQUFJO0FBQ3JCLG1CQUFXLE1BQU0sTUFBTSxhQUFhO0FBQUEsTUFDdEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxlQUFPLFVBQVUsS0FBSztBQUN0QixtQkFBVyxNQUFNLE9BQU8sYUFBYTtBQUFBLE1BQ3ZDO0FBQUEsTUFDQSxhQUFhO0FBQ1gsZUFBTyxXQUFXO0FBQUEsTUFDcEI7QUFBQSxNQUNBLFlBQVksT0FBZTtBQUN6QixlQUFPLFlBQVksS0FBSztBQUFBLE1BQzFCO0FBQUEsTUFDQSxVQUFVO0FBQ1IsZUFBTyxRQUFRO0FBQUEsTUFDakI7QUFBQSxNQUNBLFlBQVk7QUFDVixlQUFPLFVBQVU7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgImxvYWRlZCIsICJQaGFzZXIiXQp9Cg==
