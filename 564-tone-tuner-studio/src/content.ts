import type { ChannelConfig, ChannelId, DraftAssignment, RegisterTier } from './types';

export const TIER_NAMES: Record<RegisterTier, string> = {
  0: 'INFORMAL',
  1: 'NEUTRAL',
  2: 'FORMAL',
};

export const CHANNELS: ChannelConfig[] = [
  {
    id: 'chat',
    title: 'Friendly Group Chat',
    shortTitle: 'Group Chat',
    audience: 'Classmates & friends',
    targetRegister: 0,
    icon: 'assets/sprites/channel_chat.png',
    unlockRep: 0,
    toneGuide: 'Warm, relaxed, and conversational—avoid stiff legal or academic jargon.',
  },
  {
    id: 'newsletter',
    title: 'School Newsletter',
    shortTitle: 'Newsletter',
    audience: 'Students, families & staff',
    targetRegister: 1,
    icon: 'assets/sprites/channel_newsletter.png',
    unlockRep: 0,
    toneGuide: 'Clear, upbeat, and polished—skip heavy slang and overly robotic phrasing.',
  },
  {
    id: 'grant',
    title: 'Formal Grant Proposal',
    shortTitle: 'Grant Proposal',
    audience: 'City foundation board',
    targetRegister: 2,
    icon: 'assets/sprites/channel_grant.png',
    unlockRep: 120,
    toneGuide: 'Objective, precise, and professional—remove casual idioms and slang.',
  },
];

export const CHANNEL_MAP: Record<ChannelId, ChannelConfig> = {
  chat: CHANNELS[0],
  newsletter: CHANNELS[1],
  grant: CHANNELS[2],
};

export const DRAFTS: DraftAssignment[] = [
  // ===================== TOPIC 1: COMMUNITY GARDEN =====================
  {
    id: 'garden_chat',
    topic: 'Community Garden Launch',
    channelId: 'chat',
    segments: [
      'Hey everyone! ',
      { slotId: 'g1' },
      ' our new weekend garden club by the south fence. Bring old sneakers because we are going to ',
      { slotId: 'g2' },
      ' and plant rows of herbs and tomatoes. ',
      { slotId: 'g3' },
      ' if you want to claim a raised bed with us!',
    ],
    slots: [
      {
        id: 'g1',
        options: ['Come check out', 'You are invited to visit', 'We hereby invite attendance at'],
        initialTier: 2,
        clashReasons: [
          'Friendly and inviting—matches a group chat!',
          'A bit polished for friends, more like a bulletin.',
          'Way too stiff and legalistic for a friendly group chat!',
        ],
      },
      {
        id: 'g2',
        options: ['get our hands dirty', 'begin preparing the soil', 'commence horticultural excavation'],
        initialTier: 2,
        clashReasons: [
          'Fun, everyday phrasing that fits a group chat!',
          'Clear and balanced, suited to a newsletter.',
          'Overly technical jargon breaks the casual chat vibe.',
        ],
      },
      {
        id: 'g3',
        options: ['Drop a message here', 'Please contact the coordinator', 'Kindly submit formal correspondence'],
        initialTier: 1,
        clashReasons: [
          'Super natural for messaging friends!',
          'Reads more like a school announcement than a chat.',
          'Sounds like an official board memo, not a friend chat.',
        ],
      },
    ],
    slangShift: {
      headline: 'Principal joined the chat!',
      detail: 'Audience shifted: tune the whole draft to NEUTRAL so everyone feels welcome.',
      kind: 'channel_shift',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'garden_newsletter',
    topic: 'Community Garden Launch',
    channelId: 'newsletter',
    segments: [
      'This Saturday, families and students are welcome to ',
      { slotId: 'gn1' },
      ' our new courtyard garden. Volunteers will ',
      { slotId: 'gn2' },
      ' fresh vegetable beds and native pollinator flowers. ',
      { slotId: 'gn3' },
      ' at the main office table to sign up for a shift.',
    ],
    slots: [
      {
        id: 'gn1',
        options: ['hang out at', 'join us in launching', 'participate in the inauguration of'],
        initialTier: 0,
        clashReasons: [
          'Too casual for a school-wide family newsletter.',
          'Warm and clear—right on target for a newsletter!',
          'Too ceremonious and stiff for a school bulletin.',
        ],
      },
      {
        id: 'gn2',
        options: ['totally crush building', 'help build and plant', 'execute the agricultural assembly of'],
        initialTier: 0,
        clashReasons: [
          'Heavy slang clashes with a school newsletter.',
          'Balanced, approachable, and clear!',
          'Overly dense jargon for families reading a newsletter.',
        ],
      },
      {
        id: 'gn3',
        options: ['Swing by whenever', 'Please stop by', 'Attendees are mandated to report'],
        initialTier: 2,
        clashReasons: [
          'A bit too loose for an official school schedule.',
          'Polite and clear—great newsletter register!',
          'Sounds like a strict legal order instead of a welcome.',
        ],
      },
    ],
    slangShift: {
      headline: 'Student Spotlight Edition!',
      detail: 'The editors want a relaxed vibe for Slot 1—tune the ⚡ flagged phrase to INFORMAL!',
      kind: 'slot_shift',
      affectedSlotId: 'gn1',
      newTargetTier: 0,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'garden_grant',
    topic: 'Community Garden Launch',
    channelId: 'grant',
    segments: [
      'Our youth collective ',
      { slotId: 'gg1' },
      ' funding to establish a neighborhood learning garden. The initiative will ',
      { slotId: 'gg2' },
      ' hands-on environmental science for 240 middle school students. ',
      { slotId: 'gg3' },
      ' outlines our projected budget for lumber, soil, and irrigation.',
    ],
    slots: [
      {
        id: 'gg1',
        options: ['is hoping to score', 'is applying for', 'respectfully requests'],
        initialTier: 0,
        clashReasons: [
          'Casual slang ("score") undermines a grant proposal!',
          'Clear, though a formal proposal calls for elevated phrasing.',
          'Polished, respectful, and ideal for a grant board!',
        ],
      },
      {
        id: 'gg2',
        options: ['hook kids up with', 'provide students with', 'expand equitable access to'],
        initialTier: 0,
        clashReasons: [
          'Far too informal for foundation reviewers.',
          'Solid neutral tone, but Formal makes a stronger grant case.',
          'Precise, objective, and persuasive for a formal grant!',
        ],
      },
      {
        id: 'gg3',
        options: ['The sheet down below', 'The attached chart', 'Appendix A below'],
        initialTier: 1,
        clashReasons: [
          'Way too chatty for an official funding document.',
          'Clear for a newsletter, slightly casual for a grant.',
          'Standard formal documentation reference!',
        ],
      },
    ],
    slangShift: {
      headline: 'Plain-Language Grant Review!',
      detail: 'Reviewers asked for clearer tone on Slot 2—set the ⚡ flagged phrase to NEUTRAL!',
      kind: 'slot_shift',
      affectedSlotId: 'gg2',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },

  // ===================== TOPIC 2: ROBOTICS SHOWCASE =====================
  {
    id: 'robotics_chat',
    topic: 'Robotics Showcase Night',
    channelId: 'chat',
    segments: [
      'Yo team! Our rover finally ',
      { slotId: 'r1' },
      ' on the obstacle course today. Come to the gym at 6 PM to ',
      { slotId: 'r2' },
      ' before the judges walk around. ',
      { slotId: 'r3' },
      '—there will be free pizza after!',
    ],
    slots: [
      {
        id: 'r1',
        options: ['nailed every turn', 'completed the trial smoothly', 'demonstrated optimal autonomous navigation'],
        initialTier: 2,
        clashReasons: [
          'Energetic and natural for a team group chat!',
          'A bit report-like for friends celebrating.',
          'Way too robotic and stiff for a casual team chat!',
        ],
      },
      {
        id: 'r2',
        options: ['cheer us on', 'support the robotics club', 'observe our engineering demonstration'],
        initialTier: 2,
        clashReasons: [
          'Warm and casual—fits right into a group chat!',
          'Good for a school flyer, slightly stiff for friends.',
          'Sounds like a formal conference invitation.',
        ],
      },
      {
        id: 'r3',
        options: ['Seriously, don’t miss it', 'We hope to see you there', 'Your punctual attendance is strongly advised'],
        initialTier: 1,
        clashReasons: [
          'Friendly hype that matches a group chat!',
          'Polite newsletter sign-off, a bit formal for friends.',
          'Sounds like a strict mandate, not an invite to pizza!',
        ],
      },
    ],
    slangShift: {
      headline: 'Mentors added to the chat!',
      detail: 'Keep Slot 3 welcoming for adult mentors—dial the ⚡ flagged phrase to NEUTRAL!',
      kind: 'slot_shift',
      affectedSlotId: 'r3',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'robotics_newsletter',
    topic: 'Robotics Showcase Night',
    channelId: 'newsletter',
    segments: [
      'Our middle school robotics team is proud to ',
      { slotId: 'rn1' },
      ' its spring showcase this Thursday at 6:00 PM. Guests will see student-built bots ',
      { slotId: 'rn2' },
      ' timed maze challenges in the gymnasium. ',
      { slotId: 'rn3' },
      ' is free for all students and families.',
    ],
    slots: [
      {
        id: 'rn1',
        options: ['flex their wild builds at', 'present their latest projects at', 'convene a formal symposium featuring'],
        initialTier: 0,
        clashReasons: [
          'Slang ("flex their wild builds") clashes with a school newsletter.',
          'Clear, proud, and balanced—perfect newsletter tone!',
          'Way too academic and stiff for a school family update.',
        ],
      },
      {
        id: 'rn2',
        options: ['zoom through', 'navigate', 'execute algorithmic traversal of'],
        initialTier: 2,
        clashReasons: [
          'A little too playful/casual for an official bulletin.',
          'Crisp, clear, and accessible for all readers!',
          'Dense technical jargon breaks newsletter readability.',
        ],
      },
      {
        id: 'rn3',
        options: ['Getting in', 'Admission', 'Remuneration for entry'],
        initialTier: 0,
        clashReasons: [
          'Too conversational for a school announcement.',
          'Clean, standard newsletter phrasing!',
          'Unnecessarily complex legalistic wording.',
        ],
      },
    ],
    slangShift: {
      headline: 'Press Release Upgrade!',
      detail: 'Local paper picked up the story—tune the whole draft to FORMAL!',
      kind: 'channel_shift',
      newTargetTier: 2,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'robotics_grant',
    topic: 'Robotics Showcase Night',
    channelId: 'grant',
    segments: [
      'This proposal seeks equipment funding to ',
      { slotId: 'rg1' },
      ' our after-school robotics curriculum. With upgraded sensors, students can ',
      { slotId: 'rg2' },
      ' real-world automation problems collaboratively. ',
      { slotId: 'rg3' },
      ', 92% of past participants enrolled in advanced STEM courses.',
    ],
    slots: [
      {
        id: 'rg1',
        options: ['level up', 'improve and grow', 'modernize and expand'],
        initialTier: 0,
        clashReasons: [
          'Gaming slang ("level up") clashes in a formal grant.',
          'Clear, though Formal carries stronger professional weight.',
          'Precise, authoritative grant language!',
        ],
      },
      {
        id: 'rg2',
        options: ['mess around with', 'work together on', 'design and test solutions for'],
        initialTier: 0,
        clashReasons: [
          'Too casual—makes the program sound unfocused.',
          'Good neutral wording, but Formal is more rigorous.',
          'Specific and professional—ideal for grant reviewers!',
        ],
      },
      {
        id: 'rg3',
        options: ['No cap, check this out', 'As a helpful note', 'According to longitudinal data'],
        initialTier: 0,
        clashReasons: [
          'Internet slang completely breaks formal proposal tone!',
          'Polite, but too conversational for citing evidence.',
          'Credible, objective formal phrasing!',
        ],
      },
    ],
    slangShift: {
      headline: 'Community Board Q&A!',
      detail: 'Keep Slot 1 approachable—shift the ⚡ flagged phrase to NEUTRAL!',
      kind: 'slot_shift',
      affectedSlotId: 'rg1',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },

  // ===================== TOPIC 3: LIBRARY MEDIA LAB =====================
  {
    id: 'library_chat',
    topic: 'Library Media Lab',
    channelId: 'chat',
    segments: [
      'Heads up! The library is ',
      { slotId: 'l1' },
      ' with cozy booths and brand-new editing tablets. You can ',
      { slotId: 'l2' },
      ' after school starting Monday. ',
      { slotId: 'l3' },
      ' if you want to reserve a booth with me!',
    ],
    slots: [
      {
        id: 'l1',
        options: ['getting a huge glow-up', 'receiving a major remodel', 'undergoing comprehensive architectural modernization'],
        initialTier: 2,
        clashReasons: [
          'Fun, lively phrasing made for a student group chat!',
          'Clean and clear, feels more like a school newsletter.',
          'Way too stiff and wordy for texting friends!',
        ],
      },
      {
        id: 'l2',
        options: ['try out the new gear', 'use the updated equipment', 'utilize the newly procured digital apparatus'],
        initialTier: 2,
        clashReasons: [
          'Relaxed and natural for a group chat!',
          'Balanced newsletter wording.',
          'Robotic jargon clashes with a friendly chat!',
        ],
      },
      {
        id: 'l3',
        options: ['Text me back', 'Please let me know', 'Transmit your confirmation promptly'],
        initialTier: 1,
        clashReasons: [
          'Casual and direct—perfect for a chat!',
          'A touch formal for close classmates.',
          'Reads like a corporate directive, not a friend!',
        ],
      },
    ],
    slangShift: {
      headline: 'Librarian joined the thread!',
      detail: 'Audience shifted: keep the whole message NEUTRAL and clear.',
      kind: 'channel_shift',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'library_newsletter',
    topic: 'Library Media Lab',
    channelId: 'newsletter',
    segments: [
      'Beginning Monday, students can explore our ',
      { slotId: 'ln1' },
      ' Library Media Lab. The updated space features quiet study booths and ',
      { slotId: 'ln2' },
      ' for video and audio projects. ',
      { slotId: 'ln3' },
      ' a brief orientation before checking out tablets.',
    ],
    slots: [
      {
        id: 'ln1',
        options: ['super sick', 'newly renovated', 'extensively refurbished'],
        initialTier: 0,
        clashReasons: [
          'Slang ("super sick") breaks school newsletter tone!',
          'Crisp, upbeat, and clear for families and students!',
          'Slightly stiff for an everyday school bulletin.',
        ],
      },
      {
        id: 'ln2',
        options: ['awesome creative toys', 'modern digital tools', 'specialized multimedia instrumentation'],
        initialTier: 2,
        clashReasons: [
          'Too casual—makes school equipment sound like games.',
          'Clear and accessible—ideal newsletter tone!',
          'Overly technical phrasing for a family newsletter.',
        ],
      },
      {
        id: 'ln3',
        options: ['Just breeze through', 'Students will complete', 'Patrons are obligated to fulfill'],
        initialTier: 0,
        clashReasons: [
          'Too breezy for a library policy reminder.',
          'Clear, polite, and balanced!',
          'Sounds overly harsh and bureaucratic.',
        ],
      },
    ],
    slangShift: {
      headline: 'Casual Student Takeover!',
      detail: 'Keep Slot 1 playful for the student column—dial the ⚡ phrase to INFORMAL!',
      kind: 'slot_shift',
      affectedSlotId: 'ln1',
      newTargetTier: 0,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'library_grant',
    topic: 'Library Media Lab',
    channelId: 'grant',
    segments: [
      'Renovating the school media center will ',
      { slotId: 'lg1' },
      ' digital literacy across grades six through eight. ',
      { slotId: 'lg2' },
      ', students will collaborate on documentary and research projects. ',
      { slotId: 'lg3' },
      ' the committee’s consideration of this capital request.',
    ],
    slots: [
      {
        id: 'lg1',
        options: ['totally boost', 'strengthen', 'significantly advance'],
        initialTier: 0,
        clashReasons: [
          'Casual filler ("totally") weakens a formal grant!',
          'Clear, though Formal carries stronger impact.',
          'Strong, precise formal language!',
        ],
      },
      {
        id: 'lg2',
        options: ['Plus, on top of that', 'In addition', 'Furthermore'],
        initialTier: 0,
        clashReasons: [
          'Conversational transition clashes in a proposal.',
          'Clean neutral transition; Formal is even sharper.',
          'Classic formal transition for professional writing!',
        ],
      },
      {
        id: 'lg3',
        options: ['Big thanks for', 'We appreciate', 'We respectfully appreciate'],
        initialTier: 0,
        clashReasons: [
          'Way too informal for addressing a foundation board!',
          'Polite, yet a formal closing fits a grant best.',
          'Courteous, formal closing for a grant proposal!',
        ],
      },
    ],
    slangShift: {
      headline: 'Brief Executive Summary!',
      detail: 'Board wants simpler wording on Slot 2—tune the ⚡ phrase to NEUTRAL!',
      kind: 'slot_shift',
      affectedSlotId: 'lg2',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },

  // ===================== TOPIC 4: SOLAR BIKE-RACK INITIATIVE =====================
  {
    id: 'solar_chat',
    topic: 'Solar Bike-Rack Initiative',
    channelId: 'chat',
    segments: [
      'Good news, bikers! Our school is ',
      { slotId: 's1' },
      ' covered racks with solar lights right by the north gate. No more ',
      { slotId: 's2' },
      ' when practice ends late! ',
      { slotId: 's3' },
      ' if you ride to school next week.',
    ],
    slots: [
      {
        id: 's1',
        options: ['putting in', 'installing', 'commissioning the deployment of'],
        initialTier: 2,
        clashReasons: [
          'Everyday and breezy—great for a group chat!',
          'Clear and neutral, more like a bulletin.',
          'Way too bureaucratic for a student chat!',
        ],
      },
      {
        id: 's2',
        options: ['fumbling in the dark', 'struggling with low visibility', 'navigating unilluminated bicycle storage'],
        initialTier: 2,
        clashReasons: [
          'Relatable and casual—perfect for friends!',
          'Polished newsletter phrasing.',
          'Comically stiff for a quick group chat!',
        ],
      },
      {
        id: 's3',
        options: ['Give them a spin', 'Be sure to use them', 'Please utilize the designated racks'],
        initialTier: 1,
        clashReasons: [
          'Playful bike pun fits a friendly chat!',
          'Polite newsletter reminder.',
          'Sounds like a parking enforcement sign!',
        ],
      },
    ],
    slangShift: {
      headline: 'Bike Safety Advisor joined!',
      detail: 'Switch the ⚡ flagged Slot 3 to NEUTRAL for clear safety guidance!',
      kind: 'slot_shift',
      affectedSlotId: 's3',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'solar_newsletter',
    topic: 'Solar Bike-Rack Initiative',
    channelId: 'newsletter',
    segments: [
      'To encourage safe, eco-friendly commuting, the campus has ',
      { slotId: 'sn1' },
      ' a solar-lit bicycle shelter near the north entrance. The motion-activated LEDs ',
      { slotId: 'sn2' },
      ' afternoon pickups during darker winter months. ',
      { slotId: 'sn3' },
      ' to lock bicycles securely each morning.',
    ],
    slots: [
      {
        id: 'sn1',
        options: ['hooked up', 'added', 'implemented'],
        initialTier: 0,
        clashReasons: [
          'Too slangy for a school-wide newsletter.',
          'Clear, warm, and natural for families!',
          'Slightly stiff compared to everyday bulletin prose.',
        ],
      },
      {
        id: 'sn2',
        options: ['make things way brighter for', 'improve visibility for', 'optimize nocturnal illumination during'],
        initialTier: 0,
        clashReasons: [
          'Casual phrasing ("way brighter") feels too chatty.',
          'Crisp, clear, and informative—great newsletter register!',
          'Overly technical jargon for parents and students.',
        ],
      },
      {
        id: 'sn3',
        options: ['Don’t forget', 'Please remind students', 'Guardians must instruct pupils'],
        initialTier: 2,
        clashReasons: [
          'A bit informal for a family safety note.',
          'Courteous and balanced newsletter tone!',
          'Stiff and outdated ("pupils") for a modern school newsletter.',
        ],
      },
    ],
    slangShift: {
      headline: 'City Council Feature!',
      detail: 'The city wants to reprint this—tune the whole draft to FORMAL!',
      kind: 'channel_shift',
      newTargetTier: 2,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'solar_grant',
    topic: 'Solar Bike-Rack Initiative',
    channelId: 'grant',
    segments: [
      'Installing a solar-powered bicycle canopy will ',
      { slotId: 'sg1' },
      ' student safety and clean transit goals. Clean energy panels ',
      { slotId: 'sg2' },
      ' ongoing electricity costs while demonstrating renewable design. ',
      { slotId: 'sg3' },
      ', we project a 35% increase in daily student ridership.',
    ],
    slots: [
      {
        id: 'sg1',
        options: ['be a huge win for', 'support both', 'simultaneously advance'],
        initialTier: 0,
        clashReasons: [
          'Too casual ("huge win") for a formal grant proposal.',
          'Clear neutral tone, though Formal is stronger.',
          'Polished, concise formal language!',
        ],
      },
      {
        id: 'sg2',
        options: ['wipe out', 'reduce', 'eliminate'],
        initialTier: 0,
        clashReasons: [
          'Informal idiom ("wipe out") clashes in a budget section.',
          'Clear neutral verb; Formal is more exact here.',
          'Crisp, objective formal verb!',
        ],
      },
      {
        id: 'sg3',
        options: ['Honestly, we bet', 'Based on our survey', 'Based on baseline commuter metrics'],
        initialTier: 0,
        clashReasons: [
          'Casual guesswork breaks grant credibility!',
          'Good newsletter phrasing, less formal than a grant.',
          'Data-driven, professional grant phrasing!',
        ],
      },
    ],
    slangShift: {
      headline: 'Accessible Summary Request!',
      detail: 'Dial the ⚡ flagged Slot 3 to NEUTRAL for public town-hall slides!',
      kind: 'slot_shift',
      affectedSlotId: 'sg3',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },

  // ===================== TOPIC 5: NEIGHBORHOOD MURAL =====================
  {
    id: 'mural_chat',
    topic: 'Neighborhood Mural Project',
    channelId: 'chat',
    segments: [
      'Paint crew! We are ',
      { slotId: 'm1' },
      ' the giant river mural on Elm Street this Sunday. Wear an old hoodie unless you want ',
      { slotId: 'm2' },
      ' all over your favorite sleeves. ',
      { slotId: 'm3' },
      ' if you can bring extra rollers!',
    ],
    slots: [
      {
        id: 'm1',
        options: ['kicking off', 'beginning work on', 'initiating the artistic execution of'],
        initialTier: 2,
        clashReasons: [
          'Upbeat and casual—matches a crew group chat!',
          'Polished newsletter style.',
          'Way too formal for texting friends!',
        ],
      },
      {
        id: 'm2',
        options: ['bright blue splatters', 'accidental paint marks', 'permanent pigment contamination'],
        initialTier: 2,
        clashReasons: [
          'Fun, vivid, and conversational!',
          'Clear neutral warning.',
          'Sounds like a hazmat lab report!',
        ],
      },
      {
        id: 'm3',
        options: ['Shout out here', 'Please reply below', 'Submit an inventory declaration'],
        initialTier: 2,
        clashReasons: [
          'Friendly and natural for a group chat!',
          'Balanced, slightly formal for friends.',
          'Far too rigid for borrowing paint rollers!',
        ],
      },
    ],
    slangShift: {
      headline: 'Community Sponsor joined!',
      detail: 'Keep the whole thread NEUTRAL so local sponsors can follow along.',
      kind: 'channel_shift',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'mural_newsletter',
    topic: 'Neighborhood Mural Project',
    channelId: 'newsletter',
    segments: [
      'Art club students have partnered with local artists to ',
      { slotId: 'mn1' },
      ' a colorful river mural along Elm Street. Families are invited to ',
      { slotId: 'mn2' },
      ' during Sunday’s community paint day. ',
      { slotId: 'mn3' },
      ' will be supplied on site by our generous neighborhood sponsors.',
    ],
    slots: [
      {
        id: 'mn1',
        options: ['whip up', 'design and paint', 'conceptualize and render'],
        initialTier: 0,
        clashReasons: [
          'Too breezy ("whip up") for a school newsletter.',
          'Clear, warm, and descriptive!',
          'Overly formal art-critique jargon.',
        ],
      },
      {
        id: 'mn2',
        options: ['grab a brush and vibe', 'help paint a section', 'contribute manual brushwork'],
        initialTier: 0,
        clashReasons: [
          'Slang ("vibe") clashes in a family newsletter.',
          'Welcoming and crystal clear!',
          'Stiff and robotic for a family art day.',
        ],
      },
      {
        id: 'mn3',
        options: ['All the paint stuff', 'All brushes and supplies', 'All requisite artistic commodities'],
        initialTier: 2,
        clashReasons: [
          'Vague and too informal ("stuff").',
          'Exact, friendly, and clear!',
          'Unnecessarily pompous wording.',
        ],
      },
    ],
    slangShift: {
      headline: 'Arts Council Press Brief!',
      detail: 'Dial the ⚡ flagged Slot 1 to FORMAL for the arts council feature!',
      kind: 'slot_shift',
      affectedSlotId: 'mn1',
      newTargetTier: 2,
      triggerAfterTunes: 2,
    },
  },
  {
    id: 'mural_grant',
    topic: 'Neighborhood Mural Project',
    channelId: 'grant',
    segments: [
      'Public art projects ',
      { slotId: 'mg1' },
      ' civic pride and strengthen neighborhood identity. Our student-led mural will ',
      { slotId: 'mg2' },
      ' a blank concrete wall into an educational watershed landmark. ',
      { slotId: 'mg3' },
      ' confirms full property-owner approval and weatherproof coatings.',
    ],
    slots: [
      {
        id: 'mg1',
        options: ['totally fire up', 'build', 'cultivate'],
        initialTier: 0,
        clashReasons: [
          'Too casual ("totally fire up") for a formal proposal.',
          'Clear neutral word, though Formal is more elevated.',
          'Refined, formal vocabulary!',
        ],
      },
      {
        id: 'mg2',
        options: ['flip', 'turn', 'transform'],
        initialTier: 0,
        clashReasons: [
          'Slangy verb ("flip") clashes in a grant proposal.',
          'Good neutral verb; Formal feels stronger.',
          'Strong, polished formal verb!',
        ],
      },
      {
        id: 'mg3',
        options: ['The paperwork we stuck in', 'The attached letter', 'The enclosed documentation'],
        initialTier: 0,
        clashReasons: [
          'Way too sloppy for a formal grant package!',
          'Clear for an email, a bit light for a grant.',
          'Exact formal grant terminology!',
        ],
      },
    ],
    slangShift: {
      headline: 'Friendly Donor Pitch!',
      detail: 'Keep Slot 2 warm and clear—shift the ⚡ phrase to NEUTRAL!',
      kind: 'slot_shift',
      affectedSlotId: 'mg2',
      newTargetTier: 1,
      triggerAfterTunes: 2,
    },
  },
];

export function getAgencyRank(rep: number): { label: string; stars: number } {
  if (rep >= 420) return { label: 'APEX MEDIA LAB', stars: 5.0 };
  if (rep >= 300) return { label: 'PRIME BROADCAST', stars: 4.5 };
  if (rep >= 200) return { label: 'RISING AGENCY', stars: 3.5 };
  if (rep >= 100) return { label: 'LOCAL BUZZ', stars: 2.5 };
  if (rep >= 40) return { label: 'STUDIO CREW', stars: 1.8 };
  return { label: 'INTERN STUDIO', stars: 1.0 };
}
