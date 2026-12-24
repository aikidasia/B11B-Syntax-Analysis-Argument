import type { DeskConfig, DeskId } from '../types';

export const DESK_ORDER: DeskId[] = ['literary', 'oped', 'syntax', 'citations'];

export const DESK_CONFIGS: Record<DeskId, DeskConfig> = {
  literary: {
    id: 'literary',
    shortLabel: 'LIT',
    name: 'Literary Desk',
    roleSubtitle: 'Close Reading & Literary Analysis',
    accentHex: '#D97706',
    accentInt: 0xd97706,
    spriteKey: 'desk_literary',
    articleKicker: 'FICTION SPOTLIGHT',
    articleHeadline: 'The Glass Tide',
    articleByline: 'By Maya Lin, Grade 8 Literary Contributor',
    spreadSlotTitle: 'Cover Feature — Literary Spotlight',
    spreadSlotBlurb: 'Original short fiction with close-reading notes on symbolism and theme.',
    spreadSummary:
      'Mara climbs the rain-slick breakwater to reset her grandfather’s stalled brass tide-clock—discovering that facing hard truths matters more than keeping fragile illusions intact.',
    paragraphs: [
      {
        segments: [
          {
            text: 'All autumn, the brass tide-clock above the kitchen sink had pointed to slack water. ',
          },
          {
            id: 'lit-1',
            text: 'Its single blued-steel hand rested stubbornly at noon even as October squalls rattled the harbor pilings, as though Grandfather had ordered the ocean itself to pause the afternoon he packed his sea chest.',
          },
        ],
      },
      {
        segments: [
          {
            text: 'When the radio warned of a king tide rolling into Heron Cove, Mara slid the rusted wrench into her raincoat pocket. Her older brother called from the porch that the harbor master would handle the seawall gates. ',
          },
          {
            id: 'lit-2',
            text: 'Yet Mara knew the tide-gauge at the end of the breakwater had been misreading by two feet since August—and nobody else had checked the ledger where Grandfather recorded the real high-water marks.',
          },
        ],
      },
      {
        segments: [
          {
            text: 'Spray stung her cheeks as she balanced along the wet granite blocks. ',
          },
          {
            id: 'lit-3',
            text: '“A broken dial feels kinder than a rising flood,” she muttered, wiping salt from the glass face, “until the water reaches the doorstep.”',
          },
          {
            text: ' With two sharp turns of the wrench, she freed the jammed gear. The needle swung forward with a bright metallic click, matching the dark swell surging below.',
          },
        ],
      },
    ],
    challenges: [
      {
        id: 'lit-q1',
        skillLabel: 'Symbolism & Figurative Language',
        focusSegmentId: 'lit-1',
        prompt:
          'In paragraph 1, what does the stalled brass tide-clock most strongly symbolize?',
        options: [
          'The family’s wish to freeze time and avoid confronting change after Grandfather left',
          'Grandfather’s lack of skill as a harbor carpenter and clockmaker',
          'The town’s excitement about the upcoming October fishing festival',
          'A scientific proof that ocean tides stop moving during autumn storms',
        ],
        correctIndex: 0,
        correctFeedback:
          'Spot on! The frozen needle mirrors the family’s emotional urge to pause life as it was before Grandfather departed, even while real storms gather outside.',
        wrongFeedback:
          'Re-read the highlighted clause: "as though Grandfather had ordered the ocean itself to pause the afternoon he packed his sea chest." Think about what a frozen clock represents emotionally.',
      },
      {
        id: 'lit-q2',
        skillLabel: 'Inferring Character Motivation',
        focusSegmentId: 'lit-2',
        prompt:
          'Why does Mara climb the slick breakwater despite her brother’s warning?',
        options: [
          'She wants to prove she is faster at climbing granite than her brother.',
          'She knows the harbor tide-gauge is inaccurate and feels responsible for reporting the true water level.',
          'She hopes to find Grandfather’s lost sea chest wedged between the rocks.',
          'She is trying to avoid listening to the weather forecast on the kitchen radio.',
        ],
        correctIndex: 1,
        correctFeedback:
          'Exactly right. Mara acts out of quiet civic responsibility because she alone knows the gauge is off by two feet.',
        wrongFeedback:
          'Check paragraph 2 closely—what specific knowledge does Mara have about the tide-gauge and Grandfather’s ledger?',
      },
      {
        id: 'lit-q3',
        skillLabel: 'Selecting Textual Evidence',
        focusSegmentId: 'lit-3',
        prompt:
          'Which line from the story best supports the claim that Mara chooses uncomfortable truth over comforting denial?',
        options: [
          '“All autumn, the brass tide-clock above the kitchen sink had pointed to slack water.”',
          '“Her older brother called from the porch that the harbor master would handle the seawall gates.”',
          '“‘A broken dial feels kinder than a rising flood,’ she muttered... ‘until the water reaches the doorstep.’”',
          '“Spray stung her cheeks as she balanced along the wet granite blocks.”',
        ],
        correctIndex: 2,
        correctFeedback:
          'Strong textual evidence! Mara explicitly contrasts the false comfort of a "broken dial" with the real danger of ignoring a rising flood.',
        wrongFeedback:
          'Look for dialogue or reflection where Mara directly compares comfort/denial against facing reality.',
      },
      {
        id: 'lit-q4',
        skillLabel: 'Central Theme',
        prompt:
          'Which statement best expresses the central theme of “The Glass Tide”?',
        options: [
          'Antique brass instruments should be replaced with digital sensors.',
          'Ignoring warning signs may feel comforting at first, but courage means facing reality before harm arrives.',
          'Older siblings rarely understand coastal weather patterns.',
          'Storms in Heron Cove are more dangerous in October than in winter.',
        ],
        correctIndex: 1,
        correctFeedback:
          'Approved! A universal theme captures the story’s deeper insight about courage and confronting uncomfortable truths.',
        wrongFeedback:
          'Remember: a central theme is a universal message about life or human nature, not just a literal plot detail.',
      },
    ],
  },

  oped: {
    id: 'oped',
    shortLabel: 'OP-ED',
    name: 'Op-Ed Audit Desk',
    roleSubtitle: 'Argument Analysis & Logical Fallacies',
    accentHex: '#E11D48',
    accentInt: 0xe11d48,
    spriteKey: 'desk_oped',
    articleKicker: 'VOICES & DEBATE',
    articleHeadline: "Hallways Aren't Scroll Zones",
    articleByline: 'By Devon Patel, Opinion Columnist (Draft Under Audit)',
    spreadSlotTitle: 'Voices & Debate — Op-Ed Column',
    spreadSlotBlurb: 'Audited student opinion piece with fallacy corrections and evidence notes.',
    spreadSummary:
      'A spirited campus argument for phone-free passing periods—now audited to remove strawman claims, ad hominem jabs, and false dilemmas.',
    paragraphs: [
      {
        segments: [
          {
            id: 'op-1',
            text: 'According to our school attendance office, hallway tardies rose by 18% during the first semester after bell-to-bell phone rules were relaxed.',
          },
          {
            text: ' Students deserve a calm, connected campus between classes.',
          },
        ],
      },
      {
        segments: [
          {
            text: 'Some classmates argue we should keep phones available in hallways for quick parent messages. ',
          },
          {
            id: 'op-2',
            text: 'In other words, opponents clearly want students staring at screens and crashing into lockers like zombies all day.',
          },
        ],
      },
      {
        segments: [
          {
            text: 'Face-to-face greetings build real trust in a middle school. ',
          },
          {
            id: 'op-3',
            text: 'Honestly, anyone who disagrees with a hallway ban is just addicted to likes and too insecure to hold a real conversation.',
          },
        ],
      },
      {
        segments: [
          {
            text: 'The student council must vote this Friday. ',
          },
          {
            id: 'op-4',
            text: 'Either we lock every phone in a pouch at the front door, or school community dies forever.',
          },
        ],
      },
    ],
    challenges: [
      {
        id: 'op-q1',
        skillLabel: 'Logical Fallacy: Strawman',
        focusSegmentId: 'op-2',
        prompt:
          'What logical fallacy weakens the highlighted sentence in paragraph 2?',
        options: [
          'Strawman — exaggerating and distorting the opponents’ reasonable point so it is easier to attack',
          'Appeal to Authority — citing a famous scientist without explaining their research',
          'Circular Reasoning — repeating the conclusion as its own proof',
          'Bandwagon — arguing something is true just because everyone does it',
        ],
        correctIndex: 0,
        correctFeedback:
          'Sharp audit! Opponents only asked for quick parent messages; claiming they want "zombies crashing into lockers" builds a classic strawman.',
        wrongFeedback:
          'Notice how the writer twists "quick parent messages" into an absurd extreme ("crashing into lockers like zombies"). What fallacy distorts an opponent’s position?',
      },
      {
        id: 'op-q2',
        skillLabel: 'Logical Fallacy: Ad Hominem',
        focusSegmentId: 'op-3',
        prompt:
          'Identify the logical fallacy in paragraph 3’s highlighted attack.',
        options: [
          'Slippery Slope — predicting a chain of unlikely disasters',
          'Ad Hominem — attacking the character of people who disagree instead of addressing their argument',
          'Red Herring — changing the subject to an unrelated school policy',
          'Hasty Generalization — drawing a broad rule from one tiny example',
        ],
        correctIndex: 1,
        correctFeedback:
          'Correct! Calling critics "addicted to likes and too insecure" attacks the person rather than evaluating their reasoning.',
        wrongFeedback:
          'Look at who is being targeted: instead of answering the argument, the writer insults anyone who disagrees.',
      },
      {
        id: 'op-q3',
        skillLabel: 'Distinguishing Fact from Opinion',
        focusSegmentId: 'op-1',
        prompt:
          'Which statement from the op-ed is a verifiable factual claim rather than an opinion?',
        options: [
          '“Hallway tardies rose by 18% during the first semester after bell-to-bell phone rules were relaxed.”',
          '“Students deserve a calm, connected campus between classes.”',
          '“Anyone who disagrees with a hallway ban is too insecure to hold a real conversation.”',
          '“School community dies forever without front-door pouches.”',
        ],
        correctIndex: 0,
        correctFeedback:
          'Verified! Attendance-office tardy data can be checked and proven true or false, whereas "deserve" and "dies forever" are value judgments.',
        wrongFeedback:
          'A factual claim can be verified with records, data, or observation. Which option cites measurable school records?',
      },
      {
        id: 'op-q4',
        skillLabel: 'Flagging False Dilemma',
        focusSegmentId: 'op-4',
        prompt:
          'Why should the editor flag the closing sentence in paragraph 4?',
        options: [
          'It uses an overly formal academic tone for a student newspaper.',
          'It presents a False Dilemma by pretending only two extreme outcomes exist while ignoring middle-ground solutions.',
          'It relies too heavily on statistical charts from the attendance office.',
          'It fails to state when the student council plans to vote.',
        ],
        correctIndex: 1,
        correctFeedback:
          'Audit complete! Saying "either lock every phone... or community dies forever" ignores practical compromises like designated phone zones.',
        wrongFeedback:
          'Look at the "Either... or..." structure. Are locking every phone and losing all community truly the only two possibilities?',
      },
    ],
  },

  syntax: {
    id: 'syntax',
    shortLabel: 'COPY',
    name: 'Copy & Syntax Desk',
    roleSubtitle: 'Grammar, Concision & Sentence Craft',
    accentHex: '#0D9488',
    accentInt: 0x0d9488,
    spriteKey: 'desk_syntax',
    articleKicker: 'CAMPUS SCIENCE FEATURE',
    articleHeadline: 'Rooftop Pollinators Take Flight',
    articleByline: 'By Jordan Reyes, Science Beat Reporter (Rough Draft)',
    spreadSlotTitle: 'Campus Science — Feature Story',
    spreadSlotBlurb: 'Polished feature on the school’s rooftop pollinator garden, tightened for active syntax.',
    spreadSummary:
      'Science club volunteers transformed our sun-baked gym roof into a thriving native milkweed sanctuary—cutting roof heat and brewing fresh cafeteria mint tea.',
    paragraphs: [
      {
        segments: [
          { text: 'Three floors above the bustling gymnasium, bees hum across wooden planter beds. ' },
          {
            id: 'syn-1',
            isRough: true,
            text: 'It was decided by the science club that native milkweed would be planted by volunteers on the roof.',
            revisedText: 'Science club volunteers planted native milkweed on the roof.',
          },
        ],
      },
      {
        segments: [
          {
            id: 'syn-2',
            isRough: true,
            text: 'Buzzing loudly over the solar panels, the seventh-graders watched the mason bees.',
            revisedText: 'The seventh-graders watched the mason bees buzzing loudly over the solar panels.',
          },
          { text: ' Clipboards in hand, they tallied forty visits in ten minutes.' },
        ],
      },
      {
        segments: [
          {
            id: 'syn-3',
            isRough: true,
            text: 'The cluster of heirloom wildflowers near the skylights have attracted three monarch species.',
            revisedText: 'The cluster of heirloom wildflowers near the skylights has attracted three monarch species.',
          },
        ],
      },
      {
        segments: [
          {
            id: 'syn-4',
            isRough: true,
            text: 'The harvest was small. It was the first season. The cafeteria still served fresh mint tea.',
            revisedText: 'Although the first-season harvest was small, the cafeteria still served fresh mint tea.',
          },
        ],
      },
    ],
    challenges: [
      {
        id: 'syn-q1',
        skillLabel: 'Active Voice & Concision',
        focusSegmentId: 'syn-1',
        prompt:
          'Revise the highlighted passive, wordy sentence for crisp active voice:',
        options: [
          'Science club volunteers planted native milkweed on the roof.',
          'On the roof, native milkweed was being planted by the volunteers of the science club.',
          'It was planted by volunteers from the science club that native milkweed grew on the roof.',
          'The roof was decided to have native milkweed planted by science club volunteers.',
        ],
        correctIndex: 0,
        correctFeedback:
          'Clean copy! Putting the actor ("Science club volunteers") first eliminates two passive verbs and cuts 8 unnecessary words.',
        wrongFeedback:
          'Watch out for passive helpers like "was decided" and "was being planted." Choose the option where the subject directly performs the action.',
      },
      {
        id: 'syn-q2',
        skillLabel: 'Misplaced Modifier',
        focusSegmentId: 'syn-2',
        prompt:
          'Fix the misplaced modifier so the bees—not the students—are buzzing over the solar panels:',
        options: [
          'Watching the mason bees, the solar panels buzzed loudly over the seventh-graders.',
          'The seventh-graders watched the mason bees buzzing loudly over the solar panels.',
          'Buzzing loudly, the seventh-graders over the solar panels watched the mason bees.',
          'The mason bees over the solar panels were watched buzzing loudly by seventh-graders.',
        ],
        correctIndex: 1,
        correctFeedback:
          'Nicely fixed! Placing "buzzing loudly over the solar panels" right beside "the mason bees" removes the comical image of buzzing seventh-graders.',
        wrongFeedback:
          'A modifier must sit right next to the noun it describes. Who is actually buzzing over the solar panels?',
      },
      {
        id: 'syn-q3',
        skillLabel: 'Subject-Verb Agreement',
        focusSegmentId: 'syn-3',
        prompt:
          'Correct the subject-verb agreement error in the highlighted sentence:',
        options: [
          'The cluster of heirloom wildflowers near the skylights has attracted three monarch species.',
          'The cluster of heirloom wildflowers near the skylights are attracting three monarch species.',
          'The cluster of heirloom wildflowers near the skylights were attracting three monarch species.',
          'The cluster of heirloom wildflowers near the skylights have been attracting three monarch species.',
        ],
        correctIndex: 0,
        correctFeedback:
          'Precision grammar! The simple subject is the singular noun "cluster" (not the prepositional objects "wildflowers" or "skylights"), so it takes "has."',
        wrongFeedback:
          'Cross out the prepositional phrases ("of heirloom wildflowers", "near the skylights") to find the true subject: is "cluster" singular or plural?',
      },
      {
        id: 'syn-q4',
        skillLabel: 'Sentence Combining & Syntax',
        focusSegmentId: 'syn-4',
        prompt:
          'Combine the three choppy sentences into one smooth, well-structured complex sentence:',
        options: [
          'The harvest was small, it was the first season, the cafeteria still served fresh mint tea.',
          'Although the first-season harvest was small, the cafeteria still served fresh mint tea.',
          'The harvest was small and it was the first season and the cafeteria still served fresh mint tea.',
          'Because the cafeteria served fresh mint tea, the first-season harvest was small.',
        ],
        correctIndex: 1,
        correctFeedback:
          'Editorial perfection! "Although" cleanly signals contrast while avoiding comma splices and stringy "and... and..." syntax.',
        wrongFeedback:
          'Avoid comma splices or reversing cause-and-effect. Look for a subordinating conjunction ("Although") that highlights the contrast.',
      },
    ],
  },

  citations: {
    id: 'citations',
    shortLabel: 'FACT',
    name: 'Fact-Check & Citations Desk',
    roleSubtitle: 'Source Credibility & Attribution',
    accentHex: '#4F46E5',
    accentInt: 0x4f46e5,
    spriteKey: 'desk_citations',
    articleKicker: 'EDITORIAL VERIFICATION',
    articleHeadline: 'Sources, Data & Masthead',
    articleByline: 'Compiled by the Meridian Fact-Check Desk',
    spreadSlotTitle: 'Editorial Verification — Sources & Masthead',
    spreadSlotBlurb: 'Verified primary data, MLA citations, and campus accuracy seal.',
    spreadSummary:
      'Every statistic and direct quotation in the Special Issue—from print readership surveys to rooftop thermal logs—cross-checked against primary sources.',
    paragraphs: [
      {
        segments: [
          {
            id: 'cit-1',
            text: 'Claim A: “42% of eighth-graders at Oakridge Middle read a print school magazine at least once a month.”',
          },
        ],
      },
      {
        segments: [
          {
            id: 'cit-2',
            text: 'Claim B: “99% of middle-schoolers throw away paper magazines immediately without opening them.”',
          },
        ],
      },
      {
        segments: [
          {
            id: 'cit-3',
            text: 'Claim C: Principal Rosa Alvarez stated in an interview: “Student journalism teaches young writers to verify before they amplify.”',
          },
        ],
      },
      {
        segments: [
          {
            id: 'cit-4',
            text: 'Claim D (Draft): “Thermal sensors showed the pollinator beds cooled the gym roof surface by 35°F on sunny afternoons.”',
          },
        ],
      },
    ],
    sourceCards: [
      {
        id: 'SRC-1',
        label: 'Primary Survey',
        title: 'Oakridge Library Annual Media Readership Survey (n = 240 Grade 8 students)',
        authorAndDate: 'Oakridge Media Center, Oct. 2025',
        type: 'Primary Source',
        excerpt: 'Table 3: 42% of Grade 8 respondents reported reading print student magazines at least monthly.',
      },
      {
        id: 'SRC-2',
        label: 'Anonymous Blog',
        title: '“Print Is Totally Dead LOL” — Uncredited Forum Post',
        authorAndDate: 'Posted by @skater99, No Date, No Sources Listed',
        type: 'Unverified Blog',
        excerpt: '“Pretty sure like 99% of kids toss paper zines in the trash immediately lol.”',
      },
      {
        id: 'SRC-3',
        label: 'Direct Interview',
        title: 'Recorded Interview with Principal Rosa Alvarez',
        authorAndDate: 'Conducted by Maya Lin, Nov. 4, 2025 (Transcript p. 2)',
        type: 'Primary Source',
        excerpt: 'Exact quote: “Student journalism teaches young writers to verify before they amplify.”',
      },
      {
        id: 'SRC-4',
        label: 'Facilities Log',
        title: 'Oakridge Facilities & Science Dept. Rooftop Thermal Log',
        authorAndDate: 'Dr. Kenji Sato, Facilities Engineer, Sept. 2025',
        type: 'Facilities Log',
        excerpt: 'Mean afternoon roof surface temperature under planter beds was 3.5°F cooler than bare membrane.',
      },
    ],
    challenges: [
      {
        id: 'cit-q1',
        skillLabel: 'Primary Source Matching',
        focusSegmentId: 'cit-1',
        prompt:
          'Which source card credibly verifies Claim A (“42% of eighth-graders read print magazines monthly”)?',
        options: [
          'SRC-1 — Oakridge Library Annual Media Readership Survey (primary data with sample size n = 240)',
          'SRC-2 — @skater99’s forum post',
          'SRC-3 — Principal Alvarez’s interview transcript',
          'SRC-4 — Rooftop Thermal Log',
        ],
        correctIndex: 0,
        correctFeedback:
          'Verified! SRC-1 is a dated primary survey conducted by the school library with a documented sample size.',
        wrongFeedback:
          'Check the Source-Card Drawer on the left. Which card directly reports the 42% Grade 8 print readership statistic?',
      },
      {
        id: 'cit-q2',
        skillLabel: 'Spotting Unreliable Citations',
        focusSegmentId: 'cit-2',
        prompt:
          'Why must the Fact-Check Desk reject Claim B and its source (SRC-2)?',
        options: [
          'Because online articles can never be cited in student journalism',
          'Because SRC-2 is an anonymous, undated forum post offering an exaggerated guess with zero evidence',
          'Because the percentage is an odd number instead of an even number',
          'Because it was not written by the school facilities engineer',
        ],
        correctIndex: 1,
        correctFeedback:
          'Good catch! Anonymous authorship, missing publication date, and unverified hyperbole ("Pretty sure like 99%") fail basic credibility checks.',
        wrongFeedback:
          'Inspect SRC-2 closely: who wrote it, when was it published, and what evidence backs up the "99%" figure?',
      },
      {
        id: 'cit-q3',
        skillLabel: 'Proper MLA Attribution',
        focusSegmentId: 'cit-3',
        prompt:
          'Which citation properly formats and attributes Principal Alvarez’s direct quote from SRC-3?',
        options: [
          'Principal Rosa Alvarez explained that “student journalism teaches young writers to verify before they amplify” (Alvarez).',
          '“Student journalism teaches young writers to verify before they amplify” — some principal, sometime.',
          'Alvarez said journalism teaches kids to verify stuff (SRC-2).',
          'Principal Alvarez noted, “Student journalism teaches young writers to verify before they amplify.” (www.google.com).',
        ],
        correctIndex: 0,
        correctFeedback:
          'Publication-ready! It integrates the exact quotation smoothly, names the speaker accurately, and closes with a clean parenthetical citation.',
        wrongFeedback:
          'Check for exact quotation marks, accurate attribution to the speaker, and a clean MLA parenthetical reference (no vague labels or search-engine URLs).',
      },
      {
        id: 'cit-q4',
        skillLabel: 'Cross-Checking Numerical Data',
        focusSegmentId: 'cit-4',
        prompt:
          'Compare Claim D against SRC-4 (Facilities Thermal Log). What error must be corrected before print?',
        options: [
          'No error — 35°F matches the thermal log exactly.',
          'The decimal point was dropped: the actual cooling drop is 3.5°F, not 35°F.',
          'The garden actually warmed the roof by 3.5°F.',
          'The measurements were taken at midnight instead of afternoon.',
        ],
        correctIndex: 1,
        correctFeedback:
          'Fact-check saved the issue! Catching a missing decimal (3.5°F vs. 35°F) is classic newsroom precision.',
        wrongFeedback:
          'Compare the number in Claim D ("35°F") with the exact number recorded in SRC-4.',
      },
    ],
  },
};

export interface SpreadSlotSpec {
  slotDeskId: DeskId;
  pageSide: 'left' | 'right';
  slotNumber: number;
  label: string;
  hint: string;
}

export const SPREAD_SLOTS: SpreadSlotSpec[] = [
  {
    slotDeskId: 'literary',
    pageSide: 'left',
    slotNumber: 1,
    label: 'Page 2 · Literary Spotlight',
    hint: 'Place the approved Literary Fiction feature here',
  },
  {
    slotDeskId: 'oped',
    pageSide: 'left',
    slotNumber: 2,
    label: 'Page 2 · Voices & Debate',
    hint: 'Place the audited Op-Ed column here',
  },
  {
    slotDeskId: 'syntax',
    pageSide: 'right',
    slotNumber: 3,
    label: 'Page 3 · Campus Science',
    hint: 'Place the revised Science Feature here',
  },
  {
    slotDeskId: 'citations',
    pageSide: 'right',
    slotNumber: 4,
    label: 'Page 3 · Sources & Masthead',
    hint: 'Place the Fact-Check & Citations ledger here',
  },
];
