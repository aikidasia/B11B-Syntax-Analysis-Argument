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
    bgm: "assets/audio/rehearsal_bgm.mp3",
    applause: "assets/audio/applause.mp3",
    pencil: "assets/audio/pencil_scratch.wav",
    page: "assets/audio/page_turn.wav",
    unlock: "assets/audio/subtext_unlock.wav",
    confused: "assets/audio/actor_confused.wav",
    beat: "assets/audio/runthrough_beat.wav",
    swell: "assets/audio/curtain_swell.wav"
  };
  var TheaterAudio = class {
    manager;
    loadingStarted = false;
    ready = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "between_the_lines_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async unlockAndStart() {
      try {
        await this.manager.unlock();
        if (!this.loadingStarted) {
          this.loadingStarted = true;
          await this.manager.load(TRACKS);
          this.ready = true;
        }
        if (this.ready && !this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    playPencil() {
      if (!this.ready) return;
      this.manager.playSfx("pencil", { volume: 0.65, jitter: 0.08 });
    }
    playPageTurn() {
      if (!this.ready) return;
      this.manager.playSfx("page", { volume: 0.7, jitter: 0.05 });
    }
    playUnlock() {
      if (!this.ready) return;
      this.manager.playSfx("unlock", { volume: 0.78 });
    }
    playConfused() {
      if (!this.ready) return;
      this.manager.playSfx("confused", { volume: 0.72 });
    }
    playRunThroughBeat(pitchBoost = 0) {
      if (!this.ready) return;
      this.manager.playSfx("beat", { volume: 0.75, rate: 1 + pitchBoost * 0.1 });
    }
    playApplause() {
      if (!this.ready) return;
      this.manager.playSfx("swell", { volume: 0.6 });
      this.manager.playSfx("applause", { volume: 0.8 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data/scenes.ts
  var ACTORS = {
    clara: {
      id: "clara",
      name: "Clara Vance",
      role: "Lead Actress & Playwright",
      sheetPath: "assets/sprites/clara_sheet_4x1.png",
      accentColor: "#d98a6c"
    },
    julian: {
      id: "julian",
      name: "Julian Brooks",
      role: "Ambitious Understudy",
      sheetPath: "assets/sprites/julian_sheet_4x1.png",
      accentColor: "#7ea8be"
    },
    eleanor: {
      id: "eleanor",
      name: "Eleanor Vance",
      role: "Estate Matriarch",
      sheetPath: "assets/sprites/eleanor_sheet_4x1.png",
      accentColor: "#7eb896"
    },
    arthur: {
      id: "arthur",
      name: "Arthur Mercer",
      role: "Estranged Brother & Producer",
      sheetPath: "assets/sprites/arthur_sheet_4x1.png",
      accentColor: "#d4a85c"
    }
  };
  var SCENES = [
    {
      id: "act_1",
      actLabel: "ACT I",
      title: "The Understudy\u2019s Cue",
      setting: "Backstage Wings \xB7 Twenty Minutes to Curtain",
      premise: "Clara\u2019s voice cracked during dress rehearsal. She just caught her understudy, Julian, quietly running her entrance blocking with the stage manager.",
      leftActor: "clara",
      rightActor: "julian",
      spotlightTint: "#f2b866",
      beats: [
        {
          id: "a1_b1",
          beatNumber: 1,
          speaker: "clara",
          listener: "julian",
          priorContext: "Clara steps out of the shadows holding her marked-up script as Julian freezes on her stage mark.",
          spokenLine: "\u201COh, I\u2019m *thrilled* you took the liberty of rehearsing my entrance.\u201D",
          clueHint: "Notice the sharp italics on \u201Cthrilled\u201D right after catching him on her mark\u2014politeness masking territory defense.",
          motives: [
            {
              id: "a1_b1_m1",
              text: "She is genuinely relieved Julian offered to help lighten her workload.",
              isCorrect: false
            },
            {
              id: "a1_b1_m2",
              text: "She feels threatened and furious that he is trying to claim her role.",
              isCorrect: true
            },
            {
              id: "a1_b1_m3",
              text: "She forgot the blocking herself and hopes he will teach it to her.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a1_b1_d1",
              text: "[forced smile, taps script sharply against palm]",
              isCorrect: true
            },
            {
              id: "a1_b1_d2",
              text: "[beams warmly, steps forward for a grateful hug]",
              isCorrect: false
            },
            {
              id: "a1_b1_d3",
              text: "[shrugs casually, wanders off toward the prop table]",
              isCorrect: false
            }
          ],
          directorInsight: "Sarcastic praise paired with a tight, controlled smile reveals Clara\u2019s territorial warning without losing her composure.",
          actorDelivery: "\u201CAh\u2014ice beneath the velvet! Watch how that smile cuts.\u201D",
          confusedReaction: "\u201CWait\u2014should I play that sincerely? It feels flat with that cue\u2026\u201D",
          runThroughWords: ["Freeze", "Smile", "Strike"]
        },
        {
          id: "a1_b2",
          beatNumber: 2,
          speaker: "julian",
          listener: "clara",
          priorContext: "Julian lowers the prompt book, keeping his tone smooth while glancing toward the stage manager\u2019s desk.",
          spokenLine: "\u201CI only practiced your lines... in case your voice needed *rest*.\u201D",
          clueHint: "The trailing pause before \u201Cin case\u201D and emphasis on \u201Crest\u201D subtly remind her of her vocal slip.",
          motives: [
            {
              id: "a1_b2_m1",
              text: "He is masking his ambition behind fake concern to unsettle her confidence.",
              isCorrect: true
            },
            {
              id: "a1_b2_m2",
              text: "He is terrified of going on stage and begs her not to step down.",
              isCorrect: false
            },
            {
              id: "a1_b2_m3",
              text: "He honestly did not realize Clara was still cast in the lead role.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a1_b2_d1",
              text: "[drops script in panic, stammers an apology]",
              isCorrect: false
            },
            {
              id: "a1_b2_d2",
              text: "[smooth half-smile, pauses deliberately before \u201Crest\u201D]",
              isCorrect: true
            },
            {
              id: "a1_b2_d3",
              text: "[shouts angrily across the empty wings]",
              isCorrect: false
            }
          ],
          directorInsight: "A calculated pause turns \u201Cconcern\u201D into a barbed reminder\u2014classic indirect characterization of quiet ambition.",
          actorDelivery: "\u201CYes! Soft concern on the surface, steel underneath.\u201D",
          confusedReaction: "\u201CHmm, that rhythm makes me sound guilty instead of calculating\u2026\u201D",
          runThroughWords: ["Wait", "Soften", "Edge"]
        },
        {
          id: "a1_b3",
          beatNumber: 3,
          speaker: "clara",
          listener: "julian",
          priorContext: "Julian gestures toward a bouquet of white lilies left at the edge of her dressing mirror.",
          spokenLine: "\u201CNo, really\u2014keep the flowers. You clearly *earned* them.\u201D",
          clueHint: "Refusing the gift while stressing \u201Cearned\u201D exposes her suspicion that he orchestrated the moment.",
          motives: [
            {
              id: "a1_b3_m1",
              text: "She is allergic to lilies and politely asks him to dispose of them.",
              isCorrect: false
            },
            {
              id: "a1_b3_m2",
              text: "She is proudly congratulating him on a promotion she supports.",
              isCorrect: false
            },
            {
              id: "a1_b3_m3",
              text: "She refuses to accept hollow flattery from someone hoping she fails.",
              isCorrect: true
            }
          ],
          stageDirections: [
            {
              id: "a1_b3_d1",
              text: "[avoids eye contact, pushes bouquet back with one finger]",
              isCorrect: true
            },
            {
              id: "a1_b3_d2",
              text: "[inhales the flowers deeply with a joyful sigh]",
              isCorrect: false
            },
            {
              id: "a1_b3_d3",
              text: "[laughs loudly and tosses petals into the air]",
              isCorrect: false
            }
          ],
          directorInsight: "Physical distance\u2014pushing the gift away with a single finger\u2014lets the audience feel her rejection before the words land.",
          actorDelivery: "\u201CThat little push says everything she refuses to shout.\u201D",
          confusedReaction: "\u201CI\u2019m losing Clara\u2019s poise here\u2014let me check her true intent.\u201D",
          runThroughWords: ["Glance", "Push", "Hold"]
        },
        {
          id: "a1_b4",
          beatNumber: 4,
          speaker: "julian",
          listener: "clara",
          priorContext: "The five-minute warning bell chimes overhead. Neither actor moves from the taped center mark.",
          spokenLine: "\u201CWell\u2014someone has to make sure the curtain goes up *tonight*.\u201D",
          clueHint: "The dash signals him dropping the polite facade; he is staking his claim under pressure.",
          motives: [
            {
              id: "a1_b4_m1",
              text: "He is worried the stagehands forgot how to operate the curtain rope.",
              isCorrect: false
            },
            {
              id: "a1_b4_m2",
              text: "He drops the polite act to challenge her directly for the spotlight.",
              isCorrect: true
            },
            {
              id: "a1_b4_m3",
              text: "He wants to cancel opening night so everyone can go home early.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a1_b4_d1",
              text: "[bows deeply and retreats behind the velvet curtain]",
              isCorrect: false
            },
            {
              id: "a1_b4_d2",
              text: "[steps into her spotlight, holds her gaze without blinking]",
              isCorrect: true
            },
            {
              id: "a1_b4_d3",
              text: "[checks his wristwatch nervously and hurries out]",
              isCorrect: false
            }
          ],
          directorInsight: "Stepping directly into her light turns spoken justification into an unmistakable power grab.",
          actorDelivery: "\u201CElectric! You can hear the whole stage hold its breath.\u201D",
          confusedReaction: "\u201CIf I step away there, the tension evaporates completely\u2026\u201D",
          runThroughWords: ["Chime", "Step", "Lock"]
        }
      ]
    },
    {
      id: "act_2",
      actLabel: "ACT II",
      title: "The Silver Heirloom",
      setting: "Candlelit Dining Room \xB7 Eve of Estate Probate",
      premise: "After three years without a letter, Arthur arrived unannounced at Eleanor\u2019s dinner table\u2014just twelve hours before the family estate deed is settled.",
      leftActor: "eleanor",
      rightActor: "arthur",
      spotlightTint: "#d8b47c",
      beats: [
        {
          id: "a2_b1",
          beatNumber: 1,
          speaker: "eleanor",
          listener: "arthur",
          priorContext: "Eleanor sets down the silver ladle with immaculate precision; Arthur\u2019s chair has been empty for three winters.",
          spokenLine: "\u201CThree years away, and you choose *tonight* to miss my roast.\u201D",
          clueHint: "She talks about dinner, yet her timing cue (\u201Ctonight\u201D) points straight to tomorrow\u2019s estate hearing.",
          motives: [
            {
              id: "a2_b1_m1",
              text: "She is hurt by his silence and suspects he returned only for the estate.",
              isCorrect: true
            },
            {
              id: "a2_b1_m2",
              text: "She is genuinely proud that he remembered her favorite recipe.",
              isCorrect: false
            },
            {
              id: "a2_b1_m3",
              text: "She is annoyed because she only cooked enough food for one person.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a2_b1_d1",
              text: "[sets ladle down with a crisp clink, keeps eyes on her plate]",
              isCorrect: true
            },
            {
              id: "a2_b1_d2",
              text: "[claps joyfully and pours him a generous glass]",
              isCorrect: false
            },
            {
              id: "a2_b1_d3",
              text: "[yawns loudly and stretches back in her chair]",
              isCorrect: false
            }
          ],
          directorInsight: "Controlled table manners and a single sharp clink convey years of wounded pride far louder than yelling.",
          actorDelivery: "\u201COh, that quiet clink of silver\u2014chills!\u201D",
          confusedReaction: "\u201CWait, Eleanor wouldn\u2019t react so lightly after three years\u2026\u201D",
          runThroughWords: ["Pour", "Clink", "Still"]
        },
        {
          id: "a2_b2",
          beatNumber: 2,
          speaker: "arthur",
          listener: "eleanor",
          priorContext: "Arthur folds and unfolds his linen napkin beside an untouched glass of water.",
          spokenLine: "\u201CI didn\u2019t come for the house, Eleanor. I just... *drove past* the gate.\u201D",
          clueHint: "The hesitant ellipsis before \u201Cdrove past\u201D reveals a rehearsed excuse colliding with real guilt.",
          motives: [
            {
              id: "a2_b2_m1",
              text: "His car genuinely broke down outside the driveway by pure coincidence.",
              isCorrect: false
            },
            {
              id: "a2_b2_m2",
              text: "He feels guilty for staying away and is hiding both shame and desperation.",
              isCorrect: true
            },
            {
              id: "a2_b2_m3",
              text: "He wants to brag about how successful his life has been away from home.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a2_b2_d1",
              text: "[folds napkin nervously, glances away on the pause]",
              isCorrect: true
            },
            {
              id: "a2_b2_d2",
              text: "[slams fist on the table and demands the keys]",
              isCorrect: false
            },
            {
              id: "a2_b2_d3",
              text: "[winks playfully and leans back whistling]",
              isCorrect: false
            }
          ],
          directorInsight: "Restless hands and an averted gaze on the ellipsis let the audience see the crack in his casual story.",
          actorDelivery: "\u201CGot it\u2014he wants to sound casual, yet his hands betray him.\u201D",
          confusedReaction: "\u201CThat cue feels too bold\u2014Arthur\u2019s trying to dodge the truth.\u201D",
          runThroughWords: ["Fold", "Pause", "Glance"]
        },
        {
          id: "a2_b3",
          beatNumber: 3,
          speaker: "eleanor",
          listener: "arthur",
          priorContext: "A grandfather clock ticks in the silence. Eleanor touches the antique brooch at her collar.",
          spokenLine: "\u201CFunny how the gate only opens when the *lawyers* call.\u201D",
          clueHint: "\u201CFunny\u201D is ironic understatement\u2014she is quietly confronting his pattern of convenience.",
          motives: [
            {
              id: "a2_b3_m1",
              text: "She is making a lighthearted joke about the rusty iron hinges.",
              isCorrect: false
            },
            {
              id: "a2_b3_m2",
              text: "She is calling out his opportunism while guarding her deeper loneliness.",
              isCorrect: true
            },
            {
              id: "a2_b3_m3",
              text: "She forgot the lawyers\u2019 phone number and wants Arthur to remind her.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a2_b3_d1",
              text: "[chuckles warmly and pats his shoulder]",
              isCorrect: false
            },
            {
              id: "a2_b3_d2",
              text: "[long pause before speaking, voice quiet and razor-steady]",
              isCorrect: true
            },
            {
              id: "a2_b3_d3",
              text: "[stands up abruptly and runs out of the dining room]",
              isCorrect: false
            }
          ],
          directorInsight: "Letting the silence stretch before delivering a quiet, steady line gives Eleanor devastating emotional authority.",
          actorDelivery: "\u201CYes\u2014silence does half the work before I even speak.\u201D",
          confusedReaction: "\u201CHmm, that delivery undercuts the weight of her grief\u2026\u201D",
          runThroughWords: ["Tick", "Breathe", "Cut"]
        },
        {
          id: "a2_b4",
          beatNumber: 4,
          speaker: "arthur",
          listener: "eleanor",
          priorContext: "Arthur pushes his chair back half an inch, staring at his reflection in the polished silver.",
          spokenLine: "\u201CKeep the silver, then. It\u2019s the only thing here that *never forgives*.\u201D",
          clueHint: "He projects his accusation onto the silver, indirectly admitting he feels she will never forgive him.",
          motives: [
            {
              id: "a2_b4_m1",
              text: "He believes the silverware is cursed and refuses to touch it.",
              isCorrect: false
            },
            {
              id: "a2_b4_m2",
              text: "He is tired of polishing heirlooms and prefers modern plates.",
              isCorrect: false
            },
            {
              id: "a2_b4_m3",
              text: "He is really pleading to know if she can ever forgive him, not the silver.",
              isCorrect: true
            }
          ],
          stageDirections: [
            {
              id: "a2_b4_d1",
              text: "[voice drops to a raw whisper, meets her eyes at last]",
              isCorrect: true
            },
            {
              id: "a2_b4_d2",
              text: "[smirks smugly and pockets a silver spoon]",
              isCorrect: false
            },
            {
              id: "a2_b4_d3",
              text: "[shouts cheerfully as if offering a toast]",
              isCorrect: false
            }
          ],
          directorInsight: "Dropping the volume and finally meeting her gaze shifts the scene from armor to raw vulnerability.",
          actorDelivery: "\u201CThere it is\u2014the armor finally falls away.\u201D",
          confusedReaction: "\u201CWait, if I play that smugly, we lose the heart of the scene.\u201D",
          runThroughWords: ["Lower", "Look", "Reveal"]
        }
      ]
    },
    {
      id: "act_3",
      actLabel: "ACT III",
      title: "The Final Draft",
      setting: "Late-Night Studio \xB7 Night Before Press Preview",
      premise: "Playwright Clara and producer Arthur\u2014once creative partners\u2014clash over the play\u2019s ending, which mirrors the night Arthur abandoned their first theater company.",
      leftActor: "clara",
      rightActor: "arthur",
      spotlightTint: "#e39b6d",
      beats: [
        {
          id: "a3_b1",
          beatNumber: 1,
          speaker: "arthur",
          listener: "clara",
          priorContext: "Arthur slides two red-inked manuscript pages back across the worktable beneath a single desk lamp.",
          spokenLine: "\u201CIt\u2019s a *brave* ending, Clara. Truly. Critics might just find it... abrupt.\u201D",
          clueHint: "Praising a draft as \u201Cbrave\u201D before blaming hypothetical \u201Ccritics\u201D is classic diplomatic deflection.",
          motives: [
            {
              id: "a3_b1_m1",
              text: "He genuinely adores the ending and wants to print extra copies.",
              isCorrect: false
            },
            {
              id: "a3_b1_m2",
              text: "He hates how closely the ending exposes his own past betrayal, so he blames critics.",
              isCorrect: true
            },
            {
              id: "a3_b1_m3",
              text: "He hasn\u2019t actually read the last two pages yet.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a3_b1_d1",
              text: "[slides pages away gently, clears throat before \u201Cabrupt\u201D]",
              isCorrect: true
            },
            {
              id: "a3_b1_d2",
              text: "[throws the script in the air celebrating]",
              isCorrect: false
            },
            {
              id: "a3_b1_d3",
              text: "[tears the manuscript in half without speaking]",
              isCorrect: false
            }
          ],
          directorInsight: "A polite throat-clear and sliding the pages away show Arthur trying to stay \u201Cprofessional\u201D while dodging personal truth.",
          actorDelivery: "\u201CSpot on\u2014hiding personal panic behind producer notes.\u201D",
          confusedReaction: "\u201CThat feels too blunt\u2014Arthur\u2019s trying to sound diplomatic here.\u201D",
          runThroughWords: ["Slide", "Clear", "Dodge"]
        },
        {
          id: "a3_b2",
          beatNumber: 2,
          speaker: "clara",
          listener: "arthur",
          priorContext: "Clara does not touch the red-marked pages. She caps her fountain pen slowly.",
          spokenLine: "\u201CYou mean *you* don\u2019t want the audience remembering who walked out.\u201D",
          clueHint: "Putting sharp weight on \u201Cyou\u201D strips away his shield of \u201Cthe critics\u201D and names the real wound.",
          motives: [
            {
              id: "a3_b2_m1",
              text: "She is asking Arthur to remind her which character exits in Act Three.",
              isCorrect: false
            },
            {
              id: "a3_b2_m2",
              text: "She sees straight through his critique and confronts him for abandoning them.",
              isCorrect: true
            },
            {
              id: "a3_b2_m3",
              text: "She worries the audience might leave the theater during intermission.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a3_b2_d1",
              text: "[giggles nervously and scribbles out the scene]",
              isCorrect: false
            },
            {
              id: "a3_b2_d2",
              text: "[caps pen with a crisp click, leans forward into the lamp light]",
              isCorrect: true
            },
            {
              id: "a3_b2_d3",
              text: "[turns her back and stares out the window silently]",
              isCorrect: false
            }
          ],
          directorInsight: "Leaning forward into the light physically reverses control of the room, punctuating her direct hit.",
          actorDelivery: "\u201CCrisp click of the pen\u2014and straight into the light. Love it.\u201D",
          confusedReaction: "\u201CWait, turning away weakens her confrontation right when she lands it.\u201D",
          runThroughWords: ["Cap", "Lean", "Name"]
        },
        {
          id: "a3_b3",
          beatNumber: 3,
          speaker: "arthur",
          listener: "clara",
          priorContext: "Arthur\u2019s jaw tightens. He straightens the neat stack of cue sheets twice.",
          spokenLine: "\u201CI cut those two pages to protect the *pacing*\u2014nothing else.\u201D",
          clueHint: "Adding \u201C\u2014nothing else\u201D unprompted is a classic defensive tell that it is about everything else.",
          motives: [
            {
              id: "a3_b3_m1",
              text: "He is insisting on a technical excuse to avoid admitting his guilt.",
              isCorrect: true
            },
            {
              id: "a3_b3_m2",
              text: "He is strictly concerned that the play runs two minutes too long.",
              isCorrect: false
            },
            {
              id: "a3_b3_m3",
              text: "He accidentally misplaced the pages and is too embarrassed to say so.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a3_b3_d1",
              text: "[taps stack of pages stiffly, speaks a beat too fast]",
              isCorrect: true
            },
            {
              id: "a3_b3_d2",
              text: "[nods serenely with a relaxed open smile]",
              isCorrect: false
            },
            {
              id: "a3_b3_d3",
              text: "[falls asleep leaning against the desk]",
              isCorrect: false
            }
          ],
          directorInsight: "Rushing the denial a fraction too fast betrays defensiveness\u2014the exact opposite of calm professionalism.",
          actorDelivery: "\u201CYes! That tiny rush gives the whole lie away.\u201D",
          confusedReaction: "\u201CIf I sound completely relaxed, the audience won\u2019t catch the cover-up.\u201D",
          runThroughWords: ["Tap", "Rush", "Guard"]
        },
        {
          id: "a3_b4",
          beatNumber: 4,
          speaker: "clara",
          listener: "arthur",
          priorContext: "Clara picks up the two red-inked pages and places them squarely back on top of the final script.",
          spokenLine: "\u201CThen leave them in. Let\u2019s see which of us *blinks* first.\u201D",
          clueHint: "Placing the pages back on top turns the script itself into a dare of honesty and resolve.",
          motives: [
            {
              id: "a3_b4_m1",
              text: "She is challenging him to a playful staring contest to relieve stress.",
              isCorrect: false
            },
            {
              id: "a3_b4_m2",
              text: "She refuses to soften the truth and dares him to face what he did.",
              isCorrect: true
            },
            {
              id: "a3_b4_m3",
              text: "She agrees to let him rewrite the entire play however he pleases.",
              isCorrect: false
            }
          ],
          stageDirections: [
            {
              id: "a3_b4_d1",
              text: "[places pages firmly on top, holds steady calm gaze]",
              isCorrect: true
            },
            {
              id: "a3_b4_d2",
              text: "[crumples the pages and drops them in the wastebasket]",
              isCorrect: false
            },
            {
              id: "a3_b4_d3",
              text: "[apologizes softly and backs toward the door]",
              isCorrect: false
            }
          ],
          directorInsight: "Calm stillness and placing the truth back on top of the script delivers a triumphant final curtain beat.",
          actorDelivery: "\u201CMagnificent\u2014quiet steel right to the blackout!\u201D",
          confusedReaction: "\u201CNo, Clara wouldn\u2019t back down on the final line of the play\u2026\u201D",
          runThroughWords: ["Place", "Steady", "Curtain"]
        }
      ]
    }
  ];

  // src/stageRenderer.ts
  var StageRenderer = class {
    canvas;
    ctx;
    bgImage = null;
    actorSheets = {};
    motes = [];
    sparkles = [];
    time = 0;
    width = 1280;
    height = 720;
    dpr = 1;
    visual = {
      leftActor: "clara",
      rightActor: "julian",
      activeSpeaker: "clara",
      leftExpr: 0,
      rightExpr: 0,
      spotlightTint: "#f2b866",
      thoughtGlow: 0,
      shakeTimer: 0,
      applauseMode: false,
      showCast: true
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = ctx;
      this.initDustMotes();
      this.loadImages();
      this.resize();
    }
    initDustMotes() {
      this.motes = [];
      for (let i = 0; i < 42; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random() * 0.72,
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -4e-3 - Math.random() * 8e-3,
          r: 1.1 + Math.random() * 2.2,
          alpha: 0.16 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    loadImages() {
      const bg = new Image();
      bg.src = "assets/backgrounds/theater_stage.png";
      bg.onload = () => {
        this.bgImage = bg;
      };
      Object.keys(ACTORS).forEach((id) => {
        const img = new Image();
        img.src = ACTORS[id].sheetPath;
        img.onload = () => {
          this.actorSheets[id] = img;
        };
      });
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      this.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    burstGoldSparkles(isLeftSpeaker, count = 26) {
      const cx = this.width * (isLeftSpeaker ? 0.24 : 0.76);
      const cy = this.height * 0.25;
      const palette = ["#ffd98a", "#f7b955", "#fff2cc", "#e59a54"];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 125;
        this.sparkles.push({
          x: cx + (Math.random() - 0.5) * 60,
          y: cy + (Math.random() - 0.5) * 35,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.7,
          size: 2 + Math.random() * 3.5,
          color: palette[i % palette.length]
        });
      }
    }
    burstApplauseConfetti() {
      const palette = ["#ffd98a", "#f0b254", "#d65d4f", "#fff3d6", "#e0a96d"];
      for (let i = 0; i < 48; i++) {
        this.sparkles.push({
          x: this.width * (0.1 + Math.random() * 0.8),
          y: -10 - Math.random() * 60,
          vx: (Math.random() - 0.5) * 42,
          vy: 55 + Math.random() * 90,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.4,
          size: 3 + Math.random() * 4,
          color: palette[i % palette.length]
        });
      }
    }
    triggerConfusionShake() {
      this.visual.shakeTimer = 0.36;
    }
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      this.time += safeDt;
      if (this.visual.shakeTimer > 0) {
        this.visual.shakeTimer = Math.max(0, this.visual.shakeTimer - safeDt);
      }
      for (const m of this.motes) {
        m.x += m.vx * safeDt + Math.sin(this.time * 0.7 + m.phase) * 2e-3 * safeDt;
        m.y += m.vy * safeDt;
        if (m.y < -0.05) {
          m.y = 0.72;
          m.x = 0.12 + Math.random() * 0.76;
        }
        if (m.x < 0) m.x = 1;
        if (m.x > 1) m.x = 0;
      }
      if (this.visual.applauseMode && Math.random() < safeDt * 14) {
        this.sparkles.push({
          x: this.width * (0.12 + Math.random() * 0.76),
          y: -6,
          vx: (Math.random() - 0.5) * 28,
          vy: 42 + Math.random() * 65,
          life: 0,
          maxLife: 2.4,
          size: 2.5 + Math.random() * 3,
          color: Math.random() > 0.3 ? "#ffd98a" : "#fff0c2"
        });
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life += safeDt;
        s.x += s.vx * safeDt;
        s.y += s.vy * safeDt;
        s.vy += 45 * safeDt;
        if (s.life >= s.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.save();
      if (this.visual.shakeTimer > 0) {
        const intensity = this.visual.shakeTimer / 0.36 * 5;
        ctx.translate(
          Math.sin(this.time * 65) * intensity,
          Math.cos(this.time * 52) * intensity * 0.5
        );
      }
      ctx.fillStyle = "#120c0d";
      ctx.fillRect(0, 0, w, h);
      if (this.bgImage && this.bgImage.complete && this.bgImage.naturalWidth > 0) {
        const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w;
        let drawH = h;
        let offsetX = 0;
        let offsetY = 0;
        if (canvasAspect > imgAspect) {
          drawW = w;
          drawH = w / imgAspect;
          offsetY = (h - drawH) * 0.32;
        } else {
          drawH = h;
          drawW = h * imgAspect;
          offsetX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImage, offsetX, offsetY, drawW, drawH);
      }
      const lowerGrad = ctx.createLinearGradient(0, h * 0.25, 0, h);
      lowerGrad.addColorStop(0, "rgba(14, 9, 10, 0.14)");
      lowerGrad.addColorStop(0.45, "rgba(14, 9, 10, 0.52)");
      lowerGrad.addColorStop(1, "rgba(10, 7, 8, 0.90)");
      ctx.fillStyle = lowerGrad;
      ctx.fillRect(0, 0, w, h);
      const leftActive = this.visual.activeSpeaker === this.visual.leftActor;
      const rightActive = this.visual.activeSpeaker === this.visual.rightActor;
      const leftBoost = this.visual.applauseMode ? 0.36 : leftActive ? 0.32 : 0.11;
      const rightBoost = this.visual.applauseMode ? 0.36 : rightActive ? 0.32 : 0.11;
      this.drawSpotlightBeam(w * 0.28, 0, w * 0.22, h * 0.58, w * 0.22, leftBoost, Math.sin(this.time * 0.65) * 14);
      this.drawSpotlightBeam(w * 0.72, 0, w * 0.78, h * 0.58, w * 0.22, rightBoost, Math.cos(this.time * 0.58) * 14);
      for (const m of this.motes) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.time * 2.2 + m.phase);
        ctx.fillStyle = `rgba(255, 224, 158, ${(m.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.visual.showCast) {
        const compact = h < 500;
        const portraitSize = compact ? Math.min(118, h * 0.29) : Math.min(180, Math.max(132, Math.min(w * 0.19, h * 0.255)));
        const stageY = compact ? h * 0.23 : h * 0.245;
        const sideOffset = w < 700 ? w * 0.24 : Math.min(w * 0.245, 315);
        this.drawActorPortrait(
          this.visual.leftActor,
          this.visual.leftExpr,
          w * 0.5 - sideOffset,
          stageY,
          portraitSize,
          leftActive || this.visual.applauseMode,
          false
        );
        this.drawActorPortrait(
          this.visual.rightActor,
          this.visual.rightExpr,
          w * 0.5 + sideOffset,
          stageY,
          portraitSize,
          rightActive || this.visual.applauseMode,
          true
        );
      }
      for (const s of this.sparkles) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    drawSpotlightBeam(topX, topY, botX, botY, spread, alpha, sway) {
      const ctx = this.ctx;
      ctx.save();
      const grad = ctx.createLinearGradient(topX, topY, botX + sway, botY);
      grad.addColorStop(0, `rgba(255, 224, 152, ${(alpha * 1.15).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(242, 184, 102, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, "rgba(242, 184, 102, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - 24, topY);
      ctx.lineTo(topX + 24, topY);
      ctx.lineTo(botX + spread + sway, botY);
      ctx.lineTo(botX - spread + sway, botY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawActorPortrait(actorId, expr, cx, cy, size, isActive, isRightSide) {
      const ctx = this.ctx;
      const sheet = this.actorSheets[actorId];
      const breathe = Math.sin(this.time * 2.1 + (isRightSide ? 1.8 : 0)) * 2.5;
      const scale = isActive ? 1.05 : 0.9;
      const drawSize = size * scale;
      ctx.save();
      ctx.translate(cx, cy + breathe);
      const haloRadius = drawSize * 0.62;
      const halo = ctx.createRadialGradient(0, -4, drawSize * 0.1, 0, -4, haloRadius);
      if (isActive) {
        const goldBoost = this.visual.thoughtGlow > 0.1 ? 0.42 : 0.28;
        halo.addColorStop(0, `rgba(255, 214, 130, ${goldBoost})`);
        halo.addColorStop(0.65, "rgba(220, 150, 74, 0.10)");
        halo.addColorStop(1, "rgba(220, 150, 74, 0)");
      } else {
        halo.addColorStop(0, "rgba(30, 22, 26, 0.28)");
        halo.addColorStop(1, "rgba(30, 22, 26, 0)");
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -4, haloRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = isActive ? 1 : 0.62;
      if (sheet && sheet.complete && sheet.naturalWidth >= 1024) {
        const frameW = sheet.naturalWidth / 4;
        const frameH = sheet.naturalHeight;
        const sx = expr * frameW;
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, drawSize * 0.48, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          sheet,
          sx,
          0,
          frameW,
          frameH,
          -drawSize * 0.5,
          -drawSize * 0.5,
          drawSize,
          drawSize
        );
        ctx.restore();
        ctx.strokeStyle = isActive ? this.visual.thoughtGlow > 0.1 ? "rgba(255, 224, 130, 0.95)" : "rgba(232, 186, 108, 0.85)" : "rgba(140, 118, 96, 0.42)";
        ctx.lineWidth = isActive ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, drawSize * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      }
      const profile = ACTORS[actorId];
      ctx.globalAlpha = isActive ? 0.96 : 0.68;
      const labelY = drawSize * 0.48 + 16;
      ctx.font = `600 ${Math.max(12, Math.round(size * 0.082))}px "Spectral", Georgia, serif`;
      const textW = ctx.measureText(profile.name).width;
      const padX = 12;
      const boxW = textW + padX * 2;
      const boxH = 22;
      ctx.fillStyle = isActive ? "rgba(26, 17, 16, 0.86)" : "rgba(18, 12, 13, 0.68)";
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, labelY - boxH / 2, boxW, boxH, 11);
      ctx.fill();
      ctx.strokeStyle = isActive ? "rgba(232, 186, 108, 0.65)" : "rgba(150, 125, 98, 0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isActive ? "#f7e6c4" : "#b7a690";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(profile.name, 0, labelY + 0.5);
      ctx.restore();
    }
  };

  // src/gameController.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    scenesMastered: 0,
    bestConfidenceAvg: 0
  };
  function formatSpokenLine(raw) {
    const escaped = raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return escaped.replace(/\*([^*]+)\*/g, '<em class="script-emphasis">$1</em>');
  }
  var GameController = class {
    renderer;
    audio;
    rafId = null;
    lastTimestamp = 0;
    paused = false;
    // Game state
    mode = "title";
    sceneIndex = 0;
    beatIndex = 0;
    score = 0;
    confidence = 100;
    streak = 0;
    runThroughsLeft = 2;
    sceneMistakes = 0;
    sceneConfidenceHistory = [];
    saveData = { ...DEFAULT_SAVE };
    // Beat selection state
    selectedMotiveId = null;
    selectedDirectionId = null;
    lockedMotiveId = null;
    lockedDirectionId = null;
    beatResolved = false;
    showHint = false;
    feedback = { kind: "idle", message: "" };
    // Run-through rhythm mini-beat state
    rtProgress = 0;
    // 0..1 across prompter bar
    rtTargets = [0.22, 0.52, 0.82];
    rtHitFlags = [false, false, false];
    rtMissedFlags = [false, false, false];
    rtFinished = false;
    rtRecovered = 0;
    rtFeedbackText = "Tap \u201CHit Cue\u201D (or Space) as the baton crosses each mark!";
    // DOM references
    elTitleOverlay;
    elHudBar;
    elHudAct;
    elHudBeat;
    elHudScore;
    elHudBest;
    elHudConfFill;
    elHudConfText;
    elHudConfStatus;
    elMuteBtn;
    elRunThroughBtn;
    elThoughtBubble;
    elThoughtText;
    elThoughtCue;
    elThoughtStatus;
    elScriptDesk;
    elSceneSetting;
    elPriorContext;
    elSpeakerTag;
    elSpokenLine;
    elHintBanner;
    elMotiveList;
    elDirectionList;
    elActionBar;
    elDeliverBtn;
    elNextBeatBtn;
    elHintBtn;
    elFeedbackBox;
    elModalOverlay;
    elModalCard;
    elRunThroughModal;
    elRtPlayhead;
    elRtMarkers;
    elRtTapBtn;
    elRtStatus;
    elTitleBest;
    constructor(canvas) {
      this.renderer = new StageRenderer(canvas);
      this.audio = new TheaterAudio();
      this.bindDom();
      this.bindEvents();
      this.hydrateSave();
      this.syncStageVisuals();
      this.renderUi();
      this.startLoop();
    }
    bindDom() {
      const q = (id) => {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing DOM element #${id}`);
        return el;
      };
      this.elTitleOverlay = q("title-overlay");
      this.elTitleBest = q("title-best-score");
      this.elHudBar = q("hud-bar");
      this.elHudAct = q("hud-act");
      this.elHudBeat = q("hud-beat");
      this.elHudScore = q("hud-score");
      this.elHudBest = q("hud-best");
      this.elHudConfFill = q("hud-conf-fill");
      this.elHudConfText = q("hud-conf-text");
      this.elHudConfStatus = q("hud-conf-status");
      this.elMuteBtn = q("btn-mute");
      this.elRunThroughBtn = q("btn-runthrough");
      this.elThoughtBubble = q("thought-bubble");
      this.elThoughtText = q("thought-motive-preview");
      this.elThoughtCue = q("thought-cue-preview");
      this.elThoughtStatus = q("thought-status-badge");
      this.elScriptDesk = q("script-desk");
      this.elSceneSetting = q("scene-setting");
      this.elPriorContext = q("prior-context");
      this.elSpeakerTag = q("speaker-tag");
      this.elSpokenLine = q("spoken-line");
      this.elHintBanner = q("clue-hint-banner");
      this.elMotiveList = q("motive-options");
      this.elDirectionList = q("direction-options");
      this.elActionBar = q("action-bar");
      this.elDeliverBtn = q("btn-deliver");
      this.elNextBeatBtn = q("btn-next-beat");
      this.elHintBtn = q("btn-hint");
      this.elFeedbackBox = q("feedback-box");
      this.elModalOverlay = q("modal-overlay");
      this.elModalCard = q("modal-card");
      this.elRunThroughModal = q("runthrough-modal");
      this.elRtPlayhead = q("rt-playhead");
      this.elRtMarkers = q("rt-markers");
      this.elRtTapBtn = q("btn-rt-tap");
      this.elRtStatus = q("rt-status");
    }
    async hydrateSave() {
      try {
        const loaded = await loadState("between_the_lines_save", DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saveData = {
            schemaVersion: 1,
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            scenesMastered: Number.isFinite(loaded.scenesMastered) ? loaded.scenesMastered : 0,
            bestConfidenceAvg: Number.isFinite(loaded.bestConfidenceAvg) ? loaded.bestConfidenceAvg : 0
          };
        }
      } catch {
        this.saveData = { ...DEFAULT_SAVE };
      }
      this.updateBestDisplays();
    }
    persistSave() {
      this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
      this.updateBestDisplays();
      void saveState("between_the_lines_save", this.saveData);
    }
    updateBestDisplays() {
      this.elHudBest.textContent = String(this.saveData.bestScore);
      if (this.saveData.bestScore > 0) {
        this.elTitleBest.textContent = `Director\u2019s Record: ${this.saveData.bestScore} pts`;
        this.elTitleBest.classList.remove("hidden");
      } else {
        this.elTitleBest.classList.add("hidden");
      }
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start");
      startBtn?.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.startNewRehearsal();
      });
      this.elMuteBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        const muted = this.audio.toggleMute();
        this.elMuteBtn.textContent = muted ? "Muted" : "Audio On";
        this.elMuteBtn.setAttribute("aria-pressed", String(muted));
      });
      this.elDeliverBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.evaluateBeat();
      });
      this.elNextBeatBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.advanceBeat();
      });
      this.elHintBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.showHint = !this.showHint;
        this.audio.playPencil();
        this.renderUi();
      });
      this.elRunThroughBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.startRunThrough();
      });
      this.elRtTapBtn.addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.handleRunThroughTap();
      });
      this.elThoughtBubble.addEventListener("dragover", (e) => {
        e.preventDefault();
        this.elThoughtBubble.classList.add("drag-over");
      });
      this.elThoughtBubble.addEventListener("dragleave", () => {
        this.elThoughtBubble.classList.remove("drag-over");
      });
      this.elThoughtBubble.addEventListener("drop", (e) => {
        e.preventDefault();
        this.elThoughtBubble.classList.remove("drag-over");
        const kind = e.dataTransfer?.getData("text/kind");
        const id = e.dataTransfer?.getData("text/id");
        if (kind === "motive" && id) {
          this.selectMotive(id);
        } else if (kind === "direction" && id) {
          this.selectDirection(id);
        }
      });
      window.addEventListener("keydown", this.handleKeyDown);
      window.addEventListener("resize", this.handleResize);
    }
    handleResize = () => {
      this.renderer.resize();
    };
    handleKeyDown = (e) => {
      if (e.key === "m" || e.key === "M") {
        const muted = this.audio.toggleMute();
        this.elMuteBtn.textContent = muted ? "Muted" : "Audio On";
        return;
      }
      if (this.mode === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        void this.audio.unlockAndStart();
        this.startNewRehearsal();
        return;
      }
      if (this.mode === "runthrough") {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          this.handleRunThroughTap();
        }
        return;
      }
      if (this.mode !== "playing") return;
      const beat = this.currentBeat();
      if (!this.beatResolved) {
        if (e.key === "1" || e.key === "2" || e.key === "3") {
          const idx = Number(e.key) - 1;
          if (beat.motives[idx]) this.selectMotive(beat.motives[idx].id);
        } else if (e.key === "q" || e.key === "Q") {
          if (beat.stageDirections[0]) this.selectDirection(beat.stageDirections[0].id);
        } else if (e.key === "w" || e.key === "W") {
          if (beat.stageDirections[1]) this.selectDirection(beat.stageDirections[1].id);
        } else if (e.key === "e" || e.key === "E") {
          if (beat.stageDirections[2]) this.selectDirection(beat.stageDirections[2].id);
        } else if (e.key === "r" || e.key === "R") {
          if (this.canRunThrough()) this.startRunThrough();
        } else if (e.key === "Enter") {
          if (this.selectedMotiveId && this.selectedDirectionId) {
            e.preventDefault();
            this.evaluateBeat();
          }
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.advanceBeat();
      }
    };
    currentScene() {
      return SCENES[this.sceneIndex] ?? SCENES[0];
    }
    currentBeat() {
      const scene = this.currentScene();
      return scene.beats[this.beatIndex] ?? scene.beats[0];
    }
    canRunThrough() {
      return this.mode === "playing" && !this.beatResolved && this.confidence < 100 && this.runThroughsLeft > 0;
    }
    startNewRehearsal() {
      this.sceneIndex = 0;
      this.beatIndex = 0;
      this.score = 0;
      this.confidence = 100;
      this.streak = 0;
      this.sceneConfidenceHistory = [];
      this.startScene(0);
      this.audio.playPageTurn();
    }
    startScene(index) {
      this.sceneIndex = index;
      this.beatIndex = 0;
      this.confidence = 100;
      this.runThroughsLeft = 2;
      this.sceneMistakes = 0;
      this.mode = "playing";
      this.resetBeatSelections();
      this.syncStageVisuals(0, 0);
      this.renderUi();
    }
    resetBeatSelections() {
      this.selectedMotiveId = null;
      this.selectedDirectionId = null;
      this.lockedMotiveId = null;
      this.lockedDirectionId = null;
      this.beatResolved = false;
      this.showHint = false;
      this.feedback = { kind: "idle", message: "" };
    }
    selectMotive(id) {
      if (this.mode !== "playing" || this.beatResolved || this.lockedMotiveId) return;
      void this.audio.unlockAndStart();
      this.selectedMotiveId = id;
      this.audio.playPencil();
      this.renderUi();
    }
    selectDirection(id) {
      if (this.mode !== "playing" || this.beatResolved || this.lockedDirectionId) return;
      void this.audio.unlockAndStart();
      this.selectedDirectionId = id;
      this.audio.playPencil();
      this.renderUi();
    }
    evaluateBeat() {
      if (this.mode !== "playing" || this.beatResolved) return;
      const beat = this.currentBeat();
      const motiveId = this.lockedMotiveId ?? this.selectedMotiveId;
      const dirId = this.lockedDirectionId ?? this.selectedDirectionId;
      if (!motiveId || !dirId) return;
      const chosenMotive = beat.motives.find((m) => m.id === motiveId);
      const chosenDir = beat.stageDirections.find((d) => d.id === dirId);
      const motiveRight = Boolean(chosenMotive?.isCorrect);
      const dirRight = Boolean(chosenDir?.isCorrect);
      if (motiveRight && dirRight) {
        this.beatResolved = true;
        this.lockedMotiveId = motiveId;
        this.lockedDirectionId = dirId;
        this.streak += 1;
        const basePoints = 150;
        const streakBonus = Math.min(this.streak - 1, 5) * 30;
        const hintPenalty = this.showHint ? 25 : 0;
        this.score += Math.max(75, basePoints + streakBonus - hintPenalty);
        this.confidence = Math.min(100, this.confidence + 5);
        this.feedback = {
          kind: "correct",
          message: `${ACTORS[beat.speaker].name}: ${beat.actorDelivery}`,
          insight: beat.directorInsight
        };
        this.audio.playUnlock();
        const scene2 = this.currentScene();
        const isLeft2 = beat.speaker === scene2.leftActor;
        this.renderer.visual.thoughtGlow = 1;
        this.renderer.burstGoldSparkles(isLeft2, 28);
        this.syncStageVisuals(isLeft2 ? 1 : 0, isLeft2 ? 0 : 1);
        this.persistSave();
        this.renderUi();
        return;
      }
      this.streak = 0;
      this.sceneMistakes += 1;
      const scene = this.currentScene();
      const isLeft = beat.speaker === scene.leftActor;
      if (motiveRight || dirRight) {
        if (motiveRight) {
          this.lockedMotiveId = motiveId;
          this.selectedDirectionId = null;
        }
        if (dirRight) {
          this.lockedDirectionId = dirId;
          this.selectedMotiveId = null;
        }
        this.confidence = Math.max(0, this.confidence - 15);
        this.feedback = {
          kind: "partial",
          message: motiveRight ? `True subtext locked! Now match the physical stage direction to fit that motive.` : `Stage direction locked! Now uncover the unspoken motive behind that delivery.`,
          insight: `${ACTORS[beat.speaker].name}: ${beat.confusedReaction}`
        };
      } else {
        this.selectedMotiveId = null;
        this.selectedDirectionId = null;
        this.confidence = Math.max(0, this.confidence - 25);
        this.showHint = true;
        this.feedback = {
          kind: "wrong",
          message: `${ACTORS[beat.speaker].name}: ${beat.confusedReaction}`,
          insight: `Rehearsal Note: ${beat.clueHint}`
        };
      }
      this.audio.playConfused();
      this.renderer.triggerConfusionShake();
      this.syncStageVisuals(isLeft ? 2 : 0, isLeft ? 0 : 2);
      if (this.confidence <= 0) {
        this.mode = "gameover";
        this.persistSave();
      }
      this.renderUi();
    }
    advanceBeat() {
      const scene = this.currentScene();
      this.audio.playPageTurn();
      if (this.beatIndex + 1 < scene.beats.length) {
        this.beatIndex += 1;
        this.resetBeatSelections();
        this.renderer.visual.thoughtGlow = 0;
        this.syncStageVisuals(0, 0);
        this.renderUi();
      } else {
        this.sceneConfidenceHistory.push(this.confidence);
        const avgConf = Math.round(
          this.sceneConfidenceHistory.reduce((a, b) => a + b, 0) / this.sceneConfidenceHistory.length
        );
        this.saveData.scenesMastered = Math.max(this.saveData.scenesMastered, this.sceneIndex + 1);
        this.saveData.bestConfidenceAvg = Math.max(this.saveData.bestConfidenceAvg, avgConf);
        this.score += this.confidence * 2;
        this.persistSave();
        this.mode = this.sceneIndex + 1 < SCENES.length ? "scene_mastery" : "victory";
        this.renderer.visual.applauseMode = true;
        this.renderer.visual.thoughtGlow = 1;
        this.syncStageVisuals(3, 3);
        this.renderer.burstApplauseConfetti();
        this.audio.playApplause();
        this.renderUi();
      }
    }
    // --- Line Run-Through Confidence Recovery Mechanic ---
    startRunThrough() {
      if (!this.canRunThrough()) return;
      this.runThroughsLeft -= 1;
      this.mode = "runthrough";
      this.rtProgress = 0;
      this.rtHitFlags = [false, false, false];
      this.rtMissedFlags = [false, false, false];
      this.rtFinished = false;
      this.rtRecovered = 0;
      this.rtFeedbackText = "Tap \u201CHit Cue\u201D (or Space) as the baton crosses each mark!";
      this.audio.playPageTurn();
      this.renderUi();
    }
    handleRunThroughTap() {
      if (this.mode !== "runthrough" || this.rtFinished) return;
      let bestIdx = -1;
      let bestDist = 999;
      for (let i = 0; i < this.rtTargets.length; i++) {
        if (this.rtHitFlags[i] || this.rtMissedFlags[i]) continue;
        const dist = Math.abs(this.rtProgress - this.rtTargets[i]);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0 && bestDist <= 0.11) {
        this.rtHitFlags[bestIdx] = true;
        this.rtRecovered += 10;
        this.confidence = Math.min(100, this.confidence + 10);
        this.audio.playRunThroughBeat(bestIdx);
        const word = this.currentBeat().runThroughWords[bestIdx];
        this.rtFeedbackText = `Crisp cue on \u201C${word}\u201D! (+10% Confidence)`;
        this.updateRunThroughDom();
      } else {
        this.audio.playPencil();
        this.rtFeedbackText = "Slightly off-beat\u2014wait for the golden baton to reach the mark!";
        this.updateRunThroughDom();
      }
    }
    stepRunThrough(dt) {
      if (this.mode !== "runthrough" || this.rtFinished) return;
      this.rtProgress += dt * 0.28;
      for (let i = 0; i < this.rtTargets.length; i++) {
        if (!this.rtHitFlags[i] && !this.rtMissedFlags[i] && this.rtProgress > this.rtTargets[i] + 0.11) {
          this.rtMissedFlags[i] = true;
        }
      }
      if (this.rtProgress >= 1) {
        this.rtProgress = 1;
        this.rtFinished = true;
        const hits = this.rtHitFlags.filter(Boolean).length;
        if (hits > 0) {
          this.audio.playUnlock();
        }
        this.mode = "playing";
        this.feedback = {
          kind: hits > 0 ? "correct" : "partial",
          message: hits > 0 ? `Line Run-Through complete! Cast rhythm restored (+${this.rtRecovered}% Confidence).` : "Run-Through finished\u2014take a breath and check the script cues."
        };
        this.syncStageVisuals(0, 0);
        this.renderUi();
        return;
      }
      this.updateRunThroughDom();
    }
    updateRunThroughDom() {
      this.elRtPlayhead.style.left = `${(this.rtProgress * 100).toFixed(1)}%`;
      this.elRtStatus.textContent = this.rtFeedbackText;
      const markers = this.elRtMarkers.querySelectorAll(".rt-marker");
      markers.forEach((m, idx) => {
        m.classList.toggle("hit", this.rtHitFlags[idx]);
        m.classList.toggle("missed", this.rtMissedFlags[idx]);
      });
      this.updateConfidenceHud();
    }
    syncStageVisuals(leftExpr, rightExpr) {
      const scene = this.currentScene();
      const beat = this.currentBeat();
      this.renderer.visual.leftActor = scene.leftActor;
      this.renderer.visual.rightActor = scene.rightActor;
      this.renderer.visual.activeSpeaker = beat.speaker;
      this.renderer.visual.spotlightTint = scene.spotlightTint;
      this.renderer.visual.showCast = this.mode !== "title";
      this.renderer.visual.applauseMode = this.mode === "scene_mastery" || this.mode === "victory";
      if (leftExpr !== void 0) this.renderer.visual.leftExpr = leftExpr;
      if (rightExpr !== void 0) this.renderer.visual.rightExpr = rightExpr;
    }
    updateConfidenceHud() {
      this.elHudConfFill.style.width = `${this.confidence}%`;
      this.elHudConfText.textContent = `${this.confidence}%`;
      let status = "Ensemble Ready";
      let tone = "high";
      if (this.confidence <= 35) {
        status = "Off-Book Crisis";
        tone = "low";
      } else if (this.confidence <= 65) {
        status = "Shaky Cue";
        tone = "mid";
      } else if (this.confidence < 90) {
        status = "Finding Rhythm";
        tone = "good";
      }
      this.elHudConfStatus.textContent = status;
      this.elHudConfFill.dataset.tone = tone;
    }
    renderUi() {
      const scene = this.currentScene();
      const beat = this.currentBeat();
      this.elTitleOverlay.classList.toggle("hidden", this.mode !== "title");
      this.elHudBar.classList.toggle("hidden", this.mode === "title");
      this.elThoughtBubble.classList.toggle(
        "hidden",
        this.mode !== "playing" && this.mode !== "runthrough"
      );
      this.elScriptDesk.classList.toggle("hidden", this.mode !== "playing");
      this.elRunThroughModal.classList.toggle("hidden", this.mode !== "runthrough");
      const showModal = this.mode === "scene_mastery" || this.mode === "victory" || this.mode === "gameover";
      this.elModalOverlay.classList.toggle("hidden", !showModal);
      this.elHudAct.textContent = `${scene.actLabel}: ${scene.title}`;
      this.elHudBeat.textContent = `Beat ${beat.beatNumber}/${scene.beats.length}`;
      this.elHudScore.textContent = String(this.score);
      this.elHudBest.textContent = String(Math.max(this.saveData.bestScore, this.score));
      this.updateConfidenceHud();
      this.elRunThroughBtn.disabled = !this.canRunThrough();
      this.elRunThroughBtn.textContent = `Run-Through (${this.runThroughsLeft})`;
      if (this.mode === "runthrough") {
        this.elRtMarkers.innerHTML = beat.runThroughWords.map(
          (word, i) => `
          <div class="rt-marker" style="left:${this.rtTargets[i] * 100}%">
            <span class="rt-dot"></span>
            <span class="rt-word">${word}</span>
          </div>`
        ).join("");
        this.updateRunThroughDom();
      }
      if (this.mode === "playing") {
        const isLeft = beat.speaker === scene.leftActor;
        this.elThoughtBubble.classList.toggle("align-left", isLeft);
        this.elThoughtBubble.classList.toggle("align-right", !isLeft);
        this.elThoughtBubble.classList.toggle("illuminated", this.beatResolved);
        const activeMotiveId = this.lockedMotiveId ?? this.selectedMotiveId;
        const activeDirId = this.lockedDirectionId ?? this.selectedDirectionId;
        const activeMotive = beat.motives.find((m) => m.id === activeMotiveId);
        const activeDir = beat.stageDirections.find((d) => d.id === activeDirId);
        this.elThoughtStatus.textContent = this.beatResolved ? "SUBTEXT ILLUMINATED" : `${ACTORS[beat.speaker].name.toUpperCase()}\u2019S UNSPOKEN THOUGHT`;
        this.elThoughtText.textContent = activeMotive ? `\u201C${activeMotive.text}\u201D` : "Select or drag the character\u2019s hidden motive below\u2026";
        this.elThoughtText.classList.toggle("placeholder", !activeMotive);
        this.elThoughtCue.textContent = activeDir ? activeDir.text : "[ stage direction cue ]";
        this.elThoughtCue.classList.toggle("placeholder", !activeDir);
        this.elSceneSetting.textContent = `${scene.actLabel} \xB7 ${scene.setting}`;
        this.elPriorContext.textContent = beat.priorContext;
        this.elSpeakerTag.textContent = ACTORS[beat.speaker].name.toUpperCase();
        this.elSpokenLine.innerHTML = formatSpokenLine(beat.spokenLine);
        this.elHintBanner.textContent = `Director\u2019s Clue: ${beat.clueHint}`;
        this.elHintBanner.classList.toggle("hidden", !this.showHint);
        this.elHintBtn.classList.toggle("hidden", this.beatResolved);
        this.elMotiveList.innerHTML = "";
        beat.motives.forEach((m, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-card motive-card";
          btn.draggable = !this.beatResolved && !this.lockedMotiveId;
          const isLocked = this.lockedMotiveId === m.id;
          const isSelected = activeMotiveId === m.id;
          if (isLocked) btn.classList.add("locked");
          else if (isSelected) btn.classList.add("selected");
          if (this.beatResolved && !m.isCorrect) btn.classList.add("dimmed");
          btn.innerHTML = `<span class="key-badge">${idx + 1}</span><span class="choice-copy">${m.text}</span>`;
          btn.disabled = this.beatResolved || Boolean(this.lockedMotiveId);
          btn.addEventListener("click", () => this.selectMotive(m.id));
          btn.addEventListener("dragstart", (e) => {
            e.dataTransfer?.setData("text/kind", "motive");
            e.dataTransfer?.setData("text/id", m.id);
          });
          this.elMotiveList.appendChild(btn);
        });
        const dirKeys = ["Q", "W", "E"];
        this.elDirectionList.innerHTML = "";
        beat.stageDirections.forEach((d, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-card direction-card";
          btn.draggable = !this.beatResolved && !this.lockedDirectionId;
          const isLocked = this.lockedDirectionId === d.id;
          const isSelected = activeDirId === d.id;
          if (isLocked) btn.classList.add("locked");
          else if (isSelected) btn.classList.add("selected");
          if (this.beatResolved && !d.isCorrect) btn.classList.add("dimmed");
          btn.innerHTML = `<span class="key-badge">${dirKeys[idx]}</span><span class="choice-copy italic-cue">${d.text}</span>`;
          btn.disabled = this.beatResolved || Boolean(this.lockedDirectionId);
          btn.addEventListener("click", () => this.selectDirection(d.id));
          btn.addEventListener("dragstart", (e) => {
            e.dataTransfer?.setData("text/kind", "direction");
            e.dataTransfer?.setData("text/id", d.id);
          });
          this.elDirectionList.appendChild(btn);
        });
        this.elDeliverBtn.classList.toggle("hidden", this.beatResolved);
        this.elDeliverBtn.disabled = !(activeMotiveId && activeDirId);
        this.elNextBeatBtn.classList.toggle("hidden", !this.beatResolved);
        this.elNextBeatBtn.textContent = this.beatIndex + 1 < scene.beats.length ? "Next Beat \u2192" : "Take Curtain Bow \u2192";
        if (this.feedback.kind === "idle") {
          this.elFeedbackBox.classList.add("hidden");
        } else {
          this.elFeedbackBox.classList.remove("hidden");
          this.elFeedbackBox.dataset.kind = this.feedback.kind;
          this.elFeedbackBox.innerHTML = `
          <div class="fb-main">${this.feedback.message}</div>
          ${this.feedback.insight ? `<div class="fb-sub">${this.feedback.insight}</div>` : ""}
        `;
        }
        this.elActionBar.classList.remove("hidden");
      }
      if (showModal) {
        this.renderModal();
      }
    }
    renderModal() {
      const scene = this.currentScene();
      if (this.mode === "scene_mastery") {
        const grade = this.confidence >= 90 ? "Standing Ovation" : this.confidence >= 70 ? "Opening Night Ready" : "Solid Blocking";
        this.elModalCard.innerHTML = `
        <div class="modal-eyebrow">STAGE CREW APPLAUSE \xB7 ${scene.actLabel} MASTERED</div>
        <h2 class="modal-title">${scene.title}</h2>
        <p class="modal-subtitle">\u201CBravo! Every unspoken beat landed right in the spotlight.\u201D</p>
        <div class="modal-stats">
          <div class="stat-pill"><span>Rating</span><strong>${grade}</strong></div>
          <div class="stat-pill"><span>Confidence</span><strong>${this.confidence}%</strong></div>
          <div class="stat-pill"><span>Score</span><strong>${this.score}</strong></div>
        </div>
        <p class="modal-note">Director\u2019s Summary: ${this.sceneMistakes === 0 ? "Flawless table read\u2014your cast trusted every cue without hesitation." : `Recovered smoothly from ${this.sceneMistakes} rehearsal slip${this.sceneMistakes > 1 ? "s" : ""} to lock in the emotional truth.`}</p>
        <button id="btn-modal-primary" class="primary-btn" type="button">Proceed to ${SCENES[this.sceneIndex + 1].actLabel} \u2192</button>
      `;
        document.getElementById("btn-modal-primary")?.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.renderer.visual.applauseMode = false;
          this.renderer.visual.thoughtGlow = 0;
          this.startScene(this.sceneIndex + 1);
          this.audio.playPageTurn();
        });
      } else if (this.mode === "victory") {
        const avgConf = Math.round(
          this.sceneConfidenceHistory.reduce((a, b) => a + b, 0) / Math.max(1, this.sceneConfidenceHistory.length)
        );
        this.elModalCard.innerHTML = `
        <div class="modal-eyebrow">GRAND CURTAIN CALL \xB7 ALL ACTS MASTERED</div>
        <h2 class="modal-title">Opening Night Triumph</h2>
        <p class="modal-subtitle">The backstage crew erupts in applause\u2014every hidden motive, pause, and glance sang on stage.</p>
        <div class="modal-stats">
          <div class="stat-pill"><span>Final Score</span><strong>${this.score}</strong></div>
          <div class="stat-pill"><span>Avg Confidence</span><strong>${avgConf}%</strong></div>
          <div class="stat-pill"><span>Best Record</span><strong>${this.saveData.bestScore}</strong></div>
        </div>
        <button id="btn-modal-primary" class="primary-btn" type="button">Direct Another Rehearsal</button>
      `;
        document.getElementById("btn-modal-primary")?.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.renderer.visual.applauseMode = false;
          this.renderer.visual.thoughtGlow = 0;
          this.startNewRehearsal();
        });
      } else if (this.mode === "gameover") {
        this.elModalCard.innerHTML = `
        <div class="modal-eyebrow">REHEARSAL HALTED \xB7 CONFIDENCE DEPLETED</div>
        <h2 class="modal-title">Take Five, Cast!</h2>
        <p class="modal-subtitle">The actors lost the thread of ${scene.title}. Reset the blocking and listen closely to the pauses and emphasis.</p>
        <div class="modal-stats">
          <div class="stat-pill"><span>Act</span><strong>${scene.actLabel}</strong></div>
          <div class="stat-pill"><span>Score</span><strong>${this.score}</strong></div>
        </div>
        <div class="modal-actions-row">
          <button id="btn-modal-retry" class="primary-btn" type="button">Re-Rehearse ${scene.actLabel}</button>
          <button id="btn-modal-restart" class="secondary-btn" type="button">Start from Act I</button>
        </div>
      `;
        document.getElementById("btn-modal-retry")?.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.startScene(this.sceneIndex);
          this.audio.playPageTurn();
        });
        document.getElementById("btn-modal-restart")?.addEventListener("click", () => {
          void this.audio.unlockAndStart();
          this.startNewRehearsal();
        });
      }
    }
    startLoop() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTimestamp) / 1e3, 0.1);
        this.lastTimestamp = now;
        if (!this.paused) {
          this.stepSimulation(dt);
        }
        this.renderer.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    stepSimulation(dt) {
      this.renderer.step(dt);
      if (this.mode === "runthrough") {
        this.stepRunThrough(dt);
      }
    }
    getHandle() {
      return {
        state: this.buildSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds / 0.016));
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(0.016);
          }
          this.renderer.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTimestamp = performance.now();
        }
      };
    }
    buildSnapshot() {
      const screen = this.mode === "title" ? "title" : this.mode === "gameover" || this.mode === "victory" ? "gameover" : "playing";
      return {
        screen,
        mode: this.mode,
        score: this.score,
        bestScore: this.saveData.bestScore,
        lives: Math.ceil(this.confidence / 25),
        confidence: this.confidence,
        streak: this.streak,
        sceneIndex: this.sceneIndex,
        beatIndex: this.beatIndex,
        runThroughsLeft: this.runThroughsLeft,
        muted: this.audio.isMuted(),
        player: {
          activeSpeaker: this.currentBeat().speaker,
          selectedMotiveId: this.lockedMotiveId ?? this.selectedMotiveId,
          selectedDirectionId: this.lockedDirectionId ?? this.selectedDirectionId
        }
      };
    }
    dispose() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      window.removeEventListener("keydown", this.handleKeyDown);
      window.removeEventListener("resize", this.handleResize);
      this.audio.dispose();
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
    const canvas = document.getElementById("stage-canvas");
    if (!canvas) {
      throw new Error("Missing #stage-canvas element");
    }
    const controller = new GameController(canvas);
    const handle = controller.getHandle();
    Object.defineProperty(handle, "state", {
      get: () => controller.buildSnapshot(),
      enumerable: true
    });
    window.game = handle;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void bootstrap();
    });
  } else {
    void bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9zY2VuZXMudHMiLCAiLi4vc3JjL3N0YWdlUmVuZGVyZXIudHMiLCAiLi4vc3JjL2dhbWVDb250cm9sbGVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL3JlaGVhcnNhbF9iZ20ubXAzJyxcbiAgYXBwbGF1c2U6ICdhc3NldHMvYXVkaW8vYXBwbGF1c2UubXAzJyxcbiAgcGVuY2lsOiAnYXNzZXRzL2F1ZGlvL3BlbmNpbF9zY3JhdGNoLndhdicsXG4gIHBhZ2U6ICdhc3NldHMvYXVkaW8vcGFnZV90dXJuLndhdicsXG4gIHVubG9jazogJ2Fzc2V0cy9hdWRpby9zdWJ0ZXh0X3VubG9jay53YXYnLFxuICBjb25mdXNlZDogJ2Fzc2V0cy9hdWRpby9hY3Rvcl9jb25mdXNlZC53YXYnLFxuICBiZWF0OiAnYXNzZXRzL2F1ZGlvL3J1bnRocm91Z2hfYmVhdC53YXYnLFxuICBzd2VsbDogJ2Fzc2V0cy9hdWRpby9jdXJ0YWluX3N3ZWxsLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgVGhlYXRlckF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGluZ1N0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2JldHdlZW5fdGhlX2xpbmVzX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgICAgaWYgKCF0aGlzLmxvYWRpbmdTdGFydGVkKSB7XG4gICAgICAgIHRoaXMubG9hZGluZ1N0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChUUkFDS1MpO1xuICAgICAgICB0aGlzLnJlYWR5ID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnJlYWR5ICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGlzIG9wdGlvbmFsIHVuZGVyIHN0cmljdCBoZWFkbGVzcyBhdXRvcGxheSBwb2xpY2llc1xuICAgIH1cbiAgfVxuXG4gIHBsYXlQZW5jaWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3BlbmNpbCcsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDggfSk7XG4gIH1cblxuICBwbGF5UGFnZVR1cm4oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3BhZ2UnLCB7IHZvbHVtZTogMC43LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5VW5sb2NrKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1bmxvY2snLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgfVxuXG4gIHBsYXlDb25mdXNlZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucmVhZHkpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY29uZnVzZWQnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgfVxuXG4gIHBsYXlSdW5UaHJvdWdoQmVhdChwaXRjaEJvb3N0ID0gMCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdiZWF0JywgeyB2b2x1bWU6IDAuNzUsIHJhdGU6IDEgKyBwaXRjaEJvb3N0ICogMC4xIH0pO1xuICB9XG5cbiAgcGxheUFwcGxhdXNlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZWFkeSkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzd2VsbCcsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2FwcGxhdXNlJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBY3RvcklkLCBBY3RvclByb2ZpbGUsIFNjZW5lRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEFDVE9SUzogUmVjb3JkPEFjdG9ySWQsIEFjdG9yUHJvZmlsZT4gPSB7XG4gIGNsYXJhOiB7XG4gICAgaWQ6ICdjbGFyYScsXG4gICAgbmFtZTogJ0NsYXJhIFZhbmNlJyxcbiAgICByb2xlOiAnTGVhZCBBY3RyZXNzICYgUGxheXdyaWdodCcsXG4gICAgc2hlZXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2xhcmFfc2hlZXRfNHgxLnBuZycsXG4gICAgYWNjZW50Q29sb3I6ICcjZDk4YTZjJyxcbiAgfSxcbiAganVsaWFuOiB7XG4gICAgaWQ6ICdqdWxpYW4nLFxuICAgIG5hbWU6ICdKdWxpYW4gQnJvb2tzJyxcbiAgICByb2xlOiAnQW1iaXRpb3VzIFVuZGVyc3R1ZHknLFxuICAgIHNoZWV0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2p1bGlhbl9zaGVldF80eDEucG5nJyxcbiAgICBhY2NlbnRDb2xvcjogJyM3ZWE4YmUnLFxuICB9LFxuICBlbGVhbm9yOiB7XG4gICAgaWQ6ICdlbGVhbm9yJyxcbiAgICBuYW1lOiAnRWxlYW5vciBWYW5jZScsXG4gICAgcm9sZTogJ0VzdGF0ZSBNYXRyaWFyY2gnLFxuICAgIHNoZWV0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2VsZWFub3Jfc2hlZXRfNHgxLnBuZycsXG4gICAgYWNjZW50Q29sb3I6ICcjN2ViODk2JyxcbiAgfSxcbiAgYXJ0aHVyOiB7XG4gICAgaWQ6ICdhcnRodXInLFxuICAgIG5hbWU6ICdBcnRodXIgTWVyY2VyJyxcbiAgICByb2xlOiAnRXN0cmFuZ2VkIEJyb3RoZXIgJiBQcm9kdWNlcicsXG4gICAgc2hlZXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvYXJ0aHVyX3NoZWV0XzR4MS5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnI2Q0YTg1YycsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgU0NFTkVTOiBTY2VuZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnYWN0XzEnLFxuICAgIGFjdExhYmVsOiAnQUNUIEknLFxuICAgIHRpdGxlOiAnVGhlIFVuZGVyc3R1ZHlcdTIwMTlzIEN1ZScsXG4gICAgc2V0dGluZzogJ0JhY2tzdGFnZSBXaW5ncyBcdTAwQjcgVHdlbnR5IE1pbnV0ZXMgdG8gQ3VydGFpbicsXG4gICAgcHJlbWlzZTpcbiAgICAgICdDbGFyYVx1MjAxOXMgdm9pY2UgY3JhY2tlZCBkdXJpbmcgZHJlc3MgcmVoZWFyc2FsLiBTaGUganVzdCBjYXVnaHQgaGVyIHVuZGVyc3R1ZHksIEp1bGlhbiwgcXVpZXRseSBydW5uaW5nIGhlciBlbnRyYW5jZSBibG9ja2luZyB3aXRoIHRoZSBzdGFnZSBtYW5hZ2VyLicsXG4gICAgbGVmdEFjdG9yOiAnY2xhcmEnLFxuICAgIHJpZ2h0QWN0b3I6ICdqdWxpYW4nLFxuICAgIHNwb3RsaWdodFRpbnQ6ICcjZjJiODY2JyxcbiAgICBiZWF0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2ExX2IxJyxcbiAgICAgICAgYmVhdE51bWJlcjogMSxcbiAgICAgICAgc3BlYWtlcjogJ2NsYXJhJyxcbiAgICAgICAgbGlzdGVuZXI6ICdqdWxpYW4nLFxuICAgICAgICBwcmlvckNvbnRleHQ6ICdDbGFyYSBzdGVwcyBvdXQgb2YgdGhlIHNoYWRvd3MgaG9sZGluZyBoZXIgbWFya2VkLXVwIHNjcmlwdCBhcyBKdWxpYW4gZnJlZXplcyBvbiBoZXIgc3RhZ2UgbWFyay4nLFxuICAgICAgICBzcG9rZW5MaW5lOiAnXHUyMDFDT2gsIElcdTIwMTltICp0aHJpbGxlZCogeW91IHRvb2sgdGhlIGxpYmVydHkgb2YgcmVoZWFyc2luZyBteSBlbnRyYW5jZS5cdTIwMUQnLFxuICAgICAgICBjbHVlSGludDogJ05vdGljZSB0aGUgc2hhcnAgaXRhbGljcyBvbiBcdTIwMUN0aHJpbGxlZFx1MjAxRCByaWdodCBhZnRlciBjYXRjaGluZyBoaW0gb24gaGVyIG1hcmtcdTIwMTRwb2xpdGVuZXNzIG1hc2tpbmcgdGVycml0b3J5IGRlZmVuc2UuJyxcbiAgICAgICAgbW90aXZlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTFfYjFfbTEnLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSBpcyBnZW51aW5lbHkgcmVsaWV2ZWQgSnVsaWFuIG9mZmVyZWQgdG8gaGVscCBsaWdodGVuIGhlciB3b3JrbG9hZC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTFfYjFfbTInLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSBmZWVscyB0aHJlYXRlbmVkIGFuZCBmdXJpb3VzIHRoYXQgaGUgaXMgdHJ5aW5nIHRvIGNsYWltIGhlciByb2xlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IxX20zJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGUgZm9yZ290IHRoZSBibG9ja2luZyBoZXJzZWxmIGFuZCBob3BlcyBoZSB3aWxsIHRlYWNoIGl0IHRvIGhlci4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGFnZURpcmVjdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IxX2QxJyxcbiAgICAgICAgICAgIHRleHQ6ICdbZm9yY2VkIHNtaWxlLCB0YXBzIHNjcmlwdCBzaGFycGx5IGFnYWluc3QgcGFsbV0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iMV9kMicsXG4gICAgICAgICAgICB0ZXh0OiAnW2JlYW1zIHdhcm1seSwgc3RlcHMgZm9yd2FyZCBmb3IgYSBncmF0ZWZ1bCBodWddJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IxX2QzJyxcbiAgICAgICAgICAgIHRleHQ6ICdbc2hydWdzIGNhc3VhbGx5LCB3YW5kZXJzIG9mZiB0b3dhcmQgdGhlIHByb3AgdGFibGVdJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlyZWN0b3JJbnNpZ2h0OlxuICAgICAgICAgICdTYXJjYXN0aWMgcHJhaXNlIHBhaXJlZCB3aXRoIGEgdGlnaHQsIGNvbnRyb2xsZWQgc21pbGUgcmV2ZWFscyBDbGFyYVx1MjAxOXMgdGVycml0b3JpYWwgd2FybmluZyB3aXRob3V0IGxvc2luZyBoZXIgY29tcG9zdXJlLicsXG4gICAgICAgIGFjdG9yRGVsaXZlcnk6ICdcdTIwMUNBaFx1MjAxNGljZSBiZW5lYXRoIHRoZSB2ZWx2ZXQhIFdhdGNoIGhvdyB0aGF0IHNtaWxlIGN1dHMuXHUyMDFEJyxcbiAgICAgICAgY29uZnVzZWRSZWFjdGlvbjogJ1x1MjAxQ1dhaXRcdTIwMTRzaG91bGQgSSBwbGF5IHRoYXQgc2luY2VyZWx5PyBJdCBmZWVscyBmbGF0IHdpdGggdGhhdCBjdWVcdTIwMjZcdTIwMUQnLFxuICAgICAgICBydW5UaHJvdWdoV29yZHM6IFsnRnJlZXplJywgJ1NtaWxlJywgJ1N0cmlrZSddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMV9iMicsXG4gICAgICAgIGJlYXROdW1iZXI6IDIsXG4gICAgICAgIHNwZWFrZXI6ICdqdWxpYW4nLFxuICAgICAgICBsaXN0ZW5lcjogJ2NsYXJhJyxcbiAgICAgICAgcHJpb3JDb250ZXh0OiAnSnVsaWFuIGxvd2VycyB0aGUgcHJvbXB0IGJvb2ssIGtlZXBpbmcgaGlzIHRvbmUgc21vb3RoIHdoaWxlIGdsYW5jaW5nIHRvd2FyZCB0aGUgc3RhZ2UgbWFuYWdlclx1MjAxOXMgZGVzay4nLFxuICAgICAgICBzcG9rZW5MaW5lOiAnXHUyMDFDSSBvbmx5IHByYWN0aWNlZCB5b3VyIGxpbmVzLi4uIGluIGNhc2UgeW91ciB2b2ljZSBuZWVkZWQgKnJlc3QqLlx1MjAxRCcsXG4gICAgICAgIGNsdWVIaW50OiAnVGhlIHRyYWlsaW5nIHBhdXNlIGJlZm9yZSBcdTIwMUNpbiBjYXNlXHUyMDFEIGFuZCBlbXBoYXNpcyBvbiBcdTIwMUNyZXN0XHUyMDFEIHN1YnRseSByZW1pbmQgaGVyIG9mIGhlciB2b2NhbCBzbGlwLicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IyX20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBpcyBtYXNraW5nIGhpcyBhbWJpdGlvbiBiZWhpbmQgZmFrZSBjb25jZXJuIHRvIHVuc2V0dGxlIGhlciBjb25maWRlbmNlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IyX20yJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBpcyB0ZXJyaWZpZWQgb2YgZ29pbmcgb24gc3RhZ2UgYW5kIGJlZ3MgaGVyIG5vdCB0byBzdGVwIGRvd24uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IyX20zJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBob25lc3RseSBkaWQgbm90IHJlYWxpemUgQ2xhcmEgd2FzIHN0aWxsIGNhc3QgaW4gdGhlIGxlYWQgcm9sZS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGFnZURpcmVjdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IyX2QxJyxcbiAgICAgICAgICAgIHRleHQ6ICdbZHJvcHMgc2NyaXB0IGluIHBhbmljLCBzdGFtbWVycyBhbiBhcG9sb2d5XScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iMl9kMicsXG4gICAgICAgICAgICB0ZXh0OiAnW3Ntb290aCBoYWxmLXNtaWxlLCBwYXVzZXMgZGVsaWJlcmF0ZWx5IGJlZm9yZSBcdTIwMUNyZXN0XHUyMDFEXScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IyX2QzJyxcbiAgICAgICAgICAgIHRleHQ6ICdbc2hvdXRzIGFuZ3JpbHkgYWNyb3NzIHRoZSBlbXB0eSB3aW5nc10nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXJlY3Rvckluc2lnaHQ6XG4gICAgICAgICAgJ0EgY2FsY3VsYXRlZCBwYXVzZSB0dXJucyBcdTIwMUNjb25jZXJuXHUyMDFEIGludG8gYSBiYXJiZWQgcmVtaW5kZXJcdTIwMTRjbGFzc2ljIGluZGlyZWN0IGNoYXJhY3Rlcml6YXRpb24gb2YgcXVpZXQgYW1iaXRpb24uJyxcbiAgICAgICAgYWN0b3JEZWxpdmVyeTogJ1x1MjAxQ1llcyEgU29mdCBjb25jZXJuIG9uIHRoZSBzdXJmYWNlLCBzdGVlbCB1bmRlcm5lYXRoLlx1MjAxRCcsXG4gICAgICAgIGNvbmZ1c2VkUmVhY3Rpb246ICdcdTIwMUNIbW0sIHRoYXQgcmh5dGhtIG1ha2VzIG1lIHNvdW5kIGd1aWx0eSBpbnN0ZWFkIG9mIGNhbGN1bGF0aW5nXHUyMDI2XHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ1dhaXQnLCAnU29mdGVuJywgJ0VkZ2UnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTFfYjMnLFxuICAgICAgICBiZWF0TnVtYmVyOiAzLFxuICAgICAgICBzcGVha2VyOiAnY2xhcmEnLFxuICAgICAgICBsaXN0ZW5lcjogJ2p1bGlhbicsXG4gICAgICAgIHByaW9yQ29udGV4dDogJ0p1bGlhbiBnZXN0dXJlcyB0b3dhcmQgYSBib3VxdWV0IG9mIHdoaXRlIGxpbGllcyBsZWZ0IGF0IHRoZSBlZGdlIG9mIGhlciBkcmVzc2luZyBtaXJyb3IuJyxcbiAgICAgICAgc3Bva2VuTGluZTogJ1x1MjAxQ05vLCByZWFsbHlcdTIwMTRrZWVwIHRoZSBmbG93ZXJzLiBZb3UgY2xlYXJseSAqZWFybmVkKiB0aGVtLlx1MjAxRCcsXG4gICAgICAgIGNsdWVIaW50OiAnUmVmdXNpbmcgdGhlIGdpZnQgd2hpbGUgc3RyZXNzaW5nIFx1MjAxQ2Vhcm5lZFx1MjAxRCBleHBvc2VzIGhlciBzdXNwaWNpb24gdGhhdCBoZSBvcmNoZXN0cmF0ZWQgdGhlIG1vbWVudC4nLFxuICAgICAgICBtb3RpdmVzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iM19tMScsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIGlzIGFsbGVyZ2ljIHRvIGxpbGllcyBhbmQgcG9saXRlbHkgYXNrcyBoaW0gdG8gZGlzcG9zZSBvZiB0aGVtLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iM19tMicsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIGlzIHByb3VkbHkgY29uZ3JhdHVsYXRpbmcgaGltIG9uIGEgcHJvbW90aW9uIHNoZSBzdXBwb3J0cy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTFfYjNfbTMnLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSByZWZ1c2VzIHRvIGFjY2VwdCBob2xsb3cgZmxhdHRlcnkgZnJvbSBzb21lb25lIGhvcGluZyBzaGUgZmFpbHMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGFnZURpcmVjdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2IzX2QxJyxcbiAgICAgICAgICAgIHRleHQ6ICdbYXZvaWRzIGV5ZSBjb250YWN0LCBwdXNoZXMgYm91cXVldCBiYWNrIHdpdGggb25lIGZpbmdlcl0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iM19kMicsXG4gICAgICAgICAgICB0ZXh0OiAnW2luaGFsZXMgdGhlIGZsb3dlcnMgZGVlcGx5IHdpdGggYSBqb3lmdWwgc2lnaF0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTFfYjNfZDMnLFxuICAgICAgICAgICAgdGV4dDogJ1tsYXVnaHMgbG91ZGx5IGFuZCB0b3NzZXMgcGV0YWxzIGludG8gdGhlIGFpcl0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXJlY3Rvckluc2lnaHQ6XG4gICAgICAgICAgJ1BoeXNpY2FsIGRpc3RhbmNlXHUyMDE0cHVzaGluZyB0aGUgZ2lmdCBhd2F5IHdpdGggYSBzaW5nbGUgZmluZ2VyXHUyMDE0bGV0cyB0aGUgYXVkaWVuY2UgZmVlbCBoZXIgcmVqZWN0aW9uIGJlZm9yZSB0aGUgd29yZHMgbGFuZC4nLFxuICAgICAgICBhY3RvckRlbGl2ZXJ5OiAnXHUyMDFDVGhhdCBsaXR0bGUgcHVzaCBzYXlzIGV2ZXJ5dGhpbmcgc2hlIHJlZnVzZXMgdG8gc2hvdXQuXHUyMDFEJyxcbiAgICAgICAgY29uZnVzZWRSZWFjdGlvbjogJ1x1MjAxQ0lcdTIwMTltIGxvc2luZyBDbGFyYVx1MjAxOXMgcG9pc2UgaGVyZVx1MjAxNGxldCBtZSBjaGVjayBoZXIgdHJ1ZSBpbnRlbnQuXHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ0dsYW5jZScsICdQdXNoJywgJ0hvbGQnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTFfYjQnLFxuICAgICAgICBiZWF0TnVtYmVyOiA0LFxuICAgICAgICBzcGVha2VyOiAnanVsaWFuJyxcbiAgICAgICAgbGlzdGVuZXI6ICdjbGFyYScsXG4gICAgICAgIHByaW9yQ29udGV4dDogJ1RoZSBmaXZlLW1pbnV0ZSB3YXJuaW5nIGJlbGwgY2hpbWVzIG92ZXJoZWFkLiBOZWl0aGVyIGFjdG9yIG1vdmVzIGZyb20gdGhlIHRhcGVkIGNlbnRlciBtYXJrLicsXG4gICAgICAgIHNwb2tlbkxpbmU6ICdcdTIwMUNXZWxsXHUyMDE0c29tZW9uZSBoYXMgdG8gbWFrZSBzdXJlIHRoZSBjdXJ0YWluIGdvZXMgdXAgKnRvbmlnaHQqLlx1MjAxRCcsXG4gICAgICAgIGNsdWVIaW50OiAnVGhlIGRhc2ggc2lnbmFscyBoaW0gZHJvcHBpbmcgdGhlIHBvbGl0ZSBmYWNhZGU7IGhlIGlzIHN0YWtpbmcgaGlzIGNsYWltIHVuZGVyIHByZXNzdXJlLicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2ExX2I0X20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBpcyB3b3JyaWVkIHRoZSBzdGFnZWhhbmRzIGZvcmdvdCBob3cgdG8gb3BlcmF0ZSB0aGUgY3VydGFpbiByb3BlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iNF9tMicsXG4gICAgICAgICAgICB0ZXh0OiAnSGUgZHJvcHMgdGhlIHBvbGl0ZSBhY3QgdG8gY2hhbGxlbmdlIGhlciBkaXJlY3RseSBmb3IgdGhlIHNwb3RsaWdodC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iNF9tMycsXG4gICAgICAgICAgICB0ZXh0OiAnSGUgd2FudHMgdG8gY2FuY2VsIG9wZW5pbmcgbmlnaHQgc28gZXZlcnlvbmUgY2FuIGdvIGhvbWUgZWFybHkuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RhZ2VEaXJlY3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iNF9kMScsXG4gICAgICAgICAgICB0ZXh0OiAnW2Jvd3MgZGVlcGx5IGFuZCByZXRyZWF0cyBiZWhpbmQgdGhlIHZlbHZldCBjdXJ0YWluXScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iNF9kMicsXG4gICAgICAgICAgICB0ZXh0OiAnW3N0ZXBzIGludG8gaGVyIHNwb3RsaWdodCwgaG9sZHMgaGVyIGdhemUgd2l0aG91dCBibGlua2luZ10nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMV9iNF9kMycsXG4gICAgICAgICAgICB0ZXh0OiAnW2NoZWNrcyBoaXMgd3Jpc3R3YXRjaCBuZXJ2b3VzbHkgYW5kIGh1cnJpZXMgb3V0XScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpcmVjdG9ySW5zaWdodDpcbiAgICAgICAgICAnU3RlcHBpbmcgZGlyZWN0bHkgaW50byBoZXIgbGlnaHQgdHVybnMgc3Bva2VuIGp1c3RpZmljYXRpb24gaW50byBhbiB1bm1pc3Rha2FibGUgcG93ZXIgZ3JhYi4nLFxuICAgICAgICBhY3RvckRlbGl2ZXJ5OiAnXHUyMDFDRWxlY3RyaWMhIFlvdSBjYW4gaGVhciB0aGUgd2hvbGUgc3RhZ2UgaG9sZCBpdHMgYnJlYXRoLlx1MjAxRCcsXG4gICAgICAgIGNvbmZ1c2VkUmVhY3Rpb246ICdcdTIwMUNJZiBJIHN0ZXAgYXdheSB0aGVyZSwgdGhlIHRlbnNpb24gZXZhcG9yYXRlcyBjb21wbGV0ZWx5XHUyMDI2XHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ0NoaW1lJywgJ1N0ZXAnLCAnTG9jayddLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhY3RfMicsXG4gICAgYWN0TGFiZWw6ICdBQ1QgSUknLFxuICAgIHRpdGxlOiAnVGhlIFNpbHZlciBIZWlybG9vbScsXG4gICAgc2V0dGluZzogJ0NhbmRsZWxpdCBEaW5pbmcgUm9vbSBcdTAwQjcgRXZlIG9mIEVzdGF0ZSBQcm9iYXRlJyxcbiAgICBwcmVtaXNlOlxuICAgICAgJ0FmdGVyIHRocmVlIHllYXJzIHdpdGhvdXQgYSBsZXR0ZXIsIEFydGh1ciBhcnJpdmVkIHVuYW5ub3VuY2VkIGF0IEVsZWFub3JcdTIwMTlzIGRpbm5lciB0YWJsZVx1MjAxNGp1c3QgdHdlbHZlIGhvdXJzIGJlZm9yZSB0aGUgZmFtaWx5IGVzdGF0ZSBkZWVkIGlzIHNldHRsZWQuJyxcbiAgICBsZWZ0QWN0b3I6ICdlbGVhbm9yJyxcbiAgICByaWdodEFjdG9yOiAnYXJ0aHVyJyxcbiAgICBzcG90bGlnaHRUaW50OiAnI2Q4YjQ3YycsXG4gICAgYmVhdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMl9iMScsXG4gICAgICAgIGJlYXROdW1iZXI6IDEsXG4gICAgICAgIHNwZWFrZXI6ICdlbGVhbm9yJyxcbiAgICAgICAgbGlzdGVuZXI6ICdhcnRodXInLFxuICAgICAgICBwcmlvckNvbnRleHQ6ICdFbGVhbm9yIHNldHMgZG93biB0aGUgc2lsdmVyIGxhZGxlIHdpdGggaW1tYWN1bGF0ZSBwcmVjaXNpb247IEFydGh1clx1MjAxOXMgY2hhaXIgaGFzIGJlZW4gZW1wdHkgZm9yIHRocmVlIHdpbnRlcnMuJyxcbiAgICAgICAgc3Bva2VuTGluZTogJ1x1MjAxQ1RocmVlIHllYXJzIGF3YXksIGFuZCB5b3UgY2hvb3NlICp0b25pZ2h0KiB0byBtaXNzIG15IHJvYXN0Llx1MjAxRCcsXG4gICAgICAgIGNsdWVIaW50OiAnU2hlIHRhbGtzIGFib3V0IGRpbm5lciwgeWV0IGhlciB0aW1pbmcgY3VlIChcdTIwMUN0b25pZ2h0XHUyMDFEKSBwb2ludHMgc3RyYWlnaHQgdG8gdG9tb3Jyb3dcdTIwMTlzIGVzdGF0ZSBoZWFyaW5nLicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IxX20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGUgaXMgaHVydCBieSBoaXMgc2lsZW5jZSBhbmQgc3VzcGVjdHMgaGUgcmV0dXJuZWQgb25seSBmb3IgdGhlIGVzdGF0ZS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9iMV9tMicsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIGlzIGdlbnVpbmVseSBwcm91ZCB0aGF0IGhlIHJlbWVtYmVyZWQgaGVyIGZhdm9yaXRlIHJlY2lwZS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjFfbTMnLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSBpcyBhbm5veWVkIGJlY2F1c2Ugc2hlIG9ubHkgY29va2VkIGVub3VnaCBmb29kIGZvciBvbmUgcGVyc29uLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0YWdlRGlyZWN0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjFfZDEnLFxuICAgICAgICAgICAgdGV4dDogJ1tzZXRzIGxhZGxlIGRvd24gd2l0aCBhIGNyaXNwIGNsaW5rLCBrZWVwcyBleWVzIG9uIGhlciBwbGF0ZV0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9iMV9kMicsXG4gICAgICAgICAgICB0ZXh0OiAnW2NsYXBzIGpveWZ1bGx5IGFuZCBwb3VycyBoaW0gYSBnZW5lcm91cyBnbGFzc10nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjFfZDMnLFxuICAgICAgICAgICAgdGV4dDogJ1t5YXducyBsb3VkbHkgYW5kIHN0cmV0Y2hlcyBiYWNrIGluIGhlciBjaGFpcl0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXJlY3Rvckluc2lnaHQ6XG4gICAgICAgICAgJ0NvbnRyb2xsZWQgdGFibGUgbWFubmVycyBhbmQgYSBzaW5nbGUgc2hhcnAgY2xpbmsgY29udmV5IHllYXJzIG9mIHdvdW5kZWQgcHJpZGUgZmFyIGxvdWRlciB0aGFuIHllbGxpbmcuJyxcbiAgICAgICAgYWN0b3JEZWxpdmVyeTogJ1x1MjAxQ09oLCB0aGF0IHF1aWV0IGNsaW5rIG9mIHNpbHZlclx1MjAxNGNoaWxscyFcdTIwMUQnLFxuICAgICAgICBjb25mdXNlZFJlYWN0aW9uOiAnXHUyMDFDV2FpdCwgRWxlYW5vciB3b3VsZG5cdTIwMTl0IHJlYWN0IHNvIGxpZ2h0bHkgYWZ0ZXIgdGhyZWUgeWVhcnNcdTIwMjZcdTIwMUQnLFxuICAgICAgICBydW5UaHJvdWdoV29yZHM6IFsnUG91cicsICdDbGluaycsICdTdGlsbCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMl9iMicsXG4gICAgICAgIGJlYXROdW1iZXI6IDIsXG4gICAgICAgIHNwZWFrZXI6ICdhcnRodXInLFxuICAgICAgICBsaXN0ZW5lcjogJ2VsZWFub3InLFxuICAgICAgICBwcmlvckNvbnRleHQ6ICdBcnRodXIgZm9sZHMgYW5kIHVuZm9sZHMgaGlzIGxpbmVuIG5hcGtpbiBiZXNpZGUgYW4gdW50b3VjaGVkIGdsYXNzIG9mIHdhdGVyLicsXG4gICAgICAgIHNwb2tlbkxpbmU6ICdcdTIwMUNJIGRpZG5cdTIwMTl0IGNvbWUgZm9yIHRoZSBob3VzZSwgRWxlYW5vci4gSSBqdXN0Li4uICpkcm92ZSBwYXN0KiB0aGUgZ2F0ZS5cdTIwMUQnLFxuICAgICAgICBjbHVlSGludDogJ1RoZSBoZXNpdGFudCBlbGxpcHNpcyBiZWZvcmUgXHUyMDFDZHJvdmUgcGFzdFx1MjAxRCByZXZlYWxzIGEgcmVoZWFyc2VkIGV4Y3VzZSBjb2xsaWRpbmcgd2l0aCByZWFsIGd1aWx0LicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IyX20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdIaXMgY2FyIGdlbnVpbmVseSBicm9rZSBkb3duIG91dHNpZGUgdGhlIGRyaXZld2F5IGJ5IHB1cmUgY29pbmNpZGVuY2UuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IyX20yJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBmZWVscyBndWlsdHkgZm9yIHN0YXlpbmcgYXdheSBhbmQgaXMgaGlkaW5nIGJvdGggc2hhbWUgYW5kIGRlc3BlcmF0aW9uLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IyX20zJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSB3YW50cyB0byBicmFnIGFib3V0IGhvdyBzdWNjZXNzZnVsIGhpcyBsaWZlIGhhcyBiZWVuIGF3YXkgZnJvbSBob21lLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN0YWdlRGlyZWN0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjJfZDEnLFxuICAgICAgICAgICAgdGV4dDogJ1tmb2xkcyBuYXBraW4gbmVydm91c2x5LCBnbGFuY2VzIGF3YXkgb24gdGhlIHBhdXNlXScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IyX2QyJyxcbiAgICAgICAgICAgIHRleHQ6ICdbc2xhbXMgZmlzdCBvbiB0aGUgdGFibGUgYW5kIGRlbWFuZHMgdGhlIGtleXNdJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IyX2QzJyxcbiAgICAgICAgICAgIHRleHQ6ICdbd2lua3MgcGxheWZ1bGx5IGFuZCBsZWFucyBiYWNrIHdoaXN0bGluZ10nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXJlY3Rvckluc2lnaHQ6XG4gICAgICAgICAgJ1Jlc3RsZXNzIGhhbmRzIGFuZCBhbiBhdmVydGVkIGdhemUgb24gdGhlIGVsbGlwc2lzIGxldCB0aGUgYXVkaWVuY2Ugc2VlIHRoZSBjcmFjayBpbiBoaXMgY2FzdWFsIHN0b3J5LicsXG4gICAgICAgIGFjdG9yRGVsaXZlcnk6ICdcdTIwMUNHb3QgaXRcdTIwMTRoZSB3YW50cyB0byBzb3VuZCBjYXN1YWwsIHlldCBoaXMgaGFuZHMgYmV0cmF5IGhpbS5cdTIwMUQnLFxuICAgICAgICBjb25mdXNlZFJlYWN0aW9uOiAnXHUyMDFDVGhhdCBjdWUgZmVlbHMgdG9vIGJvbGRcdTIwMTRBcnRodXJcdTIwMTlzIHRyeWluZyB0byBkb2RnZSB0aGUgdHJ1dGguXHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ0ZvbGQnLCAnUGF1c2UnLCAnR2xhbmNlJ10sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2EyX2IzJyxcbiAgICAgICAgYmVhdE51bWJlcjogMyxcbiAgICAgICAgc3BlYWtlcjogJ2VsZWFub3InLFxuICAgICAgICBsaXN0ZW5lcjogJ2FydGh1cicsXG4gICAgICAgIHByaW9yQ29udGV4dDogJ0EgZ3JhbmRmYXRoZXIgY2xvY2sgdGlja3MgaW4gdGhlIHNpbGVuY2UuIEVsZWFub3IgdG91Y2hlcyB0aGUgYW50aXF1ZSBicm9vY2ggYXQgaGVyIGNvbGxhci4nLFxuICAgICAgICBzcG9rZW5MaW5lOiAnXHUyMDFDRnVubnkgaG93IHRoZSBnYXRlIG9ubHkgb3BlbnMgd2hlbiB0aGUgKmxhd3llcnMqIGNhbGwuXHUyMDFEJyxcbiAgICAgICAgY2x1ZUhpbnQ6ICdcdTIwMUNGdW5ueVx1MjAxRCBpcyBpcm9uaWMgdW5kZXJzdGF0ZW1lbnRcdTIwMTRzaGUgaXMgcXVpZXRseSBjb25mcm9udGluZyBoaXMgcGF0dGVybiBvZiBjb252ZW5pZW5jZS4nLFxuICAgICAgICBtb3RpdmVzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9iM19tMScsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIGlzIG1ha2luZyBhIGxpZ2h0aGVhcnRlZCBqb2tlIGFib3V0IHRoZSBydXN0eSBpcm9uIGhpbmdlcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjNfbTInLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSBpcyBjYWxsaW5nIG91dCBoaXMgb3Bwb3J0dW5pc20gd2hpbGUgZ3VhcmRpbmcgaGVyIGRlZXBlciBsb25lbGluZXNzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IzX20zJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGUgZm9yZ290IHRoZSBsYXd5ZXJzXHUyMDE5IHBob25lIG51bWJlciBhbmQgd2FudHMgQXJ0aHVyIHRvIHJlbWluZCBoZXIuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RhZ2VEaXJlY3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9iM19kMScsXG4gICAgICAgICAgICB0ZXh0OiAnW2NodWNrbGVzIHdhcm1seSBhbmQgcGF0cyBoaXMgc2hvdWxkZXJdJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2IzX2QyJyxcbiAgICAgICAgICAgIHRleHQ6ICdbbG9uZyBwYXVzZSBiZWZvcmUgc3BlYWtpbmcsIHZvaWNlIHF1aWV0IGFuZCByYXpvci1zdGVhZHldJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjNfZDMnLFxuICAgICAgICAgICAgdGV4dDogJ1tzdGFuZHMgdXAgYWJydXB0bHkgYW5kIHJ1bnMgb3V0IG9mIHRoZSBkaW5pbmcgcm9vbV0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXJlY3Rvckluc2lnaHQ6XG4gICAgICAgICAgJ0xldHRpbmcgdGhlIHNpbGVuY2Ugc3RyZXRjaCBiZWZvcmUgZGVsaXZlcmluZyBhIHF1aWV0LCBzdGVhZHkgbGluZSBnaXZlcyBFbGVhbm9yIGRldmFzdGF0aW5nIGVtb3Rpb25hbCBhdXRob3JpdHkuJyxcbiAgICAgICAgYWN0b3JEZWxpdmVyeTogJ1x1MjAxQ1llc1x1MjAxNHNpbGVuY2UgZG9lcyBoYWxmIHRoZSB3b3JrIGJlZm9yZSBJIGV2ZW4gc3BlYWsuXHUyMDFEJyxcbiAgICAgICAgY29uZnVzZWRSZWFjdGlvbjogJ1x1MjAxQ0htbSwgdGhhdCBkZWxpdmVyeSB1bmRlcmN1dHMgdGhlIHdlaWdodCBvZiBoZXIgZ3JpZWZcdTIwMjZcdTIwMUQnLFxuICAgICAgICBydW5UaHJvdWdoV29yZHM6IFsnVGljaycsICdCcmVhdGhlJywgJ0N1dCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMl9iNCcsXG4gICAgICAgIGJlYXROdW1iZXI6IDQsXG4gICAgICAgIHNwZWFrZXI6ICdhcnRodXInLFxuICAgICAgICBsaXN0ZW5lcjogJ2VsZWFub3InLFxuICAgICAgICBwcmlvckNvbnRleHQ6ICdBcnRodXIgcHVzaGVzIGhpcyBjaGFpciBiYWNrIGhhbGYgYW4gaW5jaCwgc3RhcmluZyBhdCBoaXMgcmVmbGVjdGlvbiBpbiB0aGUgcG9saXNoZWQgc2lsdmVyLicsXG4gICAgICAgIHNwb2tlbkxpbmU6ICdcdTIwMUNLZWVwIHRoZSBzaWx2ZXIsIHRoZW4uIEl0XHUyMDE5cyB0aGUgb25seSB0aGluZyBoZXJlIHRoYXQgKm5ldmVyIGZvcmdpdmVzKi5cdTIwMUQnLFxuICAgICAgICBjbHVlSGludDogJ0hlIHByb2plY3RzIGhpcyBhY2N1c2F0aW9uIG9udG8gdGhlIHNpbHZlciwgaW5kaXJlY3RseSBhZG1pdHRpbmcgaGUgZmVlbHMgc2hlIHdpbGwgbmV2ZXIgZm9yZ2l2ZSBoaW0uJyxcbiAgICAgICAgbW90aXZlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjRfbTEnLFxuICAgICAgICAgICAgdGV4dDogJ0hlIGJlbGlldmVzIHRoZSBzaWx2ZXJ3YXJlIGlzIGN1cnNlZCBhbmQgcmVmdXNlcyB0byB0b3VjaCBpdC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjRfbTInLFxuICAgICAgICAgICAgdGV4dDogJ0hlIGlzIHRpcmVkIG9mIHBvbGlzaGluZyBoZWlybG9vbXMgYW5kIHByZWZlcnMgbW9kZXJuIHBsYXRlcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTJfYjRfbTMnLFxuICAgICAgICAgICAgdGV4dDogJ0hlIGlzIHJlYWxseSBwbGVhZGluZyB0byBrbm93IGlmIHNoZSBjYW4gZXZlciBmb3JnaXZlIGhpbSwgbm90IHRoZSBzaWx2ZXIuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGFnZURpcmVjdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2I0X2QxJyxcbiAgICAgICAgICAgIHRleHQ6ICdbdm9pY2UgZHJvcHMgdG8gYSByYXcgd2hpc3BlciwgbWVldHMgaGVyIGV5ZXMgYXQgbGFzdF0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhMl9iNF9kMicsXG4gICAgICAgICAgICB0ZXh0OiAnW3NtaXJrcyBzbXVnbHkgYW5kIHBvY2tldHMgYSBzaWx2ZXIgc3Bvb25dJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EyX2I0X2QzJyxcbiAgICAgICAgICAgIHRleHQ6ICdbc2hvdXRzIGNoZWVyZnVsbHkgYXMgaWYgb2ZmZXJpbmcgYSB0b2FzdF0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXJlY3Rvckluc2lnaHQ6XG4gICAgICAgICAgJ0Ryb3BwaW5nIHRoZSB2b2x1bWUgYW5kIGZpbmFsbHkgbWVldGluZyBoZXIgZ2F6ZSBzaGlmdHMgdGhlIHNjZW5lIGZyb20gYXJtb3IgdG8gcmF3IHZ1bG5lcmFiaWxpdHkuJyxcbiAgICAgICAgYWN0b3JEZWxpdmVyeTogJ1x1MjAxQ1RoZXJlIGl0IGlzXHUyMDE0dGhlIGFybW9yIGZpbmFsbHkgZmFsbHMgYXdheS5cdTIwMUQnLFxuICAgICAgICBjb25mdXNlZFJlYWN0aW9uOiAnXHUyMDFDV2FpdCwgaWYgSSBwbGF5IHRoYXQgc211Z2x5LCB3ZSBsb3NlIHRoZSBoZWFydCBvZiB0aGUgc2NlbmUuXHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ0xvd2VyJywgJ0xvb2snLCAnUmV2ZWFsJ10sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FjdF8zJyxcbiAgICBhY3RMYWJlbDogJ0FDVCBJSUknLFxuICAgIHRpdGxlOiAnVGhlIEZpbmFsIERyYWZ0JyxcbiAgICBzZXR0aW5nOiAnTGF0ZS1OaWdodCBTdHVkaW8gXHUwMEI3IE5pZ2h0IEJlZm9yZSBQcmVzcyBQcmV2aWV3JyxcbiAgICBwcmVtaXNlOlxuICAgICAgJ1BsYXl3cmlnaHQgQ2xhcmEgYW5kIHByb2R1Y2VyIEFydGh1clx1MjAxNG9uY2UgY3JlYXRpdmUgcGFydG5lcnNcdTIwMTRjbGFzaCBvdmVyIHRoZSBwbGF5XHUyMDE5cyBlbmRpbmcsIHdoaWNoIG1pcnJvcnMgdGhlIG5pZ2h0IEFydGh1ciBhYmFuZG9uZWQgdGhlaXIgZmlyc3QgdGhlYXRlciBjb21wYW55LicsXG4gICAgbGVmdEFjdG9yOiAnY2xhcmEnLFxuICAgIHJpZ2h0QWN0b3I6ICdhcnRodXInLFxuICAgIHNwb3RsaWdodFRpbnQ6ICcjZTM5YjZkJyxcbiAgICBiZWF0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2EzX2IxJyxcbiAgICAgICAgYmVhdE51bWJlcjogMSxcbiAgICAgICAgc3BlYWtlcjogJ2FydGh1cicsXG4gICAgICAgIGxpc3RlbmVyOiAnY2xhcmEnLFxuICAgICAgICBwcmlvckNvbnRleHQ6ICdBcnRodXIgc2xpZGVzIHR3byByZWQtaW5rZWQgbWFudXNjcmlwdCBwYWdlcyBiYWNrIGFjcm9zcyB0aGUgd29ya3RhYmxlIGJlbmVhdGggYSBzaW5nbGUgZGVzayBsYW1wLicsXG4gICAgICAgIHNwb2tlbkxpbmU6ICdcdTIwMUNJdFx1MjAxOXMgYSAqYnJhdmUqIGVuZGluZywgQ2xhcmEuIFRydWx5LiBDcml0aWNzIG1pZ2h0IGp1c3QgZmluZCBpdC4uLiBhYnJ1cHQuXHUyMDFEJyxcbiAgICAgICAgY2x1ZUhpbnQ6ICdQcmFpc2luZyBhIGRyYWZ0IGFzIFx1MjAxQ2JyYXZlXHUyMDFEIGJlZm9yZSBibGFtaW5nIGh5cG90aGV0aWNhbCBcdTIwMUNjcml0aWNzXHUyMDFEIGlzIGNsYXNzaWMgZGlwbG9tYXRpYyBkZWZsZWN0aW9uLicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IxX20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBnZW51aW5lbHkgYWRvcmVzIHRoZSBlbmRpbmcgYW5kIHdhbnRzIHRvIHByaW50IGV4dHJhIGNvcGllcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYjFfbTInLFxuICAgICAgICAgICAgdGV4dDogJ0hlIGhhdGVzIGhvdyBjbG9zZWx5IHRoZSBlbmRpbmcgZXhwb3NlcyBoaXMgb3duIHBhc3QgYmV0cmF5YWwsIHNvIGhlIGJsYW1lcyBjcml0aWNzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IxX20zJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBoYXNuXHUyMDE5dCBhY3R1YWxseSByZWFkIHRoZSBsYXN0IHR3byBwYWdlcyB5ZXQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RhZ2VEaXJlY3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iMV9kMScsXG4gICAgICAgICAgICB0ZXh0OiAnW3NsaWRlcyBwYWdlcyBhd2F5IGdlbnRseSwgY2xlYXJzIHRocm9hdCBiZWZvcmUgXHUyMDFDYWJydXB0XHUyMDFEXScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IxX2QyJyxcbiAgICAgICAgICAgIHRleHQ6ICdbdGhyb3dzIHRoZSBzY3JpcHQgaW4gdGhlIGFpciBjZWxlYnJhdGluZ10nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYjFfZDMnLFxuICAgICAgICAgICAgdGV4dDogJ1t0ZWFycyB0aGUgbWFudXNjcmlwdCBpbiBoYWxmIHdpdGhvdXQgc3BlYWtpbmddJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlyZWN0b3JJbnNpZ2h0OlxuICAgICAgICAgICdBIHBvbGl0ZSB0aHJvYXQtY2xlYXIgYW5kIHNsaWRpbmcgdGhlIHBhZ2VzIGF3YXkgc2hvdyBBcnRodXIgdHJ5aW5nIHRvIHN0YXkgXHUyMDFDcHJvZmVzc2lvbmFsXHUyMDFEIHdoaWxlIGRvZGdpbmcgcGVyc29uYWwgdHJ1dGguJyxcbiAgICAgICAgYWN0b3JEZWxpdmVyeTogJ1x1MjAxQ1Nwb3Qgb25cdTIwMTRoaWRpbmcgcGVyc29uYWwgcGFuaWMgYmVoaW5kIHByb2R1Y2VyIG5vdGVzLlx1MjAxRCcsXG4gICAgICAgIGNvbmZ1c2VkUmVhY3Rpb246ICdcdTIwMUNUaGF0IGZlZWxzIHRvbyBibHVudFx1MjAxNEFydGh1clx1MjAxOXMgdHJ5aW5nIHRvIHNvdW5kIGRpcGxvbWF0aWMgaGVyZS5cdTIwMUQnLFxuICAgICAgICBydW5UaHJvdWdoV29yZHM6IFsnU2xpZGUnLCAnQ2xlYXInLCAnRG9kZ2UnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTNfYjInLFxuICAgICAgICBiZWF0TnVtYmVyOiAyLFxuICAgICAgICBzcGVha2VyOiAnY2xhcmEnLFxuICAgICAgICBsaXN0ZW5lcjogJ2FydGh1cicsXG4gICAgICAgIHByaW9yQ29udGV4dDogJ0NsYXJhIGRvZXMgbm90IHRvdWNoIHRoZSByZWQtbWFya2VkIHBhZ2VzLiBTaGUgY2FwcyBoZXIgZm91bnRhaW4gcGVuIHNsb3dseS4nLFxuICAgICAgICBzcG9rZW5MaW5lOiAnXHUyMDFDWW91IG1lYW4gKnlvdSogZG9uXHUyMDE5dCB3YW50IHRoZSBhdWRpZW5jZSByZW1lbWJlcmluZyB3aG8gd2Fsa2VkIG91dC5cdTIwMUQnLFxuICAgICAgICBjbHVlSGludDogJ1B1dHRpbmcgc2hhcnAgd2VpZ2h0IG9uIFx1MjAxQ3lvdVx1MjAxRCBzdHJpcHMgYXdheSBoaXMgc2hpZWxkIG9mIFx1MjAxQ3RoZSBjcml0aWNzXHUyMDFEIGFuZCBuYW1lcyB0aGUgcmVhbCB3b3VuZC4nLFxuICAgICAgICBtb3RpdmVzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iMl9tMScsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIGlzIGFza2luZyBBcnRodXIgdG8gcmVtaW5kIGhlciB3aGljaCBjaGFyYWN0ZXIgZXhpdHMgaW4gQWN0IFRocmVlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iMl9tMicsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIHNlZXMgc3RyYWlnaHQgdGhyb3VnaCBoaXMgY3JpdGlxdWUgYW5kIGNvbmZyb250cyBoaW0gZm9yIGFiYW5kb25pbmcgdGhlbS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iMl9tMycsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIHdvcnJpZXMgdGhlIGF1ZGllbmNlIG1pZ2h0IGxlYXZlIHRoZSB0aGVhdGVyIGR1cmluZyBpbnRlcm1pc3Npb24uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3RhZ2VEaXJlY3Rpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iMl9kMScsXG4gICAgICAgICAgICB0ZXh0OiAnW2dpZ2dsZXMgbmVydm91c2x5IGFuZCBzY3JpYmJsZXMgb3V0IHRoZSBzY2VuZV0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYjJfZDInLFxuICAgICAgICAgICAgdGV4dDogJ1tjYXBzIHBlbiB3aXRoIGEgY3Jpc3AgY2xpY2ssIGxlYW5zIGZvcndhcmQgaW50byB0aGUgbGFtcCBsaWdodF0nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iMl9kMycsXG4gICAgICAgICAgICB0ZXh0OiAnW3R1cm5zIGhlciBiYWNrIGFuZCBzdGFyZXMgb3V0IHRoZSB3aW5kb3cgc2lsZW50bHldJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlyZWN0b3JJbnNpZ2h0OlxuICAgICAgICAgICdMZWFuaW5nIGZvcndhcmQgaW50byB0aGUgbGlnaHQgcGh5c2ljYWxseSByZXZlcnNlcyBjb250cm9sIG9mIHRoZSByb29tLCBwdW5jdHVhdGluZyBoZXIgZGlyZWN0IGhpdC4nLFxuICAgICAgICBhY3RvckRlbGl2ZXJ5OiAnXHUyMDFDQ3Jpc3AgY2xpY2sgb2YgdGhlIHBlblx1MjAxNGFuZCBzdHJhaWdodCBpbnRvIHRoZSBsaWdodC4gTG92ZSBpdC5cdTIwMUQnLFxuICAgICAgICBjb25mdXNlZFJlYWN0aW9uOiAnXHUyMDFDV2FpdCwgdHVybmluZyBhd2F5IHdlYWtlbnMgaGVyIGNvbmZyb250YXRpb24gcmlnaHQgd2hlbiBzaGUgbGFuZHMgaXQuXHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ0NhcCcsICdMZWFuJywgJ05hbWUnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTNfYjMnLFxuICAgICAgICBiZWF0TnVtYmVyOiAzLFxuICAgICAgICBzcGVha2VyOiAnYXJ0aHVyJyxcbiAgICAgICAgbGlzdGVuZXI6ICdjbGFyYScsXG4gICAgICAgIHByaW9yQ29udGV4dDogJ0FydGh1clx1MjAxOXMgamF3IHRpZ2h0ZW5zLiBIZSBzdHJhaWdodGVucyB0aGUgbmVhdCBzdGFjayBvZiBjdWUgc2hlZXRzIHR3aWNlLicsXG4gICAgICAgIHNwb2tlbkxpbmU6ICdcdTIwMUNJIGN1dCB0aG9zZSB0d28gcGFnZXMgdG8gcHJvdGVjdCB0aGUgKnBhY2luZypcdTIwMTRub3RoaW5nIGVsc2UuXHUyMDFEJyxcbiAgICAgICAgY2x1ZUhpbnQ6ICdBZGRpbmcgXHUyMDFDXHUyMDE0bm90aGluZyBlbHNlXHUyMDFEIHVucHJvbXB0ZWQgaXMgYSBjbGFzc2ljIGRlZmVuc2l2ZSB0ZWxsIHRoYXQgaXQgaXMgYWJvdXQgZXZlcnl0aGluZyBlbHNlLicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IzX20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBpcyBpbnNpc3Rpbmcgb24gYSB0ZWNobmljYWwgZXhjdXNlIHRvIGF2b2lkIGFkbWl0dGluZyBoaXMgZ3VpbHQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYjNfbTInLFxuICAgICAgICAgICAgdGV4dDogJ0hlIGlzIHN0cmljdGx5IGNvbmNlcm5lZCB0aGF0IHRoZSBwbGF5IHJ1bnMgdHdvIG1pbnV0ZXMgdG9vIGxvbmcuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IzX20zJyxcbiAgICAgICAgICAgIHRleHQ6ICdIZSBhY2NpZGVudGFsbHkgbWlzcGxhY2VkIHRoZSBwYWdlcyBhbmQgaXMgdG9vIGVtYmFycmFzc2VkIHRvIHNheSBzby4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGFnZURpcmVjdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IzX2QxJyxcbiAgICAgICAgICAgIHRleHQ6ICdbdGFwcyBzdGFjayBvZiBwYWdlcyBzdGlmZmx5LCBzcGVha3MgYSBiZWF0IHRvbyBmYXN0XScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2IzX2QyJyxcbiAgICAgICAgICAgIHRleHQ6ICdbbm9kcyBzZXJlbmVseSB3aXRoIGEgcmVsYXhlZCBvcGVuIHNtaWxlXScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iM19kMycsXG4gICAgICAgICAgICB0ZXh0OiAnW2ZhbGxzIGFzbGVlcCBsZWFuaW5nIGFnYWluc3QgdGhlIGRlc2tdJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlyZWN0b3JJbnNpZ2h0OlxuICAgICAgICAgICdSdXNoaW5nIHRoZSBkZW5pYWwgYSBmcmFjdGlvbiB0b28gZmFzdCBiZXRyYXlzIGRlZmVuc2l2ZW5lc3NcdTIwMTR0aGUgZXhhY3Qgb3Bwb3NpdGUgb2YgY2FsbSBwcm9mZXNzaW9uYWxpc20uJyxcbiAgICAgICAgYWN0b3JEZWxpdmVyeTogJ1x1MjAxQ1llcyEgVGhhdCB0aW55IHJ1c2ggZ2l2ZXMgdGhlIHdob2xlIGxpZSBhd2F5Llx1MjAxRCcsXG4gICAgICAgIGNvbmZ1c2VkUmVhY3Rpb246ICdcdTIwMUNJZiBJIHNvdW5kIGNvbXBsZXRlbHkgcmVsYXhlZCwgdGhlIGF1ZGllbmNlIHdvblx1MjAxOXQgY2F0Y2ggdGhlIGNvdmVyLXVwLlx1MjAxRCcsXG4gICAgICAgIHJ1blRocm91Z2hXb3JkczogWydUYXAnLCAnUnVzaCcsICdHdWFyZCddLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhM19iNCcsXG4gICAgICAgIGJlYXROdW1iZXI6IDQsXG4gICAgICAgIHNwZWFrZXI6ICdjbGFyYScsXG4gICAgICAgIGxpc3RlbmVyOiAnYXJ0aHVyJyxcbiAgICAgICAgcHJpb3JDb250ZXh0OiAnQ2xhcmEgcGlja3MgdXAgdGhlIHR3byByZWQtaW5rZWQgcGFnZXMgYW5kIHBsYWNlcyB0aGVtIHNxdWFyZWx5IGJhY2sgb24gdG9wIG9mIHRoZSBmaW5hbCBzY3JpcHQuJyxcbiAgICAgICAgc3Bva2VuTGluZTogJ1x1MjAxQ1RoZW4gbGVhdmUgdGhlbSBpbi4gTGV0XHUyMDE5cyBzZWUgd2hpY2ggb2YgdXMgKmJsaW5rcyogZmlyc3QuXHUyMDFEJyxcbiAgICAgICAgY2x1ZUhpbnQ6ICdQbGFjaW5nIHRoZSBwYWdlcyBiYWNrIG9uIHRvcCB0dXJucyB0aGUgc2NyaXB0IGl0c2VsZiBpbnRvIGEgZGFyZSBvZiBob25lc3R5IGFuZCByZXNvbHZlLicsXG4gICAgICAgIG1vdGl2ZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2I0X20xJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGUgaXMgY2hhbGxlbmdpbmcgaGltIHRvIGEgcGxheWZ1bCBzdGFyaW5nIGNvbnRlc3QgdG8gcmVsaWV2ZSBzdHJlc3MuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2I0X20yJyxcbiAgICAgICAgICAgIHRleHQ6ICdTaGUgcmVmdXNlcyB0byBzb2Z0ZW4gdGhlIHRydXRoIGFuZCBkYXJlcyBoaW0gdG8gZmFjZSB3aGF0IGhlIGRpZC4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iNF9tMycsXG4gICAgICAgICAgICB0ZXh0OiAnU2hlIGFncmVlcyB0byBsZXQgaGltIHJld3JpdGUgdGhlIGVudGlyZSBwbGF5IGhvd2V2ZXIgaGUgcGxlYXNlcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICBzdGFnZURpcmVjdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EzX2I0X2QxJyxcbiAgICAgICAgICAgIHRleHQ6ICdbcGxhY2VzIHBhZ2VzIGZpcm1seSBvbiB0b3AsIGhvbGRzIHN0ZWFkeSBjYWxtIGdhemVdJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYTNfYjRfZDInLFxuICAgICAgICAgICAgdGV4dDogJ1tjcnVtcGxlcyB0aGUgcGFnZXMgYW5kIGRyb3BzIHRoZW0gaW4gdGhlIHdhc3RlYmFza2V0XScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhM19iNF9kMycsXG4gICAgICAgICAgICB0ZXh0OiAnW2Fwb2xvZ2l6ZXMgc29mdGx5IGFuZCBiYWNrcyB0b3dhcmQgdGhlIGRvb3JdJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlyZWN0b3JJbnNpZ2h0OlxuICAgICAgICAgICdDYWxtIHN0aWxsbmVzcyBhbmQgcGxhY2luZyB0aGUgdHJ1dGggYmFjayBvbiB0b3Agb2YgdGhlIHNjcmlwdCBkZWxpdmVycyBhIHRyaXVtcGhhbnQgZmluYWwgY3VydGFpbiBiZWF0LicsXG4gICAgICAgIGFjdG9yRGVsaXZlcnk6ICdcdTIwMUNNYWduaWZpY2VudFx1MjAxNHF1aWV0IHN0ZWVsIHJpZ2h0IHRvIHRoZSBibGFja291dCFcdTIwMUQnLFxuICAgICAgICBjb25mdXNlZFJlYWN0aW9uOiAnXHUyMDFDTm8sIENsYXJhIHdvdWxkblx1MjAxOXQgYmFjayBkb3duIG9uIHRoZSBmaW5hbCBsaW5lIG9mIHRoZSBwbGF5XHUyMDI2XHUyMDFEJyxcbiAgICAgICAgcnVuVGhyb3VnaFdvcmRzOiBbJ1BsYWNlJywgJ1N0ZWFkeScsICdDdXJ0YWluJ10sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IEFDVE9SUyB9IGZyb20gJy4vZGF0YS9zY2VuZXMnO1xuaW1wb3J0IHR5cGUgeyBBY3RvcklkLCBFeHByZXNzaW9uSW5kZXggfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrbGVNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhZ2VWaXN1YWxTdGF0ZSB7XG4gIGxlZnRBY3RvcjogQWN0b3JJZDtcbiAgcmlnaHRBY3RvcjogQWN0b3JJZDtcbiAgYWN0aXZlU3BlYWtlcjogQWN0b3JJZDtcbiAgbGVmdEV4cHI6IEV4cHJlc3Npb25JbmRleDtcbiAgcmlnaHRFeHByOiBFeHByZXNzaW9uSW5kZXg7XG4gIHNwb3RsaWdodFRpbnQ6IHN0cmluZztcbiAgdGhvdWdodEdsb3c6IG51bWJlcjsgLy8gMCA9IGRvcm1hbnQsIDEgPSBpbGx1bWluYXRlZCBnb2xkXG4gIHNoYWtlVGltZXI6IG51bWJlcjtcbiAgYXBwbGF1c2VNb2RlOiBib29sZWFuO1xuICBzaG93Q2FzdDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFN0YWdlUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWFnZTogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdG9yU2hlZXRzOiBQYXJ0aWFsPFJlY29yZDxBY3RvcklkLCBIVE1MSW1hZ2VFbGVtZW50Pj4gPSB7fTtcbiAgcHJpdmF0ZSBtb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrbGVzOiBTcGFya2xlTW90ZVtdID0gW107XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuXG4gIHB1YmxpYyB2aXN1YWw6IFN0YWdlVmlzdWFsU3RhdGUgPSB7XG4gICAgbGVmdEFjdG9yOiAnY2xhcmEnLFxuICAgIHJpZ2h0QWN0b3I6ICdqdWxpYW4nLFxuICAgIGFjdGl2ZVNwZWFrZXI6ICdjbGFyYScsXG4gICAgbGVmdEV4cHI6IDAsXG4gICAgcmlnaHRFeHByOiAwLFxuICAgIHNwb3RsaWdodFRpbnQ6ICcjZjJiODY2JyxcbiAgICB0aG91Z2h0R2xvdzogMCxcbiAgICBzaGFrZVRpbWVyOiAwLFxuICAgIGFwcGxhdXNlTW9kZTogZmFsc2UsXG4gICAgc2hvd0Nhc3Q6IHRydWUsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuaW5pdER1c3RNb3RlcygpO1xuICAgIHRoaXMubG9hZEltYWdlcygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXREdXN0TW90ZXMoKTogdm9pZCB7XG4gICAgdGhpcy5tb3RlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgdGhpcy5tb3Rlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIDAuNzIsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjAwOCxcbiAgICAgICAgdnk6IC0wLjAwNCAtIE1hdGgucmFuZG9tKCkgKiAwLjAwOCxcbiAgICAgICAgcjogMS4xICsgTWF0aC5yYW5kb20oKSAqIDIuMixcbiAgICAgICAgYWxwaGE6IDAuMTYgKyBNYXRoLnJhbmRvbSgpICogMC4zNCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9hZEltYWdlcygpOiB2b2lkIHtcbiAgICBjb25zdCBiZyA9IG5ldyBJbWFnZSgpO1xuICAgIGJnLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvdGhlYXRlcl9zdGFnZS5wbmcnO1xuICAgIGJnLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdJbWFnZSA9IGJnO1xuICAgIH07XG5cbiAgICAoT2JqZWN0LmtleXMoQUNUT1JTKSBhcyBBY3RvcklkW10pLmZvckVhY2goKGlkKSA9PiB7XG4gICAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICAgIGltZy5zcmMgPSBBQ1RPUlNbaWRdLnNoZWV0UGF0aDtcbiAgICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWN0b3JTaGVldHNbaWRdID0gaW1nO1xuICAgICAgfTtcbiAgICB9KTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudD8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgTWF0aC5mbG9vcihyZWN0Py53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjQwLCBNYXRoLmZsb29yKHJlY3Q/LmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQpKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBidXJzdEdvbGRTcGFya2xlcyhpc0xlZnRTcGVha2VyOiBib29sZWFuLCBjb3VudCA9IDI2KTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogKGlzTGVmdFNwZWFrZXIgPyAwLjI0IDogMC43Nik7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuMjU7XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsnI2ZmZDk4YScsICcjZjdiOTU1JywgJyNmZmYyY2MnLCAnI2U1OWE1NCddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGVlZCA9IDM1ICsgTWF0aC5yYW5kb20oKSAqIDEyNTtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjAsXG4gICAgICAgIHk6IGN5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMzUsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gMzUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuOCArIE1hdGgucmFuZG9tKCkgKiAwLjcsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgYnVyc3RBcHBsYXVzZUNvbmZldHRpKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhbGV0dGUgPSBbJyNmZmQ5OGEnLCAnI2YwYjI1NCcsICcjZDY1ZDRmJywgJyNmZmYzZDYnLCAnI2UwYTk2ZCddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDg7IGkrKykge1xuICAgICAgdGhpcy5zcGFya2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy53aWR0aCAqICgwLjEgKyBNYXRoLnJhbmRvbSgpICogMC44KSxcbiAgICAgICAgeTogLTEwIC0gTWF0aC5yYW5kb20oKSAqIDYwLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNDIsXG4gICAgICAgIHZ5OiA1NSArIE1hdGgucmFuZG9tKCkgKiA5MCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMi4yICsgTWF0aC5yYW5kb20oKSAqIDEuNCxcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlckNvbmZ1c2lvblNoYWtlKCk6IHZvaWQge1xuICAgIHRoaXMudmlzdWFsLnNoYWtlVGltZXIgPSAwLjM2O1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMudGltZSArPSBzYWZlRHQ7XG5cbiAgICBpZiAodGhpcy52aXN1YWwuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudmlzdWFsLnNoYWtlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnZpc3VhbC5zaGFrZVRpbWVyIC0gc2FmZUR0KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZHVzdCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIHNhZmVEdCArIE1hdGguc2luKHRoaXMudGltZSAqIDAuNyArIG0ucGhhc2UpICogMC4wMDIgKiBzYWZlRHQ7XG4gICAgICBtLnkgKz0gbS52eSAqIHNhZmVEdDtcbiAgICAgIGlmIChtLnkgPCAtMC4wNSkge1xuICAgICAgICBtLnkgPSAwLjcyO1xuICAgICAgICBtLnggPSAwLjEyICsgTWF0aC5yYW5kb20oKSAqIDAuNzY7XG4gICAgICB9XG4gICAgICBpZiAobS54IDwgMCkgbS54ID0gMTtcbiAgICAgIGlmIChtLnggPiAxKSBtLnggPSAwO1xuICAgIH1cblxuICAgIC8vIFNwYXduIGdlbnRsZSBhbWJpZW50IGFwcGxhdXNlIHNwYXJrbGVzIGR1cmluZyBtYXN0ZXJ5XG4gICAgaWYgKHRoaXMudmlzdWFsLmFwcGxhdXNlTW9kZSAmJiBNYXRoLnJhbmRvbSgpIDwgc2FmZUR0ICogMTQpIHtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMud2lkdGggKiAoMC4xMiArIE1hdGgucmFuZG9tKCkgKiAwLjc2KSxcbiAgICAgICAgeTogLTYsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyOCxcbiAgICAgICAgdnk6IDQyICsgTWF0aC5yYW5kb20oKSAqIDY1LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAyLjQsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBjb2xvcjogTWF0aC5yYW5kb20oKSA+IDAuMyA/ICcjZmZkOThhJyA6ICcjZmZmMGMyJyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzcGFya2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya2xlc1tpXTtcbiAgICAgIHMubGlmZSArPSBzYWZlRHQ7XG4gICAgICBzLnggKz0gcy52eCAqIHNhZmVEdDtcbiAgICAgIHMueSArPSBzLnZ5ICogc2FmZUR0O1xuICAgICAgcy52eSArPSA0NSAqIHNhZmVEdDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEFwcGx5IHN1YnRsZSBjb25mdXNpb24gY2FtZXJhIHNoYWtlXG4gICAgaWYgKHRoaXMudmlzdWFsLnNoYWtlVGltZXIgPiAwKSB7XG4gICAgICBjb25zdCBpbnRlbnNpdHkgPSAodGhpcy52aXN1YWwuc2hha2VUaW1lciAvIDAuMzYpICogNTtcbiAgICAgIGN0eC50cmFuc2xhdGUoXG4gICAgICAgIE1hdGguc2luKHRoaXMudGltZSAqIDY1KSAqIGludGVuc2l0eSxcbiAgICAgICAgTWF0aC5jb3ModGhpcy50aW1lICogNTIpICogaW50ZW5zaXR5ICogMC41XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIDEuIFJpY2ggZGFyayB0aGVhdGVyIGJhc2UgKyBwYWludGVkIHN0YWdlIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxMjBjMGQnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UgJiYgdGhpcy5iZ0ltYWdlLmNvbXBsZXRlICYmIHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpbWdBc3BlY3QgPSB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoIC8gdGhpcy5iZ0ltYWdlLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBjYW52YXNBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IG9mZnNldFggPSAwO1xuICAgICAgbGV0IG9mZnNldFkgPSAwO1xuICAgICAgaWYgKGNhbnZhc0FzcGVjdCA+IGltZ0FzcGVjdCkge1xuICAgICAgICBkcmF3VyA9IHc7XG4gICAgICAgIGRyYXdIID0gdyAvIGltZ0FzcGVjdDtcbiAgICAgICAgb2Zmc2V0WSA9IChoIC0gZHJhd0gpICogMC4zMjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdIID0gaDtcbiAgICAgICAgZHJhd1cgPSBoICogaW1nQXNwZWN0O1xuICAgICAgICBvZmZzZXRYID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgb2Zmc2V0WCwgb2Zmc2V0WSwgZHJhd1csIGRyYXdIKTtcbiAgICB9XG5cbiAgICAvLyAyLiBBdG1vc3BoZXJpYyB2aWduZXR0ZSAmIGxvd2VyIHNjcmlwdC1kZXNrIGRpbW1pbmcgZ3JhZGllbnRcbiAgICBjb25zdCBsb3dlckdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgaCAqIDAuMjUsIDAsIGgpO1xuICAgIGxvd2VyR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTQsIDksIDEwLCAwLjE0KScpO1xuICAgIGxvd2VyR3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMTQsIDksIDEwLCAwLjUyKScpO1xuICAgIGxvd2VyR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTAsIDcsIDgsIDAuOTApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGxvd2VyR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAzLiBEeW5hbWljIGFuaW1hdGVkIHNwb3RsaWdodCBjb25lc1xuICAgIGNvbnN0IGxlZnRBY3RpdmUgPSB0aGlzLnZpc3VhbC5hY3RpdmVTcGVha2VyID09PSB0aGlzLnZpc3VhbC5sZWZ0QWN0b3I7XG4gICAgY29uc3QgcmlnaHRBY3RpdmUgPSB0aGlzLnZpc3VhbC5hY3RpdmVTcGVha2VyID09PSB0aGlzLnZpc3VhbC5yaWdodEFjdG9yO1xuICAgIGNvbnN0IGxlZnRCb29zdCA9IHRoaXMudmlzdWFsLmFwcGxhdXNlTW9kZSA/IDAuMzYgOiBsZWZ0QWN0aXZlID8gMC4zMiA6IDAuMTE7XG4gICAgY29uc3QgcmlnaHRCb29zdCA9IHRoaXMudmlzdWFsLmFwcGxhdXNlTW9kZSA/IDAuMzYgOiByaWdodEFjdGl2ZSA/IDAuMzIgOiAwLjExO1xuXG4gICAgdGhpcy5kcmF3U3BvdGxpZ2h0QmVhbSh3ICogMC4yOCwgMCwgdyAqIDAuMjIsIGggKiAwLjU4LCB3ICogMC4yMiwgbGVmdEJvb3N0LCBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjY1KSAqIDE0KTtcbiAgICB0aGlzLmRyYXdTcG90bGlnaHRCZWFtKHcgKiAwLjcyLCAwLCB3ICogMC43OCwgaCAqIDAuNTgsIHcgKiAwLjIyLCByaWdodEJvb3N0LCBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjU4KSAqIDE0KTtcblxuICAgIC8vIDQuIEZsb2F0aW5nIGdvbGRlbiBkdXN0IG1vdGVzXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMudGltZSAqIDIuMiArIG0ucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjI0LCAxNTgsICR7KG0uYWxwaGEgKiB0d2lua2xlKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhtLnggKiB3LCBtLnkgKiBoLCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gNS4gRXhwcmVzc2l2ZSBhY3RvciBwb3J0cmFpdHMgb24gc3RhZ2UgKHBvc2l0aW9uZWQgY2xlYW5seSBhYm92ZSBzY3JpcHQgZGVzaylcbiAgICBpZiAodGhpcy52aXN1YWwuc2hvd0Nhc3QpIHtcbiAgICAgIGNvbnN0IGNvbXBhY3QgPSBoIDwgNTAwO1xuICAgICAgY29uc3QgcG9ydHJhaXRTaXplID0gY29tcGFjdFxuICAgICAgICA/IE1hdGgubWluKDExOCwgaCAqIDAuMjkpXG4gICAgICAgIDogTWF0aC5taW4oMTgwLCBNYXRoLm1heCgxMzIsIE1hdGgubWluKHcgKiAwLjE5LCBoICogMC4yNTUpKSk7XG4gICAgICBjb25zdCBzdGFnZVkgPSBjb21wYWN0ID8gaCAqIDAuMjMgOiBoICogMC4yNDU7XG4gICAgICBjb25zdCBzaWRlT2Zmc2V0ID0gdyA8IDcwMCA/IHcgKiAwLjI0IDogTWF0aC5taW4odyAqIDAuMjQ1LCAzMTUpO1xuXG4gICAgICB0aGlzLmRyYXdBY3RvclBvcnRyYWl0KFxuICAgICAgICB0aGlzLnZpc3VhbC5sZWZ0QWN0b3IsXG4gICAgICAgIHRoaXMudmlzdWFsLmxlZnRFeHByLFxuICAgICAgICB3ICogMC41IC0gc2lkZU9mZnNldCxcbiAgICAgICAgc3RhZ2VZLFxuICAgICAgICBwb3J0cmFpdFNpemUsXG4gICAgICAgIGxlZnRBY3RpdmUgfHwgdGhpcy52aXN1YWwuYXBwbGF1c2VNb2RlLFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICAgIHRoaXMuZHJhd0FjdG9yUG9ydHJhaXQoXG4gICAgICAgIHRoaXMudmlzdWFsLnJpZ2h0QWN0b3IsXG4gICAgICAgIHRoaXMudmlzdWFsLnJpZ2h0RXhwcixcbiAgICAgICAgdyAqIDAuNSArIHNpZGVPZmZzZXQsXG4gICAgICAgIHN0YWdlWSxcbiAgICAgICAgcG9ydHJhaXRTaXplLFxuICAgICAgICByaWdodEFjdGl2ZSB8fCB0aGlzLnZpc3VhbC5hcHBsYXVzZU1vZGUsXG4gICAgICAgIHRydWVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNi4gU3BhcmtsZXMgLyBBcHBsYXVzZSBjb25mZXR0aVxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNwYXJrbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBzLmxpZmUgLyBzLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCwgcy55LCBzLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTcG90bGlnaHRCZWFtKFxuICAgIHRvcFg6IG51bWJlcixcbiAgICB0b3BZOiBudW1iZXIsXG4gICAgYm90WDogbnVtYmVyLFxuICAgIGJvdFk6IG51bWJlcixcbiAgICBzcHJlYWQ6IG51bWJlcixcbiAgICBhbHBoYTogbnVtYmVyLFxuICAgIHN3YXk6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQodG9wWCwgdG9wWSwgYm90WCArIHN3YXksIGJvdFkpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1NSwgMjI0LCAxNTIsICR7KGFscGhhICogMS4xNSkudG9GaXhlZCgzKX0pYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgYHJnYmEoMjQyLCAxODQsIDEwMiwgJHsoYWxwaGEgKiAwLjU1KS50b0ZpeGVkKDMpfSlgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDIsIDE4NCwgMTAyLCAwKScpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odG9wWCAtIDI0LCB0b3BZKTtcbiAgICBjdHgubGluZVRvKHRvcFggKyAyNCwgdG9wWSk7XG4gICAgY3R4LmxpbmVUbyhib3RYICsgc3ByZWFkICsgc3dheSwgYm90WSk7XG4gICAgY3R4LmxpbmVUbyhib3RYIC0gc3ByZWFkICsgc3dheSwgYm90WSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FjdG9yUG9ydHJhaXQoXG4gICAgYWN0b3JJZDogQWN0b3JJZCxcbiAgICBleHByOiBFeHByZXNzaW9uSW5kZXgsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBpc0FjdGl2ZTogYm9vbGVhbixcbiAgICBpc1JpZ2h0U2lkZTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBzaGVldCA9IHRoaXMuYWN0b3JTaGVldHNbYWN0b3JJZF07XG4gICAgY29uc3QgYnJlYXRoZSA9IE1hdGguc2luKHRoaXMudGltZSAqIDIuMSArIChpc1JpZ2h0U2lkZSA/IDEuOCA6IDApKSAqIDIuNTtcbiAgICBjb25zdCBzY2FsZSA9IGlzQWN0aXZlID8gMS4wNSA6IDAuOTtcbiAgICBjb25zdCBkcmF3U2l6ZSA9IHNpemUgKiBzY2FsZTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kgKyBicmVhdGhlKTtcblxuICAgIC8vIFN1YnRsZSB3YXJtIHNwb3RsaWdodCBoYWxvIGJlaGluZCBhY3RpdmUgYWN0b3JcbiAgICBjb25zdCBoYWxvUmFkaXVzID0gZHJhd1NpemUgKiAwLjYyO1xuICAgIGNvbnN0IGhhbG8gPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgLTQsIGRyYXdTaXplICogMC4xLCAwLCAtNCwgaGFsb1JhZGl1cyk7XG4gICAgaWYgKGlzQWN0aXZlKSB7XG4gICAgICBjb25zdCBnb2xkQm9vc3QgPSB0aGlzLnZpc3VhbC50aG91Z2h0R2xvdyA+IDAuMSA/IDAuNDIgOiAwLjI4O1xuICAgICAgaGFsby5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyMTQsIDEzMCwgJHtnb2xkQm9vc3R9KWApO1xuICAgICAgaGFsby5hZGRDb2xvclN0b3AoMC42NSwgJ3JnYmEoMjIwLCAxNTAsIDc0LCAwLjEwKScpO1xuICAgICAgaGFsby5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjIwLCAxNTAsIDc0LCAwKScpO1xuICAgIH0gZWxzZSB7XG4gICAgICBoYWxvLmFkZENvbG9yU3RvcCgwLCAncmdiYSgzMCwgMjIsIDI2LCAwLjI4KScpO1xuICAgICAgaGFsby5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMzAsIDIyLCAyNiwgMCknKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGhhbG87XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgLTQsIGhhbG9SYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRHJhdyB0aGVhdHJpY2FsIHBvcnRyYWl0IGZyYW1lIG1lZGFsbGlvblxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IGlzQWN0aXZlID8gMSA6IDAuNjI7XG4gICAgaWYgKHNoZWV0ICYmIHNoZWV0LmNvbXBsZXRlICYmIHNoZWV0Lm5hdHVyYWxXaWR0aCA+PSAxMDI0KSB7XG4gICAgICBjb25zdCBmcmFtZVcgPSBzaGVldC5uYXR1cmFsV2lkdGggLyA0O1xuICAgICAgY29uc3QgZnJhbWVIID0gc2hlZXQubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHN4ID0gZXhwciAqIGZyYW1lVztcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIC8vIENpcmN1bGFyL292YWwgdGhlYXRlciB2aWduZXR0ZSBjbGlwcGluZyBhdCBib3R0b20gc2hvdWxkZXIgZWRnZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBkcmF3U2l6ZSAqIDAuNDgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5jbGlwKCk7XG5cbiAgICAgIGN0eC5kcmF3SW1hZ2UoXG4gICAgICAgIHNoZWV0LFxuICAgICAgICBzeCxcbiAgICAgICAgMCxcbiAgICAgICAgZnJhbWVXLFxuICAgICAgICBmcmFtZUgsXG4gICAgICAgIC1kcmF3U2l6ZSAqIDAuNSxcbiAgICAgICAgLWRyYXdTaXplICogMC41LFxuICAgICAgICBkcmF3U2l6ZSxcbiAgICAgICAgZHJhd1NpemVcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBTdWJ0bGUgYW50aXF1ZSBicmFzcyBwb3J0cmFpdCByaW5nXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0FjdGl2ZVxuICAgICAgICA/IHRoaXMudmlzdWFsLnRob3VnaHRHbG93ID4gMC4xXG4gICAgICAgICAgPyAncmdiYSgyNTUsIDIyNCwgMTMwLCAwLjk1KSdcbiAgICAgICAgICA6ICdyZ2JhKDIzMiwgMTg2LCAxMDgsIDAuODUpJ1xuICAgICAgICA6ICdyZ2JhKDE0MCwgMTE4LCA5NiwgMC40MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzQWN0aXZlID8gMi41IDogMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBkcmF3U2l6ZSAqIDAuNDgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBBY3RvciBuYW1lIHBsYXF1ZSBiZW5lYXRoIHBvcnRyYWl0XG4gICAgY29uc3QgcHJvZmlsZSA9IEFDVE9SU1thY3RvcklkXTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBpc0FjdGl2ZSA/IDAuOTYgOiAwLjY4O1xuICAgIGNvbnN0IGxhYmVsWSA9IGRyYXdTaXplICogMC40OCArIDE2O1xuICAgIGN0eC5mb250ID0gYDYwMCAke01hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHNpemUgKiAwLjA4MikpfXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgIGNvbnN0IHRleHRXID0gY3R4Lm1lYXN1cmVUZXh0KHByb2ZpbGUubmFtZSkud2lkdGg7XG4gICAgY29uc3QgcGFkWCA9IDEyO1xuICAgIGNvbnN0IGJveFcgPSB0ZXh0VyArIHBhZFggKiAyO1xuICAgIGNvbnN0IGJveEggPSAyMjtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdGl2ZSA/ICdyZ2JhKDI2LCAxNywgMTYsIDAuODYpJyA6ICdyZ2JhKDE4LCAxMiwgMTMsIDAuNjgpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCgtYm94VyAvIDIsIGxhYmVsWSAtIGJveEggLyAyLCBib3hXLCBib3hILCAxMSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0FjdGl2ZSA/ICdyZ2JhKDIzMiwgMTg2LCAxMDgsIDAuNjUpJyA6ICdyZ2JhKDE1MCwgMTI1LCA5OCwgMC4yOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdGl2ZSA/ICcjZjdlNmM0JyA6ICcjYjdhNjkwJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChwcm9maWxlLm5hbWUsIDAsIGxhYmVsWSArIDAuNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFRoZWF0ZXJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQUNUT1JTLCBTQ0VORVMgfSBmcm9tICcuL2RhdGEvc2NlbmVzJztcbmltcG9ydCB7IFN0YWdlUmVuZGVyZXIgfSBmcm9tICcuL3N0YWdlUmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBCZWF0RmVlZGJhY2ssXG4gIERpYWxvZ3VlQmVhdCxcbiAgRXhwcmVzc2lvbkluZGV4LFxuICBHYW1lSGFuZGxlLFxuICBHYW1lU25hcHNob3QsXG4gIFNhdmVEYXRhLFxuICBTY2VuZURhdGEsXG4gIFNjcmVlbk1vZGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIHNjZW5lc01hc3RlcmVkOiAwLFxuICBiZXN0Q29uZmlkZW5jZUF2ZzogMCxcbn07XG5cbmZ1bmN0aW9uIGZvcm1hdFNwb2tlbkxpbmUocmF3OiBzdHJpbmcpOiBzdHJpbmcge1xuICAvLyBFc2NhcGUgSFRNTCBmaXJzdCwgdGhlbiBjb252ZXJ0ICp3b3JkKiB0byA8ZW0+d29yZDwvZW0+XG4gIGNvbnN0IGVzY2FwZWQgPSByYXdcbiAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgIC5yZXBsYWNlKC88L2csICcmbHQ7JylcbiAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpO1xuICByZXR1cm4gZXNjYXBlZC5yZXBsYWNlKC9cXCooW14qXSspXFwqL2csICc8ZW0gY2xhc3M9XCJzY3JpcHQtZW1waGFzaXNcIj4kMTwvZW0+Jyk7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lQ29udHJvbGxlciB7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFN0YWdlUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IFRoZWF0ZXJBdWRpbztcbiAgcHJpdmF0ZSByYWZJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFRpbWVzdGFtcCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIG1vZGU6IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHNjZW5lSW5kZXggPSAwO1xuICBwcml2YXRlIGJlYXRJbmRleCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGNvbmZpZGVuY2UgPSAxMDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBydW5UaHJvdWdoc0xlZnQgPSAyO1xuICBwcml2YXRlIHNjZW5lTWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIHNjZW5lQ29uZmlkZW5jZUhpc3Rvcnk6IG51bWJlcltdID0gW107XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICAvLyBCZWF0IHNlbGVjdGlvbiBzdGF0ZVxuICBwcml2YXRlIHNlbGVjdGVkTW90aXZlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkRGlyZWN0aW9uSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxvY2tlZE1vdGl2ZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsb2NrZWREaXJlY3Rpb25JZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmVhdFJlc29sdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgc2hvd0hpbnQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBmZWVkYmFjazogQmVhdEZlZWRiYWNrID0geyBraW5kOiAnaWRsZScsIG1lc3NhZ2U6ICcnIH07XG5cbiAgLy8gUnVuLXRocm91Z2ggcmh5dGhtIG1pbmktYmVhdCBzdGF0ZVxuICBwcml2YXRlIHJ0UHJvZ3Jlc3MgPSAwOyAvLyAwLi4xIGFjcm9zcyBwcm9tcHRlciBiYXJcbiAgcHJpdmF0ZSBydFRhcmdldHMgPSBbMC4yMiwgMC41MiwgMC44Ml07XG4gIHByaXZhdGUgcnRIaXRGbGFncyA9IFtmYWxzZSwgZmFsc2UsIGZhbHNlXTtcbiAgcHJpdmF0ZSBydE1pc3NlZEZsYWdzID0gW2ZhbHNlLCBmYWxzZSwgZmFsc2VdO1xuICBwcml2YXRlIHJ0RmluaXNoZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBydFJlY292ZXJlZCA9IDA7XG4gIHByaXZhdGUgcnRGZWVkYmFja1RleHQgPSAnVGFwIFx1MjAxQ0hpdCBDdWVcdTIwMUQgKG9yIFNwYWNlKSBhcyB0aGUgYmF0b24gY3Jvc3NlcyBlYWNoIG1hcmshJztcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZEFjdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkQmVhdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkU2NvcmUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZEJlc3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZENvbmZGaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRDb25mVGV4dCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkQ29uZlN0YXR1cyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTXV0ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsUnVuVGhyb3VnaEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsVGhvdWdodEJ1YmJsZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGhvdWdodFRleHQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRob3VnaHRDdWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRob3VnaHRTdGF0dXMhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjcmlwdERlc2shOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNjZW5lU2V0dGluZyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUHJpb3JDb250ZXh0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTcGVha2VyVGFnITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTcG9rZW5MaW5lITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIaW50QmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNb3RpdmVMaXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEaXJlY3Rpb25MaXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBY3Rpb25CYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERlbGl2ZXJCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE5leHRCZWF0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIaW50QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxGZWVkYmFja0JveCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNb2RhbENhcmQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJ1blRocm91Z2hNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUnRQbGF5aGVhZCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUnRNYXJrZXJzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSdFRhcEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsUnRTdGF0dXMhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRpdGxlQmVzdCE6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFN0YWdlUmVuZGVyZXIoY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IFRoZWF0ZXJBdWRpbygpO1xuICAgIHRoaXMuYmluZERvbSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgICB0aGlzLnN5bmNTdGFnZVZpc3VhbHMoKTtcbiAgICB0aGlzLnJlbmRlclVpKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICBjb25zdCBxID0gPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQgPT4ge1xuICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgICByZXR1cm4gZWwgYXMgVDtcbiAgICB9O1xuXG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheSA9IHEoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmVsVGl0bGVCZXN0ID0gcSgndGl0bGUtYmVzdC1zY29yZScpO1xuICAgIHRoaXMuZWxIdWRCYXIgPSBxKCdodWQtYmFyJyk7XG4gICAgdGhpcy5lbEh1ZEFjdCA9IHEoJ2h1ZC1hY3QnKTtcbiAgICB0aGlzLmVsSHVkQmVhdCA9IHEoJ2h1ZC1iZWF0Jyk7XG4gICAgdGhpcy5lbEh1ZFNjb3JlID0gcSgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5lbEh1ZEJlc3QgPSBxKCdodWQtYmVzdCcpO1xuICAgIHRoaXMuZWxIdWRDb25mRmlsbCA9IHEoJ2h1ZC1jb25mLWZpbGwnKTtcbiAgICB0aGlzLmVsSHVkQ29uZlRleHQgPSBxKCdodWQtY29uZi10ZXh0Jyk7XG4gICAgdGhpcy5lbEh1ZENvbmZTdGF0dXMgPSBxKCdodWQtY29uZi1zdGF0dXMnKTtcbiAgICB0aGlzLmVsTXV0ZUJ0biA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuICAgIHRoaXMuZWxSdW5UaHJvdWdoQnRuID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1ydW50aHJvdWdoJyk7XG5cbiAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZSA9IHEoJ3Rob3VnaHQtYnViYmxlJyk7XG4gICAgdGhpcy5lbFRob3VnaHRUZXh0ID0gcSgndGhvdWdodC1tb3RpdmUtcHJldmlldycpO1xuICAgIHRoaXMuZWxUaG91Z2h0Q3VlID0gcSgndGhvdWdodC1jdWUtcHJldmlldycpO1xuICAgIHRoaXMuZWxUaG91Z2h0U3RhdHVzID0gcSgndGhvdWdodC1zdGF0dXMtYmFkZ2UnKTtcblxuICAgIHRoaXMuZWxTY3JpcHREZXNrID0gcSgnc2NyaXB0LWRlc2snKTtcbiAgICB0aGlzLmVsU2NlbmVTZXR0aW5nID0gcSgnc2NlbmUtc2V0dGluZycpO1xuICAgIHRoaXMuZWxQcmlvckNvbnRleHQgPSBxKCdwcmlvci1jb250ZXh0Jyk7XG4gICAgdGhpcy5lbFNwZWFrZXJUYWcgPSBxKCdzcGVha2VyLXRhZycpO1xuICAgIHRoaXMuZWxTcG9rZW5MaW5lID0gcSgnc3Bva2VuLWxpbmUnKTtcbiAgICB0aGlzLmVsSGludEJhbm5lciA9IHEoJ2NsdWUtaGludC1iYW5uZXInKTtcbiAgICB0aGlzLmVsTW90aXZlTGlzdCA9IHEoJ21vdGl2ZS1vcHRpb25zJyk7XG4gICAgdGhpcy5lbERpcmVjdGlvbkxpc3QgPSBxKCdkaXJlY3Rpb24tb3B0aW9ucycpO1xuICAgIHRoaXMuZWxBY3Rpb25CYXIgPSBxKCdhY3Rpb24tYmFyJyk7XG4gICAgdGhpcy5lbERlbGl2ZXJCdG4gPSBxPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWRlbGl2ZXInKTtcbiAgICB0aGlzLmVsTmV4dEJlYXRCdG4gPSBxPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW5leHQtYmVhdCcpO1xuICAgIHRoaXMuZWxIaW50QnRuID0gcTxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1oaW50Jyk7XG4gICAgdGhpcy5lbEZlZWRiYWNrQm94ID0gcSgnZmVlZGJhY2stYm94Jyk7XG5cbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5ID0gcSgnbW9kYWwtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxNb2RhbENhcmQgPSBxKCdtb2RhbC1jYXJkJyk7XG5cbiAgICB0aGlzLmVsUnVuVGhyb3VnaE1vZGFsID0gcSgncnVudGhyb3VnaC1tb2RhbCcpO1xuICAgIHRoaXMuZWxSdFBsYXloZWFkID0gcSgncnQtcGxheWhlYWQnKTtcbiAgICB0aGlzLmVsUnRNYXJrZXJzID0gcSgncnQtbWFya2VycycpO1xuICAgIHRoaXMuZWxSdFRhcEJ0biA9IHE8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcnQtdGFwJyk7XG4gICAgdGhpcy5lbFJ0U3RhdHVzID0gcSgncnQtc3RhdHVzJyk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdiZXR3ZWVuX3RoZV9saW5lc19zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0U2NvcmUpID8gbG9hZGVkLmJlc3RTY29yZSA6IDAsXG4gICAgICAgICAgc2NlbmVzTWFzdGVyZWQ6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuc2NlbmVzTWFzdGVyZWQpID8gbG9hZGVkLnNjZW5lc01hc3RlcmVkIDogMCxcbiAgICAgICAgICBiZXN0Q29uZmlkZW5jZUF2ZzogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0Q29uZmlkZW5jZUF2ZykgPyBsb2FkZWQuYmVzdENvbmZpZGVuY2VBdmcgOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gICAgfVxuICAgIHRoaXMudXBkYXRlQmVzdERpc3BsYXlzKCk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMudXBkYXRlQmVzdERpc3BsYXlzKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2JldHdlZW5fdGhlX2xpbmVzX3NhdmUnLCB0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQmVzdERpc3BsYXlzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxIdWRCZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlKTtcbiAgICBpZiAodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LnRleHRDb250ZW50ID0gYERpcmVjdG9yXHUyMDE5cyBSZWNvcmQ6ICR7dGhpcy5zYXZlRGF0YS5iZXN0U2NvcmV9IHB0c2A7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKTtcbiAgICBzdGFydEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSZWhlYXJzYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5lbE11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnQXVkaW8gT24nO1xuICAgICAgdGhpcy5lbE11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxEZWxpdmVyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmV2YWx1YXRlQmVhdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbE5leHRCZWF0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmFkdmFuY2VCZWF0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsSGludEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5zaG93SGludCA9ICF0aGlzLnNob3dIaW50O1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGVuY2lsKCk7XG4gICAgICB0aGlzLnJlbmRlclVpKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsUnVuVGhyb3VnaEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5zdGFydFJ1blRocm91Z2goKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxSdFRhcEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5oYW5kbGVSdW5UaHJvdWdoVGFwKCk7XG4gICAgfSk7XG5cbiAgICAvLyBEcm9wIHpvbmUgc3VwcG9ydCBvbiB0aGUgdGhvdWdodCBidWJibGUgZm9yIGRyYWctYW5kLW1hdGNoIHBsYXlcbiAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5hZGRFdmVudExpc3RlbmVyKCdkcmFnb3ZlcicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5jbGFzc0xpc3QuYWRkKCdkcmFnLW92ZXInKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5hZGRFdmVudExpc3RlbmVyKCdkcmFnbGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5hZGRFdmVudExpc3RlbmVyKCdkcm9wJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuZWxUaG91Z2h0QnViYmxlLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWctb3ZlcicpO1xuICAgICAgY29uc3Qga2luZCA9IGUuZGF0YVRyYW5zZmVyPy5nZXREYXRhKCd0ZXh0L2tpbmQnKTtcbiAgICAgIGNvbnN0IGlkID0gZS5kYXRhVHJhbnNmZXI/LmdldERhdGEoJ3RleHQvaWQnKTtcbiAgICAgIGlmIChraW5kID09PSAnbW90aXZlJyAmJiBpZCkge1xuICAgICAgICB0aGlzLnNlbGVjdE1vdGl2ZShpZCk7XG4gICAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdkaXJlY3Rpb24nICYmIGlkKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0RGlyZWN0aW9uKGlkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZUtleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmVsTXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdBdWRpbyBPbic7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5zdGFydE5ld1JlaGVhcnNhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdydW50aHJvdWdoJykge1xuICAgICAgaWYgKGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmhhbmRsZVJ1blRocm91Z2hUYXAoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tb2RlICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IGJlYXQgPSB0aGlzLmN1cnJlbnRCZWF0KCk7XG4gICAgaWYgKCF0aGlzLmJlYXRSZXNvbHZlZCkge1xuICAgICAgaWYgKGUua2V5ID09PSAnMScgfHwgZS5rZXkgPT09ICcyJyB8fCBlLmtleSA9PT0gJzMnKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgICBpZiAoYmVhdC5tb3RpdmVzW2lkeF0pIHRoaXMuc2VsZWN0TW90aXZlKGJlYXQubW90aXZlc1tpZHhdLmlkKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdxJyB8fCBlLmtleSA9PT0gJ1EnKSB7XG4gICAgICAgIGlmIChiZWF0LnN0YWdlRGlyZWN0aW9uc1swXSkgdGhpcy5zZWxlY3REaXJlY3Rpb24oYmVhdC5zdGFnZURpcmVjdGlvbnNbMF0uaWQpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3cnIHx8IGUua2V5ID09PSAnVycpIHtcbiAgICAgICAgaWYgKGJlYXQuc3RhZ2VEaXJlY3Rpb25zWzFdKSB0aGlzLnNlbGVjdERpcmVjdGlvbihiZWF0LnN0YWdlRGlyZWN0aW9uc1sxXS5pZCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnZScgfHwgZS5rZXkgPT09ICdFJykge1xuICAgICAgICBpZiAoYmVhdC5zdGFnZURpcmVjdGlvbnNbMl0pIHRoaXMuc2VsZWN0RGlyZWN0aW9uKGJlYXQuc3RhZ2VEaXJlY3Rpb25zWzJdLmlkKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICAgIGlmICh0aGlzLmNhblJ1blRocm91Z2goKSkgdGhpcy5zdGFydFJ1blRocm91Z2goKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRNb3RpdmVJZCAmJiB0aGlzLnNlbGVjdGVkRGlyZWN0aW9uSWQpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5ldmFsdWF0ZUJlYXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5hZHZhbmNlQmVhdCgpO1xuICAgIH1cbiAgfTtcblxuICBwcml2YXRlIGN1cnJlbnRTY2VuZSgpOiBTY2VuZURhdGEge1xuICAgIHJldHVybiBTQ0VORVNbdGhpcy5zY2VuZUluZGV4XSA/PyBTQ0VORVNbMF07XG4gIH1cblxuICBwcml2YXRlIGN1cnJlbnRCZWF0KCk6IERpYWxvZ3VlQmVhdCB7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzLmN1cnJlbnRTY2VuZSgpO1xuICAgIHJldHVybiBzY2VuZS5iZWF0c1t0aGlzLmJlYXRJbmRleF0gPz8gc2NlbmUuYmVhdHNbMF07XG4gIH1cblxuICBwcml2YXRlIGNhblJ1blRocm91Z2goKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubW9kZSA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmJlYXRSZXNvbHZlZCAmJiB0aGlzLmNvbmZpZGVuY2UgPCAxMDAgJiYgdGhpcy5ydW5UaHJvdWdoc0xlZnQgPiAwO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UmVoZWFyc2FsKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmVJbmRleCA9IDA7XG4gICAgdGhpcy5iZWF0SW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY29uZmlkZW5jZSA9IDEwMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zY2VuZUNvbmZpZGVuY2VIaXN0b3J5ID0gW107XG4gICAgdGhpcy5zdGFydFNjZW5lKDApO1xuICAgIHRoaXMuYXVkaW8ucGxheVBhZ2VUdXJuKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U2NlbmUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2NlbmVJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuYmVhdEluZGV4ID0gMDtcbiAgICB0aGlzLmNvbmZpZGVuY2UgPSAxMDA7XG4gICAgdGhpcy5ydW5UaHJvdWdoc0xlZnQgPSAyO1xuICAgIHRoaXMuc2NlbmVNaXN0YWtlcyA9IDA7XG4gICAgdGhpcy5tb2RlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucmVzZXRCZWF0U2VsZWN0aW9ucygpO1xuICAgIHRoaXMuc3luY1N0YWdlVmlzdWFscygwLCAwKTtcbiAgICB0aGlzLnJlbmRlclVpKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0QmVhdFNlbGVjdGlvbnMoKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZE1vdGl2ZUlkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkRGlyZWN0aW9uSWQgPSBudWxsO1xuICAgIHRoaXMubG9ja2VkTW90aXZlSWQgPSBudWxsO1xuICAgIHRoaXMubG9ja2VkRGlyZWN0aW9uSWQgPSBudWxsO1xuICAgIHRoaXMuYmVhdFJlc29sdmVkID0gZmFsc2U7XG4gICAgdGhpcy5zaG93SGludCA9IGZhbHNlO1xuICAgIHRoaXMuZmVlZGJhY2sgPSB7IGtpbmQ6ICdpZGxlJywgbWVzc2FnZTogJycgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0TW90aXZlKGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAncGxheWluZycgfHwgdGhpcy5iZWF0UmVzb2x2ZWQgfHwgdGhpcy5sb2NrZWRNb3RpdmVJZCkgcmV0dXJuO1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuc2VsZWN0ZWRNb3RpdmVJZCA9IGlkO1xuICAgIHRoaXMuYXVkaW8ucGxheVBlbmNpbCgpO1xuICAgIHRoaXMucmVuZGVyVWkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0RGlyZWN0aW9uKGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAncGxheWluZycgfHwgdGhpcy5iZWF0UmVzb2x2ZWQgfHwgdGhpcy5sb2NrZWREaXJlY3Rpb25JZCkgcmV0dXJuO1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuc2VsZWN0ZWREaXJlY3Rpb25JZCA9IGlkO1xuICAgIHRoaXMuYXVkaW8ucGxheVBlbmNpbCgpO1xuICAgIHRoaXMucmVuZGVyVWkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVCZWF0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLmJlYXRSZXNvbHZlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGJlYXQgPSB0aGlzLmN1cnJlbnRCZWF0KCk7XG4gICAgY29uc3QgbW90aXZlSWQgPSB0aGlzLmxvY2tlZE1vdGl2ZUlkID8/IHRoaXMuc2VsZWN0ZWRNb3RpdmVJZDtcbiAgICBjb25zdCBkaXJJZCA9IHRoaXMubG9ja2VkRGlyZWN0aW9uSWQgPz8gdGhpcy5zZWxlY3RlZERpcmVjdGlvbklkO1xuICAgIGlmICghbW90aXZlSWQgfHwgIWRpcklkKSByZXR1cm47XG5cbiAgICBjb25zdCBjaG9zZW5Nb3RpdmUgPSBiZWF0Lm1vdGl2ZXMuZmluZCgobSkgPT4gbS5pZCA9PT0gbW90aXZlSWQpO1xuICAgIGNvbnN0IGNob3NlbkRpciA9IGJlYXQuc3RhZ2VEaXJlY3Rpb25zLmZpbmQoKGQpID0+IGQuaWQgPT09IGRpcklkKTtcbiAgICBjb25zdCBtb3RpdmVSaWdodCA9IEJvb2xlYW4oY2hvc2VuTW90aXZlPy5pc0NvcnJlY3QpO1xuICAgIGNvbnN0IGRpclJpZ2h0ID0gQm9vbGVhbihjaG9zZW5EaXI/LmlzQ29ycmVjdCk7XG5cbiAgICBpZiAobW90aXZlUmlnaHQgJiYgZGlyUmlnaHQpIHtcbiAgICAgIC8vIEZ1bGwgc3VidGV4dCBtYXN0ZXJ5IVxuICAgICAgdGhpcy5iZWF0UmVzb2x2ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5sb2NrZWRNb3RpdmVJZCA9IG1vdGl2ZUlkO1xuICAgICAgdGhpcy5sb2NrZWREaXJlY3Rpb25JZCA9IGRpcklkO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIGNvbnN0IGJhc2VQb2ludHMgPSAxNTA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKHRoaXMuc3RyZWFrIC0gMSwgNSkgKiAzMDtcbiAgICAgIGNvbnN0IGhpbnRQZW5hbHR5ID0gdGhpcy5zaG93SGludCA/IDI1IDogMDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5tYXgoNzUsIGJhc2VQb2ludHMgKyBzdHJlYWtCb251cyAtIGhpbnRQZW5hbHR5KTtcbiAgICAgIHRoaXMuY29uZmlkZW5jZSA9IE1hdGgubWluKDEwMCwgdGhpcy5jb25maWRlbmNlICsgNSk7XG5cbiAgICAgIHRoaXMuZmVlZGJhY2sgPSB7XG4gICAgICAgIGtpbmQ6ICdjb3JyZWN0JyxcbiAgICAgICAgbWVzc2FnZTogYCR7QUNUT1JTW2JlYXQuc3BlYWtlcl0ubmFtZX06ICR7YmVhdC5hY3RvckRlbGl2ZXJ5fWAsXG4gICAgICAgIGluc2lnaHQ6IGJlYXQuZGlyZWN0b3JJbnNpZ2h0LFxuICAgICAgfTtcblxuICAgICAgdGhpcy5hdWRpby5wbGF5VW5sb2NrKCk7XG4gICAgICBjb25zdCBzY2VuZSA9IHRoaXMuY3VycmVudFNjZW5lKCk7XG4gICAgICBjb25zdCBpc0xlZnQgPSBiZWF0LnNwZWFrZXIgPT09IHNjZW5lLmxlZnRBY3RvcjtcbiAgICAgIHRoaXMucmVuZGVyZXIudmlzdWFsLnRob3VnaHRHbG93ID0gMTtcbiAgICAgIHRoaXMucmVuZGVyZXIuYnVyc3RHb2xkU3BhcmtsZXMoaXNMZWZ0LCAyOCk7XG4gICAgICB0aGlzLnN5bmNTdGFnZVZpc3VhbHMoaXNMZWZ0ID8gMSA6IDAsIGlzTGVmdCA/IDAgOiAxKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICAgIHRoaXMucmVuZGVyVWkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQYXJ0aWFsIG9yIGZ1bGwgbWlzdGFrZVxuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnNjZW5lTWlzdGFrZXMgKz0gMTtcbiAgICBjb25zdCBzY2VuZSA9IHRoaXMuY3VycmVudFNjZW5lKCk7XG4gICAgY29uc3QgaXNMZWZ0ID0gYmVhdC5zcGVha2VyID09PSBzY2VuZS5sZWZ0QWN0b3I7XG5cbiAgICBpZiAobW90aXZlUmlnaHQgfHwgZGlyUmlnaHQpIHtcbiAgICAgIC8vIExvY2sgdGhlIGNvcnJlY3QgaGFsZiBzbyB0aGUgZGlyZWN0b3IgY2FuIHJlZmluZSB0aGUgb3RoZXIgaGFsZiFcbiAgICAgIGlmIChtb3RpdmVSaWdodCkge1xuICAgICAgICB0aGlzLmxvY2tlZE1vdGl2ZUlkID0gbW90aXZlSWQ7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWREaXJlY3Rpb25JZCA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlyUmlnaHQpIHtcbiAgICAgICAgdGhpcy5sb2NrZWREaXJlY3Rpb25JZCA9IGRpcklkO1xuICAgICAgICB0aGlzLnNlbGVjdGVkTW90aXZlSWQgPSBudWxsO1xuICAgICAgfVxuICAgICAgdGhpcy5jb25maWRlbmNlID0gTWF0aC5tYXgoMCwgdGhpcy5jb25maWRlbmNlIC0gMTUpO1xuICAgICAgdGhpcy5mZWVkYmFjayA9IHtcbiAgICAgICAga2luZDogJ3BhcnRpYWwnLFxuICAgICAgICBtZXNzYWdlOiBtb3RpdmVSaWdodFxuICAgICAgICAgID8gYFRydWUgc3VidGV4dCBsb2NrZWQhIE5vdyBtYXRjaCB0aGUgcGh5c2ljYWwgc3RhZ2UgZGlyZWN0aW9uIHRvIGZpdCB0aGF0IG1vdGl2ZS5gXG4gICAgICAgICAgOiBgU3RhZ2UgZGlyZWN0aW9uIGxvY2tlZCEgTm93IHVuY292ZXIgdGhlIHVuc3Bva2VuIG1vdGl2ZSBiZWhpbmQgdGhhdCBkZWxpdmVyeS5gLFxuICAgICAgICBpbnNpZ2h0OiBgJHtBQ1RPUlNbYmVhdC5zcGVha2VyXS5uYW1lfTogJHtiZWF0LmNvbmZ1c2VkUmVhY3Rpb259YCxcbiAgICAgIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRNb3RpdmVJZCA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkRGlyZWN0aW9uSWQgPSBudWxsO1xuICAgICAgdGhpcy5jb25maWRlbmNlID0gTWF0aC5tYXgoMCwgdGhpcy5jb25maWRlbmNlIC0gMjUpO1xuICAgICAgdGhpcy5zaG93SGludCA9IHRydWU7XG4gICAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAgICBraW5kOiAnd3JvbmcnLFxuICAgICAgICBtZXNzYWdlOiBgJHtBQ1RPUlNbYmVhdC5zcGVha2VyXS5uYW1lfTogJHtiZWF0LmNvbmZ1c2VkUmVhY3Rpb259YCxcbiAgICAgICAgaW5zaWdodDogYFJlaGVhcnNhbCBOb3RlOiAke2JlYXQuY2x1ZUhpbnR9YCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5Q29uZnVzZWQoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJDb25mdXNpb25TaGFrZSgpO1xuICAgIHRoaXMuc3luY1N0YWdlVmlzdWFscyhpc0xlZnQgPyAyIDogMCwgaXNMZWZ0ID8gMCA6IDIpO1xuXG4gICAgaWYgKHRoaXMuY29uZmlkZW5jZSA8PSAwKSB7XG4gICAgICB0aGlzLm1vZGUgPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyVWkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUJlYXQoKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzLmN1cnJlbnRTY2VuZSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBhZ2VUdXJuKCk7XG5cbiAgICBpZiAodGhpcy5iZWF0SW5kZXggKyAxIDwgc2NlbmUuYmVhdHMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmJlYXRJbmRleCArPSAxO1xuICAgICAgdGhpcy5yZXNldEJlYXRTZWxlY3Rpb25zKCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnZpc3VhbC50aG91Z2h0R2xvdyA9IDA7XG4gICAgICB0aGlzLnN5bmNTdGFnZVZpc3VhbHMoMCwgMCk7XG4gICAgICB0aGlzLnJlbmRlclVpKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFNjZW5lIE1hc3RlcmVkIVxuICAgICAgdGhpcy5zY2VuZUNvbmZpZGVuY2VIaXN0b3J5LnB1c2godGhpcy5jb25maWRlbmNlKTtcbiAgICAgIGNvbnN0IGF2Z0NvbmYgPSBNYXRoLnJvdW5kKFxuICAgICAgICB0aGlzLnNjZW5lQ29uZmlkZW5jZUhpc3RvcnkucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCkgLyB0aGlzLnNjZW5lQ29uZmlkZW5jZUhpc3RvcnkubGVuZ3RoXG4gICAgICApO1xuICAgICAgdGhpcy5zYXZlRGF0YS5zY2VuZXNNYXN0ZXJlZCA9IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuc2NlbmVzTWFzdGVyZWQsIHRoaXMuc2NlbmVJbmRleCArIDEpO1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0Q29uZmlkZW5jZUF2ZyA9IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdENvbmZpZGVuY2VBdmcsIGF2Z0NvbmYpO1xuICAgICAgdGhpcy5zY29yZSArPSB0aGlzLmNvbmZpZGVuY2UgKiAyO1xuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuXG4gICAgICB0aGlzLm1vZGUgPSB0aGlzLnNjZW5lSW5kZXggKyAxIDwgU0NFTkVTLmxlbmd0aCA/ICdzY2VuZV9tYXN0ZXJ5JyA6ICd2aWN0b3J5JztcbiAgICAgIHRoaXMucmVuZGVyZXIudmlzdWFsLmFwcGxhdXNlTW9kZSA9IHRydWU7XG4gICAgICB0aGlzLnJlbmRlcmVyLnZpc3VhbC50aG91Z2h0R2xvdyA9IDE7XG4gICAgICB0aGlzLnN5bmNTdGFnZVZpc3VhbHMoMywgMyk7XG4gICAgICB0aGlzLnJlbmRlcmVyLmJ1cnN0QXBwbGF1c2VDb25mZXR0aSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QXBwbGF1c2UoKTtcbiAgICAgIHRoaXMucmVuZGVyVWkoKTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0gTGluZSBSdW4tVGhyb3VnaCBDb25maWRlbmNlIFJlY292ZXJ5IE1lY2hhbmljIC0tLVxuICBwcml2YXRlIHN0YXJ0UnVuVGhyb3VnaCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2FuUnVuVGhyb3VnaCgpKSByZXR1cm47XG4gICAgdGhpcy5ydW5UaHJvdWdoc0xlZnQgLT0gMTtcbiAgICB0aGlzLm1vZGUgPSAncnVudGhyb3VnaCc7XG4gICAgdGhpcy5ydFByb2dyZXNzID0gMDtcbiAgICB0aGlzLnJ0SGl0RmxhZ3MgPSBbZmFsc2UsIGZhbHNlLCBmYWxzZV07XG4gICAgdGhpcy5ydE1pc3NlZEZsYWdzID0gW2ZhbHNlLCBmYWxzZSwgZmFsc2VdO1xuICAgIHRoaXMucnRGaW5pc2hlZCA9IGZhbHNlO1xuICAgIHRoaXMucnRSZWNvdmVyZWQgPSAwO1xuICAgIHRoaXMucnRGZWVkYmFja1RleHQgPSAnVGFwIFx1MjAxQ0hpdCBDdWVcdTIwMUQgKG9yIFNwYWNlKSBhcyB0aGUgYmF0b24gY3Jvc3NlcyBlYWNoIG1hcmshJztcbiAgICB0aGlzLmF1ZGlvLnBsYXlQYWdlVHVybigpO1xuICAgIHRoaXMucmVuZGVyVWkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUnVuVGhyb3VnaFRhcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAncnVudGhyb3VnaCcgfHwgdGhpcy5ydEZpbmlzaGVkKSByZXR1cm47XG5cbiAgICBsZXQgYmVzdElkeCA9IC0xO1xuICAgIGxldCBiZXN0RGlzdCA9IDk5OTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucnRUYXJnZXRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy5ydEhpdEZsYWdzW2ldIHx8IHRoaXMucnRNaXNzZWRGbGFnc1tpXSkgY29udGludWU7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnModGhpcy5ydFByb2dyZXNzIC0gdGhpcy5ydFRhcmdldHNbaV0pO1xuICAgICAgaWYgKGRpc3QgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGRpc3Q7XG4gICAgICAgIGJlc3RJZHggPSBpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChiZXN0SWR4ID49IDAgJiYgYmVzdERpc3QgPD0gMC4xMSkge1xuICAgICAgdGhpcy5ydEhpdEZsYWdzW2Jlc3RJZHhdID0gdHJ1ZTtcbiAgICAgIHRoaXMucnRSZWNvdmVyZWQgKz0gMTA7XG4gICAgICB0aGlzLmNvbmZpZGVuY2UgPSBNYXRoLm1pbigxMDAsIHRoaXMuY29uZmlkZW5jZSArIDEwKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJ1blRocm91Z2hCZWF0KGJlc3RJZHgpO1xuICAgICAgY29uc3Qgd29yZCA9IHRoaXMuY3VycmVudEJlYXQoKS5ydW5UaHJvdWdoV29yZHNbYmVzdElkeF07XG4gICAgICB0aGlzLnJ0RmVlZGJhY2tUZXh0ID0gYENyaXNwIGN1ZSBvbiBcdTIwMUMke3dvcmR9XHUyMDFEISAoKzEwJSBDb25maWRlbmNlKWA7XG4gICAgICB0aGlzLnVwZGF0ZVJ1blRocm91Z2hEb20oKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGVuY2lsKCk7XG4gICAgICB0aGlzLnJ0RmVlZGJhY2tUZXh0ID0gJ1NsaWdodGx5IG9mZi1iZWF0XHUyMDE0d2FpdCBmb3IgdGhlIGdvbGRlbiBiYXRvbiB0byByZWFjaCB0aGUgbWFyayEnO1xuICAgICAgdGhpcy51cGRhdGVSdW5UaHJvdWdoRG9tKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwUnVuVGhyb3VnaChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubW9kZSAhPT0gJ3J1bnRocm91Z2gnIHx8IHRoaXMucnRGaW5pc2hlZCkgcmV0dXJuO1xuICAgIHRoaXMucnRQcm9ncmVzcyArPSBkdCAqIDAuMjg7IC8vIH4zLjVzIHN3ZWVwIGFjcm9zcyAzIGNhZGVuY2UgYmVhdHNcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5ydFRhcmdldHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmICghdGhpcy5ydEhpdEZsYWdzW2ldICYmICF0aGlzLnJ0TWlzc2VkRmxhZ3NbaV0gJiYgdGhpcy5ydFByb2dyZXNzID4gdGhpcy5ydFRhcmdldHNbaV0gKyAwLjExKSB7XG4gICAgICAgIHRoaXMucnRNaXNzZWRGbGFnc1tpXSA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucnRQcm9ncmVzcyA+PSAxKSB7XG4gICAgICB0aGlzLnJ0UHJvZ3Jlc3MgPSAxO1xuICAgICAgdGhpcy5ydEZpbmlzaGVkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGhpdHMgPSB0aGlzLnJ0SGl0RmxhZ3MuZmlsdGVyKEJvb2xlYW4pLmxlbmd0aDtcbiAgICAgIGlmIChoaXRzID4gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVbmxvY2soKTtcbiAgICAgIH1cbiAgICAgIHRoaXMubW9kZSA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuZmVlZGJhY2sgPSB7XG4gICAgICAgIGtpbmQ6IGhpdHMgPiAwID8gJ2NvcnJlY3QnIDogJ3BhcnRpYWwnLFxuICAgICAgICBtZXNzYWdlOlxuICAgICAgICAgIGhpdHMgPiAwXG4gICAgICAgICAgICA/IGBMaW5lIFJ1bi1UaHJvdWdoIGNvbXBsZXRlISBDYXN0IHJoeXRobSByZXN0b3JlZCAoKyR7dGhpcy5ydFJlY292ZXJlZH0lIENvbmZpZGVuY2UpLmBcbiAgICAgICAgICAgIDogJ1J1bi1UaHJvdWdoIGZpbmlzaGVkXHUyMDE0dGFrZSBhIGJyZWF0aCBhbmQgY2hlY2sgdGhlIHNjcmlwdCBjdWVzLicsXG4gICAgICB9O1xuICAgICAgdGhpcy5zeW5jU3RhZ2VWaXN1YWxzKDAsIDApO1xuICAgICAgdGhpcy5yZW5kZXJVaSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUnVuVGhyb3VnaERvbSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSdW5UaHJvdWdoRG9tKCk6IHZvaWQge1xuICAgIHRoaXMuZWxSdFBsYXloZWFkLnN0eWxlLmxlZnQgPSBgJHsodGhpcy5ydFByb2dyZXNzICogMTAwKS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuZWxSdFN0YXR1cy50ZXh0Q29udGVudCA9IHRoaXMucnRGZWVkYmFja1RleHQ7XG4gICAgY29uc3QgbWFya2VycyA9IHRoaXMuZWxSdE1hcmtlcnMucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5ydC1tYXJrZXInKTtcbiAgICBtYXJrZXJzLmZvckVhY2goKG0sIGlkeCkgPT4ge1xuICAgICAgbS5jbGFzc0xpc3QudG9nZ2xlKCdoaXQnLCB0aGlzLnJ0SGl0RmxhZ3NbaWR4XSk7XG4gICAgICBtLmNsYXNzTGlzdC50b2dnbGUoJ21pc3NlZCcsIHRoaXMucnRNaXNzZWRGbGFnc1tpZHhdKTtcbiAgICB9KTtcbiAgICB0aGlzLnVwZGF0ZUNvbmZpZGVuY2VIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1N0YWdlVmlzdWFscyhsZWZ0RXhwcj86IEV4cHJlc3Npb25JbmRleCwgcmlnaHRFeHByPzogRXhwcmVzc2lvbkluZGV4KTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzLmN1cnJlbnRTY2VuZSgpO1xuICAgIGNvbnN0IGJlYXQgPSB0aGlzLmN1cnJlbnRCZWF0KCk7XG4gICAgdGhpcy5yZW5kZXJlci52aXN1YWwubGVmdEFjdG9yID0gc2NlbmUubGVmdEFjdG9yO1xuICAgIHRoaXMucmVuZGVyZXIudmlzdWFsLnJpZ2h0QWN0b3IgPSBzY2VuZS5yaWdodEFjdG9yO1xuICAgIHRoaXMucmVuZGVyZXIudmlzdWFsLmFjdGl2ZVNwZWFrZXIgPSBiZWF0LnNwZWFrZXI7XG4gICAgdGhpcy5yZW5kZXJlci52aXN1YWwuc3BvdGxpZ2h0VGludCA9IHNjZW5lLnNwb3RsaWdodFRpbnQ7XG4gICAgdGhpcy5yZW5kZXJlci52aXN1YWwuc2hvd0Nhc3QgPSB0aGlzLm1vZGUgIT09ICd0aXRsZSc7XG4gICAgdGhpcy5yZW5kZXJlci52aXN1YWwuYXBwbGF1c2VNb2RlID0gdGhpcy5tb2RlID09PSAnc2NlbmVfbWFzdGVyeScgfHwgdGhpcy5tb2RlID09PSAndmljdG9yeSc7XG5cbiAgICBpZiAobGVmdEV4cHIgIT09IHVuZGVmaW5lZCkgdGhpcy5yZW5kZXJlci52aXN1YWwubGVmdEV4cHIgPSBsZWZ0RXhwcjtcbiAgICBpZiAocmlnaHRFeHByICE9PSB1bmRlZmluZWQpIHRoaXMucmVuZGVyZXIudmlzdWFsLnJpZ2h0RXhwciA9IHJpZ2h0RXhwcjtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29uZmlkZW5jZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsSHVkQ29uZkZpbGwuc3R5bGUud2lkdGggPSBgJHt0aGlzLmNvbmZpZGVuY2V9JWA7XG4gICAgdGhpcy5lbEh1ZENvbmZUZXh0LnRleHRDb250ZW50ID0gYCR7dGhpcy5jb25maWRlbmNlfSVgO1xuICAgIGxldCBzdGF0dXMgPSAnRW5zZW1ibGUgUmVhZHknO1xuICAgIGxldCB0b25lID0gJ2hpZ2gnO1xuICAgIGlmICh0aGlzLmNvbmZpZGVuY2UgPD0gMzUpIHtcbiAgICAgIHN0YXR1cyA9ICdPZmYtQm9vayBDcmlzaXMnO1xuICAgICAgdG9uZSA9ICdsb3cnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jb25maWRlbmNlIDw9IDY1KSB7XG4gICAgICBzdGF0dXMgPSAnU2hha3kgQ3VlJztcbiAgICAgIHRvbmUgPSAnbWlkJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuY29uZmlkZW5jZSA8IDkwKSB7XG4gICAgICBzdGF0dXMgPSAnRmluZGluZyBSaHl0aG0nO1xuICAgICAgdG9uZSA9ICdnb29kJztcbiAgICB9XG4gICAgdGhpcy5lbEh1ZENvbmZTdGF0dXMudGV4dENvbnRlbnQgPSBzdGF0dXM7XG4gICAgdGhpcy5lbEh1ZENvbmZGaWxsLmRhdGFzZXQudG9uZSA9IHRvbmU7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclVpKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjZW5lID0gdGhpcy5jdXJyZW50U2NlbmUoKTtcbiAgICBjb25zdCBiZWF0ID0gdGhpcy5jdXJyZW50QmVhdCgpO1xuXG4gICAgLy8gVGl0bGUgb3ZlcmxheSB2aXNpYmlsaXR5XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLm1vZGUgIT09ICd0aXRsZScpO1xuICAgIHRoaXMuZWxIdWRCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5tb2RlID09PSAndGl0bGUnKTtcbiAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgJ2hpZGRlbicsXG4gICAgICB0aGlzLm1vZGUgIT09ICdwbGF5aW5nJyAmJiB0aGlzLm1vZGUgIT09ICdydW50aHJvdWdoJ1xuICAgICk7XG4gICAgdGhpcy5lbFNjcmlwdERlc2suY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5tb2RlICE9PSAncGxheWluZycpO1xuICAgIHRoaXMuZWxSdW5UaHJvdWdoTW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5tb2RlICE9PSAncnVudGhyb3VnaCcpO1xuXG4gICAgY29uc3Qgc2hvd01vZGFsID1cbiAgICAgIHRoaXMubW9kZSA9PT0gJ3NjZW5lX21hc3RlcnknIHx8IHRoaXMubW9kZSA9PT0gJ3ZpY3RvcnknIHx8IHRoaXMubW9kZSA9PT0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmVsTW9kYWxPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93TW9kYWwpO1xuXG4gICAgLy8gSFVEIHVwZGF0ZXNcbiAgICB0aGlzLmVsSHVkQWN0LnRleHRDb250ZW50ID0gYCR7c2NlbmUuYWN0TGFiZWx9OiAke3NjZW5lLnRpdGxlfWA7XG4gICAgdGhpcy5lbEh1ZEJlYXQudGV4dENvbnRlbnQgPSBgQmVhdCAke2JlYXQuYmVhdE51bWJlcn0vJHtzY2VuZS5iZWF0cy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsSHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5lbEh1ZEJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpKTtcbiAgICB0aGlzLnVwZGF0ZUNvbmZpZGVuY2VIdWQoKTtcblxuICAgIHRoaXMuZWxSdW5UaHJvdWdoQnRuLmRpc2FibGVkID0gIXRoaXMuY2FuUnVuVGhyb3VnaCgpO1xuICAgIHRoaXMuZWxSdW5UaHJvdWdoQnRuLnRleHRDb250ZW50ID0gYFJ1bi1UaHJvdWdoICgke3RoaXMucnVuVGhyb3VnaHNMZWZ0fSlgO1xuXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3J1bnRocm91Z2gnKSB7XG4gICAgICB0aGlzLmVsUnRNYXJrZXJzLmlubmVySFRNTCA9IGJlYXQucnVuVGhyb3VnaFdvcmRzXG4gICAgICAgIC5tYXAoXG4gICAgICAgICAgKHdvcmQsIGkpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicnQtbWFya2VyXCIgc3R5bGU9XCJsZWZ0OiR7dGhpcy5ydFRhcmdldHNbaV0gKiAxMDB9JVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJydC1kb3RcIj48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJ0LXdvcmRcIj4ke3dvcmR9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgKVxuICAgICAgICAuam9pbignJyk7XG4gICAgICB0aGlzLnVwZGF0ZVJ1blRocm91Z2hEb20oKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tb2RlID09PSAncGxheWluZycpIHtcbiAgICAgIC8vIFRob3VnaHQgYnViYmxlIHBvc2l0aW9uaW5nICYgcHJldmlld1xuICAgICAgY29uc3QgaXNMZWZ0ID0gYmVhdC5zcGVha2VyID09PSBzY2VuZS5sZWZ0QWN0b3I7XG4gICAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5jbGFzc0xpc3QudG9nZ2xlKCdhbGlnbi1sZWZ0JywgaXNMZWZ0KTtcbiAgICAgIHRoaXMuZWxUaG91Z2h0QnViYmxlLmNsYXNzTGlzdC50b2dnbGUoJ2FsaWduLXJpZ2h0JywgIWlzTGVmdCk7XG4gICAgICB0aGlzLmVsVGhvdWdodEJ1YmJsZS5jbGFzc0xpc3QudG9nZ2xlKCdpbGx1bWluYXRlZCcsIHRoaXMuYmVhdFJlc29sdmVkKTtcblxuICAgICAgY29uc3QgYWN0aXZlTW90aXZlSWQgPSB0aGlzLmxvY2tlZE1vdGl2ZUlkID8/IHRoaXMuc2VsZWN0ZWRNb3RpdmVJZDtcbiAgICAgIGNvbnN0IGFjdGl2ZURpcklkID0gdGhpcy5sb2NrZWREaXJlY3Rpb25JZCA/PyB0aGlzLnNlbGVjdGVkRGlyZWN0aW9uSWQ7XG4gICAgICBjb25zdCBhY3RpdmVNb3RpdmUgPSBiZWF0Lm1vdGl2ZXMuZmluZCgobSkgPT4gbS5pZCA9PT0gYWN0aXZlTW90aXZlSWQpO1xuICAgICAgY29uc3QgYWN0aXZlRGlyID0gYmVhdC5zdGFnZURpcmVjdGlvbnMuZmluZCgoZCkgPT4gZC5pZCA9PT0gYWN0aXZlRGlySWQpO1xuXG4gICAgICB0aGlzLmVsVGhvdWdodFN0YXR1cy50ZXh0Q29udGVudCA9IHRoaXMuYmVhdFJlc29sdmVkXG4gICAgICAgID8gJ1NVQlRFWFQgSUxMVU1JTkFURUQnXG4gICAgICAgIDogYCR7QUNUT1JTW2JlYXQuc3BlYWtlcl0ubmFtZS50b1VwcGVyQ2FzZSgpfVx1MjAxOVMgVU5TUE9LRU4gVEhPVUdIVGA7XG5cbiAgICAgIHRoaXMuZWxUaG91Z2h0VGV4dC50ZXh0Q29udGVudCA9IGFjdGl2ZU1vdGl2ZVxuICAgICAgICA/IGBcdTIwMUMke2FjdGl2ZU1vdGl2ZS50ZXh0fVx1MjAxRGBcbiAgICAgICAgOiAnU2VsZWN0IG9yIGRyYWcgdGhlIGNoYXJhY3Rlclx1MjAxOXMgaGlkZGVuIG1vdGl2ZSBiZWxvd1x1MjAyNic7XG4gICAgICB0aGlzLmVsVGhvdWdodFRleHQuY2xhc3NMaXN0LnRvZ2dsZSgncGxhY2Vob2xkZXInLCAhYWN0aXZlTW90aXZlKTtcblxuICAgICAgdGhpcy5lbFRob3VnaHRDdWUudGV4dENvbnRlbnQgPSBhY3RpdmVEaXJcbiAgICAgICAgPyBhY3RpdmVEaXIudGV4dFxuICAgICAgICA6ICdbIHN0YWdlIGRpcmVjdGlvbiBjdWUgXSc7XG4gICAgICB0aGlzLmVsVGhvdWdodEN1ZS5jbGFzc0xpc3QudG9nZ2xlKCdwbGFjZWhvbGRlcicsICFhY3RpdmVEaXIpO1xuXG4gICAgICAvLyBTY3JpcHQgcGFnZSBoZWFkZXIgJiBkaWFsb2d1ZVxuICAgICAgdGhpcy5lbFNjZW5lU2V0dGluZy50ZXh0Q29udGVudCA9IGAke3NjZW5lLmFjdExhYmVsfSBcdTAwQjcgJHtzY2VuZS5zZXR0aW5nfWA7XG4gICAgICB0aGlzLmVsUHJpb3JDb250ZXh0LnRleHRDb250ZW50ID0gYmVhdC5wcmlvckNvbnRleHQ7XG4gICAgICB0aGlzLmVsU3BlYWtlclRhZy50ZXh0Q29udGVudCA9IEFDVE9SU1tiZWF0LnNwZWFrZXJdLm5hbWUudG9VcHBlckNhc2UoKTtcbiAgICAgIHRoaXMuZWxTcG9rZW5MaW5lLmlubmVySFRNTCA9IGZvcm1hdFNwb2tlbkxpbmUoYmVhdC5zcG9rZW5MaW5lKTtcblxuICAgICAgLy8gQ2x1ZSBoaW50XG4gICAgICB0aGlzLmVsSGludEJhbm5lci50ZXh0Q29udGVudCA9IGBEaXJlY3Rvclx1MjAxOXMgQ2x1ZTogJHtiZWF0LmNsdWVIaW50fWA7XG4gICAgICB0aGlzLmVsSGludEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdGhpcy5zaG93SGludCk7XG4gICAgICB0aGlzLmVsSGludEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLmJlYXRSZXNvbHZlZCk7XG5cbiAgICAgIC8vIE1vdGl2ZSBjYXJkc1xuICAgICAgdGhpcy5lbE1vdGl2ZUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgICBiZWF0Lm1vdGl2ZXMuZm9yRWFjaCgobSwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1jYXJkIG1vdGl2ZS1jYXJkJztcbiAgICAgICAgYnRuLmRyYWdnYWJsZSA9ICF0aGlzLmJlYXRSZXNvbHZlZCAmJiAhdGhpcy5sb2NrZWRNb3RpdmVJZDtcbiAgICAgICAgY29uc3QgaXNMb2NrZWQgPSB0aGlzLmxvY2tlZE1vdGl2ZUlkID09PSBtLmlkO1xuICAgICAgICBjb25zdCBpc1NlbGVjdGVkID0gYWN0aXZlTW90aXZlSWQgPT09IG0uaWQ7XG4gICAgICAgIGlmIChpc0xvY2tlZCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2xvY2tlZCcpO1xuICAgICAgICBlbHNlIGlmIChpc1NlbGVjdGVkKSBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgICAgaWYgKHRoaXMuYmVhdFJlc29sdmVkICYmICFtLmlzQ29ycmVjdCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2RpbW1lZCcpO1xuXG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJrZXktYmFkZ2VcIj4ke2lkeCArIDF9PC9zcGFuPjxzcGFuIGNsYXNzPVwiY2hvaWNlLWNvcHlcIj4ke20udGV4dH08L3NwYW4+YDtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gdGhpcy5iZWF0UmVzb2x2ZWQgfHwgQm9vbGVhbih0aGlzLmxvY2tlZE1vdGl2ZUlkKTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZWxlY3RNb3RpdmUobS5pZCkpO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGUpID0+IHtcbiAgICAgICAgICBlLmRhdGFUcmFuc2Zlcj8uc2V0RGF0YSgndGV4dC9raW5kJywgJ21vdGl2ZScpO1xuICAgICAgICAgIGUuZGF0YVRyYW5zZmVyPy5zZXREYXRhKCd0ZXh0L2lkJywgbS5pZCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmVsTW90aXZlTGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSk7XG5cbiAgICAgIC8vIFN0YWdlIGRpcmVjdGlvbiBjYXJkc1xuICAgICAgY29uc3QgZGlyS2V5cyA9IFsnUScsICdXJywgJ0UnXTtcbiAgICAgIHRoaXMuZWxEaXJlY3Rpb25MaXN0LmlubmVySFRNTCA9ICcnO1xuICAgICAgYmVhdC5zdGFnZURpcmVjdGlvbnMuZm9yRWFjaCgoZCwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1jYXJkIGRpcmVjdGlvbi1jYXJkJztcbiAgICAgICAgYnRuLmRyYWdnYWJsZSA9ICF0aGlzLmJlYXRSZXNvbHZlZCAmJiAhdGhpcy5sb2NrZWREaXJlY3Rpb25JZDtcbiAgICAgICAgY29uc3QgaXNMb2NrZWQgPSB0aGlzLmxvY2tlZERpcmVjdGlvbklkID09PSBkLmlkO1xuICAgICAgICBjb25zdCBpc1NlbGVjdGVkID0gYWN0aXZlRGlySWQgPT09IGQuaWQ7XG4gICAgICAgIGlmIChpc0xvY2tlZCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2xvY2tlZCcpO1xuICAgICAgICBlbHNlIGlmIChpc1NlbGVjdGVkKSBidG4uY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgICAgaWYgKHRoaXMuYmVhdFJlc29sdmVkICYmICFkLmlzQ29ycmVjdCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2RpbW1lZCcpO1xuXG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJrZXktYmFkZ2VcIj4ke2RpcktleXNbaWR4XX08L3NwYW4+PHNwYW4gY2xhc3M9XCJjaG9pY2UtY29weSBpdGFsaWMtY3VlXCI+JHtkLnRleHR9PC9zcGFuPmA7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IHRoaXMuYmVhdFJlc29sdmVkIHx8IEJvb2xlYW4odGhpcy5sb2NrZWREaXJlY3Rpb25JZCk7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2VsZWN0RGlyZWN0aW9uKGQuaWQpKTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2RyYWdzdGFydCcsIChlKSA9PiB7XG4gICAgICAgICAgZS5kYXRhVHJhbnNmZXI/LnNldERhdGEoJ3RleHQva2luZCcsICdkaXJlY3Rpb24nKTtcbiAgICAgICAgICBlLmRhdGFUcmFuc2Zlcj8uc2V0RGF0YSgndGV4dC9pZCcsIGQuaWQpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5lbERpcmVjdGlvbkxpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuXG4gICAgICAvLyBBY3Rpb24gYnV0dG9uc1xuICAgICAgdGhpcy5lbERlbGl2ZXJCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdGhpcy5iZWF0UmVzb2x2ZWQpO1xuICAgICAgdGhpcy5lbERlbGl2ZXJCdG4uZGlzYWJsZWQgPSAhKGFjdGl2ZU1vdGl2ZUlkICYmIGFjdGl2ZURpcklkKTtcbiAgICAgIHRoaXMuZWxOZXh0QmVhdEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdGhpcy5iZWF0UmVzb2x2ZWQpO1xuICAgICAgdGhpcy5lbE5leHRCZWF0QnRuLnRleHRDb250ZW50ID1cbiAgICAgICAgdGhpcy5iZWF0SW5kZXggKyAxIDwgc2NlbmUuYmVhdHMubGVuZ3RoID8gJ05leHQgQmVhdCBcdTIxOTInIDogJ1Rha2UgQ3VydGFpbiBCb3cgXHUyMTkyJztcblxuICAgICAgLy8gRmVlZGJhY2sgYmFubmVyXG4gICAgICBpZiAodGhpcy5mZWVkYmFjay5raW5kID09PSAnaWRsZScpIHtcbiAgICAgICAgdGhpcy5lbEZlZWRiYWNrQm94LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbEZlZWRiYWNrQm94LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmVsRmVlZGJhY2tCb3guZGF0YXNldC5raW5kID0gdGhpcy5mZWVkYmFjay5raW5kO1xuICAgICAgICB0aGlzLmVsRmVlZGJhY2tCb3guaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmYi1tYWluXCI+JHt0aGlzLmZlZWRiYWNrLm1lc3NhZ2V9PC9kaXY+XG4gICAgICAgICAgJHt0aGlzLmZlZWRiYWNrLmluc2lnaHQgPyBgPGRpdiBjbGFzcz1cImZiLXN1YlwiPiR7dGhpcy5mZWVkYmFjay5pbnNpZ2h0fTwvZGl2PmAgOiAnJ31cbiAgICAgICAgYDtcbiAgICAgIH1cbiAgICAgIHRoaXMuZWxBY3Rpb25CYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgaWYgKHNob3dNb2RhbCkge1xuICAgICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzLmN1cnJlbnRTY2VuZSgpO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzY2VuZV9tYXN0ZXJ5Jykge1xuICAgICAgY29uc3QgZ3JhZGUgPVxuICAgICAgICB0aGlzLmNvbmZpZGVuY2UgPj0gOTBcbiAgICAgICAgICA/ICdTdGFuZGluZyBPdmF0aW9uJ1xuICAgICAgICAgIDogdGhpcy5jb25maWRlbmNlID49IDcwXG4gICAgICAgICAgICA/ICdPcGVuaW5nIE5pZ2h0IFJlYWR5J1xuICAgICAgICAgICAgOiAnU29saWQgQmxvY2tpbmcnO1xuICAgICAgdGhpcy5lbE1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+U1RBR0UgQ1JFVyBBUFBMQVVTRSBcdTAwQjcgJHtzY2VuZS5hY3RMYWJlbH0gTUFTVEVSRUQ8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3NjZW5lLnRpdGxlfTwvaDI+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtc3VidGl0bGVcIj5cdTIwMUNCcmF2byEgRXZlcnkgdW5zcG9rZW4gYmVhdCBsYW5kZWQgcmlnaHQgaW4gdGhlIHNwb3RsaWdodC5cdTIwMUQ8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1zdGF0c1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5SYXRpbmc8L3NwYW4+PHN0cm9uZz4ke2dyYWRlfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5Db25maWRlbmNlPC9zcGFuPjxzdHJvbmc+JHt0aGlzLmNvbmZpZGVuY2V9JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5TY29yZTwvc3Bhbj48c3Ryb25nPiR7dGhpcy5zY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtbm90ZVwiPkRpcmVjdG9yXHUyMDE5cyBTdW1tYXJ5OiAke1xuICAgICAgICAgIHRoaXMuc2NlbmVNaXN0YWtlcyA9PT0gMFxuICAgICAgICAgICAgPyAnRmxhd2xlc3MgdGFibGUgcmVhZFx1MjAxNHlvdXIgY2FzdCB0cnVzdGVkIGV2ZXJ5IGN1ZSB3aXRob3V0IGhlc2l0YXRpb24uJ1xuICAgICAgICAgICAgOiBgUmVjb3ZlcmVkIHNtb290aGx5IGZyb20gJHt0aGlzLnNjZW5lTWlzdGFrZXN9IHJlaGVhcnNhbCBzbGlwJHt0aGlzLnNjZW5lTWlzdGFrZXMgPiAxID8gJ3MnIDogJyd9IHRvIGxvY2sgaW4gdGhlIGVtb3Rpb25hbCB0cnV0aC5gXG4gICAgICAgIH08L3A+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tbW9kYWwtcHJpbWFyeVwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiB0eXBlPVwiYnV0dG9uXCI+UHJvY2VlZCB0byAke1NDRU5FU1t0aGlzLnNjZW5lSW5kZXggKyAxXS5hY3RMYWJlbH0gXHUyMTkyPC9idXR0b24+XG4gICAgICBgO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RhbC1wcmltYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci52aXN1YWwuYXBwbGF1c2VNb2RlID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyZXIudmlzdWFsLnRob3VnaHRHbG93ID0gMDtcbiAgICAgICAgdGhpcy5zdGFydFNjZW5lKHRoaXMuc2NlbmVJbmRleCArIDEpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQYWdlVHVybigpO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICd2aWN0b3J5Jykge1xuICAgICAgY29uc3QgYXZnQ29uZiA9IE1hdGgucm91bmQoXG4gICAgICAgIHRoaXMuc2NlbmVDb25maWRlbmNlSGlzdG9yeS5yZWR1Y2UoKGEsIGIpID0+IGEgKyBiLCAwKSAvXG4gICAgICAgICAgTWF0aC5tYXgoMSwgdGhpcy5zY2VuZUNvbmZpZGVuY2VIaXN0b3J5Lmxlbmd0aClcbiAgICAgICk7XG4gICAgICB0aGlzLmVsTW9kYWxDYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5HUkFORCBDVVJUQUlOIENBTEwgXHUwMEI3IEFMTCBBQ1RTIE1BU1RFUkVEPC9kaXY+XG4gICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+T3BlbmluZyBOaWdodCBUcml1bXBoPC9oMj5cbiAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPlRoZSBiYWNrc3RhZ2UgY3JldyBlcnVwdHMgaW4gYXBwbGF1c2VcdTIwMTRldmVyeSBoaWRkZW4gbW90aXZlLCBwYXVzZSwgYW5kIGdsYW5jZSBzYW5nIG9uIHN0YWdlLjwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXN0YXRzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPkZpbmFsIFNjb3JlPC9zcGFuPjxzdHJvbmc+JHt0aGlzLnNjb3JlfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBpbGxcIj48c3Bhbj5BdmcgQ29uZmlkZW5jZTwvc3Bhbj48c3Ryb25nPiR7YXZnQ29uZn0lPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPkJlc3QgUmVjb3JkPC9zcGFuPjxzdHJvbmc+JHt0aGlzLnNhdmVEYXRhLmJlc3RTY29yZX08L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tbW9kYWwtcHJpbWFyeVwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiB0eXBlPVwiYnV0dG9uXCI+RGlyZWN0IEFub3RoZXIgUmVoZWFyc2FsPC9idXR0b24+XG4gICAgICBgO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RhbC1wcmltYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJlci52aXN1YWwuYXBwbGF1c2VNb2RlID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVuZGVyZXIudmlzdWFsLnRob3VnaHRHbG93ID0gMDtcbiAgICAgICAgdGhpcy5zdGFydE5ld1JlaGVhcnNhbCgpO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZWxNb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPlJFSEVBUlNBTCBIQUxURUQgXHUwMEI3IENPTkZJREVOQ0UgREVQTEVURUQ8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5UYWtlIEZpdmUsIENhc3QhPC9oMj5cbiAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPlRoZSBhY3RvcnMgbG9zdCB0aGUgdGhyZWFkIG9mICR7c2NlbmUudGl0bGV9LiBSZXNldCB0aGUgYmxvY2tpbmcgYW5kIGxpc3RlbiBjbG9zZWx5IHRvIHRoZSBwYXVzZXMgYW5kIGVtcGhhc2lzLjwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXN0YXRzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPkFjdDwvc3Bhbj48c3Ryb25nPiR7c2NlbmUuYWN0TGFiZWx9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGlsbFwiPjxzcGFuPlNjb3JlPC9zcGFuPjxzdHJvbmc+JHt0aGlzLnNjb3JlfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnMtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tb2RhbC1yZXRyeVwiIGNsYXNzPVwicHJpbWFyeS1idG5cIiB0eXBlPVwiYnV0dG9uXCI+UmUtUmVoZWFyc2UgJHtzY2VuZS5hY3RMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW1vZGFsLXJlc3RhcnRcIiBjbGFzcz1cInNlY29uZGFyeS1idG5cIiB0eXBlPVwiYnV0dG9uXCI+U3RhcnQgZnJvbSBBY3QgSTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGFsLXJldHJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5zdGFydFNjZW5lKHRoaXMuc2NlbmVJbmRleCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVBhZ2VUdXJuKCk7XG4gICAgICB9KTtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kYWwtcmVzdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdSZWhlYXJzYWwoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIHRoaXMubGFzdFRpbWVzdGFtcCkgLyAxMDAwLCAwLjEpO1xuICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKCk7XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIuc3RlcChkdCk7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3J1bnRocm91Z2gnKSB7XG4gICAgICB0aGlzLnN0ZXBSdW5UaHJvdWdoKGR0KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0SGFuZGxlKCk6IEdhbWVIYW5kbGUge1xuICAgIHJldHVybiB7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZFNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAwLjAxNikpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKDAuMDE2KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgYnVpbGRTbmFwc2hvdCgpOiBHYW1lU25hcHNob3Qge1xuICAgIGNvbnN0IHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPVxuICAgICAgdGhpcy5tb2RlID09PSAndGl0bGUnXG4gICAgICAgID8gJ3RpdGxlJ1xuICAgICAgICA6IHRoaXMubW9kZSA9PT0gJ2dhbWVvdmVyJyB8fCB0aGlzLm1vZGUgPT09ICd2aWN0b3J5J1xuICAgICAgICAgID8gJ2dhbWVvdmVyJ1xuICAgICAgICAgIDogJ3BsYXlpbmcnO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbixcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5jb25maWRlbmNlIC8gMjUpLFxuICAgICAgY29uZmlkZW5jZTogdGhpcy5jb25maWRlbmNlLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIHNjZW5lSW5kZXg6IHRoaXMuc2NlbmVJbmRleCxcbiAgICAgIGJlYXRJbmRleDogdGhpcy5iZWF0SW5kZXgsXG4gICAgICBydW5UaHJvdWdoc0xlZnQ6IHRoaXMucnVuVGhyb3VnaHNMZWZ0LFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGFjdGl2ZVNwZWFrZXI6IHRoaXMuY3VycmVudEJlYXQoKS5zcGVha2VyLFxuICAgICAgICBzZWxlY3RlZE1vdGl2ZUlkOiB0aGlzLmxvY2tlZE1vdGl2ZUlkID8/IHRoaXMuc2VsZWN0ZWRNb3RpdmVJZCxcbiAgICAgICAgc2VsZWN0ZWREaXJlY3Rpb25JZDogdGhpcy5sb2NrZWREaXJlY3Rpb25JZCA/PyB0aGlzLnNlbGVjdGVkRGlyZWN0aW9uSWQsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yYWZJZCAhPT0gbnVsbCkgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmhhbmRsZUtleURvd24pO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHYW1lQ29udHJvbGxlciB9IGZyb20gJy4vZ2FtZUNvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgd2l0aCBmYWxsYmFjayBmb250cyBpZiBmb250IGxvYWRpbmcgZmFpbHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhcykge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjc3RhZ2UtY2FudmFzIGVsZW1lbnQnKTtcbiAgfVxuXG4gIGNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgR2FtZUNvbnRyb2xsZXIoY2FudmFzKTtcbiAgY29uc3QgaGFuZGxlID0gY29udHJvbGxlci5nZXRIYW5kbGUoKTtcblxuICAvLyBFeHBvc2UgbGl2ZSBzdGF0ZSBnZXR0ZXIgb24gd2luZG93LmdhbWUgc28gcGYtcGxheXRlc3QgLyBwZi1pbnNwZWN0IGFsd2F5cyByZWFkIGZyZXNoIHN0YXRlXG4gIE9iamVjdC5kZWZpbmVQcm9wZXJ0eShoYW5kbGUsICdzdGF0ZScsIHtcbiAgICBnZXQ6ICgpID0+IGNvbnRyb2xsZXIuYnVpbGRTbmFwc2hvdCgpLFxuICAgIGVudW1lcmFibGU6IHRydWUsXG4gIH0pO1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gICAgdm9pZCBib290c3RyYXAoKTtcbiAgfSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3RzdHJhcCgpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNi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
