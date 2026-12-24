import type { ChapterData } from '../types';

export const CHAPTERS: ChapterData[] = [
  {
    id: 'ch1_reservoir',
    number: 1,
    title: 'The Reservoir Anomaly',
    subtitle: 'Hillcrest Basin Water Clarity Crisis',
    departments: 'Water & Power + Environmental Science',
    focusWords: ['analyze', 'corroborate', 'ambiguous', 'mitigate'],
    leadCharacterId: 'vance',
    partnerCharacterId: 'lin',
    briefingSummary:
      'Overnight turbidity spikes at Hillcrest Reservoir have triggered alarms. Coordinate Director Vance and Dr. Lin before a false boil-water panic hits the city.',
    upgrade: {
      id: 'upg_bio_filtration',
      name: 'Hillcrest Smart Bio-Filtration Array',
      departmentTag: 'WATER & ENV. SCIENCE',
      description: 'Real-time mineral sensors and automated sediment curtains now protect New Veridia’s drinking water.',
      mapX: 0.11,
      mapY: 0.37,
    },
    memos: [
      {
        id: 'm1_1',
        code: 'NV-WP-104',
        timestamp: '06:40 AM',
        senderId: 'vance',
        recipientId: 'lin',
        subject: 'Cloudy readings at North Intake — need lab verification',
        urgency: 'URGENT',
        incomingBriefing: [
          'Fellow, our intake gauges jumped at 05:30 AM. The first sensor readout points to harmless hillside clay, not industrial runoff, but we have not run a full lab test yet.',
          'Draft a memo to Dr. Lin asking Environmental Science to study the bottle samples in detail while making clear our dawn reading is only an early first step.',
        ],
        draftTemplate:
          'Dr. Lin — Water & Power requests that your lab {{slot0}} the three intake samples from Hillcrest Basin immediately. Please treat our 05:30 AM clay reading as {{slot1}} until your chemical breakdown is complete.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'analyze',
            contextHint: 'Verb: examine the water samples carefully in detail',
          },
          {
            id: 'slot1',
            correctWordId: 'preliminary',
            contextHint: 'Adjective: early initial step before final lab results',
          },
        ],
        wordBankIds: ['analyze', 'preliminary', 'mitigate', 'ambiguous', 'escalate'],
        successHeadline: 'Lab Bench Activated — Samples Under Review',
        successReply:
          'Dr. Lin: "Clear and exact, Fellow. My team is running the spectrometer to analyze all three bottles now, and we have logged your dawn reading as preliminary so nobody jumps to premature conclusions."',
        successTakeaway:
          'Precise verbs and qualifiers (analyze + preliminary) let scientists act fast without treating an unverified hunch as final fact.',
        misunderstandings: {
          'slot0:mitigate': {
            replyHeadline: 'Dr. Lin Is Puzzled by Treatment Order',
            replyBody:
              'Dr. Lin: "Wait—you asked my lab to mitigate the samples? We cannot reduce harm inside three glass jars! Do you want us to examine them first?"',
            vocabInsight:
              '"Mitigate" means to make a harm or risk less severe. Before treating a problem, the lab needs to carefully examine the samples ("analyze").',
          },
          'slot0:escalate': {
            replyHeadline: 'False Emergency Sirens Almost Triggered',
            replyBody:
              'Dr. Lin: "Hold on! Asking us to escalate the intake samples sounds like we should raise a citywide emergency alert before we even test the water!"',
            vocabInsight:
              '"Escalate" means to increase intensity or alarm. Here, you want the lab to inspect and study the samples ("analyze").',
          },
          'slot1:ambiguous': {
            replyHeadline: 'Intake Gauges Flagged as Broken',
            replyBody:
              'Dr. Lin: "If the 05:30 AM reading is ambiguous, my crew assumes the gauge printed unreadable gibberish—so we almost discarded the baseline data!"',
            vocabInsight:
              '"Ambiguous" means unclear or having multiple meanings. The early reading was readable, just an early first step ("preliminary") before final confirmation.',
          },
          'slot1:mitigate': {
            replyHeadline: 'Grammar Mismatch at the Lab Desk',
            replyBody:
              'Dr. Lin: "Treat our reading as mitigate? That is a verb where we need an adjective describing an early, unconfirmed reading!"',
            vocabInsight:
              'Look at the grammar: "treat our reading as [adjective]." You need an adjective meaning early/initial ("preliminary").',
          },
        },
      },
      {
        id: 'm1_2',
        code: 'NV-ES-108',
        timestamp: '08:15 AM',
        senderId: 'lin',
        recipientId: 'vance',
        subject: 'Spectrometer confirms clay silt — check midnight valve log',
        urgency: 'PRIORITY',
        incomingBriefing: [
          'Good news: the water is non-toxic hillside silt washed down by last night’s rain. However, the midnight pump log says "Valve 4 adjusted—standard." Does that mean opened or throttled?',
          'Write back to Director Vance. Ask him to confirm our silt finding using his independent flow-meter records, and flag that the midnight log note is too unclear to interpret.',
        ],
        draftTemplate:
          'Director Vance — Could your engineers check the north flow-meter records to {{slot0}} Dr. Lin’s silt-runoff finding? Also, please clarify the midnight Valve 4 entry; its phrasing is {{slot1}} and could mean either opened or closed.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'corroborate',
            contextHint: 'Verb: confirm a finding with independent evidence',
          },
          {
            id: 'slot1',
            correctWordId: 'ambiguous',
            contextHint: 'Adjective: unclear or open to two interpretations',
          },
        ],
        wordBankIds: ['corroborate', 'ambiguous', 'catalyst', 'resilient', 'alleviate'],
        successHeadline: 'Flow Meters Confirm Silt — Valve Log Clarified',
        successReply:
          'Director Vance: "Smart catch. Our independent flow-meter spike corroborates Dr. Lin’s silt timeline to the minute, and the night operator confirmed Valve 4 was throttled halfway. No more guessing."',
        successTakeaway:
          'Using "corroborate" and "ambiguous" aligns two separate agencies around verified evidence and eliminates costly guesswork.',
        misunderstandings: {
          'slot0:alleviate': {
            replyHeadline: 'Vance Confused About Easing a Finding',
            replyBody:
              'Director Vance: "Alleviate Dr. Lin’s finding? How do I relieve pain on a lab report? I think you wanted our flow meters to back up her data!"',
            vocabInsight:
              '"Alleviate" means to ease crowding, pain, or pressure. To confirm another team’s result with independent records, use "corroborate."',
          },
          'slot0:catalyst': {
            replyHeadline: 'Noun Dropped Into a Verb Slot',
            replyBody:
              'Director Vance: "To catalyst a finding? My engineers stared at the memo for five minutes—we need an action verb telling us to confirm her report!"',
            vocabInsight:
              '"Catalyst" is a noun (a spark of change). After "to ___ Dr. Lin’s finding," you need the verb "corroborate."',
          },
          'slot1:resilient': {
            replyHeadline: 'Vance Thinks You Complimented the Bad Log',
            replyBody:
              'Director Vance: "Wait—you called the midnight note resilient? The night operator thought you were praising his writing and didn’t bother clarifying it!"',
            vocabInsight:
              '"Resilient" means strong and able to recover quickly. A note that could mean either "opened" or "closed" is "ambiguous."',
          },
        },
      },
      {
        id: 'm1_3',
        code: 'NV-JT-112',
        timestamp: '10:05 AM',
        senderId: 'vance',
        recipientId: 'lin',
        subject: 'Joint public advisory & temporary sediment baffle',
        urgency: 'CRITICAL',
        incomingBriefing: [
          'The afternoon rain forecast could wash more clay into Hillcrest Basin. We are deploying floating silt curtains to lessen the impact before water reaches the main pumps.',
          'Draft the final joint bulletin with Dr. Lin: explain how the curtains will reduce sediment damage and promise residents an open, honest hourly water dashboard.',
        ],
        draftTemplate:
          'Joint Civic Bulletin — Water & Power is installing silt baffles at Hillcrest Basin to {{slot0}} sediment buildup during today’s rain. Both departments will publish hourly clarity scores so our public reporting remains fully {{slot1}}.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'mitigate',
            contextHint: 'Verb: make the risk or buildup less severe',
          },
          {
            id: 'slot1',
            correctWordId: 'transparent',
            contextHint: 'Adjective: open, honest, and easy for the public to inspect',
          },
        ],
        wordBankIds: ['mitigate', 'transparent', 'corroborate', 'discrepancy', 'ambiguous'],
        successHeadline: 'Hillcrest Basin Stabilized — Public Trust Surges!',
        successReply:
          'Dr. Lin & Director Vance: "Outstanding dispatch! The baffles are actively mitigating runoff, and residents praised our transparent live dashboard. City Council just approved the Smart Bio-Filtration Array!"',
        successTakeaway:
          'Pairing "mitigate" with "transparent" reassures citizens with both concrete engineering action and honest communication.',
        misunderstandings: {
          'slot0:corroborate': {
            replyHeadline: 'Crews Waiting to Measure Instead of Block Silt',
            replyBody:
              'Director Vance: "Hold on—we are installing physical baffles to confirm sediment? We already proved it’s there! We need to reduce its impact."',
            vocabInsight:
              '"Corroborate" means to confirm evidence. To reduce the severity of damage or sediment buildup, use "mitigate."',
          },
          'slot1:ambiguous': {
            replyHeadline: 'Press Calls Out "Secretive" Bulletin',
            replyBody:
              'Dr. Lin: "Whoa! We cannot promise that our public reporting will remain ambiguous—citizens will think we are hiding something on purpose!"',
            vocabInsight:
              '"Ambiguous" means unclear. Public trust depends on open, honest reporting—the exact meaning of "transparent."',
          },
          'slot1:discrepancy': {
            replyHeadline: 'Grammar & Meaning Clash in Public Notice',
            replyBody:
              'Dr. Lin: "Remaining fully discrepancy? That is a noun meaning a mismatch—definitely not the calm, open assurance residents expect!"',
            vocabInsight:
              '"Discrepancy" is a noun for a mismatch. After "remains fully," you need the adjective "transparent."',
          },
        },
      },
    ],
  },
  {
    id: 'ch2_transit',
    number: 2,
    title: 'The Transit Gridlock',
    subtitle: 'Riverfront Rail & Gazette Inquiry',
    departments: 'Transit Authority + City Gazette',
    focusWords: ['catalyst', 'resilient', 'alleviate', 'discrepancy'],
    leadCharacterId: 'okafor',
    partnerCharacterId: 'morales',
    briefingSummary:
      'A dawn signal fault snarled New Veridia’s elevated riverfront rail. Bridge the gap between Commissioner Okafor’s transit crews and Editor Morales’s investigative newsroom.',
    upgrade: {
      id: 'upg_express_rail',
      name: 'Adaptive Signal & Express Rail Loop',
      departmentTag: 'TRANSIT & PRESS',
      description: 'Self-healing signal relays and live commuter boards keep Riverfront Rail punctual in any weather.',
      mapX: 0.49,
      mapY: 0.56,
    },
    memos: [
      {
        id: 'm2_1',
        code: 'NV-TA-201',
        timestamp: '07:50 AM',
        senderId: 'okafor',
        recipientId: 'morales',
        subject: 'Re: Why did the whole riverfront rail freeze at 7:10?',
        urgency: 'URGENT',
        incomingBriefing: [
          'Editor Morales is on deadline. A single blown relay at Pier 3 sparked the entire chain reaction of train delays—and commuters are furious because the mobile app says "4 min" while station boards show "18 min."',
          'Send her a crisp briefing naming the blown relay as the spark of the gridlock and acknowledging the mismatch between the app and station clocks.',
        ],
        draftTemplate:
          'Editor Morales — A single Pier 3 relay failure acted as the {{slot0}} for this morning’s rail delays. We are also fixing the clock {{slot1}} between our commuter app and station displays.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'catalyst',
            contextHint: 'Noun: the trigger or spark that set off a chain reaction',
          },
          {
            id: 'slot1',
            correctWordId: 'discrepancy',
            contextHint: 'Noun: an unexpected mismatch between two figures or clocks',
          },
        ],
        wordBankIds: ['catalyst', 'discrepancy', 'resilient', 'mitigate', 'consensus'],
        successHeadline: 'Gazette Prints Accurate Morning Explainer',
        successReply:
          'Editor Morales: "Finally, a straight answer from City Hall! Framing the Pier 3 relay as the catalyst and owning up to the clock discrepancy gives commuters the real story—running this on page one."',
        successTakeaway:
          'Accurate nouns ("catalyst" and "discrepancy") pinpoint both root cause and data errors in a single sentence.',
        misunderstandings: {
          'slot0:consensus': {
            replyHeadline: 'Morales Suspects Transit Agreed to Delay Trains',
            replyBody:
              'Editor Morales: "A relay failure acted as the consensus for delays? Did the trains vote to stop moving? I need the word for what triggered the chain reaction!"',
            vocabInsight:
              '"Consensus" means group agreement. The spark that triggers a rapid chain of events is a "catalyst."',
          },
          'slot1:resilient': {
            replyHeadline: 'Headline Confusion Over Clock Mismatch',
            replyBody:
              'Editor Morales: "Fixing the clock resilient? That is an adjective, and our readers are asking about the 14-minute mismatch between the app and the platform!"',
            vocabInsight:
              'You need a noun describing an unexpected difference between two records or displays: "discrepancy."',
          },
          'slot1:consensus': {
            replyHeadline: 'No One Agrees on What Time the Train Arrives',
            replyBody:
              'Editor Morales: "You called the 14-minute gap a clock consensus? If both clocks agreed, commuters wouldn’t be stranded!"',
            vocabInsight:
              '"Consensus" means agreement—the exact opposite of a mismatch ("discrepancy").',
          },
        },
      },
      {
        id: 'm2_2',
        code: 'NV-CG-207',
        timestamp: '11:20 AM',
        senderId: 'morales',
        recipientId: 'okafor',
        subject: 'Proof needed: Are shuttle buses actually clearing platforms?',
        urgency: 'PRIORITY',
        incomingBriefing: [
          'My reporters see express shuttle buses rolling past Central Station, and your office says wait times dropped by half—but I cannot print that claim without hard boarding counts.',
          'Reply to Editor Morales: offer the live turnstile logs to back up your claim with proof, and note how the shuttles ease peak-hour platform crowding.',
        ],
        draftTemplate:
          'Editor Morales — We have attached hourly turnstile logs to {{slot0}} our report that average waits fell by 48%. Twenty extra express shuttles will stay active through evening rush to {{slot1}} platform crowding.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'substantiate',
            contextHint: 'Verb: back up a claim using concrete evidence or records',
          },
          {
            id: 'slot1',
            correctWordId: 'alleviate',
            contextHint: 'Verb: ease or relieve heavy crowding or pressure',
          },
        ],
        wordBankIds: ['substantiate', 'alleviate', 'escalate', 'ambiguous', 'catalyst'],
        successHeadline: 'Gazette Verifies Turnstile Logs — Commuters Informed',
        successReply:
          'Editor Morales: "Solid numbers—those turnstile logs substantiate your 48% drop cleanly. We are publishing the express shuttle map so riders know how the extra buses alleviate the rush."',
        successTakeaway:
          'In journalism and civic policy, "substantiate" proves claims with data while "alleviate" describes easing immediate strain.',
        misunderstandings: {
          'slot0:escalate': {
            replyHeadline: 'Morales Raises an Eyebrow at Your Tone',
            replyBody:
              'Editor Morales: "You sent turnstile logs to escalate your report? Are we starting a feud, or are you trying to prove your numbers with hard evidence?"',
            vocabInsight:
              '"Escalate" means to intensify a conflict or alarm. To prove a claim with records, use "substantiate."',
          },
          'slot1:escalate': {
            replyHeadline: 'Shuttle Drivers Told to Crowd the Platform?!',
            replyBody:
              'Commissioner Okafor: "Whoa, Fellow! We definitely do NOT want extra shuttles to escalate platform crowding—we are trying to relieve it!"',
            vocabInsight:
              '"Escalate" means to make something grow worse. To ease crowding or pressure, use "alleviate."',
          },
          'slot0:alleviate': {
            replyHeadline: 'Logs Cannot Comfort a Report',
            replyBody:
              'Editor Morales: "Alleviate our report? My newsroom doesn’t need soothing—we need concrete proof backing up your 48% statistic!"',
            vocabInsight:
              '"Alleviate" means to ease crowding or burden; "substantiate" means to prove a claim with evidence.',
          },
        },
      },
      {
        id: 'm2_3',
        code: 'NV-TA-215',
        timestamp: '03:10 PM',
        senderId: 'okafor',
        recipientId: 'morales',
        subject: 'Corridor Modernization Compact — Budget & Weather-Proofing',
        urgency: 'CRITICAL',
        incomingBriefing: [
          'The Budget Committee will fund backup relays along the entire riverfront viaduct, provided we show the plan is realistic for this quarter’s budget and keeps trains recovering fast from future storms.',
          'Draft the compact summary for both Transit Authority and the Gazette editorial board.',
        ],
        draftTemplate:
          'Corridor Compact — Installing dual-path signal relays will make the Riverfront Rail line far more {{slot0}} during coastal storms. Because we can reuse existing bridge conduits, the upgrade is fully {{slot1}} within this quarter’s budget.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'resilient',
            contextHint: 'Adjective: able to withstand disruption and recover quickly',
          },
          {
            id: 'slot1',
            correctWordId: 'feasible',
            contextHint: 'Adjective: practical and achievable with available budget and time',
          },
        ],
        wordBankIds: ['resilient', 'feasible', 'discrepancy', 'preliminary', 'alleviate'],
        successHeadline: 'Modernization Compact Ratified — Express Loop Funded!',
        successReply:
          'Commissioner Okafor: "Brilliant drafting! The Gazette endorsed the plan, Budget signed off on its feasible timeline, and our resilient new Adaptive Signal Loop goes live tonight!"',
        successTakeaway:
          '"Resilient" captures long-term strength under stress, while "feasible" assures stakeholders a plan can actually be built.',
        misunderstandings: {
          'slot0:preliminary': {
            replyHeadline: 'Editorial Board Questions Half-Finished Rail',
            replyBody:
              'Editor Morales: "Making the rail line far more preliminary during storms? That makes it sound unfinished rather than tough and storm-ready!"',
            vocabInsight:
              '"Preliminary" means early/initial. Infrastructure built to endure and bounce back from storms is "resilient."',
          },
          'slot1:preliminary': {
            replyHeadline: 'Budget Committee Delays Vote Until Next Year',
            replyBody:
              'Commissioner Okafor: "Calling the upgrade preliminary within this quarter’s budget made the committee think we aren’t ready to build yet!"',
            vocabInsight:
              '"Preliminary" suggests an early draft. To show a plan is practical and doable right now, use "feasible."',
          },
          'slot1:discrepancy': {
            replyHeadline: 'Auditors Swarm the Transit Budget',
            replyBody:
              'Commissioner Okafor: "Wait—saying the upgrade is fully discrepancy in the budget just triggered a surprise audit! We meant practical and achievable!"',
            vocabInsight:
              '"Discrepancy" is a noun meaning a mismatch. The adjective for practical and achievable is "feasible."',
          },
        },
      },
    ],
  },
  {
    id: 'ch3_coastal',
    number: 3,
    title: 'The Coastal Surge',
    subtitle: 'Harbor Treaty & Emergency Dispatch',
    departments: "Emergency Operations + Mayor's Office",
    focusWords: ['analyze', 'corroborate', 'ambiguous', 'mitigate', 'catalyst', 'resilient'],
    leadCharacterId: 'novak',
    partnerCharacterId: 'castillo',
    briefingSummary:
      'An autumn king tide is surging toward New Veridia Harbor. Synthesize every Tier-2 mastery word to coordinate Chief Novak and Mayor Castillo in a high-stakes coastal treaty.',
    upgrade: {
      id: 'upg_surge_gate',
      name: 'Harbor Surge Gate & Early-Warning Beacon',
      departmentTag: 'EMERGENCY & MAYOR',
      description: 'Automated tidal gates and synchronized lighthouse beacons shield New Veridia’s waterfront.',
      mapX: 0.88,
      mapY: 0.45,
    },
    memos: [
      {
        id: 'm3_1',
        code: 'NV-EO-302',
        timestamp: '05:15 PM',
        senderId: 'novak',
        recipientId: 'castillo',
        subject: 'Outer buoy spike — verify before sealing harbor gates',
        urgency: 'URGENT',
        incomingBriefing: [
          'Mayor Castillo needs a rapid status brief before activating emergency powers. Outer Buoy 7 recorded a two-meter swell, and our meteorologists are studying the wave models right now.',
          'Draft Chief Novak’s dispatch: explain that Emergency Ops will examine the wave models closely and confirm the buoy spike with independent lighthouse radar.',
        ],
        draftTemplate:
          'Mayor Castillo — Emergency Operations will {{slot0}} the incoming storm-surge wave models over the next twenty minutes. Simultaneously, our harbor station is checking coastal radar to {{slot1}} Buoy 7’s two-meter reading.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'analyze',
            contextHint: 'Verb: examine the storm-surge models systematically',
          },
          {
            id: 'slot1',
            correctWordId: 'corroborate',
            contextHint: 'Verb: confirm Buoy 7’s reading with independent radar',
          },
        ],
        wordBankIds: ['analyze', 'corroborate', 'ambiguous', 'alleviate', 'catalyst'],
        successHeadline: 'Dual-Source Surge Warning Verified',
        successReply:
          'Mayor Castillo: "Text-book interagency precision, Fellow. Your team analyzed the models and corroborated Buoy 7 with lighthouse radar—we have solid grounds to act immediately."',
        successTakeaway:
          'Combining "analyze" (deep inspection) and "corroborate" (independent verification) is the gold standard for emergency decision-making.',
        misunderstandings: {
          'slot0:alleviate': {
            replyHeadline: 'Mayor Wonders How to Soothe a Wave Model',
            replyBody:
              'Mayor Castillo: "Chief Novak is going to alleviate the wave models? We cannot calm a computer simulation—we need to examine it carefully!"',
            vocabInsight:
              '"Alleviate" means to ease pain or crowding. Studying complex models in detail is "analyze."',
          },
          'slot1:ambiguous': {
            replyHeadline: 'Radar Crew Told to Make Readings Unclear',
            replyBody:
              'Chief Novak: "Checking radar to ambiguous Buoy 7’s reading? Not only is that an adjective, we need the exact opposite—independent confirmation!"',
            vocabInsight:
              'You need a verb meaning to confirm with a second independent source: "corroborate."',
          },
          'slot1:alleviate': {
            replyHeadline: 'Radar Cannot Lower the Tide',
            replyBody:
              'Chief Novak: "If radar could alleviate a two-meter tide, my job would be easy! We are using radar to confirm Buoy 7’s measurement."',
            vocabInsight:
              'Radar verifies data—it "corroborates" the buoy reading rather than relieving it.',
          },
        },
      },
      {
        id: 'm3_2',
        code: 'NV-MO-309',
        timestamp: '06:05 PM',
        senderId: 'castillo',
        recipientId: 'novak',
        subject: 'Dockside evacuation leaflet — wording risk!',
        urgency: 'CRITICAL',
        incomingBriefing: [
          'The first draft of the dockside alert says "move inland past the old bridge"—but there are TWO bridges on the riverfront! Residents could walk straight into low-lying flood streets.',
          'Send an urgent revision directive to Chief Novak: flag the confusing wording and explain that rapid flood-wall deployment will lessen damage along the lower pier.',
        ],
        draftTemplate:
          'Chief Novak — Please rewrite the dockside leaflet immediately; "past the old bridge" is dangerously {{slot0}} because residents may pick the wrong crossing. Meanwhile, deploy portable flood walls to {{slot1}} water damage along Lower Pier.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'ambiguous',
            contextHint: 'Adjective: unclear wording open to two dangerous meanings',
          },
          {
            id: 'slot1',
            correctWordId: 'mitigate',
            contextHint: 'Verb: reduce the severity of flood damage',
          },
        ],
        wordBankIds: ['ambiguous', 'mitigate', 'resilient', 'discrepancy', 'substantiate'],
        successHeadline: 'Clear Street Boundaries Issued — Flood Walls Locked In',
        successReply:
          'Chief Novak: "Caught just in time! Removing that ambiguous bridge phrase sent every dockside block to high ground, and our flood walls are already mitigating the crest at Lower Pier."',
        successTakeaway:
          'Spotting "ambiguous" phrasing in emergencies saves lives, while "mitigate" directs crews to reduce physical harm.',
        misunderstandings: {
          'slot0:resilient': {
            replyHeadline: 'Confusing Leaflet Goes to Print Anyway',
            replyBody:
              'Chief Novak: "Calling the bridge phrase dangerously resilient made the print desk think it was sturdy wording—we need to tell them it’s unclear!"',
            vocabInsight:
              '"Resilient" means strong and quick to recover. Wording with two confusing meanings is "ambiguous."',
          },
          'slot1:substantiate': {
            replyHeadline: 'Engineers Measuring Flood Water Instead of Blocking It',
            replyBody:
              'Chief Novak: "Deploy portable flood walls to substantiate water damage? We don’t want to prove damage happened—we want to lessen it!"',
            vocabInsight:
              '"Substantiate" means to prove a claim. To reduce harm or damage, use "mitigate."',
          },
          'slot0:discrepancy': {
            replyHeadline: 'Adjective Needed for Phrase Warning',
            replyBody:
              'Chief Novak: "Dangerously discrepancy? That is a noun—tell my print team the phrasing is unclear with the exact adjective!"',
            vocabInsight:
              'After "dangerously," you need the adjective "ambiguous" (unclear / open to multiple meanings).',
          },
        },
      },
      {
        id: 'm3_3',
        code: 'NV-TR-320',
        timestamp: '08:40 PM',
        senderId: 'castillo',
        recipientId: 'novak',
        subject: 'Final Signing: The New Veridia Harbor Resilience Treaty',
        urgency: 'CRITICAL',
        incomingBriefing: [
          'The surge peaked cleanly against the flood walls with zero injuries. All six department heads are gathered at the treaty table to turn tonight’s close call into permanent coastal protection.',
          'Draft the opening clause of the Harbor Treaty: frame tonight’s storm as the spark for lasting citywide unity, and dedicate New Veridia to building infrastructure strong enough to rebound from future storms.',
        ],
        draftTemplate:
          'Harbor Resilience Treaty — Let tonight’s coastal surge serve as the {{slot0}} for permanent cooperation across every city department. Together, we commit to a more {{slot1}} New Veridia—ready to withstand and recover from any storm ahead.',
        slots: [
          {
            id: 'slot0',
            correctWordId: 'catalyst',
            contextHint: 'Noun: a turning-point spark that drives lasting positive change',
          },
          {
            id: 'slot1',
            correctWordId: 'resilient',
            contextHint: 'Adjective: able to withstand shock and bounce back stronger',
          },
        ],
        wordBankIds: ['catalyst', 'resilient', 'ambiguous', 'escalate', 'preliminary'],
        successHeadline: 'Harbor Resilience Treaty Signed — New Veridia Upgraded!',
        successReply:
          'Mayor Castillo & Chief Novak: "History made, Fellow! Every department signed your treaty without a single edit. The Harbor Surge Gate & Early-Warning Beacon are officially online—New Veridia stands ready!"',
        successTakeaway:
          'You mastered every core Tier-2 academic word in live civic context—turning clear language into real-world diplomacy and resilience.',
        misunderstandings: {
          'slot0:escalate': {
            replyHeadline: 'Treaty Table Groans at Grammar Slip',
            replyBody:
              'Mayor Castillo: "Serve as the escalate for cooperation? We need a stirring noun for an event that sparks lasting transformation!"',
            vocabInsight:
              '"Escalate" is a verb meaning to intensify. The noun for a spark of lasting change is "catalyst."',
          },
          'slot1:ambiguous': {
            replyHeadline: 'Delegates Refuse to Sign a Vague Treaty',
            replyBody:
              'Mayor Castillo: "A more ambiguous New Veridia? Nobody wants a confusing city—our treaty promises a city that bounces back strong!"',
            vocabInsight:
              '"Ambiguous" means unclear. A city built to withstand and recover from shocks is "resilient."',
          },
          'slot1:preliminary': {
            replyHeadline: 'Permanent Treaty Sounds Temporary',
            replyBody:
              'Chief Novak: "Committing to a more preliminary New Veridia sounds like we are still in rough-draft mode! Give us the word for enduring strength."',
            vocabInsight:
              '"Preliminary" means early/tentative. For lasting strength and fast recovery, use "resilient."',
          },
        },
      },
    ],
  },
];
