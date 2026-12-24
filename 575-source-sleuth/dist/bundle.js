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
  var CASES = [
    {
      id: "case-1-kelp",
      caseNumber: 1,
      difficulty: "Rookie",
      title: "Viral Miracle Supplement",
      thumbnail: "assets/sprites/case_thumb_1.png",
      domain: "dailyvitalitybuzz.biz",
      urlPath: "/health/blue-kelp-memory-breakthrough",
      domainSuspicious: true,
      domainTooltip: "Commercial .biz domain registered to an affiliate marketing network.",
      outletName: "Daily Vitality Buzz",
      outletTagline: "Trending Wellness & Lifestyle Hacks",
      headline: "MIRACLE BLUE-KELP ELIXIR BOOSTS TEEN MEMORY BY 300% IN 48 HOURS!",
      subhead: "Why schools are buzzing about this glowing ocean formula\u2014order before stock runs out!",
      authorName: "Chad Sterling",
      authorRole: "Lifestyle Influencer & Affiliate Host",
      authorClueId: "c1-author",
      publishDate: "Dec 20, 2026 \u2022 08:15 AM",
      articleLead: 'Forget flashcards and sleep! A viral new ocean extract called VeloKelp Blue Elixir is sweeping social feeds after testers reported "instant photographic recall" in under two days.',
      articleBody: [
        "According to promotional clips circulating overnight, a single $89 bottle of VeloKelp Blue Elixir supercharges focus before exams without any side effects.",
        "Use code CHAD20 at checkout for 20% off your first monthly autoshipment while supplies last."
      ],
      citedStudyTitle: "Internal VeloKelp Customer Poll (2026)",
      citedStudyMeta: "Unpublished survey of 9 paid brand ambassadors \u2022 Not peer-reviewed \u2022 Zero control group",
      studyClueId: "c1-study",
      aboutOrgName: "Daily Vitality Buzz Media",
      aboutRegistered: "Domain Registered: Oct 2026 (Commercial .biz)",
      aboutFundingTitle: "Ownership & Sponsorship Disclosure",
      aboutFundingText: "Daily Vitality Buzz is wholly owned by VeloKelp Supplements LLC, the manufacturer of VeloKelp Blue Elixir. Articles on this site are sponsored advertorials.",
      aboutPolicyText: "Editorial Standards: Content is written by paid promotional partners and is not reviewed by independent medical or scientific editors.",
      aboutClueId: "c1-funding",
      wireAName: "Meridian Science Wire",
      wireAItems: [
        {
          id: "c1-wa-1",
          source: "Meridian Science Wire",
          timestamp: "Dec 20, 2026 \u2022 07:40 AM",
          headline: 'Neuroscience Association Debunks Viral "300% Memory Elixir" Claim',
          body: "Independent nutrition researchers confirm no peer-reviewed clinical trial supports claims that blue-kelp supplements improve memory or exam performance.",
          clueId: "c1-wireA"
        },
        {
          id: "c1-wa-2",
          source: "Meridian Science Wire",
          timestamp: "Dec 19, 2026 \u2022 04:10 PM",
          headline: "Regional Science Fair Announces Spring Robotics Finalists",
          body: "Forty middle-school teams advanced to the coastal finals after completing autonomous sorting challenges."
        }
      ],
      wireBName: "Civic Fact-Desk",
      wireBItems: [
        {
          id: "c1-wb-1",
          source: "Civic Fact-Desk",
          timestamp: "Dec 20, 2026 \u2022 08:02 AM",
          headline: "Ad-Watch Alert: dailyvitalitybuzz.biz Linked to Supplement Storefront",
          body: "Corporate filings confirm dailyvitalitybuzz.biz operates as a native-advertising funnel for VeloKelp Supplements LLC rather than an independent newsroom.",
          clueId: "c1-wireB"
        }
      ],
      clues: [
        {
          id: "c1-author",
          tab: "article",
          category: "author",
          signal: "red_flag",
          label: "Unqualified Affiliate Author",
          snippet: "Chad Sterling \u2014 Lifestyle Influencer & Affiliate Host",
          explanation: "Author has no neuroscience or medical expertise and earns affiliate commissions from sales.",
          weight: -20
        },
        {
          id: "c1-study",
          tab: "article",
          category: "study",
          signal: "red_flag",
          label: "No Peer-Reviewed Study",
          snippet: "Unpublished survey of 9 paid brand ambassadors",
          explanation: "Tiny internal poll of paid promoters with no control group or peer review.",
          weight: -25
        },
        {
          id: "c1-funding",
          tab: "about",
          category: "funding",
          signal: "red_flag",
          label: "Direct Financial Conflict",
          snippet: "Owned by VeloKelp Supplements LLC (sells the featured elixir)",
          explanation: 'The publisher literally sells the product being praised as a "miracle breakthrough."',
          weight: -25
        },
        {
          id: "c1-wireA",
          tab: "wireA",
          category: "corroboration",
          signal: "red_flag",
          label: "Debunked by Science Wire",
          snippet: "Zero peer-reviewed trials support blue-kelp memory claims",
          explanation: "Independent scientists directly refute the sensational 300% memory claim.",
          weight: -15
        },
        {
          id: "c1-wireB",
          tab: "wireB",
          category: "domain",
          signal: "red_flag",
          label: "Storefront Disguised as News",
          snippet: "dailyvitalitybuzz.biz is a native-ad funnel for VeloKelp",
          explanation: "Lateral reading confirms the site is an advertising front, not a journalism outlet.",
          weight: -15
        }
      ],
      correctVerdict: "reject",
      debriefSummary: "Sponsored disinformation disguised as health news.",
      debriefBullets: [
        "Conflict of Interest: The About page revealed VeloKelp Supplements LLC owns the site and sells the $89 elixir.",
        'Weak Evidence: The "study" was an unpublished poll of 9 paid brand ambassadors, not peer-reviewed research.',
        "Cross-Source Check: Both Meridian Science Wire and Civic Fact-Desk debunked the claim."
      ]
    },
    {
      id: "case-2-wetlands",
      caseNumber: 2,
      difficulty: "Standard",
      title: "Urban Rooftop Cooling Study",
      thumbnail: "assets/sprites/case_thumb_2.png",
      domain: "harborsciencejournal.org",
      urlPath: "/environment/rooftop-micro-wetlands-cooling-pilot",
      domainSuspicious: false,
      domainTooltip: "Verified non-profit science newsroom (.org) with public audit records.",
      outletName: "Harbor Science Journal",
      outletTagline: "Independent Environmental & Civic Reporting",
      headline: "Rooftop Micro-Wetlands Cut Summer Street Temperatures by 3.4\xB0C in Pilot District",
      subhead: "An 18-month municipal trial across 44 city blocks shows shallow native sedge basins reduce urban heat-island spikes.",
      authorName: "Dr. Priya Nandakumar",
      authorRole: "Urban Climatology Fellow & Science Reporter (11 yrs)",
      authorClueId: "c2-author",
      publishDate: "Dec 18, 2026 \u2022 02:30 PM",
      dateClueId: "c2-date",
      articleLead: "Installing shallow rainwater-fed micro-wetlands on commercial rooftops lowered afternoon street-level temperatures by an average of 3.4\xB0C during peak summer heatwaves, according to new peer-reviewed findings.",
      articleBody: [
        "Researchers monitored 44 retrofitted roofs alongside 44 conventional tar roofs across two consecutive summers, publishing their raw sensor logs in an open repository.",
        "While installation costs remain higher than reflective paint, building engineers noted that stormwater retention offset 28% of municipal drainage fees."
      ],
      citedStudyTitle: "Journal of Applied Urban Ecology, Vol. 42 (Dec 2026)",
      citedStudyMeta: "Peer-reviewed \u2022 18-month controlled trial (n=88 buildings) \u2022 Open-access dataset archived",
      studyClueId: "c2-study",
      aboutOrgName: "Harbor Science Journal (Non-Profit 501c3)",
      aboutRegistered: "Established: 2014 \u2022 Publicly Audited Annual Reports",
      aboutFundingTitle: "Funding & Editorial Independence",
      aboutFundingText: "Funded by the Civic Literacy Endowment and reader memberships. Accepts zero corporate advertising or commercial sponsorships from construction or landscaping firms.",
      aboutPolicyText: "Editorial Standards: Every science report undergoes independent fact-checking and links directly to primary peer-reviewed literature.",
      aboutClueId: "c2-funding",
      wireAName: "Meridian Science Wire",
      wireAItems: [
        {
          id: "c2-wa-1",
          source: "Meridian Science Wire",
          timestamp: "Dec 18, 2026 \u2022 05:15 PM",
          headline: "Independent Hydrologists Confirm 3.4\xB0C Cooling Effect in Rooftop Wetland Trial",
          body: "Two unaffiliated university climatologists reviewed the Vol. 42 dataset and confirmed the methodology, control group matching, and cooling measurements are rigorous.",
          clueId: "c2-wireA"
        }
      ],
      wireBName: "Civic Fact-Desk",
      wireBItems: [
        {
          id: "c2-wb-1",
          source: "Civic Fact-Desk",
          timestamp: "Dec 19, 2026 \u2022 09:05 AM",
          headline: "Source Audit: Harbor Science Journal & Open Urban Ecology Dataset Verified",
          body: "The cited dataset is publicly downloadable, peer review passed with minor revisions, and no financial conflicts were detected among study authors or publishers.",
          clueId: "c2-wireB"
        }
      ],
      clues: [
        {
          id: "c2-author",
          tab: "article",
          category: "author",
          signal: "credible",
          label: "Qualified Domain Expert",
          snippet: "Dr. Priya Nandakumar \u2014 Urban Climatology Fellow, 11 yrs",
          explanation: "Author has relevant climatology credentials and a clear track record in science journalism.",
          weight: 20
        },
        {
          id: "c2-date",
          tab: "article",
          category: "date",
          signal: "credible",
          label: "Current Dec 2026 Publication",
          snippet: "Published Dec 18, 2026 matching Vol. 42 journal release",
          explanation: "Publication date aligns directly with the newly released peer-reviewed study.",
          weight: 10
        },
        {
          id: "c2-study",
          tab: "article",
          category: "study",
          signal: "credible",
          label: "Peer-Reviewed Open Study",
          snippet: "18-month controlled trial (n=88 buildings) \u2022 Open dataset",
          explanation: "Includes a matched control group, peer review, and transparent public sensor data.",
          weight: 25
        },
        {
          id: "c2-funding",
          tab: "about",
          category: "funding",
          signal: "credible",
          label: "Transparent Non-Profit Funding",
          snippet: "Civic Literacy Endowment & readers \u2022 Zero commercial sponsors",
          explanation: "No financial stake in rooftop construction; independent fact-checking policy is clear.",
          weight: 20
        },
        {
          id: "c2-wireA",
          tab: "wireA",
          category: "corroboration",
          signal: "credible",
          label: "Corroborated by Climatologists",
          snippet: "Two unaffiliated university climatologists verified the 3.4\xB0C data",
          explanation: "Independent experts on Meridian Science Wire confirm both the data and methods.",
          weight: 15
        },
        {
          id: "c2-wireB",
          tab: "wireB",
          category: "corroboration",
          signal: "credible",
          label: "Open Dataset Audited",
          snippet: "Civic Fact-Desk confirmed zero conflicts & archived dataset",
          explanation: "Cross-referencing confirms the story is accurate, balanced, and ready to publish.",
          weight: 10
        }
      ],
      correctVerdict: "verify",
      debriefSummary: "Trustworthy, well-corroborated science journalism.",
      debriefBullets: [
        "Author & Study: Written by an urban climatology fellow citing a Dec 2026 peer-reviewed controlled trial.",
        "Funding Transparency: Non-profit newsroom with audited funding and zero commercial sponsors.",
        "Lateral Corroboration: Both independent wires verified the 3.4\xB0C findings and open dataset."
      ]
    },
    {
      id: "case-3-solar",
      caseNumber: 3,
      difficulty: "Senior",
      title: 'The "New" Solar Runoff Alarm',
      thumbnail: "assets/sprites/case_thumb_3.png",
      domain: "heartlandenergywatch.net",
      urlPath: "/alerts/new-study-solar-panels-toxic-rainwater",
      domainSuspicious: true,
      domainTooltip: "Astroturf policy blog (.net) funded by an undisclosed fossil-utility coalition.",
      outletName: "Heartland Energy Watch",
      outletTagline: "Protecting Local Grid Reliability",
      headline: "NEW STUDY PROVES SOLAR PANELS LEACH TOXIC METALS INTO RAINWATER ACROSS SUBURBS",
      subhead: "Ahead of Tuesday\u2019s municipal clean-energy ballot, residents demand answers over hidden rooftop hazards.",
      authorName: "Marcus Vance",
      authorRole: "Senior Policy Fellow & Former Utility Lobbyist",
      authorClueId: "c3-author",
      publishDate: "Dec 19, 2026 \u2022 11:45 PM",
      dateClueId: "c3-date",
      articleLead: 'A shocking "new" laboratory study warns that solar panels release heavy metals when exposed to rainfall\u2014raising urgent alarms just 48 hours before the city council votes on school rooftop solar.',
      articleBody: [
        "The article urges voters to reject the municipal solar measure until every neighborhood watershed is tested, citing dramatic chemical leaching graphs.",
        "Notably, the post omits how the lab experiment was actually conducted or when the paper was originally published."
      ],
      citedStudyTitle: "Prototype Thin-Film Acid-Bath Degradation Test (2009)",
      citedStudyMeta: "Published May 2009 (17 years old) \u2022 Tested crushed, unsealed lab prototypes in pH 2.5 acid baths",
      studyClueId: "c3-study",
      aboutOrgName: "Heartland Energy Watch",
      aboutRegistered: "Sponsored Project of the Coalition for Traditional Grid Futures",
      aboutFundingTitle: "Funder Disclosure (Fine Print)",
      aboutFundingText: "Heartland Energy Watch is financed by the Coalition for Traditional Grid Futures, a trade association backed by three regional coal and natural-gas power utilities.",
      aboutPolicyText: "Mission: Advocate for traditional baseload power policy ahead of regional utility votes.",
      aboutClueId: "c3-funding",
      wireAName: "Meridian Science Wire",
      wireAItems: [
        {
          id: "c3-wa-1",
          source: "Meridian Science Wire",
          timestamp: "Dec 20, 2026 \u2022 06:50 AM",
          headline: "Context Check: 2025 Multi-State Watershed Survey Finds Zero Runoff From Intact Solar Panels",
          body: "Environmental engineers clarify that the viral 2009 paper tested shattered, unsealed prototype cells dissolved in strong acid\u2014not weather-sealed modern rooftop panels.",
          clueId: "c3-wireA"
        }
      ],
      wireBName: "Civic Fact-Desk",
      wireBItems: [
        {
          id: "c3-wb-1",
          source: "Civic Fact-Desk",
          timestamp: "Dec 20, 2026 \u2022 07:35 AM",
          headline: 'Misleading Headline Alert: 17-Year-Old Lab Paper Repackaged as "Breaking Study"',
          body: 'Heartland Energy Watch republished cherry-picked 2009 data as a "NEW STUDY" right before a local solar vote while hiding its coal-utility funding.',
          clueId: "c3-wireB"
        }
      ],
      clues: [
        {
          id: "c3-author",
          tab: "article",
          category: "author",
          signal: "red_flag",
          label: "Lobbyist, Not an Engineer",
          snippet: "Marcus Vance \u2014 Former Utility Lobbyist",
          explanation: "Author has no environmental chemistry expertise and worked for competing power utilities.",
          weight: -15
        },
        {
          id: "c3-date",
          tab: "article",
          category: "date",
          signal: "red_flag",
          label: '17-Year-Old Paper Called "NEW"',
          snippet: 'Article says "NEW STUDY" (Dec 2026) but cites a 2009 paper',
          explanation: "Misrepresenting a 2009 paper as a brand-new 2026 breakthrough is a classic disinformation tactic.",
          weight: -20
        },
        {
          id: "c3-study",
          tab: "article",
          category: "study",
          signal: "red_flag",
          label: "Cherry-Picked Acid-Bath Test",
          snippet: "Crushed unsealed prototypes in acid baths \u2260 intact rooftop panels",
          explanation: "The cited experiment destroyed prototype glass in strong acid, which does not reflect normal rain on sealed panels.",
          weight: -25
        },
        {
          id: "c3-funding",
          tab: "about",
          category: "funding",
          signal: "red_flag",
          label: "Utility Trade-Group Funding",
          snippet: "Backed by 3 regional coal & natural-gas utilities",
          explanation: "Direct financial incentive to oppose municipal rooftop solar adoption.",
          weight: -20
        },
        {
          id: "c3-wireA",
          tab: "wireA",
          category: "corroboration",
          signal: "red_flag",
          label: "2025 Survey Contradicts Claim",
          snippet: "Multi-state watershed survey found zero runoff from intact panels",
          explanation: "Recent real-world field data completely refutes the viral headline.",
          weight: -15
        },
        {
          id: "c3-wireB",
          tab: "wireB",
          category: "corroboration",
          signal: "red_flag",
          label: "Timed Before Local Vote",
          snippet: "Repackaged 2009 paper 48h before council solar vote",
          explanation: "Civic Fact-Desk flags coordinated pre-vote misinformation.",
          weight: -10
        }
      ],
      correctVerdict: "reject",
      debriefSummary: "Cherry-picked, outdated 2009 study misrepresented by an industry-funded site.",
      debriefBullets: [
        'Date & Context Distortion: Calling a 2009 crushed-prototype acid test a "NEW STUDY" misled readers.',
        "Hidden Bias: Funded by a coal and natural-gas utility coalition ahead of a municipal solar ballot.",
        "Modern Evidence: A 2025 watershed survey confirmed sealed rooftop panels produce zero detectable runoff."
      ]
    },
    {
      id: "case-4-whales",
      caseNumber: 4,
      difficulty: "Lead",
      title: "Acoustic Whale Corridor Buoys",
      thumbnail: "assets/sprites/case_thumb_4.png",
      domain: "pacificmarinebulletin.org",
      urlPath: "/ocean/acoustic-buoys-ferry-whale-safety",
      domainSuspicious: false,
      domainTooltip: "Audited marine science consortium (.org) affiliated with coastal universities.",
      outletName: "Pacific Marine Bulletin",
      outletTagline: "Peer-Reviewed Oceanography & Coastal Dispatch",
      headline: "Acoustic Alert Buoys Help Coastal Ferries Cut Whale Near-Misses by 82%",
      subhead: "Two-year automated hydrophone network gives ferry captains real-time speed advisories during migration season.",
      authorName: "Elena Rostova",
      authorRole: "Marine Bioacoustics Correspondent, M.S. Oceanography",
      authorClueId: "c4-author",
      publishDate: "Dec 17, 2026 \u2022 10:10 AM",
      articleLead: "A network of solar-powered underwater listening buoys along the Pacific ferry corridor reduced vessel near-misses with migrating whales by 82% over two full migration seasons.",
      articleBody: [
        "When hydrophones detect low-frequency whale calls within 4 nautical miles, bridge displays automatically prompt ferry crews to slow to 11 knots until the pod passes.",
        "Port transit logs show average ferry crossing times increased by just 4.5 minutes during peak migration weeks."
      ],
      citedStudyTitle: "North Pacific Marine Telemetry Quarterly (Dec 2026)",
      citedStudyMeta: "Peer-reviewed \u2022 2-year trial across 19 ferry vessels & 34 hydrophone buoys \u2022 Public telemetry logs",
      studyClueId: "c4-study",
      aboutOrgName: "Pacific Marine Bulletin Consortium",
      aboutRegistered: "Established: 2011 \u2022 University & Conservation Trust Funded",
      aboutFundingTitle: "Grants & Conflict Disclosure",
      aboutFundingText: "Supported by the Coastal Conservation Trust and three public university oceanography departments. Publishes full grant ledgers and raw acoustic verification logs.",
      aboutPolicyText: "Editorial Standards: Independent peer review and mandatory maritime authority verification before publication.",
      aboutClueId: "c4-funding",
      wireAName: "Meridian Science Wire",
      wireAItems: [
        {
          id: "c4-wa-1",
          source: "Meridian Science Wire",
          timestamp: "Dec 17, 2026 \u2022 03:20 PM",
          headline: "Coastal Ferry Authority Confirms Permanent Adoption of Whale-Alert Buoys",
          body: "Port operations directors verified the 82% near-miss reduction and confirmed only a 4.5-minute average schedule impact during migration windows.",
          clueId: "c4-wireA"
        }
      ],
      wireBName: "Civic Fact-Desk",
      wireBItems: [
        {
          id: "c4-wb-1",
          source: "Civic Fact-Desk",
          timestamp: "Dec 20, 2026 \u2022 08:25 AM",
          headline: "Bot-Watch Alert: Smear Campaign Against Whale Buoy Study Traced to Automated Accounts",
          body: 'Over 1,400 newly created accounts posted identical "FAKE BUOY HOAX" replies within 3 seconds. The underlying peer-reviewed study and ferry data remain fully verified.',
          clueId: "c4-wireB"
        }
      ],
      clues: [
        {
          id: "c4-author",
          tab: "article",
          category: "author",
          signal: "credible",
          label: "Oceanography Specialist",
          snippet: "Elena Rostova \u2014 M.S. Oceanography, Bioacoustics beat",
          explanation: "Author holds a graduate degree in oceanography and reports directly on marine acoustics.",
          weight: 20
        },
        {
          id: "c4-study",
          tab: "article",
          category: "study",
          signal: "credible",
          label: "2-Year Peer-Reviewed Trial",
          snippet: "19 vessels & 34 buoys \u2022 Public telemetry logs (Dec 2026)",
          explanation: "Large real-world dataset with transparent telemetry and independent peer review.",
          weight: 25
        },
        {
          id: "c4-funding",
          tab: "about",
          category: "funding",
          signal: "credible",
          label: "Publicly Audited Research Grants",
          snippet: "Coastal Conservation Trust & 3 public universities",
          explanation: "Transparent academic and conservation funding with no hidden commercial bias.",
          weight: 20
        },
        {
          id: "c4-wireA",
          tab: "wireA",
          category: "corroboration",
          signal: "credible",
          label: "Ferry Authority Corroborates",
          snippet: "Port directors confirmed 82% drop & 4.5-min delay",
          explanation: "Operational ferry logs independently confirm the study\u2019s exact numbers.",
          weight: 20
        },
        {
          id: "c4-wireB",
          tab: "wireB",
          category: "corroboration",
          signal: "credible",
          label: "Hoax Claims Are Bot Noise",
          snippet: "Civic Fact-Desk traced smear posts to 1,400 automated bots",
          explanation: "Lateral reading reveals the viral outrage is manufactured bot interference, not a real flaw.",
          weight: 15
        }
      ],
      botSurge: {
        triggerDelaySec: 7,
        headline: "COORDINATED BOT PUSH DETECTED!",
        summary: 'Automated accounts are flooding the social wires claiming the whale-buoy study is a "hoax" to pressure your desk into killing a verified story.',
        tellHint: "Notice identical timestamps (08:42:01) & 1-day-old accounts \u2014 Quarantine the bot noise!",
        fakePosts: [
          {
            id: "c4-bot-1",
            source: "Social Wire Surge",
            timestamp: "08:42:01",
            headline: "\u{1F6A8} TOTAL HOAX!! Whale buoys NEVER worked\u2014shut down this fake news NOW #BuoyScam",
            body: "Reposting immediately!! Ferry captains say buoys are completely fake!!",
            isBot: true,
            botHandle: "@CoastalTruth_9941",
            accountAge: "Created 18 hrs ago"
          },
          {
            id: "c4-bot-2",
            source: "Social Wire Surge",
            timestamp: "08:42:01",
            headline: "\u{1F6A8} TOTAL HOAX!! Whale buoys NEVER worked\u2014shut down this fake news NOW #BuoyScam",
            body: "Reposting immediately!! Ferry captains say buoys are completely fake!!",
            isBot: true,
            botHandle: "@HarborAlert_8820",
            accountAge: "Created 18 hrs ago"
          }
        ]
      },
      correctVerdict: "verify",
      debriefSummary: "Solid peer-reviewed marine science targeted by a coordinated bot smear campaign.",
      debriefBullets: [
        "Don\u2019t Let Bot Noise Fool You: Identical copy-paste posts at the exact same second came from 18-hour-old bot accounts.",
        "Primary Verification: Both the Dec 2026 peer-reviewed paper and Coastal Ferry Authority confirmed the 82% reduction.",
        "Transparent Publisher: Pacific Marine Bulletin publishes full university grant disclosures."
      ]
    },
    {
      id: "case-5-sleepband",
      caseNumber: 5,
      difficulty: "Chief",
      title: 'The "Clinical" Sleep Headband',
      thumbnail: "assets/sprites/case_thumb_5.png",
      domain: "chronobiologyreview.co",
      urlPath: "/clinical/nightpulse-adolescent-sleep-breakthrough",
      domainSuspicious: true,
      domainTooltip: "Lookalike academic domain (.co) registered 3 weeks ago to a consumer gadget firm.",
      outletName: "Chronobiology Review",
      outletTagline: "Advances in Human Sleep Performance",
      headline: "Clinical Breakthrough: NightPulse Headband Cuts Adolescent Sleep Latency in Half",
      subhead: "New whitepaper data suggests ultrasonic forehead pulses double deep-sleep onset speed for middle-schoolers.",
      authorName: "Dr. Julian Mercer",
      authorRole: "Chief Scientific Advisor (Equity Holder, NightPulse Inc.)",
      authorClueId: "c5-author",
      publishDate: "Dec 19, 2026 \u2022 09:00 AM",
      articleLead: "Formatted to look like a prestigious medical journal, this report claims the $249 NightPulse sleep headband cuts the time it takes teens to fall asleep by 51% within one week.",
      articleBody: [
        "The article features sleek brainwave charts and formal academic jargon, urging school wellness boards to recommend the device before winter exams.",
        "However, the raw participant table tucked in the footnotes reveals that nearly half the volunteers withdrew before day seven."
      ],
      citedStudyTitle: "NightPulse Internal Preprint Whitepaper (Dec 2026)",
      citedStudyMeta: "Self-hosted PDF \u2022 NOT peer-reviewed \u2022 n=14 paid volunteers \u2022 No placebo control \u2022 6 dropouts excluded",
      studyClueId: "c5-study",
      aboutOrgName: "Chronobiology Review (.co)",
      aboutRegistered: "Domain Registered: Nov 28, 2026 (3 weeks ago)",
      aboutFundingTitle: "Corporate Ownership Registry",
      aboutFundingText: "chronobiologyreview.co is a newly registered marketing subsidiary of NightPulse Consumer Tech Inc. Author Dr. Julian Mercer holds 18% equity in NightPulse.",
      aboutPolicyText: "Review Process: Whitepapers are published directly by our internal product-engineering team.",
      aboutClueId: "c5-funding",
      wireAName: "Meridian Science Wire",
      wireAItems: [
        {
          id: "c5-wa-1",
          source: "Meridian Science Wire",
          timestamp: "Dec 20, 2026 \u2022 07:15 AM",
          headline: "Sleep Researchers Flag Major Flaws in Viral NightPulse Preprint",
          body: "Independent pediatric sleep labs warn the self-hosted NightPulse whitepaper has not passed peer review, used only 14 paid testers with no placebo group, and dropped 6 non-responders.",
          clueId: "c5-wireA"
        }
      ],
      wireBName: "Civic Fact-Desk",
      wireBItems: [
        {
          id: "c5-wb-1",
          source: "Civic Fact-Desk",
          timestamp: "Dec 20, 2026 \u2022 08:18 AM",
          headline: "Lookalike Journal Alert: chronobiologyreview.co Created 3 Weeks Ago by Gadget Maker",
          body: "WHOIS records tie the academic-sounding .co site directly to NightPulse Inc., alongside an astroturf bot campaign boosting #NeuroBandWorks.",
          clueId: "c5-wireB"
        }
      ],
      clues: [
        {
          id: "c5-author",
          tab: "article",
          category: "author",
          signal: "red_flag",
          label: "Author Owns 18% Equity",
          snippet: "Dr. Julian Mercer \u2014 Chief Scientific Advisor & Equity Holder",
          explanation: 'Having "Dr." in a byline does not guarantee independence\u2014the author profits directly from device sales.',
          weight: -20
        },
        {
          id: "c5-study",
          tab: "article",
          category: "study",
          signal: "red_flag",
          label: "Flawed Non-Peer-Reviewed Preprint",
          snippet: "n=14 paid testers, no placebo control, 6 dropouts excluded",
          explanation: "Excluding dropouts and skipping a placebo control makes the 51% claim scientifically invalid.",
          weight: -25
        },
        {
          id: "c5-funding",
          tab: "about",
          category: "funding",
          signal: "red_flag",
          label: "3-Week-Old Corporate Lookalike",
          snippet: "chronobiologyreview.co owned by NightPulse Consumer Tech Inc.",
          explanation: "A corporate marketing site dressed up to imitate a real academic journal.",
          weight: -25
        },
        {
          id: "c5-wireA",
          tab: "wireA",
          category: "corroboration",
          signal: "red_flag",
          label: "Sleep Labs Reject Whitepaper",
          snippet: "Pediatric sleep labs warn it failed peer review & lacks control",
          explanation: "Independent medical experts confirm the methodology cannot support clinical claims.",
          weight: -15
        },
        {
          id: "c5-wireB",
          tab: "wireB",
          category: "domain",
          signal: "red_flag",
          label: "WHOIS & Botnet Link Confirmed",
          snippet: "Domain linked to NightPulse + #NeuroBandWorks astroturf bots",
          explanation: "Lateral reading exposes both the fake journal front and the paid bot hype.",
          weight: -15
        }
      ],
      botSurge: {
        triggerDelaySec: 6,
        headline: "ASTROTURF BOT HYPE SURGE!",
        summary: 'Coordinated bots are flooding the wires with fake "independent doctor" praise (#NeuroBandWorks) to rush you into publishing!',
        tellHint: "Check the copy-paste praise & 12-hour-old handles \u2014 Quarantine the bot campaign!",
        fakePosts: [
          {
            id: "c5-bot-1",
            source: "Social Wire Surge",
            timestamp: "08:51:12",
            headline: "As an independent sleep expert, NightPulse changed my life!! Publish immediately! #NeuroBandWorks",
            body: "100% clinically proven miracle tech\u2014every teen needs one tonight! #NeuroBandWorks",
            isBot: true,
            botHandle: "@SleepDoc_Real401",
            accountAge: "Created 12 hrs ago"
          },
          {
            id: "c5-bot-2",
            source: "Social Wire Surge",
            timestamp: "08:51:12",
            headline: "As an independent sleep expert, NightPulse changed my life!! Publish immediately! #NeuroBandWorks",
            body: "100% clinically proven miracle tech\u2014every teen needs one tonight! #NeuroBandWorks",
            isBot: true,
            botHandle: "@NeuroWellness_772",
            accountAge: "Created 12 hrs ago"
          }
        ]
      },
      correctVerdict: "reject",
      debriefSummary: "Polished corporate disinformation posing as a clinical journal, amplified by bots.",
      debriefBullets: [
        "Lookalike Academic Domain: chronobiologyreview.co was registered 3 weeks ago by the headband manufacturer.",
        "Bad Science Beneath Jargon: Self-hosted preprint with n=14 paid testers, no placebo group, and 6 excluded dropouts.",
        "Manufactured Consensus: Bots tried to rush publication with identical #NeuroBandWorks endorsements."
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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    // Real-time low-frequency static crackle hum for hovering suspicious domains
    humOsc = null;
    humSubOsc = null;
    crackleNode = null;
    humMasterGain = null;
    humActive = false;
    pulseTimer = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.65,
        muteStorageKey: "source_sleuth_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_newsroom.mp3",
        tab: "assets/audio/sfx_tab.wav",
        chime: "assets/audio/sfx_chime.wav",
        flag: "assets/audio/sfx_flag.wav",
        stamp_verify: "assets/audio/sfx_stamp_verify.wav",
        stamp_reject: "assets/audio/sfx_stamp_reject.wav",
        retraction: "assets/audio/sfx_retraction.wav",
        bot_alert: "assets/audio/sfx_bot_alert.wav",
        quarantine: "assets/audio/sfx_quarantine.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.72) {
      this.audio.unlock();
      this.audio.playSfx(key, { volume, jitter: 0.03 });
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      if (next) {
        this.stopStaticHum();
      }
      return next;
    }
    /**
     * Starts a subtle low-frequency 62Hz electrical hum + soft radio static crackle
     * routed through audio.sfxGain while hovering over suspicious/flagged domains.
     */
    startStaticHum() {
      if (this.audio.isMuted() || this.humActive) return;
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || ctx.state !== "running") return;
      this.humActive = true;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(1e-4, now);
      master.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
      master.connect(sfxGain);
      this.humMasterGain = master;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(62, now);
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(190, now);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.35, now);
      osc.connect(lowpass);
      lowpass.connect(oscGain);
      oscGain.connect(master);
      osc.start(now);
      this.humOsc = osc;
      const subOsc = ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(124, now);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.14, now);
      subOsc.connect(subGain);
      subGain.connect(master);
      subOsc.start(now);
      this.humSubOsc = subOsc;
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const r = Math.random();
        if (r > 0.986) {
          data[i] = (Math.random() * 2 - 1) * 0.75;
        } else {
          data[i] = (Math.random() * 2 - 1) * 0.05;
        }
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(680, now);
      bp.Q.setValueAtTime(1.4, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.42, now);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(master);
      noise.start(now);
      this.crackleNode = noise;
    }
    stopStaticHum() {
      if (this.pulseTimer !== null) {
        window.clearTimeout(this.pulseTimer);
        this.pulseTimer = null;
      }
      if (!this.humActive) return;
      this.humActive = false;
      const ctx = this.audio.context;
      const master = this.humMasterGain;
      const osc = this.humOsc;
      const sub = this.humSubOsc;
      const crackle = this.crackleNode;
      this.humMasterGain = null;
      this.humOsc = null;
      this.humSubOsc = null;
      this.crackleNode = null;
      if (ctx && master) {
        const now = ctx.currentTime;
        try {
          master.gain.cancelScheduledValues(now);
          master.gain.setValueAtTime(Math.max(1e-4, master.gain.value), now);
          master.gain.exponentialRampToValueAtTime(1e-4, now + 0.09);
        } catch {
        }
        window.setTimeout(() => {
          try {
            osc?.stop();
            sub?.stop();
            crackle?.stop();
            master.disconnect();
          } catch {
          }
        }, 110);
      }
    }
    /** Mobile-friendly brief static crackle burst on tap */
    pulseStaticHum(durationMs = 520) {
      this.audio.unlock();
      this.startStaticHum();
      if (this.pulseTimer !== null) {
        window.clearTimeout(this.pulseTimer);
      }
      this.pulseTimer = window.setTimeout(() => {
        this.pulseTimer = null;
        this.stopStaticHum();
      }, durationMs);
    }
    dispose() {
      this.stopStaticHum();
      this.audio.dispose();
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
    elapsed = 0;
    particles = [];
    botGlitchIntensity = 0;
    staticHoverActive = false;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/backgrounds/desk_bg.png";
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(240, window.innerHeight);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setBotGlitch(active) {
      this.botGlitchIntensity = active ? 1 : 0;
    }
    setStaticHover(active) {
      this.staticHoverActive = active;
    }
    spawnStampBurst(kind) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const palette = kind === "verify" ? ["#10b981", "#34d399", "#fbbf24"] : kind === "quarantine" ? ["#38bdf8", "#10b981", "#e0f2fe"] : ["#ef4444", "#f97316", "#fca5a5"];
      const count = kind === "retraction" ? 38 : 28;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 110 + Math.random() * 260;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          size: 3 + Math.random() * 5,
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          color: palette[i % palette.length]
        });
      }
    }
    step(dt) {
      this.elapsed += dt;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 240 * dt;
        p.vx *= 0.97;
        p.alpha = 1 - p.life / p.maxLife;
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0d1524";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (viewAspect > imgAspect) {
          drawW = w;
          drawH = w / imgAspect;
          oy = (h - drawH) * 0.5;
        } else {
          drawH = h;
          drawW = h * imgAspect;
          ox = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
      }
      const pulse = 0.08 + Math.sin(this.elapsed * 0.85) * 0.025;
      const lampGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.38,
        Math.min(w, h) * 0.06,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      lampGrad.addColorStop(0, `rgba(251, 191, 36, ${pulse.toFixed(3)})`);
      lampGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.25)");
      lampGrad.addColorStop(1, "rgba(6, 10, 19, 0.68)");
      ctx.fillStyle = lampGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      const waveY = h - 18;
      ctx.strokeStyle = this.botGlitchIntensity > 0 ? "rgba(239, 68, 68, 0.34)" : this.staticHoverActive ? "rgba(245, 158, 11, 0.42)" : "rgba(56, 189, 248, 0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const amp = this.botGlitchIntensity > 0 ? 7 : this.staticHoverActive ? 5.5 : 3;
      const freq = this.staticHoverActive ? 0.09 : 0.025;
      for (let x = 0; x <= w; x += 12) {
        const jitter = this.staticHoverActive || this.botGlitchIntensity > 0 ? Math.sin(x * 0.37 + this.elapsed * 29) * 2.5 : 0;
        const y = waveY + Math.sin(x * freq + this.elapsed * 2.4) * amp + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      if (this.botGlitchIntensity > 0) {
        ctx.save();
        const stripeY = this.elapsed * 180 % (h + 60) - 30;
        ctx.fillStyle = "rgba(239, 68, 68, 0.08)";
        ctx.fillRect(0, stripeY, w, 18);
        ctx.fillStyle = "rgba(245, 158, 11, 0.06)";
        ctx.fillRect(0, (stripeY + h * 0.45) % h, w, 8);
        ctx.restore();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestTrust: 0,
    shiftsCompleted: 0,
    casesSolvedTotal: 0
  };
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var SourceSleuthGame = class {
    root;
    deskCanvas;
    sound;
    uiScreen = "title";
    score = 0;
    trust = 70;
    // 0..100 Readership Trust Meter
    caseIndex = 0;
    activeTab = "article";
    inspectedClues = /* @__PURE__ */ new Set();
    tabsVisited = /* @__PURE__ */ new Set();
    caseElapsed = 0;
    botSurgeActive = false;
    botQuarantined = false;
    lastResult = null;
    shiftResults = [];
    saveData = { ...DEFAULT_SAVE };
    paused = false;
    rafId = null;
    lastFrameTime = 0;
    unsubscribeAutoSave = null;
    isCoarsePointer = false;
    constructor() {
      const canvasEl = document.getElementById("desk-canvas");
      const rootEl = document.getElementById("app-root");
      if (!canvasEl || !rootEl) {
        throw new Error("Missing required DOM elements #desk-canvas or #app-root");
      }
      this.root = rootEl;
      this.deskCanvas = new DeskCanvas(canvasEl);
      this.sound = new SoundController();
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindGlobalEvents();
      this.registerGameHandle();
      this.hydrateSave();
      this.sound.preload();
      this.renderUI();
      this.startLoop();
    }
    async hydrateSave() {
      const raw = await loadState("source_sleuth_career", DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        this.saveData = {
          schemaVersion: 1,
          bestScore: Number.isFinite(raw.bestScore) ? raw.bestScore : 0,
          bestTrust: Number.isFinite(raw.bestTrust) ? raw.bestTrust : 0,
          shiftsCompleted: Number.isFinite(raw.shiftsCompleted) ? raw.shiftsCompleted : 0,
          casesSolvedTotal: Number.isFinite(raw.casesSolvedTotal) ? raw.casesSolvedTotal : 0
        };
        if (this.uiScreen === "title") {
          this.renderUI();
        }
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          source_sleuth_career: this.saveData
        }),
        { intervalMs: 12e3 }
      );
    }
    persistCareer() {
      this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
      this.saveData.bestTrust = Math.max(this.saveData.bestTrust, this.trust);
      void saveState("source_sleuth_career", this.saveData);
    }
    getCurrentCase() {
      return CASES[Math.min(this.caseIndex, CASES.length - 1)];
    }
    getCredibilityEstimate() {
      const c = this.getCurrentCase();
      let est = 50;
      for (const clue of c.clues) {
        if (this.inspectedClues.has(clue.id)) {
          est += clue.weight;
        }
      }
      return Math.max(0, Math.min(100, Math.round(est)));
    }
    getRankLabel() {
      if (this.trust >= 90) return "Chief Fact-Checker";
      if (this.trust >= 75) return "Senior Desk Editor";
      if (this.trust >= 50) return "Staff Investigator";
      if (this.trust >= 25) return "Junior Verification Aide";
      return "Under Editorial Review";
    }
    buildStateSnapshot() {
      const c = this.getCurrentCase();
      const publicScreen = this.uiScreen === "title" ? "title" : this.uiScreen === "gameover" || this.uiScreen === "victory" ? "gameover" : "playing";
      return {
        screen: publicScreen,
        uiScreen: this.uiScreen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.trust / 25)),
        trust: this.trust,
        caseIndex: this.caseIndex,
        totalCases: CASES.length,
        activeTab: this.activeTab,
        cluesFound: this.inspectedClues.size,
        totalClues: c.clues.length,
        credibilityEstimate: this.getCredibilityEstimate(),
        botSurgeActive: this.botSurgeActive,
        botQuarantined: this.botQuarantined,
        player: {
          x: this.caseIndex,
          y: this.trust,
          rank: this.getRankLabel()
        }
      };
    }
    registerGameHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.buildStateSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.deskCanvas.render();
        },
        pause: () => {
          this.paused = true;
          this.sound.stopStaticHum();
        },
        resume: () => {
          this.paused = false;
        },
        startShift: () => this.startShift(),
        selectTab: (tab) => this.selectTab(tab),
        inspectClue: (clueId) => this.inspectClue(clueId),
        quarantineBots: () => this.quarantineBots(),
        submitVerdict: (choice) => this.submitVerdict(choice),
        nextCase: () => this.nextCase()
      };
    }
    bindGlobalEvents() {
      window.addEventListener("resize", () => {
        this.deskCanvas.resize();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.sound.toggleMute();
          this.renderUI();
          return;
        }
        if (this.uiScreen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startShift();
          }
          return;
        }
        if (this.uiScreen === "debrief") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.nextCase();
          }
          return;
        }
        if (this.uiScreen === "victory" || this.uiScreen === "gameover") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startShift();
          }
          return;
        }
        if (this.uiScreen === "playing") {
          const tabOrder = ["article", "about", "wireA", "wireB"];
          if (e.key === "1") this.selectTab("article");
          else if (e.key === "2") this.selectTab("about");
          else if (e.key === "3") this.selectTab("wireA");
          else if (e.key === "4") this.selectTab("wireB");
          else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            const idx = (tabOrder.indexOf(this.activeTab) + 1) % tabOrder.length;
            this.selectTab(tabOrder[idx]);
          } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            const idx = (tabOrder.indexOf(this.activeTab) + tabOrder.length - 1) % tabOrder.length;
            this.selectTab(tabOrder[idx]);
          } else if (e.key === "v" || e.key === "V") this.submitVerdict("verify");
          else if (e.key === "r" || e.key === "R") this.submitVerdict("reject");
          else if ((e.key === "q" || e.key === "Q") && this.botSurgeActive && !this.botQuarantined) {
            this.quarantineBots();
          }
        }
      });
      window.addEventListener("beforeunload", () => {
        this.unsubscribeAutoSave?.();
        this.sound.dispose();
      });
    }
    startLoop() {
      this.lastFrameTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastFrameTime) / 1e3));
        this.lastFrameTime = now;
        if (!this.paused) {
          this.stepSimulation(dt);
        }
        this.deskCanvas.render();
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    stepSimulation(dt) {
      this.deskCanvas.step(dt);
      if (this.uiScreen === "playing") {
        this.caseElapsed += dt;
        const c = this.getCurrentCase();
        if (c.botSurge && !this.botSurgeActive && !this.botQuarantined && (this.caseElapsed >= c.botSurge.triggerDelaySec || this.tabsVisited.size >= 2)) {
          this.triggerBotSurge();
        }
      }
    }
    triggerBotSurge() {
      this.botSurgeActive = true;
      this.deskCanvas.setBotGlitch(true);
      this.sound.playSfx("bot_alert", 0.78);
      this.renderUI();
    }
    startShift() {
      this.sound.unlockAndStartBgm();
      this.sound.playSfx("tab", 0.7);
      this.score = 0;
      this.trust = 70;
      this.caseIndex = 0;
      this.shiftResults = [];
      this.lastResult = null;
      this.loadCase(0);
    }
    loadCase(index) {
      this.caseIndex = index;
      this.uiScreen = "playing";
      this.activeTab = "article";
      this.inspectedClues.clear();
      this.tabsVisited.clear();
      this.tabsVisited.add("article");
      this.caseElapsed = 0;
      this.botSurgeActive = false;
      this.botQuarantined = false;
      this.sound.stopStaticHum();
      this.deskCanvas.setBotGlitch(false);
      this.deskCanvas.setStaticHover(false);
      this.renderUI();
    }
    selectTab(tab) {
      if (this.uiScreen !== "playing") return;
      if (this.activeTab === tab) return;
      this.activeTab = tab;
      this.tabsVisited.add(tab);
      this.sound.stopStaticHum();
      this.deskCanvas.setStaticHover(false);
      this.sound.playSfx("tab", 0.65);
      this.renderUI();
    }
    inspectClue(clueId) {
      if (this.uiScreen !== "playing") return;
      const c = this.getCurrentCase();
      const clue = c.clues.find((item) => item.id === clueId);
      if (!clue) return;
      if (!this.inspectedClues.has(clueId)) {
        this.inspectedClues.add(clueId);
        this.score += 50;
        if (clue.signal === "credible") {
          this.sound.playSfx("chime", 0.75);
        } else {
          this.sound.playSfx("flag", 0.75);
        }
        navigator.vibrate?.(12);
        this.renderUI();
      }
    }
    quarantineBots() {
      if (this.uiScreen !== "playing" || !this.botSurgeActive || this.botQuarantined) return;
      this.botQuarantined = true;
      this.botSurgeActive = false;
      this.deskCanvas.setBotGlitch(false);
      this.deskCanvas.spawnStampBurst("quarantine");
      this.sound.playSfx("quarantine", 0.8);
      this.score += 150;
      this.trust = Math.min(100, this.trust + 5);
      navigator.vibrate?.(20);
      this.renderUI();
    }
    submitVerdict(choice) {
      if (this.uiScreen !== "playing") return;
      this.sound.stopStaticHum();
      this.deskCanvas.setStaticHover(false);
      this.deskCanvas.setBotGlitch(false);
      const c = this.getCurrentCase();
      const correct = choice === c.correctVerdict;
      const retractionPenalty = !correct && choice === "verify";
      const cluesFound = this.inspectedClues.size;
      const totalClues = c.clues.length;
      const clueRatio = totalClues > 0 ? cluesFound / totalClues : 1;
      let trustDelta = 0;
      let scoreEarned = 0;
      if (correct) {
        trustDelta = 10 + Math.round(clueRatio * 6);
        scoreEarned = 250 + Math.round(clueRatio * 150) + (this.botQuarantined ? 75 : 0);
        this.trust = Math.min(100, this.trust + trustDelta);
        this.score += scoreEarned;
        this.saveData.casesSolvedTotal += 1;
        this.deskCanvas.spawnStampBurst(choice === "verify" ? "verify" : "reject");
        this.sound.playSfx(choice === "verify" ? "stamp_verify" : "stamp_reject", 0.85);
      } else {
        trustDelta = retractionPenalty ? -25 : -18;
        this.trust = Math.max(0, this.trust + trustDelta);
        this.deskCanvas.spawnStampBurst("retraction");
        this.sound.playSfx("retraction", 0.85);
      }
      this.lastResult = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        verdict: choice,
        correct,
        retractionPenalty,
        trustDelta,
        scoreEarned,
        cluesFound,
        totalClues,
        botQuarantined: this.botQuarantined
      };
      this.shiftResults.push(this.lastResult);
      this.persistCareer();
      this.uiScreen = "debrief";
      this.renderUI();
    }
    nextCase() {
      if (this.uiScreen !== "debrief") return;
      this.sound.playSfx("tab", 0.7);
      if (this.trust <= 0) {
        this.uiScreen = "gameover";
        this.persistCareer();
        this.renderUI();
        return;
      }
      if (this.caseIndex + 1 >= CASES.length) {
        this.saveData.shiftsCompleted += 1;
        this.uiScreen = "victory";
        this.persistCareer();
        this.renderUI();
        return;
      }
      this.loadCase(this.caseIndex + 1);
    }
    countTabClues(c, tab) {
      const list = c.clues.filter((cl) => cl.tab === tab);
      const found = list.filter((cl) => this.inspectedClues.has(cl.id)).length;
      return { found, total: list.length };
    }
    renderClueButton(clue, displayHtml, isBlock = false) {
      if (!clue) return displayHtml;
      const inspected = this.inspectedClues.has(clue.id);
      const stateCls = inspected ? clue.signal === "credible" ? "inspected-credible" : "inspected-red" : "";
      const tagText = inspected ? clue.signal === "credible" ? "VERIFIED" : "RED FLAG" : "INSPECT";
      return `
      <button type="button" class="clue-target ${isBlock ? "block" : ""} ${stateCls}" data-clue-id="${clue.id}">
        <span>${displayHtml}</span>
        <span class="clue-tag">${tagText}</span>
      </button>
    `;
    }
    renderTabContent(c) {
      const byId = (id) => c.clues.find((cl) => cl.id === id);
      if (this.activeTab === "article") {
        const authorClue = byId(c.authorClueId);
        const dateClue = byId(c.dateClueId);
        const studyClue = byId(c.studyClueId);
        const authorHtml = authorClue ? this.renderClueButton(
          authorClue,
          `<strong>By ${escapeHtml(c.authorName)}</strong> \u2014 ${escapeHtml(c.authorRole)}`
        ) : `<div style="font-size:13.5px;color:#334155;"><strong>By ${escapeHtml(c.authorName)}</strong> \u2014 ${escapeHtml(c.authorRole)}</div>`;
        const dateHtml = dateClue ? this.renderClueButton(dateClue, `<strong>Published:</strong> ${escapeHtml(c.publishDate)}`) : `<div style="font-size:13px;color:#475569;padding:8px 0;"><strong>Published:</strong> ${escapeHtml(c.publishDate)}</div>`;
        const studyHtml = this.renderClueButton(
          studyClue,
          `<div><strong>Primary Study Cited:</strong> ${escapeHtml(c.citedStudyTitle)}<br/><span style="font-size:12.5px;color:#475569;">${escapeHtml(c.citedStudyMeta)}</span></div>`,
          true
        );
        return `
        <div class="article-masthead">
          <div class="outlet-name">${escapeHtml(c.outletName)}</div>
          <div class="outlet-tagline">${escapeHtml(c.outletTagline)}</div>
        </div>
        <div class="article-hero">
          <img class="article-thumb" src="${c.thumbnail}" alt="${escapeHtml(c.title)}" />
          <div>
            <h2 class="article-headline">${escapeHtml(c.headline)}</h2>
            <p class="article-subhead">${escapeHtml(c.subhead)}</p>
          </div>
        </div>
        <div class="article-meta-row">
          ${authorHtml}
          ${dateHtml}
        </div>
        <div class="article-body">
          <p><strong>${escapeHtml(c.articleLead)}</strong></p>
          ${c.articleBody.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        </div>
        ${studyHtml}
      `;
      }
      if (this.activeTab === "about") {
        const fundingClue = byId(c.aboutClueId);
        const suspiciousDomainBadge = c.domainSuspicious ? `<span class="domain-signal-chip warn suspicious-hover" data-suspicious="1" style="cursor:help;">[!] Unverified Commercial/Astroturf Domain</span>` : `<span class="domain-signal-chip clean">[OK] Audited Newsroom Domain</span>`;
        return `
        <div class="article-masthead">
          <div class="outlet-name">About ${escapeHtml(c.aboutOrgName)}</div>
          ${suspiciousDomainBadge}
        </div>
        <div class="about-card">
          <h3>Domain & Registration Record</h3>
          <p><strong>Domain:</strong> <span class="${c.domainSuspicious ? "suspicious-hover" : ""}" data-suspicious="${c.domainSuspicious ? "1" : "0"}" style="font-family:'SpaceMono',monospace;text-decoration:underline dotted;">${escapeHtml(c.domain)}</span></p>
          <p style="margin-top:4px;">${escapeHtml(c.aboutRegistered)}</p>
        </div>
        <div class="about-card">
          <h3>${escapeHtml(c.aboutFundingTitle)}</h3>
          ${this.renderClueButton(fundingClue, escapeHtml(c.aboutFundingText), true)}
        </div>
        <div class="about-card">
          <h3>Editorial & Peer-Review Policy</h3>
          <p>${escapeHtml(c.aboutPolicyText)}</p>
        </div>
      `;
      }
      const isWireA = this.activeTab === "wireA";
      const wireName = isWireA ? c.wireAName : c.wireBName;
      const baseItems = isWireA ? c.wireAItems : c.wireBItems;
      const botItems = this.botSurgeActive && c.botSurge ? c.botSurge.fakePosts : [];
      const renderWireCard = (item) => {
        if (item.isBot) {
          return `
          <div class="wire-card bot-post">
            <div class="wire-meta">
              <span style="color:#fca5a5;font-weight:700;">[BOT] ${escapeHtml(item.botHandle ?? "BOT_FEED")} \u2022 ${escapeHtml(item.accountAge ?? "New Account")}</span>
              <span style="color:#fde047;">${escapeHtml(item.timestamp)}</span>
            </div>
            <h4>${escapeHtml(item.headline)}</h4>
            <p>${escapeHtml(item.body)}</p>
          </div>
        `;
        }
        const clue = byId(item.clueId);
        return `
        <div class="wire-card">
          <div class="wire-meta">
            <span>${escapeHtml(item.source)}</span>
            <span>${escapeHtml(item.timestamp)}</span>
          </div>
          <h4>${escapeHtml(item.headline)}</h4>
          ${clue ? this.renderClueButton(clue, escapeHtml(item.body), true) : `<p>${escapeHtml(item.body)}</p>`}
        </div>
      `;
      };
      return `
      <div class="wire-header">
        <div class="wire-title">${escapeHtml(wireName)}</div>
        <div class="wire-live">\u25CF LIVE LATERAL FEED</div>
      </div>
      ${botItems.map(renderWireCard).join("")}
      ${baseItems.map(renderWireCard).join("")}
    `;
    }
    renderUI() {
      if (this.uiScreen === "title") {
        const hintLine = this.isCoarsePointer ? "Tap evidence blocks across all 4 tabs, then stamp your verdict." : "Click evidence blocks across all 4 tabs (Keys 1\u20134), hover domains to test signal, then stamp Verdict.";
        this.root.innerHTML = `
        <div class="title-overlay">
          <div class="title-header">
            <img class="title-seal" src="assets/sprites/badge_verified.png" alt="Source Sleuth Seal" />
            <div>
              <div class="title-kicker">Digital Fact-Checking Workstation \u2022 Lateral-Reading Lab</div>
              <h1 class="title-h1">Source Sleuth</h1>
              <p class="title-sub">Verify viral science news before it hits the front page. Cross-check funding, author expertise, primary studies, and independent wires.</p>
            </div>
          </div>

          <div class="how-grid">
            <div class="how-card">
              <div class="how-step">1. Inspect Article</div>
              <div class="how-text">Check the domain URL, author credentials, publish date, and cited primary study.</div>
            </div>
            <div class="how-card">
              <div class="how-step">2. Read Laterally</div>
              <div class="how-text">Switch to <strong>About / Funding</strong> and both <strong>News Wires</strong> to spot hidden sponsors or corroboration.</div>
            </div>
            <div class="how-card">
              <div class="how-step">3. Stamp Verdict</div>
              <div class="how-text">Build Readership Trust with accurate calls\u2014publishing disinformation triggers a heavy Retraction Penalty.</div>
            </div>
          </div>

          <div style="font-size:13px;color:#94a3b8;font-family:'SpaceMono',monospace;">${hintLine}</div>

          <div class="title-footer">
            <div class="career-pill">
              Best Score: <strong>${this.saveData.bestScore}</strong> \u2022 Shifts Cleared: <strong>${this.saveData.shiftsCompleted}</strong>
            </div>
            <button type="button" id="btn-start-shift" class="btn-primary">Start Shift</button>
          </div>
        </div>
      `;
        document.getElementById("btn-start-shift")?.addEventListener("click", () => this.startShift());
        return;
      }
      const c = this.getCurrentCase();
      const cred = this.getCredibilityEstimate();
      const credColor = cred >= 65 ? "#10b981" : cred <= 35 ? "#ef4444" : "#f59e0b";
      const trustColor = this.trust >= 70 ? "#10b981" : this.trust >= 40 ? "#f59e0b" : "#ef4444";
      const tabs = [
        { id: "article", label: "1. Article" },
        { id: "about", label: "2. About / Funding" },
        { id: "wireA", label: "3. Meridian Wire" },
        { id: "wireB", label: "4. Civic Fact-Desk" }
      ];
      const tabButtonsHtml = tabs.map((t) => {
        const counts = this.countTabClues(c, t.id);
        const done = counts.total > 0 && counts.found >= counts.total;
        const botAlertTab = this.botSurgeActive && (t.id === "wireA" || t.id === "wireB");
        const badgeCls = botAlertTab ? "alert" : done ? "complete" : "";
        const badgeText = botAlertTab ? "BOTS!" : `${counts.found}/${counts.total}`;
        return `
          <button type="button" class="tab-btn ${this.activeTab === t.id ? "active" : ""}" data-tab="${t.id}">
            <span>${t.label}</span>
            <span class="tab-badge ${badgeCls}">${badgeText}</span>
          </button>
        `;
      }).join("");
      const loggedCluesHtml = this.inspectedClues.size === 0 ? `<div class="clue-empty">Click highlighted evidence blocks in the <strong>Article</strong>, <strong>About</strong>, and <strong>News Wire</strong> tabs to log clues and score credibility.</div>` : c.clues.filter((cl) => this.inspectedClues.has(cl.id)).map(
        (cl) => `
              <div class="logged-clue ${cl.signal === "red_flag" ? "red" : ""}">
                <div class="logged-clue-head">${cl.signal === "red_flag" ? "\u26A0 " : "\u2713 "}${escapeHtml(cl.label)}</div>
                <div class="logged-clue-desc">${escapeHtml(cl.explanation)}</div>
              </div>
            `
      ).join("");
      const botBannerHtml = this.botSurgeActive && c.botSurge ? `
        <div class="bot-banner">
          <div class="bot-banner-left">
            <img class="bot-icon" src="assets/sprites/bot_alert.png" alt="Bot Alert" />
            <div>
              <div class="bot-title">${escapeHtml(c.botSurge.headline)}</div>
              <div class="bot-desc">${escapeHtml(c.botSurge.tellHint)}</div>
            </div>
          </div>
          <button type="button" id="btn-quarantine" class="btn-quarantine">Quarantine Bots (+5% Trust)</button>
        </div>
      ` : "";
      const isWire = this.activeTab === "wireA" || this.activeTab === "wireB";
      const shownDomain = isWire ? this.activeTab === "wireA" ? "meridiansciencewire.org" : "civicfactdesk.org" : c.domain;
      const shownPath = isWire ? "/live-dispatch" : this.activeTab === "about" ? "/about-funding" : c.urlPath;
      const urlIsSuspicious = !isWire && c.domainSuspicious;
      let modalHtml = "";
      if (this.uiScreen === "debrief" && this.lastResult) {
        const r = this.lastResult;
        const isGood = r.correct;
        const stampSrc = r.verdict === "verify" && isGood ? "assets/sprites/badge_verified.png" : "assets/sprites/badge_rejected.png";
        const titleText = isGood ? r.verdict === "verify" ? "Verified & Published!" : "Disinformation Blocked!" : r.retractionPenalty ? "RETRACTION PENALTY!" : "Credible Story Killed!";
        const kickerColor = isGood ? "#6ee7b7" : "#fca5a5";
        const nextLabel = this.trust <= 0 ? "View Final Notice" : this.caseIndex + 1 >= CASES.length ? "Finish Shift Report" : `Next Case (${this.caseIndex + 2}/${CASES.length})`;
        modalHtml = `
        <div class="modal-backdrop">
          <div class="modal-card ${isGood ? "good" : "bad"}">
            <div class="modal-top">
              <img class="modal-stamp" src="${stampSrc}" alt="Verdict Stamp" />
              <div>
                <div class="modal-kicker" style="color:${kickerColor};">Case ${r.caseNumber} Editorial Review</div>
                <h2 class="modal-title">${titleText}</h2>
              </div>
            </div>
            <div class="stat-strip">
              <div class="stat-cell">
                <div class="stat-cell-label">Trust Change</div>
                <div class="stat-cell-val" style="color:${r.trustDelta >= 0 ? "#34d399" : "#f87171"};">${r.trustDelta >= 0 ? "+" : ""}${r.trustDelta}%</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Clues Logged</div>
                <div class="stat-cell-val">${r.cluesFound}/${r.totalClues}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Case Score</div>
                <div class="stat-cell-val">+${r.scoreEarned}</div>
              </div>
            </div>
            <div style="font-size:14.5px;color:#f8fafc;font-weight:600;">${escapeHtml(c.debriefSummary)}</div>
            <ul class="debrief-list">
              ${c.debriefBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
            </ul>
            <div class="modal-actions">
              <button type="button" id="btn-next-case" class="btn-primary">${nextLabel}</button>
            </div>
          </div>
        </div>
      `;
      } else if (this.uiScreen === "victory" || this.uiScreen === "gameover") {
        const won = this.uiScreen === "victory";
        const solvedCount = this.shiftResults.filter((x) => x.correct).length;
        const retractions = this.shiftResults.filter((x) => x.retractionPenalty).length;
        modalHtml = `
        <div class="modal-backdrop">
          <div class="modal-card ${won ? "good" : "bad"}">
            <div class="modal-top">
              <img class="modal-stamp" src="${won ? "assets/sprites/badge_verified.png" : "assets/sprites/badge_rejected.png"}" alt="Shift Seal" />
              <div>
                <div class="modal-kicker" style="color:${won ? "#6ee7b7" : "#fca5a5"};">${won ? "Shift Complete" : "Readership Trust Depleted"}</div>
                <h2 class="modal-title">${won ? "Newsroom Desk Cleared!" : "Editorial Desk Suspended"}</h2>
              </div>
            </div>
            <div class="stat-strip">
              <div class="stat-cell">
                <div class="stat-cell-label">Final Trust</div>
                <div class="stat-cell-val" style="color:${trustColor};">${this.trust}%</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Accurate Calls</div>
                <div class="stat-cell-val">${solvedCount}/${this.shiftResults.length}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-cell-label">Total Score</div>
                <div class="stat-cell-val">${this.score}</div>
              </div>
            </div>
            <p style="margin:0;font-size:14.5px;color:#cbd5e1;line-height:1.5;">
              Rank Earned: <strong style="color:#fff;">${this.getRankLabel()}</strong>${retractions > 0 ? ` \u2022 Retractions Issued: ${retractions}` : " \u2022 Zero Retractions!"}.
            </p>
            <div class="modal-actions">
              <button type="button" id="btn-restart-shift" class="btn-primary">Play New Shift</button>
            </div>
          </div>
        </div>
      `;
      }
      this.root.innerHTML = `
      <div class="workstation">
        <header class="hud-bar">
          <div class="hud-brand">
            <img class="hud-brand-icon" src="assets/sprites/badge_verified.png" alt="" />
            <div class="hud-title">Source Sleuth</div>
            <div class="hud-case-pill">Case ${c.caseNumber}/${CASES.length} \u2022 ${c.difficulty}</div>
          </div>

          <div class="hud-meters">
            <div class="trust-box">
              <span class="meter-label">Readership Trust</span>
              <div class="trust-track">
                <div class="trust-fill" style="width:${this.trust}%;background:${trustColor};"></div>
              </div>
              <span class="hud-stat-val">${this.trust}%</span>
            </div>
            <div class="trust-box">
              <span class="meter-label">Score</span>
              <span class="hud-stat-val">${this.score}</span>
            </div>
            <button type="button" id="btn-mute" class="btn-mute" aria-label="Toggle Sound">${this.sound.isMuted() ? "AUDIO OFF" : "AUDIO ON"}</button>
          </div>
        </header>

        ${botBannerHtml}

        <main class="desk-grid">
          <section class="browser-window">
            <div class="tab-strip" role="tablist">
              ${tabButtonsHtml}
            </div>
            <div class="address-bar">
              <div class="url-pill ${urlIsSuspicious ? "suspicious suspicious-hover" : ""}" data-suspicious="${urlIsSuspicious ? "1" : "0"}" title="${escapeHtml(isWire ? "Verified independent news wire." : c.domainTooltip)}">
                <span style="color:${urlIsSuspicious ? "#fbbf24" : "#34d399"};font-weight:700;">${urlIsSuspicious ? "[!]" : "[HTTPS]"}</span>
                <span class="domain-host">${escapeHtml(shownDomain)}</span>
                <span class="domain-path">${escapeHtml(shownPath)}</span>
              </div>
              <span class="domain-signal-chip ${urlIsSuspicious ? "warn" : "clean"}">
                ${urlIsSuspicious ? "STATIC SIGNAL" : "VERIFIED WIRE"}
              </span>
            </div>
            <div class="browser-viewport ${isWire ? "wire-mode" : ""}">
              ${this.renderTabContent(c)}
            </div>
          </section>

          <aside class="ledger-panel">
            <div class="ledger-head">
              <div class="ledger-title">Evidence Ledger</div>
              <div class="clue-counter">${this.inspectedClues.size}/${c.clues.length} Clues</div>
            </div>

            <div class="cred-box">
              <div class="cred-row">
                <span class="meter-label">Credibility Gauge</span>
                <span class="cred-val" style="color:${credColor};">${cred}%</span>
              </div>
              <div class="cred-bar">
                <div class="cred-fill" style="width:${cred}%;background:${credColor};"></div>
              </div>
            </div>

            <div class="clue-list">
              ${loggedCluesHtml}
            </div>

            <div class="verdict-actions">
              <button type="button" id="btn-verify" class="btn-verdict btn-verify">
                <img src="assets/sprites/badge_verified.png" alt="" />
                <span>Verify &amp; Publish</span>
              </button>
              <button type="button" id="btn-reject" class="btn-verdict btn-reject">
                <img src="assets/sprites/badge_rejected.png" alt="" />
                <span>Reject Disinfo</span>
              </button>
            </div>
          </aside>
        </main>
      </div>
      ${modalHtml}
    `;
      this.attachWorkstationListeners();
    }
    attachWorkstationListeners() {
      document.getElementById("btn-mute")?.addEventListener("click", () => {
        this.sound.toggleMute();
        this.renderUI();
      });
      document.getElementById("btn-quarantine")?.addEventListener("click", () => {
        this.quarantineBots();
      });
      document.getElementById("btn-verify")?.addEventListener("click", () => {
        this.submitVerdict("verify");
      });
      document.getElementById("btn-reject")?.addEventListener("click", () => {
        this.submitVerdict("reject");
      });
      document.getElementById("btn-next-case")?.addEventListener("click", () => {
        this.nextCase();
      });
      document.getElementById("btn-restart-shift")?.addEventListener("click", () => {
        this.startShift();
      });
      this.root.querySelectorAll("[data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tab = btn.dataset.tab;
          if (tab) this.selectTab(tab);
        });
      });
      this.root.querySelectorAll("[data-clue-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const clueId = btn.dataset.clueId;
          if (clueId) this.inspectClue(clueId);
        });
      });
      this.root.querySelectorAll('[data-suspicious="1"]').forEach((el) => {
        el.addEventListener("pointerenter", () => {
          el.classList.add("static-active");
          this.deskCanvas.setStaticHover(true);
          this.sound.startStaticHum();
        });
        el.addEventListener("pointerleave", () => {
          el.classList.remove("static-active");
          this.deskCanvas.setStaticHover(false);
          this.sound.stopStaticHum();
        });
        el.addEventListener("click", () => {
          el.classList.add("static-active");
          this.deskCanvas.setStaticHover(true);
          this.sound.pulseStaticHum(520);
          window.setTimeout(() => {
            el.classList.remove("static-active");
            this.deskCanvas.setStaticHover(false);
          }, 520);
        });
      });
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new SourceSleuthGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvY2FzZXMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2Rlc2tDYW52YXMudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB7IENhc2VEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZS0xLWtlbHAnLFxuICAgIGNhc2VOdW1iZXI6IDEsXG4gICAgZGlmZmljdWx0eTogJ1Jvb2tpZScsXG4gICAgdGl0bGU6ICdWaXJhbCBNaXJhY2xlIFN1cHBsZW1lbnQnLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL2Nhc2VfdGh1bWJfMS5wbmcnLFxuICAgIGRvbWFpbjogJ2RhaWx5dml0YWxpdHlidXp6LmJpeicsXG4gICAgdXJsUGF0aDogJy9oZWFsdGgvYmx1ZS1rZWxwLW1lbW9yeS1icmVha3Rocm91Z2gnLFxuICAgIGRvbWFpblN1c3BpY2lvdXM6IHRydWUsXG4gICAgZG9tYWluVG9vbHRpcDogJ0NvbW1lcmNpYWwgLmJpeiBkb21haW4gcmVnaXN0ZXJlZCB0byBhbiBhZmZpbGlhdGUgbWFya2V0aW5nIG5ldHdvcmsuJyxcbiAgICBvdXRsZXROYW1lOiAnRGFpbHkgVml0YWxpdHkgQnV6eicsXG4gICAgb3V0bGV0VGFnbGluZTogJ1RyZW5kaW5nIFdlbGxuZXNzICYgTGlmZXN0eWxlIEhhY2tzJyxcbiAgICBoZWFkbGluZTogJ01JUkFDTEUgQkxVRS1LRUxQIEVMSVhJUiBCT09TVFMgVEVFTiBNRU1PUlkgQlkgMzAwJSBJTiA0OCBIT1VSUyEnLFxuICAgIHN1YmhlYWQ6ICdXaHkgc2Nob29scyBhcmUgYnV6emluZyBhYm91dCB0aGlzIGdsb3dpbmcgb2NlYW4gZm9ybXVsYVx1MjAxNG9yZGVyIGJlZm9yZSBzdG9jayBydW5zIG91dCEnLFxuICAgIGF1dGhvck5hbWU6ICdDaGFkIFN0ZXJsaW5nJyxcbiAgICBhdXRob3JSb2xlOiAnTGlmZXN0eWxlIEluZmx1ZW5jZXIgJiBBZmZpbGlhdGUgSG9zdCcsXG4gICAgYXV0aG9yQ2x1ZUlkOiAnYzEtYXV0aG9yJyxcbiAgICBwdWJsaXNoRGF0ZTogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDg6MTUgQU0nLFxuICAgIGFydGljbGVMZWFkOlxuICAgICAgJ0ZvcmdldCBmbGFzaGNhcmRzIGFuZCBzbGVlcCEgQSB2aXJhbCBuZXcgb2NlYW4gZXh0cmFjdCBjYWxsZWQgVmVsb0tlbHAgQmx1ZSBFbGl4aXIgaXMgc3dlZXBpbmcgc29jaWFsIGZlZWRzIGFmdGVyIHRlc3RlcnMgcmVwb3J0ZWQgXCJpbnN0YW50IHBob3RvZ3JhcGhpYyByZWNhbGxcIiBpbiB1bmRlciB0d28gZGF5cy4nLFxuICAgIGFydGljbGVCb2R5OiBbXG4gICAgICAnQWNjb3JkaW5nIHRvIHByb21vdGlvbmFsIGNsaXBzIGNpcmN1bGF0aW5nIG92ZXJuaWdodCwgYSBzaW5nbGUgJDg5IGJvdHRsZSBvZiBWZWxvS2VscCBCbHVlIEVsaXhpciBzdXBlcmNoYXJnZXMgZm9jdXMgYmVmb3JlIGV4YW1zIHdpdGhvdXQgYW55IHNpZGUgZWZmZWN0cy4nLFxuICAgICAgJ1VzZSBjb2RlIENIQUQyMCBhdCBjaGVja291dCBmb3IgMjAlIG9mZiB5b3VyIGZpcnN0IG1vbnRobHkgYXV0b3NoaXBtZW50IHdoaWxlIHN1cHBsaWVzIGxhc3QuJ1xuICAgIF0sXG4gICAgY2l0ZWRTdHVkeVRpdGxlOiAnSW50ZXJuYWwgVmVsb0tlbHAgQ3VzdG9tZXIgUG9sbCAoMjAyNiknLFxuICAgIGNpdGVkU3R1ZHlNZXRhOiAnVW5wdWJsaXNoZWQgc3VydmV5IG9mIDkgcGFpZCBicmFuZCBhbWJhc3NhZG9ycyBcdTIwMjIgTm90IHBlZXItcmV2aWV3ZWQgXHUyMDIyIFplcm8gY29udHJvbCBncm91cCcsXG4gICAgc3R1ZHlDbHVlSWQ6ICdjMS1zdHVkeScsXG4gICAgYWJvdXRPcmdOYW1lOiAnRGFpbHkgVml0YWxpdHkgQnV6eiBNZWRpYScsXG4gICAgYWJvdXRSZWdpc3RlcmVkOiAnRG9tYWluIFJlZ2lzdGVyZWQ6IE9jdCAyMDI2IChDb21tZXJjaWFsIC5iaXopJyxcbiAgICBhYm91dEZ1bmRpbmdUaXRsZTogJ093bmVyc2hpcCAmIFNwb25zb3JzaGlwIERpc2Nsb3N1cmUnLFxuICAgIGFib3V0RnVuZGluZ1RleHQ6XG4gICAgICAnRGFpbHkgVml0YWxpdHkgQnV6eiBpcyB3aG9sbHkgb3duZWQgYnkgVmVsb0tlbHAgU3VwcGxlbWVudHMgTExDLCB0aGUgbWFudWZhY3R1cmVyIG9mIFZlbG9LZWxwIEJsdWUgRWxpeGlyLiBBcnRpY2xlcyBvbiB0aGlzIHNpdGUgYXJlIHNwb25zb3JlZCBhZHZlcnRvcmlhbHMuJyxcbiAgICBhYm91dFBvbGljeVRleHQ6XG4gICAgICAnRWRpdG9yaWFsIFN0YW5kYXJkczogQ29udGVudCBpcyB3cml0dGVuIGJ5IHBhaWQgcHJvbW90aW9uYWwgcGFydG5lcnMgYW5kIGlzIG5vdCByZXZpZXdlZCBieSBpbmRlcGVuZGVudCBtZWRpY2FsIG9yIHNjaWVudGlmaWMgZWRpdG9ycy4nLFxuICAgIGFib3V0Q2x1ZUlkOiAnYzEtZnVuZGluZycsXG4gICAgd2lyZUFOYW1lOiAnTWVyaWRpYW4gU2NpZW5jZSBXaXJlJyxcbiAgICB3aXJlQUl0ZW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtd2EtMScsXG4gICAgICAgIHNvdXJjZTogJ01lcmlkaWFuIFNjaWVuY2UgV2lyZScsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDc6NDAgQU0nLFxuICAgICAgICBoZWFkbGluZTogJ05ldXJvc2NpZW5jZSBBc3NvY2lhdGlvbiBEZWJ1bmtzIFZpcmFsIFwiMzAwJSBNZW1vcnkgRWxpeGlyXCIgQ2xhaW0nLFxuICAgICAgICBib2R5OiAnSW5kZXBlbmRlbnQgbnV0cml0aW9uIHJlc2VhcmNoZXJzIGNvbmZpcm0gbm8gcGVlci1yZXZpZXdlZCBjbGluaWNhbCB0cmlhbCBzdXBwb3J0cyBjbGFpbXMgdGhhdCBibHVlLWtlbHAgc3VwcGxlbWVudHMgaW1wcm92ZSBtZW1vcnkgb3IgZXhhbSBwZXJmb3JtYW5jZS4nLFxuICAgICAgICBjbHVlSWQ6ICdjMS13aXJlQSdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtd2EtMicsXG4gICAgICAgIHNvdXJjZTogJ01lcmlkaWFuIFNjaWVuY2UgV2lyZScsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAxOSwgMjAyNiBcdTIwMjIgMDQ6MTAgUE0nLFxuICAgICAgICBoZWFkbGluZTogJ1JlZ2lvbmFsIFNjaWVuY2UgRmFpciBBbm5vdW5jZXMgU3ByaW5nIFJvYm90aWNzIEZpbmFsaXN0cycsXG4gICAgICAgIGJvZHk6ICdGb3J0eSBtaWRkbGUtc2Nob29sIHRlYW1zIGFkdmFuY2VkIHRvIHRoZSBjb2FzdGFsIGZpbmFscyBhZnRlciBjb21wbGV0aW5nIGF1dG9ub21vdXMgc29ydGluZyBjaGFsbGVuZ2VzLidcbiAgICAgIH1cbiAgICBdLFxuICAgIHdpcmVCTmFtZTogJ0NpdmljIEZhY3QtRGVzaycsXG4gICAgd2lyZUJJdGVtczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxLXdiLTEnLFxuICAgICAgICBzb3VyY2U6ICdDaXZpYyBGYWN0LURlc2snLFxuICAgICAgICB0aW1lc3RhbXA6ICdEZWMgMjAsIDIwMjYgXHUyMDIyIDA4OjAyIEFNJyxcbiAgICAgICAgaGVhZGxpbmU6ICdBZC1XYXRjaCBBbGVydDogZGFpbHl2aXRhbGl0eWJ1enouYml6IExpbmtlZCB0byBTdXBwbGVtZW50IFN0b3JlZnJvbnQnLFxuICAgICAgICBib2R5OiAnQ29ycG9yYXRlIGZpbGluZ3MgY29uZmlybSBkYWlseXZpdGFsaXR5YnV6ei5iaXogb3BlcmF0ZXMgYXMgYSBuYXRpdmUtYWR2ZXJ0aXNpbmcgZnVubmVsIGZvciBWZWxvS2VscCBTdXBwbGVtZW50cyBMTEMgcmF0aGVyIHRoYW4gYW4gaW5kZXBlbmRlbnQgbmV3c3Jvb20uJyxcbiAgICAgICAgY2x1ZUlkOiAnYzEtd2lyZUInXG4gICAgICB9XG4gICAgXSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxLWF1dGhvcicsXG4gICAgICAgIHRhYjogJ2FydGljbGUnLFxuICAgICAgICBjYXRlZ29yeTogJ2F1dGhvcicsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdVbnF1YWxpZmllZCBBZmZpbGlhdGUgQXV0aG9yJyxcbiAgICAgICAgc25pcHBldDogJ0NoYWQgU3RlcmxpbmcgXHUyMDE0IExpZmVzdHlsZSBJbmZsdWVuY2VyICYgQWZmaWxpYXRlIEhvc3QnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0F1dGhvciBoYXMgbm8gbmV1cm9zY2llbmNlIG9yIG1lZGljYWwgZXhwZXJ0aXNlIGFuZCBlYXJucyBhZmZpbGlhdGUgY29tbWlzc2lvbnMgZnJvbSBzYWxlcy4nLFxuICAgICAgICB3ZWlnaHQ6IC0yMFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS1zdHVkeScsXG4gICAgICAgIHRhYjogJ2FydGljbGUnLFxuICAgICAgICBjYXRlZ29yeTogJ3N0dWR5JyxcbiAgICAgICAgc2lnbmFsOiAncmVkX2ZsYWcnLFxuICAgICAgICBsYWJlbDogJ05vIFBlZXItUmV2aWV3ZWQgU3R1ZHknLFxuICAgICAgICBzbmlwcGV0OiAnVW5wdWJsaXNoZWQgc3VydmV5IG9mIDkgcGFpZCBicmFuZCBhbWJhc3NhZG9ycycsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVGlueSBpbnRlcm5hbCBwb2xsIG9mIHBhaWQgcHJvbW90ZXJzIHdpdGggbm8gY29udHJvbCBncm91cCBvciBwZWVyIHJldmlldy4nLFxuICAgICAgICB3ZWlnaHQ6IC0yNVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS1mdW5kaW5nJyxcbiAgICAgICAgdGFiOiAnYWJvdXQnLFxuICAgICAgICBjYXRlZ29yeTogJ2Z1bmRpbmcnLFxuICAgICAgICBzaWduYWw6ICdyZWRfZmxhZycsXG4gICAgICAgIGxhYmVsOiAnRGlyZWN0IEZpbmFuY2lhbCBDb25mbGljdCcsXG4gICAgICAgIHNuaXBwZXQ6ICdPd25lZCBieSBWZWxvS2VscCBTdXBwbGVtZW50cyBMTEMgKHNlbGxzIHRoZSBmZWF0dXJlZCBlbGl4aXIpJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdUaGUgcHVibGlzaGVyIGxpdGVyYWxseSBzZWxscyB0aGUgcHJvZHVjdCBiZWluZyBwcmFpc2VkIGFzIGEgXCJtaXJhY2xlIGJyZWFrdGhyb3VnaC5cIicsXG4gICAgICAgIHdlaWdodDogLTI1XG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLXdpcmVBJyxcbiAgICAgICAgdGFiOiAnd2lyZUEnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvcnJvYm9yYXRpb24nLFxuICAgICAgICBzaWduYWw6ICdyZWRfZmxhZycsXG4gICAgICAgIGxhYmVsOiAnRGVidW5rZWQgYnkgU2NpZW5jZSBXaXJlJyxcbiAgICAgICAgc25pcHBldDogJ1plcm8gcGVlci1yZXZpZXdlZCB0cmlhbHMgc3VwcG9ydCBibHVlLWtlbHAgbWVtb3J5IGNsYWltcycsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnSW5kZXBlbmRlbnQgc2NpZW50aXN0cyBkaXJlY3RseSByZWZ1dGUgdGhlIHNlbnNhdGlvbmFsIDMwMCUgbWVtb3J5IGNsYWltLicsXG4gICAgICAgIHdlaWdodDogLTE1XG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLXdpcmVCJyxcbiAgICAgICAgdGFiOiAnd2lyZUInLFxuICAgICAgICBjYXRlZ29yeTogJ2RvbWFpbicsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdTdG9yZWZyb250IERpc2d1aXNlZCBhcyBOZXdzJyxcbiAgICAgICAgc25pcHBldDogJ2RhaWx5dml0YWxpdHlidXp6LmJpeiBpcyBhIG5hdGl2ZS1hZCBmdW5uZWwgZm9yIFZlbG9LZWxwJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdMYXRlcmFsIHJlYWRpbmcgY29uZmlybXMgdGhlIHNpdGUgaXMgYW4gYWR2ZXJ0aXNpbmcgZnJvbnQsIG5vdCBhIGpvdXJuYWxpc20gb3V0bGV0LicsXG4gICAgICAgIHdlaWdodDogLTE1XG4gICAgICB9XG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ3JlamVjdCcsXG4gICAgZGVicmllZlN1bW1hcnk6ICdTcG9uc29yZWQgZGlzaW5mb3JtYXRpb24gZGlzZ3Vpc2VkIGFzIGhlYWx0aCBuZXdzLicsXG4gICAgZGVicmllZkJ1bGxldHM6IFtcbiAgICAgICdDb25mbGljdCBvZiBJbnRlcmVzdDogVGhlIEFib3V0IHBhZ2UgcmV2ZWFsZWQgVmVsb0tlbHAgU3VwcGxlbWVudHMgTExDIG93bnMgdGhlIHNpdGUgYW5kIHNlbGxzIHRoZSAkODkgZWxpeGlyLicsXG4gICAgICAnV2VhayBFdmlkZW5jZTogVGhlIFwic3R1ZHlcIiB3YXMgYW4gdW5wdWJsaXNoZWQgcG9sbCBvZiA5IHBhaWQgYnJhbmQgYW1iYXNzYWRvcnMsIG5vdCBwZWVyLXJldmlld2VkIHJlc2VhcmNoLicsXG4gICAgICAnQ3Jvc3MtU291cmNlIENoZWNrOiBCb3RoIE1lcmlkaWFuIFNjaWVuY2UgV2lyZSBhbmQgQ2l2aWMgRmFjdC1EZXNrIGRlYnVua2VkIHRoZSBjbGFpbS4nXG4gICAgXVxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTItd2V0bGFuZHMnLFxuICAgIGNhc2VOdW1iZXI6IDIsXG4gICAgZGlmZmljdWx0eTogJ1N0YW5kYXJkJyxcbiAgICB0aXRsZTogJ1VyYmFuIFJvb2Z0b3AgQ29vbGluZyBTdHVkeScsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL3Nwcml0ZXMvY2FzZV90aHVtYl8yLnBuZycsXG4gICAgZG9tYWluOiAnaGFyYm9yc2NpZW5jZWpvdXJuYWwub3JnJyxcbiAgICB1cmxQYXRoOiAnL2Vudmlyb25tZW50L3Jvb2Z0b3AtbWljcm8td2V0bGFuZHMtY29vbGluZy1waWxvdCcsXG4gICAgZG9tYWluU3VzcGljaW91czogZmFsc2UsXG4gICAgZG9tYWluVG9vbHRpcDogJ1ZlcmlmaWVkIG5vbi1wcm9maXQgc2NpZW5jZSBuZXdzcm9vbSAoLm9yZykgd2l0aCBwdWJsaWMgYXVkaXQgcmVjb3Jkcy4nLFxuICAgIG91dGxldE5hbWU6ICdIYXJib3IgU2NpZW5jZSBKb3VybmFsJyxcbiAgICBvdXRsZXRUYWdsaW5lOiAnSW5kZXBlbmRlbnQgRW52aXJvbm1lbnRhbCAmIENpdmljIFJlcG9ydGluZycsXG4gICAgaGVhZGxpbmU6ICdSb29mdG9wIE1pY3JvLVdldGxhbmRzIEN1dCBTdW1tZXIgU3RyZWV0IFRlbXBlcmF0dXJlcyBieSAzLjRcdTAwQjBDIGluIFBpbG90IERpc3RyaWN0JyxcbiAgICBzdWJoZWFkOiAnQW4gMTgtbW9udGggbXVuaWNpcGFsIHRyaWFsIGFjcm9zcyA0NCBjaXR5IGJsb2NrcyBzaG93cyBzaGFsbG93IG5hdGl2ZSBzZWRnZSBiYXNpbnMgcmVkdWNlIHVyYmFuIGhlYXQtaXNsYW5kIHNwaWtlcy4nLFxuICAgIGF1dGhvck5hbWU6ICdEci4gUHJpeWEgTmFuZGFrdW1hcicsXG4gICAgYXV0aG9yUm9sZTogJ1VyYmFuIENsaW1hdG9sb2d5IEZlbGxvdyAmIFNjaWVuY2UgUmVwb3J0ZXIgKDExIHlycyknLFxuICAgIGF1dGhvckNsdWVJZDogJ2MyLWF1dGhvcicsXG4gICAgcHVibGlzaERhdGU6ICdEZWMgMTgsIDIwMjYgXHUyMDIyIDAyOjMwIFBNJyxcbiAgICBkYXRlQ2x1ZUlkOiAnYzItZGF0ZScsXG4gICAgYXJ0aWNsZUxlYWQ6XG4gICAgICAnSW5zdGFsbGluZyBzaGFsbG93IHJhaW53YXRlci1mZWQgbWljcm8td2V0bGFuZHMgb24gY29tbWVyY2lhbCByb29mdG9wcyBsb3dlcmVkIGFmdGVybm9vbiBzdHJlZXQtbGV2ZWwgdGVtcGVyYXR1cmVzIGJ5IGFuIGF2ZXJhZ2Ugb2YgMy40XHUwMEIwQyBkdXJpbmcgcGVhayBzdW1tZXIgaGVhdHdhdmVzLCBhY2NvcmRpbmcgdG8gbmV3IHBlZXItcmV2aWV3ZWQgZmluZGluZ3MuJyxcbiAgICBhcnRpY2xlQm9keTogW1xuICAgICAgJ1Jlc2VhcmNoZXJzIG1vbml0b3JlZCA0NCByZXRyb2ZpdHRlZCByb29mcyBhbG9uZ3NpZGUgNDQgY29udmVudGlvbmFsIHRhciByb29mcyBhY3Jvc3MgdHdvIGNvbnNlY3V0aXZlIHN1bW1lcnMsIHB1Ymxpc2hpbmcgdGhlaXIgcmF3IHNlbnNvciBsb2dzIGluIGFuIG9wZW4gcmVwb3NpdG9yeS4nLFxuICAgICAgJ1doaWxlIGluc3RhbGxhdGlvbiBjb3N0cyByZW1haW4gaGlnaGVyIHRoYW4gcmVmbGVjdGl2ZSBwYWludCwgYnVpbGRpbmcgZW5naW5lZXJzIG5vdGVkIHRoYXQgc3Rvcm13YXRlciByZXRlbnRpb24gb2Zmc2V0IDI4JSBvZiBtdW5pY2lwYWwgZHJhaW5hZ2UgZmVlcy4nXG4gICAgXSxcbiAgICBjaXRlZFN0dWR5VGl0bGU6ICdKb3VybmFsIG9mIEFwcGxpZWQgVXJiYW4gRWNvbG9neSwgVm9sLiA0MiAoRGVjIDIwMjYpJyxcbiAgICBjaXRlZFN0dWR5TWV0YTogJ1BlZXItcmV2aWV3ZWQgXHUyMDIyIDE4LW1vbnRoIGNvbnRyb2xsZWQgdHJpYWwgKG49ODggYnVpbGRpbmdzKSBcdTIwMjIgT3Blbi1hY2Nlc3MgZGF0YXNldCBhcmNoaXZlZCcsXG4gICAgc3R1ZHlDbHVlSWQ6ICdjMi1zdHVkeScsXG4gICAgYWJvdXRPcmdOYW1lOiAnSGFyYm9yIFNjaWVuY2UgSm91cm5hbCAoTm9uLVByb2ZpdCA1MDFjMyknLFxuICAgIGFib3V0UmVnaXN0ZXJlZDogJ0VzdGFibGlzaGVkOiAyMDE0IFx1MjAyMiBQdWJsaWNseSBBdWRpdGVkIEFubnVhbCBSZXBvcnRzJyxcbiAgICBhYm91dEZ1bmRpbmdUaXRsZTogJ0Z1bmRpbmcgJiBFZGl0b3JpYWwgSW5kZXBlbmRlbmNlJyxcbiAgICBhYm91dEZ1bmRpbmdUZXh0OlxuICAgICAgJ0Z1bmRlZCBieSB0aGUgQ2l2aWMgTGl0ZXJhY3kgRW5kb3dtZW50IGFuZCByZWFkZXIgbWVtYmVyc2hpcHMuIEFjY2VwdHMgemVybyBjb3Jwb3JhdGUgYWR2ZXJ0aXNpbmcgb3IgY29tbWVyY2lhbCBzcG9uc29yc2hpcHMgZnJvbSBjb25zdHJ1Y3Rpb24gb3IgbGFuZHNjYXBpbmcgZmlybXMuJyxcbiAgICBhYm91dFBvbGljeVRleHQ6XG4gICAgICAnRWRpdG9yaWFsIFN0YW5kYXJkczogRXZlcnkgc2NpZW5jZSByZXBvcnQgdW5kZXJnb2VzIGluZGVwZW5kZW50IGZhY3QtY2hlY2tpbmcgYW5kIGxpbmtzIGRpcmVjdGx5IHRvIHByaW1hcnkgcGVlci1yZXZpZXdlZCBsaXRlcmF0dXJlLicsXG4gICAgYWJvdXRDbHVlSWQ6ICdjMi1mdW5kaW5nJyxcbiAgICB3aXJlQU5hbWU6ICdNZXJpZGlhbiBTY2llbmNlIFdpcmUnLFxuICAgIHdpcmVBSXRlbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi13YS0xJyxcbiAgICAgICAgc291cmNlOiAnTWVyaWRpYW4gU2NpZW5jZSBXaXJlJyxcbiAgICAgICAgdGltZXN0YW1wOiAnRGVjIDE4LCAyMDI2IFx1MjAyMiAwNToxNSBQTScsXG4gICAgICAgIGhlYWRsaW5lOiAnSW5kZXBlbmRlbnQgSHlkcm9sb2dpc3RzIENvbmZpcm0gMy40XHUwMEIwQyBDb29saW5nIEVmZmVjdCBpbiBSb29mdG9wIFdldGxhbmQgVHJpYWwnLFxuICAgICAgICBib2R5OiAnVHdvIHVuYWZmaWxpYXRlZCB1bml2ZXJzaXR5IGNsaW1hdG9sb2dpc3RzIHJldmlld2VkIHRoZSBWb2wuIDQyIGRhdGFzZXQgYW5kIGNvbmZpcm1lZCB0aGUgbWV0aG9kb2xvZ3ksIGNvbnRyb2wgZ3JvdXAgbWF0Y2hpbmcsIGFuZCBjb29saW5nIG1lYXN1cmVtZW50cyBhcmUgcmlnb3JvdXMuJyxcbiAgICAgICAgY2x1ZUlkOiAnYzItd2lyZUEnXG4gICAgICB9XG4gICAgXSxcbiAgICB3aXJlQk5hbWU6ICdDaXZpYyBGYWN0LURlc2snLFxuICAgIHdpcmVCSXRlbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi13Yi0xJyxcbiAgICAgICAgc291cmNlOiAnQ2l2aWMgRmFjdC1EZXNrJyxcbiAgICAgICAgdGltZXN0YW1wOiAnRGVjIDE5LCAyMDI2IFx1MjAyMiAwOTowNSBBTScsXG4gICAgICAgIGhlYWRsaW5lOiAnU291cmNlIEF1ZGl0OiBIYXJib3IgU2NpZW5jZSBKb3VybmFsICYgT3BlbiBVcmJhbiBFY29sb2d5IERhdGFzZXQgVmVyaWZpZWQnLFxuICAgICAgICBib2R5OiAnVGhlIGNpdGVkIGRhdGFzZXQgaXMgcHVibGljbHkgZG93bmxvYWRhYmxlLCBwZWVyIHJldmlldyBwYXNzZWQgd2l0aCBtaW5vciByZXZpc2lvbnMsIGFuZCBubyBmaW5hbmNpYWwgY29uZmxpY3RzIHdlcmUgZGV0ZWN0ZWQgYW1vbmcgc3R1ZHkgYXV0aG9ycyBvciBwdWJsaXNoZXJzLicsXG4gICAgICAgIGNsdWVJZDogJ2MyLXdpcmVCJ1xuICAgICAgfVxuICAgIF0sXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1hdXRob3InLFxuICAgICAgICB0YWI6ICdhcnRpY2xlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdhdXRob3InLFxuICAgICAgICBzaWduYWw6ICdjcmVkaWJsZScsXG4gICAgICAgIGxhYmVsOiAnUXVhbGlmaWVkIERvbWFpbiBFeHBlcnQnLFxuICAgICAgICBzbmlwcGV0OiAnRHIuIFByaXlhIE5hbmRha3VtYXIgXHUyMDE0IFVyYmFuIENsaW1hdG9sb2d5IEZlbGxvdywgMTEgeXJzJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdBdXRob3IgaGFzIHJlbGV2YW50IGNsaW1hdG9sb2d5IGNyZWRlbnRpYWxzIGFuZCBhIGNsZWFyIHRyYWNrIHJlY29yZCBpbiBzY2llbmNlIGpvdXJuYWxpc20uJyxcbiAgICAgICAgd2VpZ2h0OiAyMFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1kYXRlJyxcbiAgICAgICAgdGFiOiAnYXJ0aWNsZScsXG4gICAgICAgIGNhdGVnb3J5OiAnZGF0ZScsXG4gICAgICAgIHNpZ25hbDogJ2NyZWRpYmxlJyxcbiAgICAgICAgbGFiZWw6ICdDdXJyZW50IERlYyAyMDI2IFB1YmxpY2F0aW9uJyxcbiAgICAgICAgc25pcHBldDogJ1B1Ymxpc2hlZCBEZWMgMTgsIDIwMjYgbWF0Y2hpbmcgVm9sLiA0MiBqb3VybmFsIHJlbGVhc2UnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1B1YmxpY2F0aW9uIGRhdGUgYWxpZ25zIGRpcmVjdGx5IHdpdGggdGhlIG5ld2x5IHJlbGVhc2VkIHBlZXItcmV2aWV3ZWQgc3R1ZHkuJyxcbiAgICAgICAgd2VpZ2h0OiAxMFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1zdHVkeScsXG4gICAgICAgIHRhYjogJ2FydGljbGUnLFxuICAgICAgICBjYXRlZ29yeTogJ3N0dWR5JyxcbiAgICAgICAgc2lnbmFsOiAnY3JlZGlibGUnLFxuICAgICAgICBsYWJlbDogJ1BlZXItUmV2aWV3ZWQgT3BlbiBTdHVkeScsXG4gICAgICAgIHNuaXBwZXQ6ICcxOC1tb250aCBjb250cm9sbGVkIHRyaWFsIChuPTg4IGJ1aWxkaW5ncykgXHUyMDIyIE9wZW4gZGF0YXNldCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnSW5jbHVkZXMgYSBtYXRjaGVkIGNvbnRyb2wgZ3JvdXAsIHBlZXIgcmV2aWV3LCBhbmQgdHJhbnNwYXJlbnQgcHVibGljIHNlbnNvciBkYXRhLicsXG4gICAgICAgIHdlaWdodDogMjVcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItZnVuZGluZycsXG4gICAgICAgIHRhYjogJ2Fib3V0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmdW5kaW5nJyxcbiAgICAgICAgc2lnbmFsOiAnY3JlZGlibGUnLFxuICAgICAgICBsYWJlbDogJ1RyYW5zcGFyZW50IE5vbi1Qcm9maXQgRnVuZGluZycsXG4gICAgICAgIHNuaXBwZXQ6ICdDaXZpYyBMaXRlcmFjeSBFbmRvd21lbnQgJiByZWFkZXJzIFx1MjAyMiBaZXJvIGNvbW1lcmNpYWwgc3BvbnNvcnMnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ05vIGZpbmFuY2lhbCBzdGFrZSBpbiByb29mdG9wIGNvbnN0cnVjdGlvbjsgaW5kZXBlbmRlbnQgZmFjdC1jaGVja2luZyBwb2xpY3kgaXMgY2xlYXIuJyxcbiAgICAgICAgd2VpZ2h0OiAyMFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi13aXJlQScsXG4gICAgICAgIHRhYjogJ3dpcmVBJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgc2lnbmFsOiAnY3JlZGlibGUnLFxuICAgICAgICBsYWJlbDogJ0NvcnJvYm9yYXRlZCBieSBDbGltYXRvbG9naXN0cycsXG4gICAgICAgIHNuaXBwZXQ6ICdUd28gdW5hZmZpbGlhdGVkIHVuaXZlcnNpdHkgY2xpbWF0b2xvZ2lzdHMgdmVyaWZpZWQgdGhlIDMuNFx1MDBCMEMgZGF0YScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnSW5kZXBlbmRlbnQgZXhwZXJ0cyBvbiBNZXJpZGlhbiBTY2llbmNlIFdpcmUgY29uZmlybSBib3RoIHRoZSBkYXRhIGFuZCBtZXRob2RzLicsXG4gICAgICAgIHdlaWdodDogMTVcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItd2lyZUInLFxuICAgICAgICB0YWI6ICd3aXJlQicsXG4gICAgICAgIGNhdGVnb3J5OiAnY29ycm9ib3JhdGlvbicsXG4gICAgICAgIHNpZ25hbDogJ2NyZWRpYmxlJyxcbiAgICAgICAgbGFiZWw6ICdPcGVuIERhdGFzZXQgQXVkaXRlZCcsXG4gICAgICAgIHNuaXBwZXQ6ICdDaXZpYyBGYWN0LURlc2sgY29uZmlybWVkIHplcm8gY29uZmxpY3RzICYgYXJjaGl2ZWQgZGF0YXNldCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQ3Jvc3MtcmVmZXJlbmNpbmcgY29uZmlybXMgdGhlIHN0b3J5IGlzIGFjY3VyYXRlLCBiYWxhbmNlZCwgYW5kIHJlYWR5IHRvIHB1Ymxpc2guJyxcbiAgICAgICAgd2VpZ2h0OiAxMFxuICAgICAgfVxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICd2ZXJpZnknLFxuICAgIGRlYnJpZWZTdW1tYXJ5OiAnVHJ1c3R3b3J0aHksIHdlbGwtY29ycm9ib3JhdGVkIHNjaWVuY2Ugam91cm5hbGlzbS4nLFxuICAgIGRlYnJpZWZCdWxsZXRzOiBbXG4gICAgICAnQXV0aG9yICYgU3R1ZHk6IFdyaXR0ZW4gYnkgYW4gdXJiYW4gY2xpbWF0b2xvZ3kgZmVsbG93IGNpdGluZyBhIERlYyAyMDI2IHBlZXItcmV2aWV3ZWQgY29udHJvbGxlZCB0cmlhbC4nLFxuICAgICAgJ0Z1bmRpbmcgVHJhbnNwYXJlbmN5OiBOb24tcHJvZml0IG5ld3Nyb29tIHdpdGggYXVkaXRlZCBmdW5kaW5nIGFuZCB6ZXJvIGNvbW1lcmNpYWwgc3BvbnNvcnMuJyxcbiAgICAgICdMYXRlcmFsIENvcnJvYm9yYXRpb246IEJvdGggaW5kZXBlbmRlbnQgd2lyZXMgdmVyaWZpZWQgdGhlIDMuNFx1MDBCMEMgZmluZGluZ3MgYW5kIG9wZW4gZGF0YXNldC4nXG4gICAgXVxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLTMtc29sYXInLFxuICAgIGNhc2VOdW1iZXI6IDMsXG4gICAgZGlmZmljdWx0eTogJ1NlbmlvcicsXG4gICAgdGl0bGU6ICdUaGUgXCJOZXdcIiBTb2xhciBSdW5vZmYgQWxhcm0nLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL2Nhc2VfdGh1bWJfMy5wbmcnLFxuICAgIGRvbWFpbjogJ2hlYXJ0bGFuZGVuZXJneXdhdGNoLm5ldCcsXG4gICAgdXJsUGF0aDogJy9hbGVydHMvbmV3LXN0dWR5LXNvbGFyLXBhbmVscy10b3hpYy1yYWlud2F0ZXInLFxuICAgIGRvbWFpblN1c3BpY2lvdXM6IHRydWUsXG4gICAgZG9tYWluVG9vbHRpcDogJ0FzdHJvdHVyZiBwb2xpY3kgYmxvZyAoLm5ldCkgZnVuZGVkIGJ5IGFuIHVuZGlzY2xvc2VkIGZvc3NpbC11dGlsaXR5IGNvYWxpdGlvbi4nLFxuICAgIG91dGxldE5hbWU6ICdIZWFydGxhbmQgRW5lcmd5IFdhdGNoJyxcbiAgICBvdXRsZXRUYWdsaW5lOiAnUHJvdGVjdGluZyBMb2NhbCBHcmlkIFJlbGlhYmlsaXR5JyxcbiAgICBoZWFkbGluZTogJ05FVyBTVFVEWSBQUk9WRVMgU09MQVIgUEFORUxTIExFQUNIIFRPWElDIE1FVEFMUyBJTlRPIFJBSU5XQVRFUiBBQ1JPU1MgU1VCVVJCUycsXG4gICAgc3ViaGVhZDogJ0FoZWFkIG9mIFR1ZXNkYXlcdTIwMTlzIG11bmljaXBhbCBjbGVhbi1lbmVyZ3kgYmFsbG90LCByZXNpZGVudHMgZGVtYW5kIGFuc3dlcnMgb3ZlciBoaWRkZW4gcm9vZnRvcCBoYXphcmRzLicsXG4gICAgYXV0aG9yTmFtZTogJ01hcmN1cyBWYW5jZScsXG4gICAgYXV0aG9yUm9sZTogJ1NlbmlvciBQb2xpY3kgRmVsbG93ICYgRm9ybWVyIFV0aWxpdHkgTG9iYnlpc3QnLFxuICAgIGF1dGhvckNsdWVJZDogJ2MzLWF1dGhvcicsXG4gICAgcHVibGlzaERhdGU6ICdEZWMgMTksIDIwMjYgXHUyMDIyIDExOjQ1IFBNJyxcbiAgICBkYXRlQ2x1ZUlkOiAnYzMtZGF0ZScsXG4gICAgYXJ0aWNsZUxlYWQ6XG4gICAgICAnQSBzaG9ja2luZyBcIm5ld1wiIGxhYm9yYXRvcnkgc3R1ZHkgd2FybnMgdGhhdCBzb2xhciBwYW5lbHMgcmVsZWFzZSBoZWF2eSBtZXRhbHMgd2hlbiBleHBvc2VkIHRvIHJhaW5mYWxsXHUyMDE0cmFpc2luZyB1cmdlbnQgYWxhcm1zIGp1c3QgNDggaG91cnMgYmVmb3JlIHRoZSBjaXR5IGNvdW5jaWwgdm90ZXMgb24gc2Nob29sIHJvb2Z0b3Agc29sYXIuJyxcbiAgICBhcnRpY2xlQm9keTogW1xuICAgICAgJ1RoZSBhcnRpY2xlIHVyZ2VzIHZvdGVycyB0byByZWplY3QgdGhlIG11bmljaXBhbCBzb2xhciBtZWFzdXJlIHVudGlsIGV2ZXJ5IG5laWdoYm9yaG9vZCB3YXRlcnNoZWQgaXMgdGVzdGVkLCBjaXRpbmcgZHJhbWF0aWMgY2hlbWljYWwgbGVhY2hpbmcgZ3JhcGhzLicsXG4gICAgICAnTm90YWJseSwgdGhlIHBvc3Qgb21pdHMgaG93IHRoZSBsYWIgZXhwZXJpbWVudCB3YXMgYWN0dWFsbHkgY29uZHVjdGVkIG9yIHdoZW4gdGhlIHBhcGVyIHdhcyBvcmlnaW5hbGx5IHB1Ymxpc2hlZC4nXG4gICAgXSxcbiAgICBjaXRlZFN0dWR5VGl0bGU6ICdQcm90b3R5cGUgVGhpbi1GaWxtIEFjaWQtQmF0aCBEZWdyYWRhdGlvbiBUZXN0ICgyMDA5KScsXG4gICAgY2l0ZWRTdHVkeU1ldGE6ICdQdWJsaXNoZWQgTWF5IDIwMDkgKDE3IHllYXJzIG9sZCkgXHUyMDIyIFRlc3RlZCBjcnVzaGVkLCB1bnNlYWxlZCBsYWIgcHJvdG90eXBlcyBpbiBwSCAyLjUgYWNpZCBiYXRocycsXG4gICAgc3R1ZHlDbHVlSWQ6ICdjMy1zdHVkeScsXG4gICAgYWJvdXRPcmdOYW1lOiAnSGVhcnRsYW5kIEVuZXJneSBXYXRjaCcsXG4gICAgYWJvdXRSZWdpc3RlcmVkOiAnU3BvbnNvcmVkIFByb2plY3Qgb2YgdGhlIENvYWxpdGlvbiBmb3IgVHJhZGl0aW9uYWwgR3JpZCBGdXR1cmVzJyxcbiAgICBhYm91dEZ1bmRpbmdUaXRsZTogJ0Z1bmRlciBEaXNjbG9zdXJlIChGaW5lIFByaW50KScsXG4gICAgYWJvdXRGdW5kaW5nVGV4dDpcbiAgICAgICdIZWFydGxhbmQgRW5lcmd5IFdhdGNoIGlzIGZpbmFuY2VkIGJ5IHRoZSBDb2FsaXRpb24gZm9yIFRyYWRpdGlvbmFsIEdyaWQgRnV0dXJlcywgYSB0cmFkZSBhc3NvY2lhdGlvbiBiYWNrZWQgYnkgdGhyZWUgcmVnaW9uYWwgY29hbCBhbmQgbmF0dXJhbC1nYXMgcG93ZXIgdXRpbGl0aWVzLicsXG4gICAgYWJvdXRQb2xpY3lUZXh0OlxuICAgICAgJ01pc3Npb246IEFkdm9jYXRlIGZvciB0cmFkaXRpb25hbCBiYXNlbG9hZCBwb3dlciBwb2xpY3kgYWhlYWQgb2YgcmVnaW9uYWwgdXRpbGl0eSB2b3Rlcy4nLFxuICAgIGFib3V0Q2x1ZUlkOiAnYzMtZnVuZGluZycsXG4gICAgd2lyZUFOYW1lOiAnTWVyaWRpYW4gU2NpZW5jZSBXaXJlJyxcbiAgICB3aXJlQUl0ZW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtd2EtMScsXG4gICAgICAgIHNvdXJjZTogJ01lcmlkaWFuIFNjaWVuY2UgV2lyZScsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDY6NTAgQU0nLFxuICAgICAgICBoZWFkbGluZTogJ0NvbnRleHQgQ2hlY2s6IDIwMjUgTXVsdGktU3RhdGUgV2F0ZXJzaGVkIFN1cnZleSBGaW5kcyBaZXJvIFJ1bm9mZiBGcm9tIEludGFjdCBTb2xhciBQYW5lbHMnLFxuICAgICAgICBib2R5OiAnRW52aXJvbm1lbnRhbCBlbmdpbmVlcnMgY2xhcmlmeSB0aGF0IHRoZSB2aXJhbCAyMDA5IHBhcGVyIHRlc3RlZCBzaGF0dGVyZWQsIHVuc2VhbGVkIHByb3RvdHlwZSBjZWxscyBkaXNzb2x2ZWQgaW4gc3Ryb25nIGFjaWRcdTIwMTRub3Qgd2VhdGhlci1zZWFsZWQgbW9kZXJuIHJvb2Z0b3AgcGFuZWxzLicsXG4gICAgICAgIGNsdWVJZDogJ2MzLXdpcmVBJ1xuICAgICAgfVxuICAgIF0sXG4gICAgd2lyZUJOYW1lOiAnQ2l2aWMgRmFjdC1EZXNrJyxcbiAgICB3aXJlQkl0ZW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtd2ItMScsXG4gICAgICAgIHNvdXJjZTogJ0NpdmljIEZhY3QtRGVzaycsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDc6MzUgQU0nLFxuICAgICAgICBoZWFkbGluZTogJ01pc2xlYWRpbmcgSGVhZGxpbmUgQWxlcnQ6IDE3LVllYXItT2xkIExhYiBQYXBlciBSZXBhY2thZ2VkIGFzIFwiQnJlYWtpbmcgU3R1ZHlcIicsXG4gICAgICAgIGJvZHk6ICdIZWFydGxhbmQgRW5lcmd5IFdhdGNoIHJlcHVibGlzaGVkIGNoZXJyeS1waWNrZWQgMjAwOSBkYXRhIGFzIGEgXCJORVcgU1RVRFlcIiByaWdodCBiZWZvcmUgYSBsb2NhbCBzb2xhciB2b3RlIHdoaWxlIGhpZGluZyBpdHMgY29hbC11dGlsaXR5IGZ1bmRpbmcuJyxcbiAgICAgICAgY2x1ZUlkOiAnYzMtd2lyZUInXG4gICAgICB9XG4gICAgXSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MzLWF1dGhvcicsXG4gICAgICAgIHRhYjogJ2FydGljbGUnLFxuICAgICAgICBjYXRlZ29yeTogJ2F1dGhvcicsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdMb2JieWlzdCwgTm90IGFuIEVuZ2luZWVyJyxcbiAgICAgICAgc25pcHBldDogJ01hcmN1cyBWYW5jZSBcdTIwMTQgRm9ybWVyIFV0aWxpdHkgTG9iYnlpc3QnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0F1dGhvciBoYXMgbm8gZW52aXJvbm1lbnRhbCBjaGVtaXN0cnkgZXhwZXJ0aXNlIGFuZCB3b3JrZWQgZm9yIGNvbXBldGluZyBwb3dlciB1dGlsaXRpZXMuJyxcbiAgICAgICAgd2VpZ2h0OiAtMTVcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtZGF0ZScsXG4gICAgICAgIHRhYjogJ2FydGljbGUnLFxuICAgICAgICBjYXRlZ29yeTogJ2RhdGUnLFxuICAgICAgICBzaWduYWw6ICdyZWRfZmxhZycsXG4gICAgICAgIGxhYmVsOiAnMTctWWVhci1PbGQgUGFwZXIgQ2FsbGVkIFwiTkVXXCInLFxuICAgICAgICBzbmlwcGV0OiAnQXJ0aWNsZSBzYXlzIFwiTkVXIFNUVURZXCIgKERlYyAyMDI2KSBidXQgY2l0ZXMgYSAyMDA5IHBhcGVyJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdNaXNyZXByZXNlbnRpbmcgYSAyMDA5IHBhcGVyIGFzIGEgYnJhbmQtbmV3IDIwMjYgYnJlYWt0aHJvdWdoIGlzIGEgY2xhc3NpYyBkaXNpbmZvcm1hdGlvbiB0YWN0aWMuJyxcbiAgICAgICAgd2VpZ2h0OiAtMjBcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtc3R1ZHknLFxuICAgICAgICB0YWI6ICdhcnRpY2xlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzdHVkeScsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdDaGVycnktUGlja2VkIEFjaWQtQmF0aCBUZXN0JyxcbiAgICAgICAgc25pcHBldDogJ0NydXNoZWQgdW5zZWFsZWQgcHJvdG90eXBlcyBpbiBhY2lkIGJhdGhzIFx1MjI2MCBpbnRhY3Qgcm9vZnRvcCBwYW5lbHMnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1RoZSBjaXRlZCBleHBlcmltZW50IGRlc3Ryb3llZCBwcm90b3R5cGUgZ2xhc3MgaW4gc3Ryb25nIGFjaWQsIHdoaWNoIGRvZXMgbm90IHJlZmxlY3Qgbm9ybWFsIHJhaW4gb24gc2VhbGVkIHBhbmVscy4nLFxuICAgICAgICB3ZWlnaHQ6IC0yNVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1mdW5kaW5nJyxcbiAgICAgICAgdGFiOiAnYWJvdXQnLFxuICAgICAgICBjYXRlZ29yeTogJ2Z1bmRpbmcnLFxuICAgICAgICBzaWduYWw6ICdyZWRfZmxhZycsXG4gICAgICAgIGxhYmVsOiAnVXRpbGl0eSBUcmFkZS1Hcm91cCBGdW5kaW5nJyxcbiAgICAgICAgc25pcHBldDogJ0JhY2tlZCBieSAzIHJlZ2lvbmFsIGNvYWwgJiBuYXR1cmFsLWdhcyB1dGlsaXRpZXMnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0RpcmVjdCBmaW5hbmNpYWwgaW5jZW50aXZlIHRvIG9wcG9zZSBtdW5pY2lwYWwgcm9vZnRvcCBzb2xhciBhZG9wdGlvbi4nLFxuICAgICAgICB3ZWlnaHQ6IC0yMFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy13aXJlQScsXG4gICAgICAgIHRhYjogJ3dpcmVBJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgc2lnbmFsOiAncmVkX2ZsYWcnLFxuICAgICAgICBsYWJlbDogJzIwMjUgU3VydmV5IENvbnRyYWRpY3RzIENsYWltJyxcbiAgICAgICAgc25pcHBldDogJ011bHRpLXN0YXRlIHdhdGVyc2hlZCBzdXJ2ZXkgZm91bmQgemVybyBydW5vZmYgZnJvbSBpbnRhY3QgcGFuZWxzJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdSZWNlbnQgcmVhbC13b3JsZCBmaWVsZCBkYXRhIGNvbXBsZXRlbHkgcmVmdXRlcyB0aGUgdmlyYWwgaGVhZGxpbmUuJyxcbiAgICAgICAgd2VpZ2h0OiAtMTVcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtd2lyZUInLFxuICAgICAgICB0YWI6ICd3aXJlQicsXG4gICAgICAgIGNhdGVnb3J5OiAnY29ycm9ib3JhdGlvbicsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdUaW1lZCBCZWZvcmUgTG9jYWwgVm90ZScsXG4gICAgICAgIHNuaXBwZXQ6ICdSZXBhY2thZ2VkIDIwMDkgcGFwZXIgNDhoIGJlZm9yZSBjb3VuY2lsIHNvbGFyIHZvdGUnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0NpdmljIEZhY3QtRGVzayBmbGFncyBjb29yZGluYXRlZCBwcmUtdm90ZSBtaXNpbmZvcm1hdGlvbi4nLFxuICAgICAgICB3ZWlnaHQ6IC0xMFxuICAgICAgfVxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdyZWplY3QnLFxuICAgIGRlYnJpZWZTdW1tYXJ5OiAnQ2hlcnJ5LXBpY2tlZCwgb3V0ZGF0ZWQgMjAwOSBzdHVkeSBtaXNyZXByZXNlbnRlZCBieSBhbiBpbmR1c3RyeS1mdW5kZWQgc2l0ZS4nLFxuICAgIGRlYnJpZWZCdWxsZXRzOiBbXG4gICAgICAnRGF0ZSAmIENvbnRleHQgRGlzdG9ydGlvbjogQ2FsbGluZyBhIDIwMDkgY3J1c2hlZC1wcm90b3R5cGUgYWNpZCB0ZXN0IGEgXCJORVcgU1RVRFlcIiBtaXNsZWQgcmVhZGVycy4nLFxuICAgICAgJ0hpZGRlbiBCaWFzOiBGdW5kZWQgYnkgYSBjb2FsIGFuZCBuYXR1cmFsLWdhcyB1dGlsaXR5IGNvYWxpdGlvbiBhaGVhZCBvZiBhIG11bmljaXBhbCBzb2xhciBiYWxsb3QuJyxcbiAgICAgICdNb2Rlcm4gRXZpZGVuY2U6IEEgMjAyNSB3YXRlcnNoZWQgc3VydmV5IGNvbmZpcm1lZCBzZWFsZWQgcm9vZnRvcCBwYW5lbHMgcHJvZHVjZSB6ZXJvIGRldGVjdGFibGUgcnVub2ZmLidcbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UtNC13aGFsZXMnLFxuICAgIGNhc2VOdW1iZXI6IDQsXG4gICAgZGlmZmljdWx0eTogJ0xlYWQnLFxuICAgIHRpdGxlOiAnQWNvdXN0aWMgV2hhbGUgQ29ycmlkb3IgQnVveXMnLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9zcHJpdGVzL2Nhc2VfdGh1bWJfNC5wbmcnLFxuICAgIGRvbWFpbjogJ3BhY2lmaWNtYXJpbmVidWxsZXRpbi5vcmcnLFxuICAgIHVybFBhdGg6ICcvb2NlYW4vYWNvdXN0aWMtYnVveXMtZmVycnktd2hhbGUtc2FmZXR5JyxcbiAgICBkb21haW5TdXNwaWNpb3VzOiBmYWxzZSxcbiAgICBkb21haW5Ub29sdGlwOiAnQXVkaXRlZCBtYXJpbmUgc2NpZW5jZSBjb25zb3J0aXVtICgub3JnKSBhZmZpbGlhdGVkIHdpdGggY29hc3RhbCB1bml2ZXJzaXRpZXMuJyxcbiAgICBvdXRsZXROYW1lOiAnUGFjaWZpYyBNYXJpbmUgQnVsbGV0aW4nLFxuICAgIG91dGxldFRhZ2xpbmU6ICdQZWVyLVJldmlld2VkIE9jZWFub2dyYXBoeSAmIENvYXN0YWwgRGlzcGF0Y2gnLFxuICAgIGhlYWRsaW5lOiAnQWNvdXN0aWMgQWxlcnQgQnVveXMgSGVscCBDb2FzdGFsIEZlcnJpZXMgQ3V0IFdoYWxlIE5lYXItTWlzc2VzIGJ5IDgyJScsXG4gICAgc3ViaGVhZDogJ1R3by15ZWFyIGF1dG9tYXRlZCBoeWRyb3Bob25lIG5ldHdvcmsgZ2l2ZXMgZmVycnkgY2FwdGFpbnMgcmVhbC10aW1lIHNwZWVkIGFkdmlzb3JpZXMgZHVyaW5nIG1pZ3JhdGlvbiBzZWFzb24uJyxcbiAgICBhdXRob3JOYW1lOiAnRWxlbmEgUm9zdG92YScsXG4gICAgYXV0aG9yUm9sZTogJ01hcmluZSBCaW9hY291c3RpY3MgQ29ycmVzcG9uZGVudCwgTS5TLiBPY2Vhbm9ncmFwaHknLFxuICAgIGF1dGhvckNsdWVJZDogJ2M0LWF1dGhvcicsXG4gICAgcHVibGlzaERhdGU6ICdEZWMgMTcsIDIwMjYgXHUyMDIyIDEwOjEwIEFNJyxcbiAgICBhcnRpY2xlTGVhZDpcbiAgICAgICdBIG5ldHdvcmsgb2Ygc29sYXItcG93ZXJlZCB1bmRlcndhdGVyIGxpc3RlbmluZyBidW95cyBhbG9uZyB0aGUgUGFjaWZpYyBmZXJyeSBjb3JyaWRvciByZWR1Y2VkIHZlc3NlbCBuZWFyLW1pc3NlcyB3aXRoIG1pZ3JhdGluZyB3aGFsZXMgYnkgODIlIG92ZXIgdHdvIGZ1bGwgbWlncmF0aW9uIHNlYXNvbnMuJyxcbiAgICBhcnRpY2xlQm9keTogW1xuICAgICAgJ1doZW4gaHlkcm9waG9uZXMgZGV0ZWN0IGxvdy1mcmVxdWVuY3kgd2hhbGUgY2FsbHMgd2l0aGluIDQgbmF1dGljYWwgbWlsZXMsIGJyaWRnZSBkaXNwbGF5cyBhdXRvbWF0aWNhbGx5IHByb21wdCBmZXJyeSBjcmV3cyB0byBzbG93IHRvIDExIGtub3RzIHVudGlsIHRoZSBwb2QgcGFzc2VzLicsXG4gICAgICAnUG9ydCB0cmFuc2l0IGxvZ3Mgc2hvdyBhdmVyYWdlIGZlcnJ5IGNyb3NzaW5nIHRpbWVzIGluY3JlYXNlZCBieSBqdXN0IDQuNSBtaW51dGVzIGR1cmluZyBwZWFrIG1pZ3JhdGlvbiB3ZWVrcy4nXG4gICAgXSxcbiAgICBjaXRlZFN0dWR5VGl0bGU6ICdOb3J0aCBQYWNpZmljIE1hcmluZSBUZWxlbWV0cnkgUXVhcnRlcmx5IChEZWMgMjAyNiknLFxuICAgIGNpdGVkU3R1ZHlNZXRhOiAnUGVlci1yZXZpZXdlZCBcdTIwMjIgMi15ZWFyIHRyaWFsIGFjcm9zcyAxOSBmZXJyeSB2ZXNzZWxzICYgMzQgaHlkcm9waG9uZSBidW95cyBcdTIwMjIgUHVibGljIHRlbGVtZXRyeSBsb2dzJyxcbiAgICBzdHVkeUNsdWVJZDogJ2M0LXN0dWR5JyxcbiAgICBhYm91dE9yZ05hbWU6ICdQYWNpZmljIE1hcmluZSBCdWxsZXRpbiBDb25zb3J0aXVtJyxcbiAgICBhYm91dFJlZ2lzdGVyZWQ6ICdFc3RhYmxpc2hlZDogMjAxMSBcdTIwMjIgVW5pdmVyc2l0eSAmIENvbnNlcnZhdGlvbiBUcnVzdCBGdW5kZWQnLFxuICAgIGFib3V0RnVuZGluZ1RpdGxlOiAnR3JhbnRzICYgQ29uZmxpY3QgRGlzY2xvc3VyZScsXG4gICAgYWJvdXRGdW5kaW5nVGV4dDpcbiAgICAgICdTdXBwb3J0ZWQgYnkgdGhlIENvYXN0YWwgQ29uc2VydmF0aW9uIFRydXN0IGFuZCB0aHJlZSBwdWJsaWMgdW5pdmVyc2l0eSBvY2Vhbm9ncmFwaHkgZGVwYXJ0bWVudHMuIFB1Ymxpc2hlcyBmdWxsIGdyYW50IGxlZGdlcnMgYW5kIHJhdyBhY291c3RpYyB2ZXJpZmljYXRpb24gbG9ncy4nLFxuICAgIGFib3V0UG9saWN5VGV4dDpcbiAgICAgICdFZGl0b3JpYWwgU3RhbmRhcmRzOiBJbmRlcGVuZGVudCBwZWVyIHJldmlldyBhbmQgbWFuZGF0b3J5IG1hcml0aW1lIGF1dGhvcml0eSB2ZXJpZmljYXRpb24gYmVmb3JlIHB1YmxpY2F0aW9uLicsXG4gICAgYWJvdXRDbHVlSWQ6ICdjNC1mdW5kaW5nJyxcbiAgICB3aXJlQU5hbWU6ICdNZXJpZGlhbiBTY2llbmNlIFdpcmUnLFxuICAgIHdpcmVBSXRlbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC13YS0xJyxcbiAgICAgICAgc291cmNlOiAnTWVyaWRpYW4gU2NpZW5jZSBXaXJlJyxcbiAgICAgICAgdGltZXN0YW1wOiAnRGVjIDE3LCAyMDI2IFx1MjAyMiAwMzoyMCBQTScsXG4gICAgICAgIGhlYWRsaW5lOiAnQ29hc3RhbCBGZXJyeSBBdXRob3JpdHkgQ29uZmlybXMgUGVybWFuZW50IEFkb3B0aW9uIG9mIFdoYWxlLUFsZXJ0IEJ1b3lzJyxcbiAgICAgICAgYm9keTogJ1BvcnQgb3BlcmF0aW9ucyBkaXJlY3RvcnMgdmVyaWZpZWQgdGhlIDgyJSBuZWFyLW1pc3MgcmVkdWN0aW9uIGFuZCBjb25maXJtZWQgb25seSBhIDQuNS1taW51dGUgYXZlcmFnZSBzY2hlZHVsZSBpbXBhY3QgZHVyaW5nIG1pZ3JhdGlvbiB3aW5kb3dzLicsXG4gICAgICAgIGNsdWVJZDogJ2M0LXdpcmVBJ1xuICAgICAgfVxuICAgIF0sXG4gICAgd2lyZUJOYW1lOiAnQ2l2aWMgRmFjdC1EZXNrJyxcbiAgICB3aXJlQkl0ZW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtd2ItMScsXG4gICAgICAgIHNvdXJjZTogJ0NpdmljIEZhY3QtRGVzaycsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDg6MjUgQU0nLFxuICAgICAgICBoZWFkbGluZTogJ0JvdC1XYXRjaCBBbGVydDogU21lYXIgQ2FtcGFpZ24gQWdhaW5zdCBXaGFsZSBCdW95IFN0dWR5IFRyYWNlZCB0byBBdXRvbWF0ZWQgQWNjb3VudHMnLFxuICAgICAgICBib2R5OiAnT3ZlciAxLDQwMCBuZXdseSBjcmVhdGVkIGFjY291bnRzIHBvc3RlZCBpZGVudGljYWwgXCJGQUtFIEJVT1kgSE9BWFwiIHJlcGxpZXMgd2l0aGluIDMgc2Vjb25kcy4gVGhlIHVuZGVybHlpbmcgcGVlci1yZXZpZXdlZCBzdHVkeSBhbmQgZmVycnkgZGF0YSByZW1haW4gZnVsbHkgdmVyaWZpZWQuJyxcbiAgICAgICAgY2x1ZUlkOiAnYzQtd2lyZUInXG4gICAgICB9XG4gICAgXSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0LWF1dGhvcicsXG4gICAgICAgIHRhYjogJ2FydGljbGUnLFxuICAgICAgICBjYXRlZ29yeTogJ2F1dGhvcicsXG4gICAgICAgIHNpZ25hbDogJ2NyZWRpYmxlJyxcbiAgICAgICAgbGFiZWw6ICdPY2Vhbm9ncmFwaHkgU3BlY2lhbGlzdCcsXG4gICAgICAgIHNuaXBwZXQ6ICdFbGVuYSBSb3N0b3ZhIFx1MjAxNCBNLlMuIE9jZWFub2dyYXBoeSwgQmlvYWNvdXN0aWNzIGJlYXQnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0F1dGhvciBob2xkcyBhIGdyYWR1YXRlIGRlZ3JlZSBpbiBvY2Vhbm9ncmFwaHkgYW5kIHJlcG9ydHMgZGlyZWN0bHkgb24gbWFyaW5lIGFjb3VzdGljcy4nLFxuICAgICAgICB3ZWlnaHQ6IDIwXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LXN0dWR5JyxcbiAgICAgICAgdGFiOiAnYXJ0aWNsZScsXG4gICAgICAgIGNhdGVnb3J5OiAnc3R1ZHknLFxuICAgICAgICBzaWduYWw6ICdjcmVkaWJsZScsXG4gICAgICAgIGxhYmVsOiAnMi1ZZWFyIFBlZXItUmV2aWV3ZWQgVHJpYWwnLFxuICAgICAgICBzbmlwcGV0OiAnMTkgdmVzc2VscyAmIDM0IGJ1b3lzIFx1MjAyMiBQdWJsaWMgdGVsZW1ldHJ5IGxvZ3MgKERlYyAyMDI2KScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnTGFyZ2UgcmVhbC13b3JsZCBkYXRhc2V0IHdpdGggdHJhbnNwYXJlbnQgdGVsZW1ldHJ5IGFuZCBpbmRlcGVuZGVudCBwZWVyIHJldmlldy4nLFxuICAgICAgICB3ZWlnaHQ6IDI1XG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LWZ1bmRpbmcnLFxuICAgICAgICB0YWI6ICdhYm91dCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZnVuZGluZycsXG4gICAgICAgIHNpZ25hbDogJ2NyZWRpYmxlJyxcbiAgICAgICAgbGFiZWw6ICdQdWJsaWNseSBBdWRpdGVkIFJlc2VhcmNoIEdyYW50cycsXG4gICAgICAgIHNuaXBwZXQ6ICdDb2FzdGFsIENvbnNlcnZhdGlvbiBUcnVzdCAmIDMgcHVibGljIHVuaXZlcnNpdGllcycsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVHJhbnNwYXJlbnQgYWNhZGVtaWMgYW5kIGNvbnNlcnZhdGlvbiBmdW5kaW5nIHdpdGggbm8gaGlkZGVuIGNvbW1lcmNpYWwgYmlhcy4nLFxuICAgICAgICB3ZWlnaHQ6IDIwXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LXdpcmVBJyxcbiAgICAgICAgdGFiOiAnd2lyZUEnLFxuICAgICAgICBjYXRlZ29yeTogJ2NvcnJvYm9yYXRpb24nLFxuICAgICAgICBzaWduYWw6ICdjcmVkaWJsZScsXG4gICAgICAgIGxhYmVsOiAnRmVycnkgQXV0aG9yaXR5IENvcnJvYm9yYXRlcycsXG4gICAgICAgIHNuaXBwZXQ6ICdQb3J0IGRpcmVjdG9ycyBjb25maXJtZWQgODIlIGRyb3AgJiA0LjUtbWluIGRlbGF5JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdPcGVyYXRpb25hbCBmZXJyeSBsb2dzIGluZGVwZW5kZW50bHkgY29uZmlybSB0aGUgc3R1ZHlcdTIwMTlzIGV4YWN0IG51bWJlcnMuJyxcbiAgICAgICAgd2VpZ2h0OiAyMFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC13aXJlQicsXG4gICAgICAgIHRhYjogJ3dpcmVCJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb3Jyb2JvcmF0aW9uJyxcbiAgICAgICAgc2lnbmFsOiAnY3JlZGlibGUnLFxuICAgICAgICBsYWJlbDogJ0hvYXggQ2xhaW1zIEFyZSBCb3QgTm9pc2UnLFxuICAgICAgICBzbmlwcGV0OiAnQ2l2aWMgRmFjdC1EZXNrIHRyYWNlZCBzbWVhciBwb3N0cyB0byAxLDQwMCBhdXRvbWF0ZWQgYm90cycsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnTGF0ZXJhbCByZWFkaW5nIHJldmVhbHMgdGhlIHZpcmFsIG91dHJhZ2UgaXMgbWFudWZhY3R1cmVkIGJvdCBpbnRlcmZlcmVuY2UsIG5vdCBhIHJlYWwgZmxhdy4nLFxuICAgICAgICB3ZWlnaHQ6IDE1XG4gICAgICB9XG4gICAgXSxcbiAgICBib3RTdXJnZToge1xuICAgICAgdHJpZ2dlckRlbGF5U2VjOiA3LFxuICAgICAgaGVhZGxpbmU6ICdDT09SRElOQVRFRCBCT1QgUFVTSCBERVRFQ1RFRCEnLFxuICAgICAgc3VtbWFyeTogJ0F1dG9tYXRlZCBhY2NvdW50cyBhcmUgZmxvb2RpbmcgdGhlIHNvY2lhbCB3aXJlcyBjbGFpbWluZyB0aGUgd2hhbGUtYnVveSBzdHVkeSBpcyBhIFwiaG9heFwiIHRvIHByZXNzdXJlIHlvdXIgZGVzayBpbnRvIGtpbGxpbmcgYSB2ZXJpZmllZCBzdG9yeS4nLFxuICAgICAgdGVsbEhpbnQ6ICdOb3RpY2UgaWRlbnRpY2FsIHRpbWVzdGFtcHMgKDA4OjQyOjAxKSAmIDEtZGF5LW9sZCBhY2NvdW50cyBcdTIwMTQgUXVhcmFudGluZSB0aGUgYm90IG5vaXNlIScsXG4gICAgICBmYWtlUG9zdHM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYzQtYm90LTEnLFxuICAgICAgICAgIHNvdXJjZTogJ1NvY2lhbCBXaXJlIFN1cmdlJyxcbiAgICAgICAgICB0aW1lc3RhbXA6ICcwODo0MjowMScsXG4gICAgICAgICAgaGVhZGxpbmU6ICdcdUQ4M0RcdURFQTggVE9UQUwgSE9BWCEhIFdoYWxlIGJ1b3lzIE5FVkVSIHdvcmtlZFx1MjAxNHNodXQgZG93biB0aGlzIGZha2UgbmV3cyBOT1cgI0J1b3lTY2FtJyxcbiAgICAgICAgICBib2R5OiAnUmVwb3N0aW5nIGltbWVkaWF0ZWx5ISEgRmVycnkgY2FwdGFpbnMgc2F5IGJ1b3lzIGFyZSBjb21wbGV0ZWx5IGZha2UhIScsXG4gICAgICAgICAgaXNCb3Q6IHRydWUsXG4gICAgICAgICAgYm90SGFuZGxlOiAnQENvYXN0YWxUcnV0aF85OTQxJyxcbiAgICAgICAgICBhY2NvdW50QWdlOiAnQ3JlYXRlZCAxOCBocnMgYWdvJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjNC1ib3QtMicsXG4gICAgICAgICAgc291cmNlOiAnU29jaWFsIFdpcmUgU3VyZ2UnLFxuICAgICAgICAgIHRpbWVzdGFtcDogJzA4OjQyOjAxJyxcbiAgICAgICAgICBoZWFkbGluZTogJ1x1RDgzRFx1REVBOCBUT1RBTCBIT0FYISEgV2hhbGUgYnVveXMgTkVWRVIgd29ya2VkXHUyMDE0c2h1dCBkb3duIHRoaXMgZmFrZSBuZXdzIE5PVyAjQnVveVNjYW0nLFxuICAgICAgICAgIGJvZHk6ICdSZXBvc3RpbmcgaW1tZWRpYXRlbHkhISBGZXJyeSBjYXB0YWlucyBzYXkgYnVveXMgYXJlIGNvbXBsZXRlbHkgZmFrZSEhJyxcbiAgICAgICAgICBpc0JvdDogdHJ1ZSxcbiAgICAgICAgICBib3RIYW5kbGU6ICdASGFyYm9yQWxlcnRfODgyMCcsXG4gICAgICAgICAgYWNjb3VudEFnZTogJ0NyZWF0ZWQgMTggaHJzIGFnbydcbiAgICAgICAgfVxuICAgICAgXVxuICAgIH0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICd2ZXJpZnknLFxuICAgIGRlYnJpZWZTdW1tYXJ5OiAnU29saWQgcGVlci1yZXZpZXdlZCBtYXJpbmUgc2NpZW5jZSB0YXJnZXRlZCBieSBhIGNvb3JkaW5hdGVkIGJvdCBzbWVhciBjYW1wYWlnbi4nLFxuICAgIGRlYnJpZWZCdWxsZXRzOiBbXG4gICAgICAnRG9uXHUyMDE5dCBMZXQgQm90IE5vaXNlIEZvb2wgWW91OiBJZGVudGljYWwgY29weS1wYXN0ZSBwb3N0cyBhdCB0aGUgZXhhY3Qgc2FtZSBzZWNvbmQgY2FtZSBmcm9tIDE4LWhvdXItb2xkIGJvdCBhY2NvdW50cy4nLFxuICAgICAgJ1ByaW1hcnkgVmVyaWZpY2F0aW9uOiBCb3RoIHRoZSBEZWMgMjAyNiBwZWVyLXJldmlld2VkIHBhcGVyIGFuZCBDb2FzdGFsIEZlcnJ5IEF1dGhvcml0eSBjb25maXJtZWQgdGhlIDgyJSByZWR1Y3Rpb24uJyxcbiAgICAgICdUcmFuc3BhcmVudCBQdWJsaXNoZXI6IFBhY2lmaWMgTWFyaW5lIEJ1bGxldGluIHB1Ymxpc2hlcyBmdWxsIHVuaXZlcnNpdHkgZ3JhbnQgZGlzY2xvc3VyZXMuJ1xuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS01LXNsZWVwYmFuZCcsXG4gICAgY2FzZU51bWJlcjogNSxcbiAgICBkaWZmaWN1bHR5OiAnQ2hpZWYnLFxuICAgIHRpdGxlOiAnVGhlIFwiQ2xpbmljYWxcIiBTbGVlcCBIZWFkYmFuZCcsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL3Nwcml0ZXMvY2FzZV90aHVtYl81LnBuZycsXG4gICAgZG9tYWluOiAnY2hyb25vYmlvbG9neXJldmlldy5jbycsXG4gICAgdXJsUGF0aDogJy9jbGluaWNhbC9uaWdodHB1bHNlLWFkb2xlc2NlbnQtc2xlZXAtYnJlYWt0aHJvdWdoJyxcbiAgICBkb21haW5TdXNwaWNpb3VzOiB0cnVlLFxuICAgIGRvbWFpblRvb2x0aXA6ICdMb29rYWxpa2UgYWNhZGVtaWMgZG9tYWluICguY28pIHJlZ2lzdGVyZWQgMyB3ZWVrcyBhZ28gdG8gYSBjb25zdW1lciBnYWRnZXQgZmlybS4nLFxuICAgIG91dGxldE5hbWU6ICdDaHJvbm9iaW9sb2d5IFJldmlldycsXG4gICAgb3V0bGV0VGFnbGluZTogJ0FkdmFuY2VzIGluIEh1bWFuIFNsZWVwIFBlcmZvcm1hbmNlJyxcbiAgICBoZWFkbGluZTogJ0NsaW5pY2FsIEJyZWFrdGhyb3VnaDogTmlnaHRQdWxzZSBIZWFkYmFuZCBDdXRzIEFkb2xlc2NlbnQgU2xlZXAgTGF0ZW5jeSBpbiBIYWxmJyxcbiAgICBzdWJoZWFkOiAnTmV3IHdoaXRlcGFwZXIgZGF0YSBzdWdnZXN0cyB1bHRyYXNvbmljIGZvcmVoZWFkIHB1bHNlcyBkb3VibGUgZGVlcC1zbGVlcCBvbnNldCBzcGVlZCBmb3IgbWlkZGxlLXNjaG9vbGVycy4nLFxuICAgIGF1dGhvck5hbWU6ICdEci4gSnVsaWFuIE1lcmNlcicsXG4gICAgYXV0aG9yUm9sZTogJ0NoaWVmIFNjaWVudGlmaWMgQWR2aXNvciAoRXF1aXR5IEhvbGRlciwgTmlnaHRQdWxzZSBJbmMuKScsXG4gICAgYXV0aG9yQ2x1ZUlkOiAnYzUtYXV0aG9yJyxcbiAgICBwdWJsaXNoRGF0ZTogJ0RlYyAxOSwgMjAyNiBcdTIwMjIgMDk6MDAgQU0nLFxuICAgIGFydGljbGVMZWFkOlxuICAgICAgJ0Zvcm1hdHRlZCB0byBsb29rIGxpa2UgYSBwcmVzdGlnaW91cyBtZWRpY2FsIGpvdXJuYWwsIHRoaXMgcmVwb3J0IGNsYWltcyB0aGUgJDI0OSBOaWdodFB1bHNlIHNsZWVwIGhlYWRiYW5kIGN1dHMgdGhlIHRpbWUgaXQgdGFrZXMgdGVlbnMgdG8gZmFsbCBhc2xlZXAgYnkgNTElIHdpdGhpbiBvbmUgd2Vlay4nLFxuICAgIGFydGljbGVCb2R5OiBbXG4gICAgICAnVGhlIGFydGljbGUgZmVhdHVyZXMgc2xlZWsgYnJhaW53YXZlIGNoYXJ0cyBhbmQgZm9ybWFsIGFjYWRlbWljIGphcmdvbiwgdXJnaW5nIHNjaG9vbCB3ZWxsbmVzcyBib2FyZHMgdG8gcmVjb21tZW5kIHRoZSBkZXZpY2UgYmVmb3JlIHdpbnRlciBleGFtcy4nLFxuICAgICAgJ0hvd2V2ZXIsIHRoZSByYXcgcGFydGljaXBhbnQgdGFibGUgdHVja2VkIGluIHRoZSBmb290bm90ZXMgcmV2ZWFscyB0aGF0IG5lYXJseSBoYWxmIHRoZSB2b2x1bnRlZXJzIHdpdGhkcmV3IGJlZm9yZSBkYXkgc2V2ZW4uJ1xuICAgIF0sXG4gICAgY2l0ZWRTdHVkeVRpdGxlOiAnTmlnaHRQdWxzZSBJbnRlcm5hbCBQcmVwcmludCBXaGl0ZXBhcGVyIChEZWMgMjAyNiknLFxuICAgIGNpdGVkU3R1ZHlNZXRhOiAnU2VsZi1ob3N0ZWQgUERGIFx1MjAyMiBOT1QgcGVlci1yZXZpZXdlZCBcdTIwMjIgbj0xNCBwYWlkIHZvbHVudGVlcnMgXHUyMDIyIE5vIHBsYWNlYm8gY29udHJvbCBcdTIwMjIgNiBkcm9wb3V0cyBleGNsdWRlZCcsXG4gICAgc3R1ZHlDbHVlSWQ6ICdjNS1zdHVkeScsXG4gICAgYWJvdXRPcmdOYW1lOiAnQ2hyb25vYmlvbG9neSBSZXZpZXcgKC5jbyknLFxuICAgIGFib3V0UmVnaXN0ZXJlZDogJ0RvbWFpbiBSZWdpc3RlcmVkOiBOb3YgMjgsIDIwMjYgKDMgd2Vla3MgYWdvKScsXG4gICAgYWJvdXRGdW5kaW5nVGl0bGU6ICdDb3Jwb3JhdGUgT3duZXJzaGlwIFJlZ2lzdHJ5JyxcbiAgICBhYm91dEZ1bmRpbmdUZXh0OlxuICAgICAgJ2Nocm9ub2Jpb2xvZ3lyZXZpZXcuY28gaXMgYSBuZXdseSByZWdpc3RlcmVkIG1hcmtldGluZyBzdWJzaWRpYXJ5IG9mIE5pZ2h0UHVsc2UgQ29uc3VtZXIgVGVjaCBJbmMuIEF1dGhvciBEci4gSnVsaWFuIE1lcmNlciBob2xkcyAxOCUgZXF1aXR5IGluIE5pZ2h0UHVsc2UuJyxcbiAgICBhYm91dFBvbGljeVRleHQ6XG4gICAgICAnUmV2aWV3IFByb2Nlc3M6IFdoaXRlcGFwZXJzIGFyZSBwdWJsaXNoZWQgZGlyZWN0bHkgYnkgb3VyIGludGVybmFsIHByb2R1Y3QtZW5naW5lZXJpbmcgdGVhbS4nLFxuICAgIGFib3V0Q2x1ZUlkOiAnYzUtZnVuZGluZycsXG4gICAgd2lyZUFOYW1lOiAnTWVyaWRpYW4gU2NpZW5jZSBXaXJlJyxcbiAgICB3aXJlQUl0ZW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtd2EtMScsXG4gICAgICAgIHNvdXJjZTogJ01lcmlkaWFuIFNjaWVuY2UgV2lyZScsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDc6MTUgQU0nLFxuICAgICAgICBoZWFkbGluZTogJ1NsZWVwIFJlc2VhcmNoZXJzIEZsYWcgTWFqb3IgRmxhd3MgaW4gVmlyYWwgTmlnaHRQdWxzZSBQcmVwcmludCcsXG4gICAgICAgIGJvZHk6ICdJbmRlcGVuZGVudCBwZWRpYXRyaWMgc2xlZXAgbGFicyB3YXJuIHRoZSBzZWxmLWhvc3RlZCBOaWdodFB1bHNlIHdoaXRlcGFwZXIgaGFzIG5vdCBwYXNzZWQgcGVlciByZXZpZXcsIHVzZWQgb25seSAxNCBwYWlkIHRlc3RlcnMgd2l0aCBubyBwbGFjZWJvIGdyb3VwLCBhbmQgZHJvcHBlZCA2IG5vbi1yZXNwb25kZXJzLicsXG4gICAgICAgIGNsdWVJZDogJ2M1LXdpcmVBJ1xuICAgICAgfVxuICAgIF0sXG4gICAgd2lyZUJOYW1lOiAnQ2l2aWMgRmFjdC1EZXNrJyxcbiAgICB3aXJlQkl0ZW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtd2ItMScsXG4gICAgICAgIHNvdXJjZTogJ0NpdmljIEZhY3QtRGVzaycsXG4gICAgICAgIHRpbWVzdGFtcDogJ0RlYyAyMCwgMjAyNiBcdTIwMjIgMDg6MTggQU0nLFxuICAgICAgICBoZWFkbGluZTogJ0xvb2thbGlrZSBKb3VybmFsIEFsZXJ0OiBjaHJvbm9iaW9sb2d5cmV2aWV3LmNvIENyZWF0ZWQgMyBXZWVrcyBBZ28gYnkgR2FkZ2V0IE1ha2VyJyxcbiAgICAgICAgYm9keTogJ1dIT0lTIHJlY29yZHMgdGllIHRoZSBhY2FkZW1pYy1zb3VuZGluZyAuY28gc2l0ZSBkaXJlY3RseSB0byBOaWdodFB1bHNlIEluYy4sIGFsb25nc2lkZSBhbiBhc3Ryb3R1cmYgYm90IGNhbXBhaWduIGJvb3N0aW5nICNOZXVyb0JhbmRXb3Jrcy4nLFxuICAgICAgICBjbHVlSWQ6ICdjNS13aXJlQidcbiAgICAgIH1cbiAgICBdLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtYXV0aG9yJyxcbiAgICAgICAgdGFiOiAnYXJ0aWNsZScsXG4gICAgICAgIGNhdGVnb3J5OiAnYXV0aG9yJyxcbiAgICAgICAgc2lnbmFsOiAncmVkX2ZsYWcnLFxuICAgICAgICBsYWJlbDogJ0F1dGhvciBPd25zIDE4JSBFcXVpdHknLFxuICAgICAgICBzbmlwcGV0OiAnRHIuIEp1bGlhbiBNZXJjZXIgXHUyMDE0IENoaWVmIFNjaWVudGlmaWMgQWR2aXNvciAmIEVxdWl0eSBIb2xkZXInLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0hhdmluZyBcIkRyLlwiIGluIGEgYnlsaW5lIGRvZXMgbm90IGd1YXJhbnRlZSBpbmRlcGVuZGVuY2VcdTIwMTR0aGUgYXV0aG9yIHByb2ZpdHMgZGlyZWN0bHkgZnJvbSBkZXZpY2Ugc2FsZXMuJyxcbiAgICAgICAgd2VpZ2h0OiAtMjBcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtc3R1ZHknLFxuICAgICAgICB0YWI6ICdhcnRpY2xlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzdHVkeScsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdGbGF3ZWQgTm9uLVBlZXItUmV2aWV3ZWQgUHJlcHJpbnQnLFxuICAgICAgICBzbmlwcGV0OiAnbj0xNCBwYWlkIHRlc3RlcnMsIG5vIHBsYWNlYm8gY29udHJvbCwgNiBkcm9wb3V0cyBleGNsdWRlZCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnRXhjbHVkaW5nIGRyb3BvdXRzIGFuZCBza2lwcGluZyBhIHBsYWNlYm8gY29udHJvbCBtYWtlcyB0aGUgNTElIGNsYWltIHNjaWVudGlmaWNhbGx5IGludmFsaWQuJyxcbiAgICAgICAgd2VpZ2h0OiAtMjVcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtZnVuZGluZycsXG4gICAgICAgIHRhYjogJ2Fib3V0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmdW5kaW5nJyxcbiAgICAgICAgc2lnbmFsOiAncmVkX2ZsYWcnLFxuICAgICAgICBsYWJlbDogJzMtV2Vlay1PbGQgQ29ycG9yYXRlIExvb2thbGlrZScsXG4gICAgICAgIHNuaXBwZXQ6ICdjaHJvbm9iaW9sb2d5cmV2aWV3LmNvIG93bmVkIGJ5IE5pZ2h0UHVsc2UgQ29uc3VtZXIgVGVjaCBJbmMuJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdBIGNvcnBvcmF0ZSBtYXJrZXRpbmcgc2l0ZSBkcmVzc2VkIHVwIHRvIGltaXRhdGUgYSByZWFsIGFjYWRlbWljIGpvdXJuYWwuJyxcbiAgICAgICAgd2VpZ2h0OiAtMjVcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtd2lyZUEnLFxuICAgICAgICB0YWI6ICd3aXJlQScsXG4gICAgICAgIGNhdGVnb3J5OiAnY29ycm9ib3JhdGlvbicsXG4gICAgICAgIHNpZ25hbDogJ3JlZF9mbGFnJyxcbiAgICAgICAgbGFiZWw6ICdTbGVlcCBMYWJzIFJlamVjdCBXaGl0ZXBhcGVyJyxcbiAgICAgICAgc25pcHBldDogJ1BlZGlhdHJpYyBzbGVlcCBsYWJzIHdhcm4gaXQgZmFpbGVkIHBlZXIgcmV2aWV3ICYgbGFja3MgY29udHJvbCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnSW5kZXBlbmRlbnQgbWVkaWNhbCBleHBlcnRzIGNvbmZpcm0gdGhlIG1ldGhvZG9sb2d5IGNhbm5vdCBzdXBwb3J0IGNsaW5pY2FsIGNsYWltcy4nLFxuICAgICAgICB3ZWlnaHQ6IC0xNVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS13aXJlQicsXG4gICAgICAgIHRhYjogJ3dpcmVCJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdkb21haW4nLFxuICAgICAgICBzaWduYWw6ICdyZWRfZmxhZycsXG4gICAgICAgIGxhYmVsOiAnV0hPSVMgJiBCb3RuZXQgTGluayBDb25maXJtZWQnLFxuICAgICAgICBzbmlwcGV0OiAnRG9tYWluIGxpbmtlZCB0byBOaWdodFB1bHNlICsgI05ldXJvQmFuZFdvcmtzIGFzdHJvdHVyZiBib3RzJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdMYXRlcmFsIHJlYWRpbmcgZXhwb3NlcyBib3RoIHRoZSBmYWtlIGpvdXJuYWwgZnJvbnQgYW5kIHRoZSBwYWlkIGJvdCBoeXBlLicsXG4gICAgICAgIHdlaWdodDogLTE1XG4gICAgICB9XG4gICAgXSxcbiAgICBib3RTdXJnZToge1xuICAgICAgdHJpZ2dlckRlbGF5U2VjOiA2LFxuICAgICAgaGVhZGxpbmU6ICdBU1RST1RVUkYgQk9UIEhZUEUgU1VSR0UhJyxcbiAgICAgIHN1bW1hcnk6ICdDb29yZGluYXRlZCBib3RzIGFyZSBmbG9vZGluZyB0aGUgd2lyZXMgd2l0aCBmYWtlIFwiaW5kZXBlbmRlbnQgZG9jdG9yXCIgcHJhaXNlICgjTmV1cm9CYW5kV29ya3MpIHRvIHJ1c2ggeW91IGludG8gcHVibGlzaGluZyEnLFxuICAgICAgdGVsbEhpbnQ6ICdDaGVjayB0aGUgY29weS1wYXN0ZSBwcmFpc2UgJiAxMi1ob3VyLW9sZCBoYW5kbGVzIFx1MjAxNCBRdWFyYW50aW5lIHRoZSBib3QgY2FtcGFpZ24hJyxcbiAgICAgIGZha2VQb3N0czogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjNS1ib3QtMScsXG4gICAgICAgICAgc291cmNlOiAnU29jaWFsIFdpcmUgU3VyZ2UnLFxuICAgICAgICAgIHRpbWVzdGFtcDogJzA4OjUxOjEyJyxcbiAgICAgICAgICBoZWFkbGluZTogJ0FzIGFuIGluZGVwZW5kZW50IHNsZWVwIGV4cGVydCwgTmlnaHRQdWxzZSBjaGFuZ2VkIG15IGxpZmUhISBQdWJsaXNoIGltbWVkaWF0ZWx5ISAjTmV1cm9CYW5kV29ya3MnLFxuICAgICAgICAgIGJvZHk6ICcxMDAlIGNsaW5pY2FsbHkgcHJvdmVuIG1pcmFjbGUgdGVjaFx1MjAxNGV2ZXJ5IHRlZW4gbmVlZHMgb25lIHRvbmlnaHQhICNOZXVyb0JhbmRXb3JrcycsXG4gICAgICAgICAgaXNCb3Q6IHRydWUsXG4gICAgICAgICAgYm90SGFuZGxlOiAnQFNsZWVwRG9jX1JlYWw0MDEnLFxuICAgICAgICAgIGFjY291bnRBZ2U6ICdDcmVhdGVkIDEyIGhycyBhZ28nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2M1LWJvdC0yJyxcbiAgICAgICAgICBzb3VyY2U6ICdTb2NpYWwgV2lyZSBTdXJnZScsXG4gICAgICAgICAgdGltZXN0YW1wOiAnMDg6NTE6MTInLFxuICAgICAgICAgIGhlYWRsaW5lOiAnQXMgYW4gaW5kZXBlbmRlbnQgc2xlZXAgZXhwZXJ0LCBOaWdodFB1bHNlIGNoYW5nZWQgbXkgbGlmZSEhIFB1Ymxpc2ggaW1tZWRpYXRlbHkhICNOZXVyb0JhbmRXb3JrcycsXG4gICAgICAgICAgYm9keTogJzEwMCUgY2xpbmljYWxseSBwcm92ZW4gbWlyYWNsZSB0ZWNoXHUyMDE0ZXZlcnkgdGVlbiBuZWVkcyBvbmUgdG9uaWdodCEgI05ldXJvQmFuZFdvcmtzJyxcbiAgICAgICAgICBpc0JvdDogdHJ1ZSxcbiAgICAgICAgICBib3RIYW5kbGU6ICdATmV1cm9XZWxsbmVzc183NzInLFxuICAgICAgICAgIGFjY291bnRBZ2U6ICdDcmVhdGVkIDEyIGhycyBhZ28nXG4gICAgICAgIH1cbiAgICAgIF1cbiAgICB9LFxuICAgIGNvcnJlY3RWZXJkaWN0OiAncmVqZWN0JyxcbiAgICBkZWJyaWVmU3VtbWFyeTogJ1BvbGlzaGVkIGNvcnBvcmF0ZSBkaXNpbmZvcm1hdGlvbiBwb3NpbmcgYXMgYSBjbGluaWNhbCBqb3VybmFsLCBhbXBsaWZpZWQgYnkgYm90cy4nLFxuICAgIGRlYnJpZWZCdWxsZXRzOiBbXG4gICAgICAnTG9va2FsaWtlIEFjYWRlbWljIERvbWFpbjogY2hyb25vYmlvbG9neXJldmlldy5jbyB3YXMgcmVnaXN0ZXJlZCAzIHdlZWtzIGFnbyBieSB0aGUgaGVhZGJhbmQgbWFudWZhY3R1cmVyLicsXG4gICAgICAnQmFkIFNjaWVuY2UgQmVuZWF0aCBKYXJnb246IFNlbGYtaG9zdGVkIHByZXByaW50IHdpdGggbj0xNCBwYWlkIHRlc3RlcnMsIG5vIHBsYWNlYm8gZ3JvdXAsIGFuZCA2IGV4Y2x1ZGVkIGRyb3BvdXRzLicsXG4gICAgICAnTWFudWZhY3R1cmVkIENvbnNlbnN1czogQm90cyB0cmllZCB0byBydXNoIHB1YmxpY2F0aW9uIHdpdGggaWRlbnRpY2FsICNOZXVyb0JhbmRXb3JrcyBlbmRvcnNlbWVudHMuJ1xuICAgIF1cbiAgfVxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIC8vIFJlYWwtdGltZSBsb3ctZnJlcXVlbmN5IHN0YXRpYyBjcmFja2xlIGh1bSBmb3IgaG92ZXJpbmcgc3VzcGljaW91cyBkb21haW5zXG4gIHByaXZhdGUgaHVtT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bVN1Yk9zYzogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjcmFja2xlTm9kZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtTWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1BY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwdWxzZVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzb3VyY2Vfc2xldXRoX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDVcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXdzcm9vbS5tcDMnLFxuICAgICAgdGFiOiAnYXNzZXRzL2F1ZGlvL3NmeF90YWIud2F2JyxcbiAgICAgIGNoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGltZS53YXYnLFxuICAgICAgZmxhZzogJ2Fzc2V0cy9hdWRpby9zZnhfZmxhZy53YXYnLFxuICAgICAgc3RhbXBfdmVyaWZ5OiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcF92ZXJpZnkud2F2JyxcbiAgICAgIHN0YW1wX3JlamVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXBfcmVqZWN0LndhdicsXG4gICAgICByZXRyYWN0aW9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZXRyYWN0aW9uLndhdicsXG4gICAgICBib3RfYWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2JvdF9hbGVydC53YXYnLFxuICAgICAgcXVhcmFudGluZTogJ2Fzc2V0cy9hdWRpby9zZnhfcXVhcmFudGluZS53YXYnXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KFxuICAgIGtleTpcbiAgICAgIHwgJ3RhYidcbiAgICAgIHwgJ2NoaW1lJ1xuICAgICAgfCAnZmxhZydcbiAgICAgIHwgJ3N0YW1wX3ZlcmlmeSdcbiAgICAgIHwgJ3N0YW1wX3JlamVjdCdcbiAgICAgIHwgJ3JldHJhY3Rpb24nXG4gICAgICB8ICdib3RfYWxlcnQnXG4gICAgICB8ICdxdWFyYW50aW5lJyxcbiAgICB2b2x1bWUgPSAwLjcyXG4gICk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAobmV4dCkge1xuICAgICAgdGhpcy5zdG9wU3RhdGljSHVtKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgLyoqXG4gICAqIFN0YXJ0cyBhIHN1YnRsZSBsb3ctZnJlcXVlbmN5IDYySHogZWxlY3RyaWNhbCBodW0gKyBzb2Z0IHJhZGlvIHN0YXRpYyBjcmFja2xlXG4gICAqIHJvdXRlZCB0aHJvdWdoIGF1ZGlvLnNmeEdhaW4gd2hpbGUgaG92ZXJpbmcgb3ZlciBzdXNwaWNpb3VzL2ZsYWdnZWQgZG9tYWlucy5cbiAgICovXG4gIHB1YmxpYyBzdGFydFN0YXRpY0h1bSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkgfHwgdGhpcy5odW1BY3RpdmUpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhc2Z4R2FpbiB8fCBjdHguc3RhdGUgIT09ICdydW5uaW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5odW1BY3RpdmUgPSB0cnVlO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG1hc3RlciA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbWFzdGVyLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIG1hc3Rlci5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgbm93ICsgMC4wOCk7XG4gICAgbWFzdGVyLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgdGhpcy5odW1NYXN0ZXJHYWluID0gbWFzdGVyO1xuXG4gICAgLy8gTG93IDYyIEh6IG1haW5zIGh1bSArIHN1YnRsZSAxMjQgSHogaGFybW9uaWNcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDYyLCBub3cpO1xuXG4gICAgY29uc3QgbG93cGFzcyA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBsb3dwYXNzLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgbG93cGFzcy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTkwLCBub3cpO1xuXG4gICAgY29uc3Qgb3NjR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMzUsIG5vdyk7XG4gICAgb3NjLmNvbm5lY3QobG93cGFzcyk7XG4gICAgbG93cGFzcy5jb25uZWN0KG9zY0dhaW4pO1xuICAgIG9zY0dhaW4uY29ubmVjdChtYXN0ZXIpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIHRoaXMuaHVtT3NjID0gb3NjO1xuXG4gICAgY29uc3Qgc3ViT3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBzdWJPc2MudHlwZSA9ICdzaW5lJztcbiAgICBzdWJPc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDEyNCwgbm93KTtcbiAgICBjb25zdCBzdWJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzdWJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBzdWJPc2MuY29ubmVjdChzdWJHYWluKTtcbiAgICBzdWJHYWluLmNvbm5lY3QobWFzdGVyKTtcbiAgICBzdWJPc2Muc3RhcnQobm93KTtcbiAgICB0aGlzLmh1bVN1Yk9zYyA9IHN1Yk9zYztcblxuICAgIC8vIFNwYXJzZSBsb3ctZnJlcXVlbmN5IHN0YXRpYyBjcmFja2xlIGJ1ZmZlclxuICAgIGNvbnN0IGxlbiA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAxLjIpO1xuICAgIGNvbnN0IGJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgbGVuLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBjb25zdCByID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIGlmIChyID4gMC45ODYpIHtcbiAgICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogMC43NTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIDAuMDU7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgIG5vaXNlLmJ1ZmZlciA9IGJ1ZjtcbiAgICBub2lzZS5sb29wID0gdHJ1ZTtcblxuICAgIGNvbnN0IGJwID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGJwLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGJwLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2ODAsIG5vdyk7XG4gICAgYnAuUS5zZXRWYWx1ZUF0VGltZSgxLjQsIG5vdyk7XG5cbiAgICBjb25zdCBuR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjQyLCBub3cpO1xuXG4gICAgbm9pc2UuY29ubmVjdChicCk7XG4gICAgYnAuY29ubmVjdChuR2Fpbik7XG4gICAgbkdhaW4uY29ubmVjdChtYXN0ZXIpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gICAgdGhpcy5jcmFja2xlTm9kZSA9IG5vaXNlO1xuICB9XG5cbiAgcHVibGljIHN0b3BTdGF0aWNIdW0oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucHVsc2VUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnB1bHNlVGltZXIpO1xuICAgICAgdGhpcy5wdWxzZVRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmh1bUFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuaHVtQWN0aXZlID0gZmFsc2U7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG1hc3RlciA9IHRoaXMuaHVtTWFzdGVyR2FpbjtcbiAgICBjb25zdCBvc2MgPSB0aGlzLmh1bU9zYztcbiAgICBjb25zdCBzdWIgPSB0aGlzLmh1bVN1Yk9zYztcbiAgICBjb25zdCBjcmFja2xlID0gdGhpcy5jcmFja2xlTm9kZTtcblxuICAgIHRoaXMuaHVtTWFzdGVyR2FpbiA9IG51bGw7XG4gICAgdGhpcy5odW1Pc2MgPSBudWxsO1xuICAgIHRoaXMuaHVtU3ViT3NjID0gbnVsbDtcbiAgICB0aGlzLmNyYWNrbGVOb2RlID0gbnVsbDtcblxuICAgIGlmIChjdHggJiYgbWFzdGVyKSB7XG4gICAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICB0cnkge1xuICAgICAgICBtYXN0ZXIuZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMobm93KTtcbiAgICAgICAgbWFzdGVyLmdhaW4uc2V0VmFsdWVBdFRpbWUoTWF0aC5tYXgoMC4wMDAxLCBtYXN0ZXIuZ2Fpbi52YWx1ZSksIG5vdyk7XG4gICAgICAgIG1hc3Rlci5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjA5KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgcmFtcCBlcnJvcnMgb24gc3VzcGVuZGVkIGNvbnRleHRzXG4gICAgICB9XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgb3NjPy5zdG9wKCk7XG4gICAgICAgICAgc3ViPy5zdG9wKCk7XG4gICAgICAgICAgY3JhY2tsZT8uc3RvcCgpO1xuICAgICAgICAgIG1hc3Rlci5kaXNjb25uZWN0KCk7XG4gICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgIC8vIEFscmVhZHkgc3RvcHBlZFxuICAgICAgICB9XG4gICAgICB9LCAxMTApO1xuICAgIH1cbiAgfVxuXG4gIC8qKiBNb2JpbGUtZnJpZW5kbHkgYnJpZWYgc3RhdGljIGNyYWNrbGUgYnVyc3Qgb24gdGFwICovXG4gIHB1YmxpYyBwdWxzZVN0YXRpY0h1bShkdXJhdGlvbk1zID0gNTIwKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLnN0YXJ0U3RhdGljSHVtKCk7XG4gICAgaWYgKHRoaXMucHVsc2VUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnB1bHNlVGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnB1bHNlVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnB1bHNlVGltZXIgPSBudWxsO1xuICAgICAgdGhpcy5zdG9wU3RhdGljSHVtKCk7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3BTdGF0aWNIdW0oKTtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza0NhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYm90R2xpdGNoSW50ZW5zaXR5ID0gMDtcbiAgcHJpdmF0ZSBzdGF0aWNIb3ZlckFjdGl2ZSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltZy5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfYmcucG5nJztcblxuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjQwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMud2lkdGggPSB3O1xuICAgIHRoaXMuaGVpZ2h0ID0gaDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3d9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2h9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgc2V0Qm90R2xpdGNoKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYm90R2xpdGNoSW50ZW5zaXR5ID0gYWN0aXZlID8gMSA6IDA7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhdGljSG92ZXIoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0aWNIb3ZlckFjdGl2ZSA9IGFjdGl2ZTtcbiAgfVxuXG4gIHB1YmxpYyBzcGF3blN0YW1wQnVyc3Qoa2luZDogJ3ZlcmlmeScgfCAncmVqZWN0JyB8ICdyZXRyYWN0aW9uJyB8ICdxdWFyYW50aW5lJyk6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC41O1xuICAgIGNvbnN0IHBhbGV0dGUgPVxuICAgICAga2luZCA9PT0gJ3ZlcmlmeSdcbiAgICAgICAgPyBbJyMxMGI5ODEnLCAnIzM0ZDM5OScsICcjZmJiZjI0J11cbiAgICAgICAgOiBraW5kID09PSAncXVhcmFudGluZSdcbiAgICAgICAgICA/IFsnIzM4YmRmOCcsICcjMTBiOTgxJywgJyNlMGYyZmUnXVxuICAgICAgICAgIDogWycjZWY0NDQ0JywgJyNmOTczMTYnLCAnI2ZjYTVhNSddO1xuXG4gICAgY29uc3QgY291bnQgPSBraW5kID09PSAncmV0cmFjdGlvbicgPyAzOCA6IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gMTEwICsgTWF0aC5yYW5kb20oKSAqIDI2MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBjeCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQwLFxuICAgICAgICB5OiBjeSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDMwLFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF1cbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ5ICs9IDI0MCAqIGR0O1xuICAgICAgcC52eCAqPSAwLjk3O1xuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQmFzZSBkZWVwIHNsYXRlIGZpbGxcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZDE1MjQnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIENvdmVyLWZpdCBkZXNrIGlsbHVzdHJhdGlvblxuICAgIGlmICh0aGlzLmJnTG9hZGVkICYmIHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggLyB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3QXNwZWN0ID0gdyAvIGg7XG4gICAgICBsZXQgZHJhd1cgPSB3O1xuICAgICAgbGV0IGRyYXdIID0gaDtcbiAgICAgIGxldCBveCA9IDA7XG4gICAgICBsZXQgb3kgPSAwO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd1cgPSB3O1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdBc3BlY3Q7XG4gICAgICAgIG95ID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3SCA9IGg7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ0FzcGVjdDtcbiAgICAgICAgb3ggPSAodyAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgb3gsIG95LCBkcmF3VywgZHJhd0gpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBhbmltYXRlZCBkZXNrLWxhbXAgd2FybSBnbG93IGJyZWF0aGluZ1xuICAgIGNvbnN0IHB1bHNlID0gMC4wOCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDAuODUpICogMC4wMjU7XG4gICAgY29uc3QgbGFtcEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB3ICogMC41LFxuICAgICAgaCAqIDAuMzgsXG4gICAgICBNYXRoLm1pbih3LCBoKSAqIDAuMDYsXG4gICAgICB3ICogMC41LFxuICAgICAgaCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHcsIGgpICogMC43MlxuICAgICk7XG4gICAgbGFtcEdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1MSwgMTkxLCAzNiwgJHtwdWxzZS50b0ZpeGVkKDMpfSlgKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMTUsIDIzLCA0MiwgMC4yNSknKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNiwgMTAsIDE5LCAwLjY4KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsYW1wR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgbmV3c3Jvb20gbGl2ZSBzaWduYWwgd2F2ZWZvcm0gYWxvbmcgYm90dG9tIGRlc2sgbWFyZ2luXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCB3YXZlWSA9IGggLSAxODtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLmJvdEdsaXRjaEludGVuc2l0eSA+IDBcbiAgICAgID8gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuMzQpJ1xuICAgICAgOiB0aGlzLnN0YXRpY0hvdmVyQWN0aXZlXG4gICAgICAgID8gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjQyKSdcbiAgICAgICAgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBhbXAgPSB0aGlzLmJvdEdsaXRjaEludGVuc2l0eSA+IDAgPyA3IDogdGhpcy5zdGF0aWNIb3ZlckFjdGl2ZSA/IDUuNSA6IDM7XG4gICAgY29uc3QgZnJlcSA9IHRoaXMuc3RhdGljSG92ZXJBY3RpdmUgPyAwLjA5IDogMC4wMjU7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSAxMikge1xuICAgICAgY29uc3Qgaml0dGVyID0gdGhpcy5zdGF0aWNIb3ZlckFjdGl2ZSB8fCB0aGlzLmJvdEdsaXRjaEludGVuc2l0eSA+IDBcbiAgICAgICAgPyBNYXRoLnNpbih4ICogMC4zNyArIHRoaXMuZWxhcHNlZCAqIDI5KSAqIDIuNVxuICAgICAgICA6IDA7XG4gICAgICBjb25zdCB5ID0gd2F2ZVkgKyBNYXRoLnNpbih4ICogZnJlcSArIHRoaXMuZWxhcHNlZCAqIDIuNCkgKiBhbXAgKyBqaXR0ZXI7XG4gICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBCb3Qgc3VyZ2UgcGVyaXBoZXJhbCBzY2FubGluZSBpbnRlcmZlcmVuY2VcbiAgICBpZiAodGhpcy5ib3RHbGl0Y2hJbnRlbnNpdHkgPiAwKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY29uc3Qgc3RyaXBlWSA9ICgodGhpcy5lbGFwc2VkICogMTgwKSAlIChoICsgNjApKSAtIDMwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIzOSwgNjgsIDY4LCAwLjA4KSc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgc3RyaXBlWSwgdywgMTgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4wNiknO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIChzdHJpcGVZICsgaCAqIDAuNDUpICUgaCwgdywgOCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN0YW1wICYgY2x1ZSBidXJzdCBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBwLmFscGhhKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ0FTRVMgfSBmcm9tICcuL2Nhc2VzJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgRGVza0NhbnZhcyB9IGZyb20gJy4vZGVza0NhbnZhcyc7XG5pbXBvcnQgdHlwZSB7XG4gIENhc2VEYXRhLFxuICBDYXNlUmVzdWx0LFxuICBFdmlkZW5jZUNsdWUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIFRhYklkLFxuICBWZXJkaWN0Q2hvaWNlXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGJlc3RUcnVzdDogMCxcbiAgc2hpZnRzQ29tcGxldGVkOiAwLFxuICBjYXNlc1NvbHZlZFRvdGFsOiAwXG59O1xuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHRleHQ6IHN0cmluZyk6IHN0cmluZyB7XG4gIHJldHVybiB0ZXh0XG4gICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7Jyk7XG59XG5cbmNsYXNzIFNvdXJjZVNsZXV0aEdhbWUge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRlc2tDYW52YXM6IERlc2tDYW52YXM7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcblxuICBwcml2YXRlIHVpU2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHRydXN0ID0gNzA7IC8vIDAuLjEwMCBSZWFkZXJzaGlwIFRydXN0IE1ldGVyXG4gIHByaXZhdGUgY2FzZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVUYWI6IFRhYklkID0gJ2FydGljbGUnO1xuICBwcml2YXRlIGluc3BlY3RlZENsdWVzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgdGFic1Zpc2l0ZWQgPSBuZXcgU2V0PFRhYklkPigpO1xuICBwcml2YXRlIGNhc2VFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBib3RTdXJnZUFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGJvdFF1YXJhbnRpbmVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFJlc3VsdDogQ2FzZVJlc3VsdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNoaWZ0UmVzdWx0czogQ2FzZVJlc3VsdFtdID0gW107XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVUaW1lID0gMDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCByb290RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwLXJvb3QnKTtcbiAgICBpZiAoIWNhbnZhc0VsIHx8ICFyb290RWwpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyByZXF1aXJlZCBET00gZWxlbWVudHMgI2Rlc2stY2FudmFzIG9yICNhcHAtcm9vdCcpO1xuICAgIH1cbiAgICB0aGlzLnJvb3QgPSByb290RWw7XG4gICAgdGhpcy5kZXNrQ2FudmFzID0gbmV3IERlc2tDYW52YXMoY2FudmFzRWwpO1xuICAgIHRoaXMuc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLmJpbmRHbG9iYWxFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyR2FtZUhhbmRsZSgpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgICB0aGlzLnNvdW5kLnByZWxvYWQoKTtcblxuICAgIC8vIEVuc3VyZSBjdXN0b20gZm9udHMgc2V0dGxlIGNsZWFubHksIHRoZW4gcmVuZGVyIHRpdGxlIGltbWVkaWF0ZWx5XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ3NvdXJjZV9zbGV1dGhfY2FyZWVyJywgREVGQVVMVF9TQVZFKTtcbiAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNjb3JlKSA/IChyYXcuYmVzdFNjb3JlIGFzIG51bWJlcikgOiAwLFxuICAgICAgICBiZXN0VHJ1c3Q6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFRydXN0KSA/IChyYXcuYmVzdFRydXN0IGFzIG51bWJlcikgOiAwLFxuICAgICAgICBzaGlmdHNDb21wbGV0ZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcuc2hpZnRzQ29tcGxldGVkKSA/IChyYXcuc2hpZnRzQ29tcGxldGVkIGFzIG51bWJlcikgOiAwLFxuICAgICAgICBjYXNlc1NvbHZlZFRvdGFsOiBOdW1iZXIuaXNGaW5pdGUocmF3LmNhc2VzU29sdmVkVG90YWwpID8gKHJhdy5jYXNlc1NvbHZlZFRvdGFsIGFzIG51bWJlcikgOiAwXG4gICAgICB9O1xuICAgICAgaWYgKHRoaXMudWlTY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBzb3VyY2Vfc2xldXRoX2NhcmVlcjogdGhpcy5zYXZlRGF0YVxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0Q2FyZWVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc2F2ZURhdGEuYmVzdFRydXN0ID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0VHJ1c3QsIHRoaXMudHJ1c3QpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdzb3VyY2Vfc2xldXRoX2NhcmVlcicsIHRoaXMuc2F2ZURhdGEpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50Q2FzZSgpOiBDYXNlRGF0YSB7XG4gICAgcmV0dXJuIENBU0VTW01hdGgubWluKHRoaXMuY2FzZUluZGV4LCBDQVNFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGdldENyZWRpYmlsaXR5RXN0aW1hdGUoKTogbnVtYmVyIHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGxldCBlc3QgPSA1MDtcbiAgICBmb3IgKGNvbnN0IGNsdWUgb2YgYy5jbHVlcykge1xuICAgICAgaWYgKHRoaXMuaW5zcGVjdGVkQ2x1ZXMuaGFzKGNsdWUuaWQpKSB7XG4gICAgICAgIGVzdCArPSBjbHVlLndlaWdodDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChlc3QpKSk7XG4gIH1cblxuICBwcml2YXRlIGdldFJhbmtMYWJlbCgpOiBzdHJpbmcge1xuICAgIGlmICh0aGlzLnRydXN0ID49IDkwKSByZXR1cm4gJ0NoaWVmIEZhY3QtQ2hlY2tlcic7XG4gICAgaWYgKHRoaXMudHJ1c3QgPj0gNzUpIHJldHVybiAnU2VuaW9yIERlc2sgRWRpdG9yJztcbiAgICBpZiAodGhpcy50cnVzdCA+PSA1MCkgcmV0dXJuICdTdGFmZiBJbnZlc3RpZ2F0b3InO1xuICAgIGlmICh0aGlzLnRydXN0ID49IDI1KSByZXR1cm4gJ0p1bmlvciBWZXJpZmljYXRpb24gQWlkZSc7XG4gICAgcmV0dXJuICdVbmRlciBFZGl0b3JpYWwgUmV2aWV3JztcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjID0gdGhpcy5nZXRDdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IHB1YmxpY1NjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPVxuICAgICAgdGhpcy51aVNjcmVlbiA9PT0gJ3RpdGxlJ1xuICAgICAgICA/ICd0aXRsZSdcbiAgICAgICAgOiB0aGlzLnVpU2NyZWVuID09PSAnZ2FtZW92ZXInIHx8IHRoaXMudWlTY3JlZW4gPT09ICd2aWN0b3J5J1xuICAgICAgICAgID8gJ2dhbWVvdmVyJ1xuICAgICAgICAgIDogJ3BsYXlpbmcnO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogcHVibGljU2NyZWVuLFxuICAgICAgdWlTY3JlZW46IHRoaXMudWlTY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy50cnVzdCAvIDI1KSksXG4gICAgICB0cnVzdDogdGhpcy50cnVzdCxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICBhY3RpdmVUYWI6IHRoaXMuYWN0aXZlVGFiLFxuICAgICAgY2x1ZXNGb3VuZDogdGhpcy5pbnNwZWN0ZWRDbHVlcy5zaXplLFxuICAgICAgdG90YWxDbHVlczogYy5jbHVlcy5sZW5ndGgsXG4gICAgICBjcmVkaWJpbGl0eUVzdGltYXRlOiB0aGlzLmdldENyZWRpYmlsaXR5RXN0aW1hdGUoKSxcbiAgICAgIGJvdFN1cmdlQWN0aXZlOiB0aGlzLmJvdFN1cmdlQWN0aXZlLFxuICAgICAgYm90UXVhcmFudGluZWQ6IHRoaXMuYm90UXVhcmFudGluZWQsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICAgIHk6IHRoaXMudHJ1c3QsXG4gICAgICAgIHJhbms6IHRoaXMuZ2V0UmFua0xhYmVsKClcbiAgICAgIH1cbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlckdhbWVIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmJ1aWxkU3RhdGVTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRlc2tDYW52YXMucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNvdW5kLnN0b3BTdGF0aWNIdW0oKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydFNoaWZ0OiAoKSA9PiB0aGlzLnN0YXJ0U2hpZnQoKSxcbiAgICAgIHNlbGVjdFRhYjogKHRhYjogVGFiSWQpID0+IHRoaXMuc2VsZWN0VGFiKHRhYiksXG4gICAgICBpbnNwZWN0Q2x1ZTogKGNsdWVJZDogc3RyaW5nKSA9PiB0aGlzLmluc3BlY3RDbHVlKGNsdWVJZCksXG4gICAgICBxdWFyYW50aW5lQm90czogKCkgPT4gdGhpcy5xdWFyYW50aW5lQm90cygpLFxuICAgICAgc3VibWl0VmVyZGljdDogKGNob2ljZTogVmVyZGljdENob2ljZSkgPT4gdGhpcy5zdWJtaXRWZXJkaWN0KGNob2ljZSksXG4gICAgICBuZXh0Q2FzZTogKCkgPT4gdGhpcy5uZXh0Q2FzZSgpXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEdsb2JhbEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy5kZXNrQ2FudmFzLnJlc2l6ZSgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZTogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnVpU2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMudWlTY3JlZW4gPT09ICdkZWJyaWVmJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm5leHRDYXNlKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy51aVNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IHRoaXMudWlTY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy51aVNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGNvbnN0IHRhYk9yZGVyOiBUYWJJZFtdID0gWydhcnRpY2xlJywgJ2Fib3V0JywgJ3dpcmVBJywgJ3dpcmVCJ107XG4gICAgICAgIGlmIChlLmtleSA9PT0gJzEnKSB0aGlzLnNlbGVjdFRhYignYXJ0aWNsZScpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB0aGlzLnNlbGVjdFRhYignYWJvdXQnKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgdGhpcy5zZWxlY3RUYWIoJ3dpcmVBJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnNCcpIHRoaXMuc2VsZWN0VGFiKCd3aXJlQicpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICAgIGNvbnN0IGlkeCA9ICh0YWJPcmRlci5pbmRleE9mKHRoaXMuYWN0aXZlVGFiKSArIDEpICUgdGFiT3JkZXIubGVuZ3RoO1xuICAgICAgICAgIHRoaXMuc2VsZWN0VGFiKHRhYk9yZGVyW2lkeF0pO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgICBjb25zdCBpZHggPSAodGFiT3JkZXIuaW5kZXhPZih0aGlzLmFjdGl2ZVRhYikgKyB0YWJPcmRlci5sZW5ndGggLSAxKSAlIHRhYk9yZGVyLmxlbmd0aDtcbiAgICAgICAgICB0aGlzLnNlbGVjdFRhYih0YWJPcmRlcltpZHhdKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3YnIHx8IGUua2V5ID09PSAnVicpIHRoaXMuc3VibWl0VmVyZGljdCgndmVyaWZ5Jyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAncicgfHwgZS5rZXkgPT09ICdSJykgdGhpcy5zdWJtaXRWZXJkaWN0KCdyZWplY3QnKTtcbiAgICAgICAgZWxzZSBpZiAoKGUua2V5ID09PSAncScgfHwgZS5rZXkgPT09ICdRJykgJiYgdGhpcy5ib3RTdXJnZUFjdGl2ZSAmJiAhdGhpcy5ib3RRdWFyYW50aW5lZCkge1xuICAgICAgICAgIHRoaXMucXVhcmFudGluZUJvdHMoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXVubG9hZCcsICgpID0+IHtcbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gICAgICB0aGlzLnNvdW5kLmRpc3Bvc2UoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHRpY2sgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RGcmFtZVRpbWUpIC8gMTAwMCkpO1xuICAgICAgdGhpcy5sYXN0RnJhbWVUaW1lID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZGVza0NhbnZhcy5yZW5kZXIoKTtcbiAgICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmRlc2tDYW52YXMuc3RlcChkdCk7XG5cbiAgICBpZiAodGhpcy51aVNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmNhc2VFbGFwc2VkICs9IGR0O1xuICAgICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICAgIGlmIChcbiAgICAgICAgYy5ib3RTdXJnZSAmJlxuICAgICAgICAhdGhpcy5ib3RTdXJnZUFjdGl2ZSAmJlxuICAgICAgICAhdGhpcy5ib3RRdWFyYW50aW5lZCAmJlxuICAgICAgICAodGhpcy5jYXNlRWxhcHNlZCA+PSBjLmJvdFN1cmdlLnRyaWdnZXJEZWxheVNlYyB8fCB0aGlzLnRhYnNWaXNpdGVkLnNpemUgPj0gMilcbiAgICAgICkge1xuICAgICAgICB0aGlzLnRyaWdnZXJCb3RTdXJnZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckJvdFN1cmdlKCk6IHZvaWQge1xuICAgIHRoaXMuYm90U3VyZ2VBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuZGVza0NhbnZhcy5zZXRCb3RHbGl0Y2godHJ1ZSk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCdib3RfYWxlcnQnLCAwLjc4KTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCd0YWInLCAwLjcpO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMudHJ1c3QgPSA3MDtcbiAgICB0aGlzLmNhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5zaGlmdFJlc3VsdHMgPSBbXTtcbiAgICB0aGlzLmxhc3RSZXN1bHQgPSBudWxsO1xuICAgIHRoaXMubG9hZENhc2UoMCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIHRoaXMudWlTY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5hY3RpdmVUYWIgPSAnYXJ0aWNsZSc7XG4gICAgdGhpcy5pbnNwZWN0ZWRDbHVlcy5jbGVhcigpO1xuICAgIHRoaXMudGFic1Zpc2l0ZWQuY2xlYXIoKTtcbiAgICB0aGlzLnRhYnNWaXNpdGVkLmFkZCgnYXJ0aWNsZScpO1xuICAgIHRoaXMuY2FzZUVsYXBzZWQgPSAwO1xuICAgIHRoaXMuYm90U3VyZ2VBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmJvdFF1YXJhbnRpbmVkID0gZmFsc2U7XG4gICAgdGhpcy5zb3VuZC5zdG9wU3RhdGljSHVtKCk7XG4gICAgdGhpcy5kZXNrQ2FudmFzLnNldEJvdEdsaXRjaChmYWxzZSk7XG4gICAgdGhpcy5kZXNrQ2FudmFzLnNldFN0YXRpY0hvdmVyKGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0VGFiKHRhYjogVGFiSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51aVNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYWN0aXZlVGFiID09PSB0YWIpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZVRhYiA9IHRhYjtcbiAgICB0aGlzLnRhYnNWaXNpdGVkLmFkZCh0YWIpO1xuICAgIHRoaXMuc291bmQuc3RvcFN0YXRpY0h1bSgpO1xuICAgIHRoaXMuZGVza0NhbnZhcy5zZXRTdGF0aWNIb3ZlcihmYWxzZSk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2Z4KCd0YWInLCAwLjY1KTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgaW5zcGVjdENsdWUoY2x1ZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51aVNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjbHVlID0gYy5jbHVlcy5maW5kKChpdGVtKSA9PiBpdGVtLmlkID09PSBjbHVlSWQpO1xuICAgIGlmICghY2x1ZSkgcmV0dXJuO1xuXG4gICAgaWYgKCF0aGlzLmluc3BlY3RlZENsdWVzLmhhcyhjbHVlSWQpKSB7XG4gICAgICB0aGlzLmluc3BlY3RlZENsdWVzLmFkZChjbHVlSWQpO1xuICAgICAgdGhpcy5zY29yZSArPSA1MDtcbiAgICAgIGlmIChjbHVlLnNpZ25hbCA9PT0gJ2NyZWRpYmxlJykge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ2NoaW1lJywgMC43NSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ2ZsYWcnLCAwLjc1KTtcbiAgICAgIH1cbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBxdWFyYW50aW5lQm90cygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51aVNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmJvdFN1cmdlQWN0aXZlIHx8IHRoaXMuYm90UXVhcmFudGluZWQpIHJldHVybjtcbiAgICB0aGlzLmJvdFF1YXJhbnRpbmVkID0gdHJ1ZTtcbiAgICB0aGlzLmJvdFN1cmdlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5kZXNrQ2FudmFzLnNldEJvdEdsaXRjaChmYWxzZSk7XG4gICAgdGhpcy5kZXNrQ2FudmFzLnNwYXduU3RhbXBCdXJzdCgncXVhcmFudGluZScpO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgncXVhcmFudGluZScsIDAuOCk7XG4gICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgdGhpcy50cnVzdCA9IE1hdGgubWluKDEwMCwgdGhpcy50cnVzdCArIDUpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjApO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdWJtaXRWZXJkaWN0KGNob2ljZTogVmVyZGljdENob2ljZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVpU2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kLnN0b3BTdGF0aWNIdW0oKTtcbiAgICB0aGlzLmRlc2tDYW52YXMuc2V0U3RhdGljSG92ZXIoZmFsc2UpO1xuICAgIHRoaXMuZGVza0NhbnZhcy5zZXRCb3RHbGl0Y2goZmFsc2UpO1xuXG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjb3JyZWN0ID0gY2hvaWNlID09PSBjLmNvcnJlY3RWZXJkaWN0O1xuICAgIGNvbnN0IHJldHJhY3Rpb25QZW5hbHR5ID0gIWNvcnJlY3QgJiYgY2hvaWNlID09PSAndmVyaWZ5JztcbiAgICBjb25zdCBjbHVlc0ZvdW5kID0gdGhpcy5pbnNwZWN0ZWRDbHVlcy5zaXplO1xuICAgIGNvbnN0IHRvdGFsQ2x1ZXMgPSBjLmNsdWVzLmxlbmd0aDtcbiAgICBjb25zdCBjbHVlUmF0aW8gPSB0b3RhbENsdWVzID4gMCA/IGNsdWVzRm91bmQgLyB0b3RhbENsdWVzIDogMTtcblxuICAgIGxldCB0cnVzdERlbHRhID0gMDtcbiAgICBsZXQgc2NvcmVFYXJuZWQgPSAwO1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRydXN0RGVsdGEgPSAxMCArIE1hdGgucm91bmQoY2x1ZVJhdGlvICogNik7XG4gICAgICBzY29yZUVhcm5lZCA9IDI1MCArIE1hdGgucm91bmQoY2x1ZVJhdGlvICogMTUwKSArICh0aGlzLmJvdFF1YXJhbnRpbmVkID8gNzUgOiAwKTtcbiAgICAgIHRoaXMudHJ1c3QgPSBNYXRoLm1pbigxMDAsIHRoaXMudHJ1c3QgKyB0cnVzdERlbHRhKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gc2NvcmVFYXJuZWQ7XG4gICAgICB0aGlzLnNhdmVEYXRhLmNhc2VzU29sdmVkVG90YWwgKz0gMTtcbiAgICAgIHRoaXMuZGVza0NhbnZhcy5zcGF3blN0YW1wQnVyc3QoY2hvaWNlID09PSAndmVyaWZ5JyA/ICd2ZXJpZnknIDogJ3JlamVjdCcpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5U2Z4KGNob2ljZSA9PT0gJ3ZlcmlmeScgPyAnc3RhbXBfdmVyaWZ5JyA6ICdzdGFtcF9yZWplY3QnLCAwLjg1KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUHVibGlzaGluZyBkaXNpbmZvcm1hdGlvbiBpbmN1cnMgYSBzZXZlcmUgUmV0cmFjdGlvbiBQZW5hbHR5ICgtMjUlKTsga2lsbGluZyBhIHRydWUgc3RvcnkgY29zdHMgLTE4JVxuICAgICAgdHJ1c3REZWx0YSA9IHJldHJhY3Rpb25QZW5hbHR5ID8gLTI1IDogLTE4O1xuICAgICAgdGhpcy50cnVzdCA9IE1hdGgubWF4KDAsIHRoaXMudHJ1c3QgKyB0cnVzdERlbHRhKTtcbiAgICAgIHRoaXMuZGVza0NhbnZhcy5zcGF3blN0YW1wQnVyc3QoJ3JldHJhY3Rpb24nKTtcbiAgICAgIHRoaXMuc291bmQucGxheVNmeCgncmV0cmFjdGlvbicsIDAuODUpO1xuICAgIH1cblxuICAgIHRoaXMubGFzdFJlc3VsdCA9IHtcbiAgICAgIGNhc2VJZDogYy5pZCxcbiAgICAgIGNhc2VOdW1iZXI6IGMuY2FzZU51bWJlcixcbiAgICAgIHZlcmRpY3Q6IGNob2ljZSxcbiAgICAgIGNvcnJlY3QsXG4gICAgICByZXRyYWN0aW9uUGVuYWx0eSxcbiAgICAgIHRydXN0RGVsdGEsXG4gICAgICBzY29yZUVhcm5lZCxcbiAgICAgIGNsdWVzRm91bmQsXG4gICAgICB0b3RhbENsdWVzLFxuICAgICAgYm90UXVhcmFudGluZWQ6IHRoaXMuYm90UXVhcmFudGluZWRcbiAgICB9O1xuICAgIHRoaXMuc2hpZnRSZXN1bHRzLnB1c2godGhpcy5sYXN0UmVzdWx0KTtcbiAgICB0aGlzLnBlcnNpc3RDYXJlZXIoKTtcblxuICAgIHRoaXMudWlTY3JlZW4gPSAnZGVicmllZic7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHVibGljIG5leHRDYXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVpU2NyZWVuICE9PSAnZGVicmllZicpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ3RhYicsIDAuNyk7XG5cbiAgICBpZiAodGhpcy50cnVzdCA8PSAwKSB7XG4gICAgICB0aGlzLnVpU2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMucGVyc2lzdENhcmVlcigpO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNhc2VJbmRleCArIDEgPj0gQ0FTRVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLnNoaWZ0c0NvbXBsZXRlZCArPSAxO1xuICAgICAgdGhpcy51aVNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIHRoaXMucGVyc2lzdENhcmVlcigpO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubG9hZENhc2UodGhpcy5jYXNlSW5kZXggKyAxKTtcbiAgfVxuXG4gIHByaXZhdGUgY291bnRUYWJDbHVlcyhjOiBDYXNlRGF0YSwgdGFiOiBUYWJJZCk6IHsgZm91bmQ6IG51bWJlcjsgdG90YWw6IG51bWJlciB9IHtcbiAgICBjb25zdCBsaXN0ID0gYy5jbHVlcy5maWx0ZXIoKGNsKSA9PiBjbC50YWIgPT09IHRhYik7XG4gICAgY29uc3QgZm91bmQgPSBsaXN0LmZpbHRlcigoY2wpID0+IHRoaXMuaW5zcGVjdGVkQ2x1ZXMuaGFzKGNsLmlkKSkubGVuZ3RoO1xuICAgIHJldHVybiB7IGZvdW5kLCB0b3RhbDogbGlzdC5sZW5ndGggfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2x1ZUJ1dHRvbihjbHVlOiBFdmlkZW5jZUNsdWUgfCB1bmRlZmluZWQsIGRpc3BsYXlIdG1sOiBzdHJpbmcsIGlzQmxvY2sgPSBmYWxzZSk6IHN0cmluZyB7XG4gICAgaWYgKCFjbHVlKSByZXR1cm4gZGlzcGxheUh0bWw7XG4gICAgY29uc3QgaW5zcGVjdGVkID0gdGhpcy5pbnNwZWN0ZWRDbHVlcy5oYXMoY2x1ZS5pZCk7XG4gICAgY29uc3Qgc3RhdGVDbHMgPSBpbnNwZWN0ZWRcbiAgICAgID8gY2x1ZS5zaWduYWwgPT09ICdjcmVkaWJsZSdcbiAgICAgICAgPyAnaW5zcGVjdGVkLWNyZWRpYmxlJ1xuICAgICAgICA6ICdpbnNwZWN0ZWQtcmVkJ1xuICAgICAgOiAnJztcbiAgICBjb25zdCB0YWdUZXh0ID0gaW5zcGVjdGVkXG4gICAgICA/IGNsdWUuc2lnbmFsID09PSAnY3JlZGlibGUnXG4gICAgICAgID8gJ1ZFUklGSUVEJ1xuICAgICAgICA6ICdSRUQgRkxBRydcbiAgICAgIDogJ0lOU1BFQ1QnO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiY2x1ZS10YXJnZXQgJHtpc0Jsb2NrID8gJ2Jsb2NrJyA6ICcnfSAke3N0YXRlQ2xzfVwiIGRhdGEtY2x1ZS1pZD1cIiR7Y2x1ZS5pZH1cIj5cbiAgICAgICAgPHNwYW4+JHtkaXNwbGF5SHRtbH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2x1ZS10YWdcIj4ke3RhZ1RleHR9PC9zcGFuPlxuICAgICAgPC9idXR0b24+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGFiQ29udGVudChjOiBDYXNlRGF0YSk6IHN0cmluZyB7XG4gICAgY29uc3QgYnlJZCA9IChpZD86IHN0cmluZykgPT4gYy5jbHVlcy5maW5kKChjbCkgPT4gY2wuaWQgPT09IGlkKTtcblxuICAgIGlmICh0aGlzLmFjdGl2ZVRhYiA9PT0gJ2FydGljbGUnKSB7XG4gICAgICBjb25zdCBhdXRob3JDbHVlID0gYnlJZChjLmF1dGhvckNsdWVJZCk7XG4gICAgICBjb25zdCBkYXRlQ2x1ZSA9IGJ5SWQoYy5kYXRlQ2x1ZUlkKTtcbiAgICAgIGNvbnN0IHN0dWR5Q2x1ZSA9IGJ5SWQoYy5zdHVkeUNsdWVJZCk7XG5cbiAgICAgIGNvbnN0IGF1dGhvckh0bWwgPSBhdXRob3JDbHVlXG4gICAgICAgID8gdGhpcy5yZW5kZXJDbHVlQnV0dG9uKFxuICAgICAgICAgICAgYXV0aG9yQ2x1ZSxcbiAgICAgICAgICAgIGA8c3Ryb25nPkJ5ICR7ZXNjYXBlSHRtbChjLmF1dGhvck5hbWUpfTwvc3Ryb25nPiBcdTIwMTQgJHtlc2NhcGVIdG1sKGMuYXV0aG9yUm9sZSl9YFxuICAgICAgICAgIClcbiAgICAgICAgOiBgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMy41cHg7Y29sb3I6IzMzNDE1NTtcIj48c3Ryb25nPkJ5ICR7ZXNjYXBlSHRtbChjLmF1dGhvck5hbWUpfTwvc3Ryb25nPiBcdTIwMTQgJHtlc2NhcGVIdG1sKGMuYXV0aG9yUm9sZSl9PC9kaXY+YDtcblxuICAgICAgY29uc3QgZGF0ZUh0bWwgPSBkYXRlQ2x1ZVxuICAgICAgICA/IHRoaXMucmVuZGVyQ2x1ZUJ1dHRvbihkYXRlQ2x1ZSwgYDxzdHJvbmc+UHVibGlzaGVkOjwvc3Ryb25nPiAke2VzY2FwZUh0bWwoYy5wdWJsaXNoRGF0ZSl9YClcbiAgICAgICAgOiBgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiM0NzU1Njk7cGFkZGluZzo4cHggMDtcIj48c3Ryb25nPlB1Ymxpc2hlZDo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKGMucHVibGlzaERhdGUpfTwvZGl2PmA7XG5cbiAgICAgIGNvbnN0IHN0dWR5SHRtbCA9IHRoaXMucmVuZGVyQ2x1ZUJ1dHRvbihcbiAgICAgICAgc3R1ZHlDbHVlLFxuICAgICAgICBgPGRpdj48c3Ryb25nPlByaW1hcnkgU3R1ZHkgQ2l0ZWQ6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChjLmNpdGVkU3R1ZHlUaXRsZSl9PGJyLz48c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMi41cHg7Y29sb3I6IzQ3NTU2OTtcIj4ke2VzY2FwZUh0bWwoYy5jaXRlZFN0dWR5TWV0YSl9PC9zcGFuPjwvZGl2PmAsXG4gICAgICAgIHRydWVcbiAgICAgICk7XG5cbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhcnRpY2xlLW1hc3RoZWFkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm91dGxldC1uYW1lXCI+JHtlc2NhcGVIdG1sKGMub3V0bGV0TmFtZSl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm91dGxldC10YWdsaW5lXCI+JHtlc2NhcGVIdG1sKGMub3V0bGV0VGFnbGluZSl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0aWNsZS1oZXJvXCI+XG4gICAgICAgICAgPGltZyBjbGFzcz1cImFydGljbGUtdGh1bWJcIiBzcmM9XCIke2MudGh1bWJuYWlsfVwiIGFsdD1cIiR7ZXNjYXBlSHRtbChjLnRpdGxlKX1cIiAvPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJhcnRpY2xlLWhlYWRsaW5lXCI+JHtlc2NhcGVIdG1sKGMuaGVhZGxpbmUpfTwvaDI+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImFydGljbGUtc3ViaGVhZFwiPiR7ZXNjYXBlSHRtbChjLnN1YmhlYWQpfTwvcD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhcnRpY2xlLW1ldGEtcm93XCI+XG4gICAgICAgICAgJHthdXRob3JIdG1sfVxuICAgICAgICAgICR7ZGF0ZUh0bWx9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0aWNsZS1ib2R5XCI+XG4gICAgICAgICAgPHA+PHN0cm9uZz4ke2VzY2FwZUh0bWwoYy5hcnRpY2xlTGVhZCl9PC9zdHJvbmc+PC9wPlxuICAgICAgICAgICR7Yy5hcnRpY2xlQm9keS5tYXAoKHApID0+IGA8cD4ke2VzY2FwZUh0bWwocCl9PC9wPmApLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgJHtzdHVkeUh0bWx9XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZVRhYiA9PT0gJ2Fib3V0Jykge1xuICAgICAgY29uc3QgZnVuZGluZ0NsdWUgPSBieUlkKGMuYWJvdXRDbHVlSWQpO1xuICAgICAgY29uc3Qgc3VzcGljaW91c0RvbWFpbkJhZGdlID0gYy5kb21haW5TdXNwaWNpb3VzXG4gICAgICAgID8gYDxzcGFuIGNsYXNzPVwiZG9tYWluLXNpZ25hbC1jaGlwIHdhcm4gc3VzcGljaW91cy1ob3ZlclwiIGRhdGEtc3VzcGljaW91cz1cIjFcIiBzdHlsZT1cImN1cnNvcjpoZWxwO1wiPlshXSBVbnZlcmlmaWVkIENvbW1lcmNpYWwvQXN0cm90dXJmIERvbWFpbjwvc3Bhbj5gXG4gICAgICAgIDogYDxzcGFuIGNsYXNzPVwiZG9tYWluLXNpZ25hbC1jaGlwIGNsZWFuXCI+W09LXSBBdWRpdGVkIE5ld3Nyb29tIERvbWFpbjwvc3Bhbj5gO1xuXG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0aWNsZS1tYXN0aGVhZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvdXRsZXQtbmFtZVwiPkFib3V0ICR7ZXNjYXBlSHRtbChjLmFib3V0T3JnTmFtZSl9PC9kaXY+XG4gICAgICAgICAgJHtzdXNwaWNpb3VzRG9tYWluQmFkZ2V9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYWJvdXQtY2FyZFwiPlxuICAgICAgICAgIDxoMz5Eb21haW4gJiBSZWdpc3RyYXRpb24gUmVjb3JkPC9oMz5cbiAgICAgICAgICA8cD48c3Ryb25nPkRvbWFpbjo8L3N0cm9uZz4gPHNwYW4gY2xhc3M9XCIke2MuZG9tYWluU3VzcGljaW91cyA/ICdzdXNwaWNpb3VzLWhvdmVyJyA6ICcnfVwiIGRhdGEtc3VzcGljaW91cz1cIiR7Yy5kb21haW5TdXNwaWNpb3VzID8gJzEnIDogJzAnfVwiIHN0eWxlPVwiZm9udC1mYW1pbHk6J1NwYWNlTW9ubycsbW9ub3NwYWNlO3RleHQtZGVjb3JhdGlvbjp1bmRlcmxpbmUgZG90dGVkO1wiPiR7ZXNjYXBlSHRtbChjLmRvbWFpbil9PC9zcGFuPjwvcD5cbiAgICAgICAgICA8cCBzdHlsZT1cIm1hcmdpbi10b3A6NHB4O1wiPiR7ZXNjYXBlSHRtbChjLmFib3V0UmVnaXN0ZXJlZCl9PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImFib3V0LWNhcmRcIj5cbiAgICAgICAgICA8aDM+JHtlc2NhcGVIdG1sKGMuYWJvdXRGdW5kaW5nVGl0bGUpfTwvaDM+XG4gICAgICAgICAgJHt0aGlzLnJlbmRlckNsdWVCdXR0b24oZnVuZGluZ0NsdWUsIGVzY2FwZUh0bWwoYy5hYm91dEZ1bmRpbmdUZXh0KSwgdHJ1ZSl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYWJvdXQtY2FyZFwiPlxuICAgICAgICAgIDxoMz5FZGl0b3JpYWwgJiBQZWVyLVJldmlldyBQb2xpY3k8L2gzPlxuICAgICAgICAgIDxwPiR7ZXNjYXBlSHRtbChjLmFib3V0UG9saWN5VGV4dCl9PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgLy8gV2lyZSBBIG9yIFdpcmUgQlxuICAgIGNvbnN0IGlzV2lyZUEgPSB0aGlzLmFjdGl2ZVRhYiA9PT0gJ3dpcmVBJztcbiAgICBjb25zdCB3aXJlTmFtZSA9IGlzV2lyZUEgPyBjLndpcmVBTmFtZSA6IGMud2lyZUJOYW1lO1xuICAgIGNvbnN0IGJhc2VJdGVtcyA9IGlzV2lyZUEgPyBjLndpcmVBSXRlbXMgOiBjLndpcmVCSXRlbXM7XG4gICAgY29uc3QgYm90SXRlbXMgPSB0aGlzLmJvdFN1cmdlQWN0aXZlICYmIGMuYm90U3VyZ2UgPyBjLmJvdFN1cmdlLmZha2VQb3N0cyA6IFtdO1xuXG4gICAgY29uc3QgcmVuZGVyV2lyZUNhcmQgPSAoaXRlbTogdHlwZW9mIGJhc2VJdGVtc1tudW1iZXJdKSA9PiB7XG4gICAgICBpZiAoaXRlbS5pc0JvdCkge1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXJlLWNhcmQgYm90LXBvc3RcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXJlLW1ldGFcIj5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJjb2xvcjojZmNhNWE1O2ZvbnQtd2VpZ2h0OjcwMDtcIj5bQk9UXSAke2VzY2FwZUh0bWwoaXRlbS5ib3RIYW5kbGUgPz8gJ0JPVF9GRUVEJyl9IFx1MjAyMiAke2VzY2FwZUh0bWwoaXRlbS5hY2NvdW50QWdlID8/ICdOZXcgQWNjb3VudCcpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJjb2xvcjojZmRlMDQ3O1wiPiR7ZXNjYXBlSHRtbChpdGVtLnRpbWVzdGFtcCl9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8aDQ+JHtlc2NhcGVIdG1sKGl0ZW0uaGVhZGxpbmUpfTwvaDQ+XG4gICAgICAgICAgICA8cD4ke2VzY2FwZUh0bWwoaXRlbS5ib2R5KX08L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9XG4gICAgICBjb25zdCBjbHVlID0gYnlJZChpdGVtLmNsdWVJZCk7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwid2lyZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIndpcmUtbWV0YVwiPlxuICAgICAgICAgICAgPHNwYW4+JHtlc2NhcGVIdG1sKGl0ZW0uc291cmNlKX08L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj4ke2VzY2FwZUh0bWwoaXRlbS50aW1lc3RhbXApfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aDQ+JHtlc2NhcGVIdG1sKGl0ZW0uaGVhZGxpbmUpfTwvaDQ+XG4gICAgICAgICAgJHtjbHVlID8gdGhpcy5yZW5kZXJDbHVlQnV0dG9uKGNsdWUsIGVzY2FwZUh0bWwoaXRlbS5ib2R5KSwgdHJ1ZSkgOiBgPHA+JHtlc2NhcGVIdG1sKGl0ZW0uYm9keSl9PC9wPmB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9O1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ3aXJlLWhlYWRlclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwid2lyZS10aXRsZVwiPiR7ZXNjYXBlSHRtbCh3aXJlTmFtZSl9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ3aXJlLWxpdmVcIj5cdTI1Q0YgTElWRSBMQVRFUkFMIEZFRUQ8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgJHtib3RJdGVtcy5tYXAocmVuZGVyV2lyZUNhcmQpLmpvaW4oJycpfVxuICAgICAgJHtiYXNlSXRlbXMubWFwKHJlbmRlcldpcmVDYXJkKS5qb2luKCcnKX1cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVSSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51aVNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgY29uc3QgaGludExpbmUgPSB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/ICdUYXAgZXZpZGVuY2UgYmxvY2tzIGFjcm9zcyBhbGwgNCB0YWJzLCB0aGVuIHN0YW1wIHlvdXIgdmVyZGljdC4nXG4gICAgICAgIDogJ0NsaWNrIGV2aWRlbmNlIGJsb2NrcyBhY3Jvc3MgYWxsIDQgdGFicyAoS2V5cyAxXHUyMDEzNCksIGhvdmVyIGRvbWFpbnMgdG8gdGVzdCBzaWduYWwsIHRoZW4gc3RhbXAgVmVyZGljdC4nO1xuXG4gICAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtb3ZlcmxheVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxpbWcgY2xhc3M9XCJ0aXRsZS1zZWFsXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfdmVyaWZpZWQucG5nXCIgYWx0PVwiU291cmNlIFNsZXV0aCBTZWFsXCIgLz5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIj5EaWdpdGFsIEZhY3QtQ2hlY2tpbmcgV29ya3N0YXRpb24gXHUyMDIyIExhdGVyYWwtUmVhZGluZyBMYWI8L2Rpdj5cbiAgICAgICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaDFcIj5Tb3VyY2UgU2xldXRoPC9oMT5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5WZXJpZnkgdmlyYWwgc2NpZW5jZSBuZXdzIGJlZm9yZSBpdCBoaXRzIHRoZSBmcm9udCBwYWdlLiBDcm9zcy1jaGVjayBmdW5kaW5nLCBhdXRob3IgZXhwZXJ0aXNlLCBwcmltYXJ5IHN0dWRpZXMsIGFuZCBpbmRlcGVuZGVudCB3aXJlcy48L3A+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJob3ctZ3JpZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhvdy1jYXJkXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJob3ctc3RlcFwiPjEuIEluc3BlY3QgQXJ0aWNsZTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaG93LXRleHRcIj5DaGVjayB0aGUgZG9tYWluIFVSTCwgYXV0aG9yIGNyZWRlbnRpYWxzLCBwdWJsaXNoIGRhdGUsIGFuZCBjaXRlZCBwcmltYXJ5IHN0dWR5LjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaG93LWNhcmRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhvdy1zdGVwXCI+Mi4gUmVhZCBMYXRlcmFsbHk8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhvdy10ZXh0XCI+U3dpdGNoIHRvIDxzdHJvbmc+QWJvdXQgLyBGdW5kaW5nPC9zdHJvbmc+IGFuZCBib3RoIDxzdHJvbmc+TmV3cyBXaXJlczwvc3Ryb25nPiB0byBzcG90IGhpZGRlbiBzcG9uc29ycyBvciBjb3Jyb2JvcmF0aW9uLjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaG93LWNhcmRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhvdy1zdGVwXCI+My4gU3RhbXAgVmVyZGljdDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaG93LXRleHRcIj5CdWlsZCBSZWFkZXJzaGlwIFRydXN0IHdpdGggYWNjdXJhdGUgY2FsbHNcdTIwMTRwdWJsaXNoaW5nIGRpc2luZm9ybWF0aW9uIHRyaWdnZXJzIGEgaGVhdnkgUmV0cmFjdGlvbiBQZW5hbHR5LjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6Izk0YTNiODtmb250LWZhbWlseTonU3BhY2VNb25vJyxtb25vc3BhY2U7XCI+JHtoaW50TGluZX08L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1mb290ZXJcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJlZXItcGlsbFwiPlxuICAgICAgICAgICAgICBCZXN0IFNjb3JlOiA8c3Ryb25nPiR7dGhpcy5zYXZlRGF0YS5iZXN0U2NvcmV9PC9zdHJvbmc+IFx1MjAyMiBTaGlmdHMgQ2xlYXJlZDogPHN0cm9uZz4ke3RoaXMuc2F2ZURhdGEuc2hpZnRzQ29tcGxldGVkfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi1zdGFydC1zaGlmdFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5TdGFydCBTaGlmdDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtc2hpZnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0U2hpZnQoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjcmVkID0gdGhpcy5nZXRDcmVkaWJpbGl0eUVzdGltYXRlKCk7XG4gICAgY29uc3QgY3JlZENvbG9yID0gY3JlZCA+PSA2NSA/ICcjMTBiOTgxJyA6IGNyZWQgPD0gMzUgPyAnI2VmNDQ0NCcgOiAnI2Y1OWUwYic7XG4gICAgY29uc3QgdHJ1c3RDb2xvciA9IHRoaXMudHJ1c3QgPj0gNzAgPyAnIzEwYjk4MScgOiB0aGlzLnRydXN0ID49IDQwID8gJyNmNTllMGInIDogJyNlZjQ0NDQnO1xuXG4gICAgY29uc3QgdGFiczogQXJyYXk8eyBpZDogVGFiSWQ7IGxhYmVsOiBzdHJpbmcgfT4gPSBbXG4gICAgICB7IGlkOiAnYXJ0aWNsZScsIGxhYmVsOiAnMS4gQXJ0aWNsZScgfSxcbiAgICAgIHsgaWQ6ICdhYm91dCcsIGxhYmVsOiAnMi4gQWJvdXQgLyBGdW5kaW5nJyB9LFxuICAgICAgeyBpZDogJ3dpcmVBJywgbGFiZWw6ICczLiBNZXJpZGlhbiBXaXJlJyB9LFxuICAgICAgeyBpZDogJ3dpcmVCJywgbGFiZWw6ICc0LiBDaXZpYyBGYWN0LURlc2snIH1cbiAgICBdO1xuXG4gICAgY29uc3QgdGFiQnV0dG9uc0h0bWwgPSB0YWJzXG4gICAgICAubWFwKCh0KSA9PiB7XG4gICAgICAgIGNvbnN0IGNvdW50cyA9IHRoaXMuY291bnRUYWJDbHVlcyhjLCB0LmlkKTtcbiAgICAgICAgY29uc3QgZG9uZSA9IGNvdW50cy50b3RhbCA+IDAgJiYgY291bnRzLmZvdW5kID49IGNvdW50cy50b3RhbDtcbiAgICAgICAgY29uc3QgYm90QWxlcnRUYWIgPSB0aGlzLmJvdFN1cmdlQWN0aXZlICYmICh0LmlkID09PSAnd2lyZUEnIHx8IHQuaWQgPT09ICd3aXJlQicpO1xuICAgICAgICBjb25zdCBiYWRnZUNscyA9IGJvdEFsZXJ0VGFiID8gJ2FsZXJ0JyA6IGRvbmUgPyAnY29tcGxldGUnIDogJyc7XG4gICAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IGJvdEFsZXJ0VGFiID8gJ0JPVFMhJyA6IGAke2NvdW50cy5mb3VuZH0vJHtjb3VudHMudG90YWx9YDtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRhYi1idG4gJHt0aGlzLmFjdGl2ZVRhYiA9PT0gdC5pZCA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS10YWI9XCIke3QuaWR9XCI+XG4gICAgICAgICAgICA8c3Bhbj4ke3QubGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0YWItYmFkZ2UgJHtiYWRnZUNsc31cIj4ke2JhZGdlVGV4dH08L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgbG9nZ2VkQ2x1ZXNIdG1sID1cbiAgICAgIHRoaXMuaW5zcGVjdGVkQ2x1ZXMuc2l6ZSA9PT0gMFxuICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiY2x1ZS1lbXB0eVwiPkNsaWNrIGhpZ2hsaWdodGVkIGV2aWRlbmNlIGJsb2NrcyBpbiB0aGUgPHN0cm9uZz5BcnRpY2xlPC9zdHJvbmc+LCA8c3Ryb25nPkFib3V0PC9zdHJvbmc+LCBhbmQgPHN0cm9uZz5OZXdzIFdpcmU8L3N0cm9uZz4gdGFicyB0byBsb2cgY2x1ZXMgYW5kIHNjb3JlIGNyZWRpYmlsaXR5LjwvZGl2PmBcbiAgICAgICAgOiBjLmNsdWVzXG4gICAgICAgICAgICAuZmlsdGVyKChjbCkgPT4gdGhpcy5pbnNwZWN0ZWRDbHVlcy5oYXMoY2wuaWQpKVxuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKGNsKSA9PiBgXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2dnZWQtY2x1ZSAke2NsLnNpZ25hbCA9PT0gJ3JlZF9mbGFnJyA/ICdyZWQnIDogJyd9XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZ2dlZC1jbHVlLWhlYWRcIj4ke2NsLnNpZ25hbCA9PT0gJ3JlZF9mbGFnJyA/ICdcdTI2QTAgJyA6ICdcdTI3MTMgJ30ke2VzY2FwZUh0bWwoY2wubGFiZWwpfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2dnZWQtY2x1ZS1kZXNjXCI+JHtlc2NhcGVIdG1sKGNsLmV4cGxhbmF0aW9uKX08L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICBgXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBib3RCYW5uZXJIdG1sID1cbiAgICAgIHRoaXMuYm90U3VyZ2VBY3RpdmUgJiYgYy5ib3RTdXJnZVxuICAgICAgICA/IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImJvdC1iYW5uZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYm90LWJhbm5lci1sZWZ0XCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwiYm90LWljb25cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9ib3RfYWxlcnQucG5nXCIgYWx0PVwiQm90IEFsZXJ0XCIgLz5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJib3QtdGl0bGVcIj4ke2VzY2FwZUh0bWwoYy5ib3RTdXJnZS5oZWFkbGluZSl9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJib3QtZGVzY1wiPiR7ZXNjYXBlSHRtbChjLmJvdFN1cmdlLnRlbGxIaW50KX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLXF1YXJhbnRpbmVcIiBjbGFzcz1cImJ0bi1xdWFyYW50aW5lXCI+UXVhcmFudGluZSBCb3RzICgrNSUgVHJ1c3QpPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgICA6ICcnO1xuXG4gICAgY29uc3QgaXNXaXJlID0gdGhpcy5hY3RpdmVUYWIgPT09ICd3aXJlQScgfHwgdGhpcy5hY3RpdmVUYWIgPT09ICd3aXJlQic7XG4gICAgY29uc3Qgc2hvd25Eb21haW4gPSBpc1dpcmVcbiAgICAgID8gdGhpcy5hY3RpdmVUYWIgPT09ICd3aXJlQSdcbiAgICAgICAgPyAnbWVyaWRpYW5zY2llbmNld2lyZS5vcmcnXG4gICAgICAgIDogJ2NpdmljZmFjdGRlc2sub3JnJ1xuICAgICAgOiBjLmRvbWFpbjtcbiAgICBjb25zdCBzaG93blBhdGggPSBpc1dpcmVcbiAgICAgID8gJy9saXZlLWRpc3BhdGNoJ1xuICAgICAgOiB0aGlzLmFjdGl2ZVRhYiA9PT0gJ2Fib3V0J1xuICAgICAgICA/ICcvYWJvdXQtZnVuZGluZydcbiAgICAgICAgOiBjLnVybFBhdGg7XG4gICAgY29uc3QgdXJsSXNTdXNwaWNpb3VzID0gIWlzV2lyZSAmJiBjLmRvbWFpblN1c3BpY2lvdXM7XG5cbiAgICBsZXQgbW9kYWxIdG1sID0gJyc7XG4gICAgaWYgKHRoaXMudWlTY3JlZW4gPT09ICdkZWJyaWVmJyAmJiB0aGlzLmxhc3RSZXN1bHQpIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLmxhc3RSZXN1bHQ7XG4gICAgICBjb25zdCBpc0dvb2QgPSByLmNvcnJlY3Q7XG4gICAgICBjb25zdCBzdGFtcFNyYyA9XG4gICAgICAgIHIudmVyZGljdCA9PT0gJ3ZlcmlmeScgJiYgaXNHb29kXG4gICAgICAgICAgPyAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfdmVyaWZpZWQucG5nJ1xuICAgICAgICAgIDogJ2Fzc2V0cy9zcHJpdGVzL2JhZGdlX3JlamVjdGVkLnBuZyc7XG4gICAgICBjb25zdCB0aXRsZVRleHQgPSBpc0dvb2RcbiAgICAgICAgPyByLnZlcmRpY3QgPT09ICd2ZXJpZnknXG4gICAgICAgICAgPyAnVmVyaWZpZWQgJiBQdWJsaXNoZWQhJ1xuICAgICAgICAgIDogJ0Rpc2luZm9ybWF0aW9uIEJsb2NrZWQhJ1xuICAgICAgICA6IHIucmV0cmFjdGlvblBlbmFsdHlcbiAgICAgICAgICA/ICdSRVRSQUNUSU9OIFBFTkFMVFkhJ1xuICAgICAgICAgIDogJ0NyZWRpYmxlIFN0b3J5IEtpbGxlZCEnO1xuICAgICAgY29uc3Qga2lja2VyQ29sb3IgPSBpc0dvb2QgPyAnIzZlZTdiNycgOiAnI2ZjYTVhNSc7XG4gICAgICBjb25zdCBuZXh0TGFiZWwgPVxuICAgICAgICB0aGlzLnRydXN0IDw9IDBcbiAgICAgICAgICA/ICdWaWV3IEZpbmFsIE5vdGljZSdcbiAgICAgICAgICA6IHRoaXMuY2FzZUluZGV4ICsgMSA+PSBDQVNFUy5sZW5ndGhcbiAgICAgICAgICAgID8gJ0ZpbmlzaCBTaGlmdCBSZXBvcnQnXG4gICAgICAgICAgICA6IGBOZXh0IENhc2UgKCR7dGhpcy5jYXNlSW5kZXggKyAyfS8ke0NBU0VTLmxlbmd0aH0pYDtcblxuICAgICAgbW9kYWxIdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCAke2lzR29vZCA/ICdnb29kJyA6ICdiYWQnfVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRvcFwiPlxuICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtc3RhbXBcIiBzcmM9XCIke3N0YW1wU3JjfVwiIGFsdD1cIlZlcmRpY3QgU3RhbXBcIiAvPlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIiBzdHlsZT1cImNvbG9yOiR7a2lja2VyQ29sb3J9O1wiPkNhc2UgJHtyLmNhc2VOdW1iZXJ9IEVkaXRvcmlhbCBSZXZpZXc8L2Rpdj5cbiAgICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7dGl0bGVUZXh0fTwvaDI+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1zdHJpcFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jZWxsXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2VsbC1sYWJlbFwiPlRydXN0IENoYW5nZTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGwtdmFsXCIgc3R5bGU9XCJjb2xvcjoke3IudHJ1c3REZWx0YSA+PSAwID8gJyMzNGQzOTknIDogJyNmODcxNzEnfTtcIj4ke3IudHJ1c3REZWx0YSA+PSAwID8gJysnIDogJyd9JHtyLnRydXN0RGVsdGF9JTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2VsbFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGwtbGFiZWxcIj5DbHVlcyBMb2dnZWQ8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jZWxsLXZhbFwiPiR7ci5jbHVlc0ZvdW5kfS8ke3IudG90YWxDbHVlc308L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGxcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jZWxsLWxhYmVsXCI+Q2FzZSBTY29yZTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGwtdmFsXCI+KyR7ci5zY29yZUVhcm5lZH08L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTQuNXB4O2NvbG9yOiNmOGZhZmM7Zm9udC13ZWlnaHQ6NjAwO1wiPiR7ZXNjYXBlSHRtbChjLmRlYnJpZWZTdW1tYXJ5KX08L2Rpdj5cbiAgICAgICAgICAgIDx1bCBjbGFzcz1cImRlYnJpZWYtbGlzdFwiPlxuICAgICAgICAgICAgICAke2MuZGVicmllZkJ1bGxldHMubWFwKChiKSA9PiBgPGxpPiR7ZXNjYXBlSHRtbChiKX08L2xpPmApLmpvaW4oJycpfVxuICAgICAgICAgICAgPC91bD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLW5leHQtY2FzZVwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj4ke25leHRMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSBlbHNlIGlmICh0aGlzLnVpU2NyZWVuID09PSAndmljdG9yeScgfHwgdGhpcy51aVNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgY29uc3Qgd29uID0gdGhpcy51aVNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgY29uc3Qgc29sdmVkQ291bnQgPSB0aGlzLnNoaWZ0UmVzdWx0cy5maWx0ZXIoKHgpID0+IHguY29ycmVjdCkubGVuZ3RoO1xuICAgICAgY29uc3QgcmV0cmFjdGlvbnMgPSB0aGlzLnNoaWZ0UmVzdWx0cy5maWx0ZXIoKHgpID0+IHgucmV0cmFjdGlvblBlbmFsdHkpLmxlbmd0aDtcbiAgICAgIG1vZGFsSHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgJHt3b24gPyAnZ29vZCcgOiAnYmFkJ31cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10b3BcIj5cbiAgICAgICAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLXN0YW1wXCIgc3JjPVwiJHt3b24gPyAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfdmVyaWZpZWQucG5nJyA6ICdhc3NldHMvc3ByaXRlcy9iYWRnZV9yZWplY3RlZC5wbmcnfVwiIGFsdD1cIlNoaWZ0IFNlYWxcIiAvPlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIiBzdHlsZT1cImNvbG9yOiR7d29uID8gJyM2ZWU3YjcnIDogJyNmY2E1YTUnfTtcIj4ke3dvbiA/ICdTaGlmdCBDb21wbGV0ZScgOiAnUmVhZGVyc2hpcCBUcnVzdCBEZXBsZXRlZCd9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3dvbiA/ICdOZXdzcm9vbSBEZXNrIENsZWFyZWQhJyA6ICdFZGl0b3JpYWwgRGVzayBTdXNwZW5kZWQnfTwvaDI+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1zdHJpcFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jZWxsXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2VsbC1sYWJlbFwiPkZpbmFsIFRydXN0PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2VsbC12YWxcIiBzdHlsZT1cImNvbG9yOiR7dHJ1c3RDb2xvcn07XCI+JHt0aGlzLnRydXN0fSU8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGxcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jZWxsLWxhYmVsXCI+QWNjdXJhdGUgQ2FsbHM8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jZWxsLXZhbFwiPiR7c29sdmVkQ291bnR9LyR7dGhpcy5zaGlmdFJlc3VsdHMubGVuZ3RofTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2VsbFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGwtbGFiZWxcIj5Ub3RhbCBTY29yZTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNlbGwtdmFsXCI+JHt0aGlzLnNjb3JlfTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHAgc3R5bGU9XCJtYXJnaW46MDtmb250LXNpemU6MTQuNXB4O2NvbG9yOiNjYmQ1ZTE7bGluZS1oZWlnaHQ6MS41O1wiPlxuICAgICAgICAgICAgICBSYW5rIEVhcm5lZDogPHN0cm9uZyBzdHlsZT1cImNvbG9yOiNmZmY7XCI+JHt0aGlzLmdldFJhbmtMYWJlbCgpfTwvc3Ryb25nPiR7cmV0cmFjdGlvbnMgPiAwID8gYCBcdTIwMjIgUmV0cmFjdGlvbnMgSXNzdWVkOiAke3JldHJhY3Rpb25zfWAgOiAnIFx1MjAyMiBaZXJvIFJldHJhY3Rpb25zISd9LlxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tcmVzdGFydC1zaGlmdFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5QbGF5IE5ldyBTaGlmdDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIndvcmtzdGF0aW9uXCI+XG4gICAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtYmFyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1icmFuZFwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cImh1ZC1icmFuZC1pY29uXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfdmVyaWZpZWQucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtdGl0bGVcIj5Tb3VyY2UgU2xldXRoPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNhc2UtcGlsbFwiPkNhc2UgJHtjLmNhc2VOdW1iZXJ9LyR7Q0FTRVMubGVuZ3RofSBcdTIwMjIgJHtjLmRpZmZpY3VsdHl9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1ldGVyc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRydXN0LWJveFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldGVyLWxhYmVsXCI+UmVhZGVyc2hpcCBUcnVzdDwvc3Bhbj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRydXN0LXRyYWNrXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRydXN0LWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7dGhpcy50cnVzdH0lO2JhY2tncm91bmQ6JHt0cnVzdENvbG9yfTtcIj48L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXN0YXQtdmFsXCI+JHt0aGlzLnRydXN0fSU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cnVzdC1ib3hcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRlci1sYWJlbFwiPlNjb3JlPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGF0LXZhbFwiPiR7dGhpcy5zY29yZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLW11dGVcIiBjbGFzcz1cImJ0bi1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBTb3VuZFwiPiR7dGhpcy5zb3VuZC5pc011dGVkKCkgPyAnQVVESU8gT0ZGJyA6ICdBVURJTyBPTid9PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvaGVhZGVyPlxuXG4gICAgICAgICR7Ym90QmFubmVySHRtbH1cblxuICAgICAgICA8bWFpbiBjbGFzcz1cImRlc2stZ3JpZFwiPlxuICAgICAgICAgIDxzZWN0aW9uIGNsYXNzPVwiYnJvd3Nlci13aW5kb3dcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0YWItc3RyaXBcIiByb2xlPVwidGFibGlzdFwiPlxuICAgICAgICAgICAgICAke3RhYkJ1dHRvbnNIdG1sfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYWRkcmVzcy1iYXJcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInVybC1waWxsICR7dXJsSXNTdXNwaWNpb3VzID8gJ3N1c3BpY2lvdXMgc3VzcGljaW91cy1ob3ZlcicgOiAnJ31cIiBkYXRhLXN1c3BpY2lvdXM9XCIke3VybElzU3VzcGljaW91cyA/ICcxJyA6ICcwJ31cIiB0aXRsZT1cIiR7ZXNjYXBlSHRtbChpc1dpcmUgPyAnVmVyaWZpZWQgaW5kZXBlbmRlbnQgbmV3cyB3aXJlLicgOiBjLmRvbWFpblRvb2x0aXApfVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiY29sb3I6JHt1cmxJc1N1c3BpY2lvdXMgPyAnI2ZiYmYyNCcgOiAnIzM0ZDM5OSd9O2ZvbnQtd2VpZ2h0OjcwMDtcIj4ke3VybElzU3VzcGljaW91cyA/ICdbIV0nIDogJ1tIVFRQU10nfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvbWFpbi1ob3N0XCI+JHtlc2NhcGVIdG1sKHNob3duRG9tYWluKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkb21haW4tcGF0aFwiPiR7ZXNjYXBlSHRtbChzaG93blBhdGgpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZG9tYWluLXNpZ25hbC1jaGlwICR7dXJsSXNTdXNwaWNpb3VzID8gJ3dhcm4nIDogJ2NsZWFuJ31cIj5cbiAgICAgICAgICAgICAgICAke3VybElzU3VzcGljaW91cyA/ICdTVEFUSUMgU0lHTkFMJyA6ICdWRVJJRklFRCBXSVJFJ31cbiAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnJvd3Nlci12aWV3cG9ydCAke2lzV2lyZSA/ICd3aXJlLW1vZGUnIDogJyd9XCI+XG4gICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJUYWJDb250ZW50KGMpfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICAgICAgPGFzaWRlIGNsYXNzPVwibGVkZ2VyLXBhbmVsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVkZ2VyLWhlYWRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZGdlci10aXRsZVwiPkV2aWRlbmNlIExlZGdlcjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZS1jb3VudGVyXCI+JHt0aGlzLmluc3BlY3RlZENsdWVzLnNpemV9LyR7Yy5jbHVlcy5sZW5ndGh9IENsdWVzPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNyZWQtYm94XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjcmVkLXJvd1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWV0ZXItbGFiZWxcIj5DcmVkaWJpbGl0eSBHYXVnZTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNyZWQtdmFsXCIgc3R5bGU9XCJjb2xvcjoke2NyZWRDb2xvcn07XCI+JHtjcmVkfSU8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3JlZC1iYXJcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3JlZC1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke2NyZWR9JTtiYWNrZ3JvdW5kOiR7Y3JlZENvbG9yfTtcIj48L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsdWUtbGlzdFwiPlxuICAgICAgICAgICAgICAke2xvZ2dlZENsdWVzSHRtbH1cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidmVyZGljdC1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLXZlcmlmeVwiIGNsYXNzPVwiYnRuLXZlcmRpY3QgYnRuLXZlcmlmeVwiPlxuICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfdmVyaWZpZWQucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgICAgICA8c3Bhbj5WZXJpZnkgJmFtcDsgUHVibGlzaDwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLXJlamVjdFwiIGNsYXNzPVwiYnRuLXZlcmRpY3QgYnRuLXJlamVjdFwiPlxuICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfcmVqZWN0ZWQucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgICAgICA8c3Bhbj5SZWplY3QgRGlzaW5mbzwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2FzaWRlPlxuICAgICAgICA8L21haW4+XG4gICAgICA8L2Rpdj5cbiAgICAgICR7bW9kYWxIdG1sfVxuICAgIGA7XG5cbiAgICB0aGlzLmF0dGFjaFdvcmtzdGF0aW9uTGlzdGVuZXJzKCk7XG4gIH1cblxuICBwcml2YXRlIGF0dGFjaFdvcmtzdGF0aW9uTGlzdGVuZXJzKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1xdWFyYW50aW5lJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5xdWFyYW50aW5lQm90cygpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12ZXJpZnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN1Ym1pdFZlcmRpY3QoJ3ZlcmlmeScpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZWplY3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN1Ym1pdFZlcmRpY3QoJ3JlamVjdCcpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWNhc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm5leHRDYXNlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQtc2hpZnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtdGFiXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0YWIgPSBidG4uZGF0YXNldC50YWIgYXMgVGFiSWQgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh0YWIpIHRoaXMuc2VsZWN0VGFiKHRhYik7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtY2x1ZS1pZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY2x1ZUlkID0gYnRuLmRhdGFzZXQuY2x1ZUlkO1xuICAgICAgICBpZiAoY2x1ZUlkKSB0aGlzLmluc3BlY3RDbHVlKGNsdWVJZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFN1c3BpY2lvdXMgZG9tYWluIGhvdmVyL3RhcCBsb3ctZnJlcXVlbmN5IHN0YXRpYyBjcmFja2xlIGh1bVxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtc3VzcGljaW91cz1cIjFcIl0nKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmVudGVyJywgKCkgPT4ge1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdzdGF0aWMtYWN0aXZlJyk7XG4gICAgICAgIHRoaXMuZGVza0NhbnZhcy5zZXRTdGF0aWNIb3Zlcih0cnVlKTtcbiAgICAgICAgdGhpcy5zb3VuZC5zdGFydFN0YXRpY0h1bSgpO1xuICAgICAgfSk7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ3N0YXRpYy1hY3RpdmUnKTtcbiAgICAgICAgdGhpcy5kZXNrQ2FudmFzLnNldFN0YXRpY0hvdmVyKGZhbHNlKTtcbiAgICAgICAgdGhpcy5zb3VuZC5zdG9wU3RhdGljSHVtKCk7XG4gICAgICB9KTtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdzdGF0aWMtYWN0aXZlJyk7XG4gICAgICAgIHRoaXMuZGVza0NhbnZhcy5zZXRTdGF0aWNIb3Zlcih0cnVlKTtcbiAgICAgICAgdGhpcy5zb3VuZC5wdWxzZVN0YXRpY0h1bSg1MjApO1xuICAgICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgZWwuY2xhc3NMaXN0LnJlbW92ZSgnc3RhdGljLWFjdGl2ZScpO1xuICAgICAgICAgIHRoaXMuZGVza0NhbnZhcy5zZXRTdGF0aWNIb3ZlcihmYWxzZSk7XG4gICAgICAgIH0sIDUyMCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxufVxuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgbmV3IFNvdXJjZVNsZXV0aEdhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FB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
