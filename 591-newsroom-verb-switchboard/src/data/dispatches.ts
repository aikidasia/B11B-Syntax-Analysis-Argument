import type { AnchorTip, DispatchScenario } from '../types';

export const DISPATCHES: DispatchScenario[] = [
  // SHIFT 1: GIVE & PUT core pairs
  {
    id: 'give_up',
    shift: 1,
    region: 'TOKYO DESK',
    headlineTag: 'MARATHON UPDATE',
    baseVerb: 'GIVE',
    targetParticle: 'UP',
    sentenceBefore: 'Even in pouring rain, the runner refused to ',
    sentenceAfter: ' before the finish line.',
    briefCue: 'INTENDED: Stop trying / quit',
    briefAnim: 'refuse_quit',
    briefProp: 'mic',
    briefPose: 0,
    successCaption: 'ON AIR! "Give up" = stop trying or quit.',
    meaningTip: 'GIVE UP = quit trying',
    options: [
      {
        particle: 'UP',
        isCorrect: true,
        mishapAnim: 'refuse_quit',
        mishapProp: 'mic',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Give up" means to stop trying or quit.'
      },
      {
        particle: 'AWAY',
        isCorrect: false,
        mishapAnim: 'mishap_handout_secrets',
        mishapProp: 'folder',
        mishapCaption: 'WHOA! Handing out TOP SECRET files for free!',
        explanation: '"Give away" means to hand out for free or reveal a secret — not quit!'
      },
      {
        particle: 'IN',
        isCorrect: false,
        mishapAnim: 'mishap_wave_flag',
        mishapProp: 'mic',
        mishapCaption: 'OOPS! Waving a surrender flag to demands!',
        explanation: '"Give in" means to finally agree after resisting pressure.'
      },
      {
        particle: 'OUT',
        isCorrect: false,
        mishapAnim: 'mishap_power_out',
        mishapProp: 'mic',
        mishapCaption: 'ZAP! The studio mic ran out of power!',
        explanation: '"Give out" means to stop working or run out of energy.'
      }
    ]
  },
  {
    id: 'give_away',
    shift: 1,
    region: 'LONDON DESK',
    headlineTag: 'PRESS LEAK',
    baseVerb: 'GIVE',
    targetParticle: 'AWAY',
    sentenceBefore: 'Be careful not to ',
    sentenceAfter: ' the surprise ending of the festival!',
    briefCue: 'INTENDED: Reveal a secret accidentally',
    briefAnim: 'leak_secret',
    briefProp: 'folder',
    briefPose: 1,
    successCaption: 'ON AIR! "Give away" = reveal a secret (or donate).',
    meaningTip: 'GIVE AWAY = reveal a secret',
    options: [
      {
        particle: 'UP',
        isCorrect: false,
        mishapAnim: 'mishap_walk_off',
        mishapProp: 'mic',
        mishapCaption: 'WAIT! The reporter just quit and walked off set!',
        explanation: '"Give up" means to quit trying, not reveal a secret.'
      },
      {
        particle: 'AWAY',
        isCorrect: true,
        mishapAnim: 'leak_secret',
        mishapProp: 'folder',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Give away" means to reveal a secret or hand out for free.'
      },
      {
        particle: 'IN',
        isCorrect: false,
        mishapAnim: 'mishap_wave_flag',
        mishapProp: 'folder',
        mishapCaption: 'OOPS! Surrendering to the crowd!',
        explanation: '"Give in" means to cave to pressure after arguing.'
      },
      {
        particle: 'BACK',
        isCorrect: false,
        mishapAnim: 'mishap_return_mic',
        mishapProp: 'mic',
        mishapCaption: 'HMM! Politely returning a borrowed mic!',
        explanation: '"Give back" means to return something to its owner.'
      }
    ]
  },
  {
    id: 'put_off',
    shift: 1,
    region: 'PARIS DESK',
    headlineTag: 'SUMMIT SCHEDULE',
    baseVerb: 'PUT',
    targetParticle: 'OFF',
    sentenceBefore: 'Due to heavy snow, officials had to ',
    sentenceAfter: ' the outdoor summit until Monday.',
    briefCue: 'INTENDED: Postpone to a later date',
    briefAnim: 'postpone_calendar',
    briefProp: 'calendar',
    briefPose: 2,
    successCaption: 'ON AIR! "Put off" = postpone or delay.',
    meaningTip: 'PUT OFF = postpone / delay',
    options: [
      {
        particle: 'OUT',
        isCorrect: false,
        mishapAnim: 'mishap_spray_calendar',
        mishapProp: 'extinguisher',
        mishapCaption: 'FOOOAM! Spraying the calendar with an extinguisher!',
        explanation: '"Put out" means to extinguish a fire, not delay a date!'
      },
      {
        particle: 'ON',
        isCorrect: false,
        mishapAnim: 'mishap_wear_calendar',
        mishapProp: 'calendar',
        mishapCaption: 'HAHA! Wearing the wall calendar like a hat!',
        explanation: '"Put on" means to wear clothes or accessories.'
      },
      {
        particle: 'OFF',
        isCorrect: true,
        mishapAnim: 'postpone_calendar',
        mishapProp: 'calendar',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Put off" means to postpone something to a later time.'
      },
      {
        particle: 'UP',
        isCorrect: false,
        mishapAnim: 'mishap_hang_high',
        mishapProp: 'calendar',
        mishapCaption: 'WHOA! Nailing the calendar up on the ceiling!',
        explanation: '"Put up" means to hang, raise, or build something.'
      }
    ]
  },
  {
    id: 'put_out',
    shift: 1,
    region: 'SYDNEY DESK',
    headlineTag: 'STUDIO SAFETY',
    baseVerb: 'PUT',
    targetParticle: 'OUT',
    sentenceBefore: 'Quick firefighters arrived to ',
    sentenceAfter: ' the small brush fire near the park.',
    briefCue: 'INTENDED: Extinguish a fire',
    briefAnim: 'extinguish_fire',
    briefProp: 'extinguisher',
    briefPose: 0,
    successCaption: 'ON AIR! "Put out" = extinguish flames.',
    meaningTip: 'PUT OUT = extinguish a fire',
    options: [
      {
        particle: 'OFF',
        isCorrect: false,
        mishapAnim: 'mishap_delay_fire',
        mishapProp: 'calendar',
        mishapCaption: 'OH NO! Scheduling the fire for next Tuesday!',
        explanation: '"Put off" means to postpone — you cannot reschedule a fire!'
      },
      {
        particle: 'OUT',
        isCorrect: true,
        mishapAnim: 'extinguish_fire',
        mishapProp: 'extinguisher',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Put out" means to extinguish a fire or light.'
      },
      {
        particle: 'DOWN',
        isCorrect: false,
        mishapAnim: 'mishap_set_down',
        mishapProp: 'extinguisher',
        mishapCaption: 'WAIT! Gently setting the extinguisher on the floor!',
        explanation: '"Put down" means to place something onto a surface.'
      },
      {
        particle: 'AWAY',
        isCorrect: false,
        mishapAnim: 'mishap_stuff_drawer',
        mishapProp: 'extinguisher',
        mishapCaption: 'YIKES! Trying to store the fire in a drawer!',
        explanation: '"Put away" means to tidy up or store something in its place.'
      }
    ]
  },

  // SHIFT 2: LOOK & CARRY pairs
  {
    id: 'look_into',
    shift: 2,
    region: 'NAIROBI DESK',
    headlineTag: 'SCIENCE MYSTERY',
    baseVerb: 'LOOK',
    targetParticle: 'INTO',
    sentenceBefore: 'Marine biologists will ',
    sentenceAfter: ' why the coral reef started glowing.',
    briefCue: 'INTENDED: Investigate carefully',
    briefAnim: 'inspect_clue',
    briefProp: 'magnifier',
    briefPose: 2,
    successCaption: 'ON AIR! "Look into" = investigate or examine.',
    meaningTip: 'LOOK INTO = investigate',
    options: [
      {
        particle: 'UP',
        isCorrect: false,
        mishapAnim: 'mishap_stare_ceiling',
        mishapProp: 'magnifier',
        mishapCaption: 'BONK! Staring at the ceiling and tripping over the clue!',
        explanation: '"Look up" means to gaze upward or search a reference book.'
      },
      {
        particle: 'INTO',
        isCorrect: true,
        mishapAnim: 'inspect_clue',
        mishapProp: 'magnifier',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Look into" means to investigate a mystery or problem.'
      },
      {
        particle: 'OUT',
        isCorrect: false,
        mishapAnim: 'mishap_duck_danger',
        mishapProp: 'magnifier',
        mishapCaption: 'DUCK! Yelling "WATCH OUT!" and diving under the desk!',
        explanation: '"Look out" is a warning for sudden danger.'
      },
      {
        particle: 'AFTER',
        isCorrect: false,
        mishapAnim: 'mishap_tuck_baby',
        mishapProp: 'magnifier',
        mishapCaption: 'AWW! Tucking the clue in for a cozy nap!',
        explanation: '"Look after" means to take care of someone or something.'
      }
    ]
  },
  {
    id: 'look_up',
    shift: 2,
    region: 'CAIRO DESK',
    headlineTag: 'FACT CHECK',
    baseVerb: 'LOOK',
    targetParticle: 'UP',
    sentenceBefore: 'Before going live, the editor stopped to ',
    sentenceAfter: ' the exact spelling in the atlas.',
    briefCue: 'INTENDED: Search for a fact in a book',
    briefAnim: 'lookup_book',
    briefProp: 'rulebook',
    briefPose: 2,
    successCaption: 'ON AIR! "Look up" = search for info in a reference.',
    meaningTip: 'LOOK UP = search a reference',
    options: [
      {
        particle: 'INTO',
        isCorrect: false,
        mishapAnim: 'mishap_head_inside',
        mishapProp: 'magnifier',
        mishapCaption: 'WHOA! Investigating the inside of the desk!',
        explanation: '"Look into" means to investigate an event or problem.'
      },
      {
        particle: 'OVER',
        isCorrect: false,
        mishapAnim: 'mishap_glance_over',
        mishapProp: 'rulebook',
        mishapCaption: 'ZOOM! Skimming right past the word!',
        explanation: '"Look over" means to quickly inspect or glance across.'
      },
      {
        particle: 'UP',
        isCorrect: true,
        mishapAnim: 'lookup_book',
        mishapProp: 'rulebook',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Look up" means to find a specific fact in a book or database.'
      },
      {
        particle: 'DOWN',
        isCorrect: false,
        mishapAnim: 'mishap_stare_shoes',
        mishapProp: 'rulebook',
        mishapCaption: 'HMM! Staring glumly at their own shoes!',
        explanation: '"Look down" means to gaze downward toward the floor.'
      }
    ]
  },
  {
    id: 'carry_out',
    shift: 2,
    region: 'LIMA DESK',
    headlineTag: 'WEATHER LAUNCH',
    baseVerb: 'CARRY',
    targetParticle: 'OUT',
    sentenceBefore: 'The engineering crew will ',
    sentenceAfter: ' the solar-balloon test at dawn.',
    briefCue: 'INTENDED: Perform / complete a plan',
    briefAnim: 'execute_plan',
    briefProp: 'rulebook',
    briefPose: 0,
    successCaption: 'ON AIR! "Carry out" = execute a plan or experiment.',
    meaningTip: 'CARRY OUT = perform a plan',
    options: [
      {
        particle: 'OUT',
        isCorrect: true,
        mishapAnim: 'execute_plan',
        mishapProp: 'rulebook',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Carry out" means to perform or complete a task or plan.'
      },
      {
        particle: 'ON',
        isCorrect: false,
        mishapAnim: 'mishap_talk_dark',
        mishapProp: 'mic',
        mishapCaption: 'BLAH BLAH! Still talking after the lights turn off!',
        explanation: '"Carry on" means to keep continuing an activity.'
      },
      {
        particle: 'OFF',
        isCorrect: false,
        mishapAnim: 'mishap_lift_desk',
        mishapProp: 'folder',
        mishapCaption: 'HEAVE! Lifting the whole news desk away!',
        explanation: '"Carry off" means to lift something away or pull off a bold feat.'
      },
      {
        particle: 'OVER',
        isCorrect: false,
        mishapAnim: 'mishap_stack_boxes',
        mishapProp: 'folder',
        mishapCaption: 'TOWER! Stacking yesterday\'s boxes onto today!',
        explanation: '"Carry over" means to transfer something to a later period.'
      }
    ]
  },
  {
    id: 'carry_on',
    shift: 2,
    region: 'TORONTO DESK',
    headlineTag: 'LIVE BROADCAST',
    baseVerb: 'CARRY',
    targetParticle: 'ON',
    sentenceBefore: 'Even when a phone rang backstage, the host decided to ',
    sentenceAfter: ' calmly with the interview.',
    briefCue: 'INTENDED: Continue without stopping',
    briefAnim: 'keep_broadcasting',
    briefProp: 'mic',
    briefPose: 0,
    successCaption: 'ON AIR! "Carry on" = keep going steadily.',
    meaningTip: 'CARRY ON = continue',
    options: [
      {
        particle: 'OUT',
        isCorrect: false,
        mishapAnim: 'mishap_carry_mic_out',
        mishapProp: 'mic',
        mishapCaption: 'WAIT! Boxing up the mic and hauling it outside!',
        explanation: '"Carry out" means to execute a plan or literally carry outside.'
      },
      {
        particle: 'AWAY',
        isCorrect: false,
        mishapAnim: 'mishap_party_wild',
        mishapProp: 'megaphone',
        mishapCaption: 'WOOHOO! Getting wildly carried away dancing!',
        explanation: '"Get carried away" means to lose self-control from excitement.'
      },
      {
        particle: 'ON',
        isCorrect: true,
        mishapAnim: 'keep_broadcasting',
        mishapProp: 'mic',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Carry on" means to continue doing something.'
      },
      {
        particle: 'THROUGH',
        isCorrect: false,
        mishapAnim: 'mishap_squeeze_door',
        mishapProp: 'folder',
        mishapCaption: 'SQUEEZE! Wedging giant props through the door!',
        explanation: '"Carry through" means to finish a tough promise to the end.'
      }
    ]
  },

  // SHIFT 3: Idiomatic prepositions & high-value G5–G8 verbs
  {
    id: 'comply_with',
    shift: 3,
    region: 'SEOUL DESK',
    headlineTag: 'AVIATION RULES',
    baseVerb: 'COMPLY',
    targetParticle: 'WITH',
    sentenceBefore: 'All drone pilots must ',
    sentenceAfter: ' the new airport safety rules.',
    briefCue: 'INTENDED: Obey / follow regulations',
    briefAnim: 'follow_rules',
    briefProp: 'rulebook',
    briefPose: 3,
    successCaption: 'ON AIR! "Comply with" = obey rules or standards.',
    meaningTip: 'COMPLY WITH = obey rules',
    options: [
      {
        particle: 'TO',
        isCorrect: false,
        mishapAnim: 'mishap_glue_wall',
        mishapProp: 'rulebook',
        mishapCaption: 'SPLAT! Gluing the rulebook onto the studio wall!',
        explanation: 'In English, "comply" always takes the preposition "with", never "to"!'
      },
      {
        particle: 'WITH',
        isCorrect: true,
        mishapAnim: 'follow_rules',
        mishapProp: 'rulebook',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Comply with" is the exact idiomatic pair meaning to obey rules.'
      },
      {
        particle: 'FOR',
        isCorrect: false,
        mishapAnim: 'mishap_bow_book',
        mishapProp: 'rulebook',
        mishapCaption: 'TA-DA! Bowing dramatically to the rulebook!',
        explanation: 'We "comply with" regulations — "for" does not pair with comply.'
      },
      {
        particle: 'ON',
        isCorrect: false,
        mishapAnim: 'mishap_stand_book',
        mishapProp: 'rulebook',
        mishapCaption: 'WOBBLE! Balancing on top of the rulebook!',
        explanation: '"Comply with" means to follow rules, not stand on them!'
      }
    ]
  },
  {
    id: 'give_in',
    shift: 3,
    region: 'MADRID DESK',
    headlineTag: 'CITY COUNCIL',
    baseVerb: 'GIVE',
    targetParticle: 'IN',
    sentenceBefore: 'After hours of debate, the committee finally had to ',
    sentenceAfter: ' to the students\' bike-lane request.',
    briefCue: 'INTENDED: Agree after resisting pressure',
    briefAnim: 'surrender_stamp',
    briefProp: 'folder',
    briefPose: 2,
    successCaption: 'ON AIR! "Give in" = finally yield after resisting.',
    meaningTip: 'GIVE IN = yield to pressure',
    options: [
      {
        particle: 'IN',
        isCorrect: true,
        mishapAnim: 'surrender_stamp',
        mishapProp: 'folder',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Give in" means to stop resisting and agree.'
      },
      {
        particle: 'AWAY',
        isCorrect: false,
        mishapAnim: 'mishap_handout_secrets',
        mishapProp: 'folder',
        mishapCaption: 'FREEBIES! Tossing city blueprints into the street!',
        explanation: '"Give away" means to donate for free or reveal a secret.'
      },
      {
        particle: 'OFF',
        isCorrect: false,
        mishapAnim: 'mishap_stink_mug',
        mishapProp: 'mic',
        mishapCaption: 'PHEW! Sending out giant clouds of mystery steam!',
        explanation: '"Give off" means to emit a smell, heat, or light.'
      },
      {
        particle: 'UP',
        isCorrect: false,
        mishapAnim: 'mishap_walk_off',
        mishapProp: 'mic',
        mishapCaption: 'BYE! Quitting the whole meeting and leaving!',
        explanation: '"Give up" means to quit a task, not yield to a request.'
      }
    ]
  },
  {
    id: 'call_off',
    shift: 3,
    region: 'MUMBAI DESK',
    headlineTag: 'STADIUM ALERT',
    baseVerb: 'CALL',
    targetParticle: 'OFF',
    sentenceBefore: 'Because of the lightning storm, referees decided to ',
    sentenceAfter: ' tonight\'s cricket match.',
    briefCue: 'INTENDED: Cancel a planned event',
    briefAnim: 'cancel_event',
    briefProp: 'phone',
    briefPose: 0,
    successCaption: 'ON AIR! "Call off" = cancel a planned event.',
    meaningTip: 'CALL OFF = cancel an event',
    options: [
      {
        particle: 'OUT',
        isCorrect: false,
        mishapAnim: 'mishap_shout_megaphone',
        mishapProp: 'megaphone',
        mishapCaption: 'HEY YOU! Shouting random names with a bullhorn!',
        explanation: '"Call out" means to shout loudly or challenge someone.'
      },
      {
        particle: 'IN',
        isCorrect: false,
        mishapAnim: 'mishap_call_sick',
        mishapProp: 'phone',
        mishapCaption: 'ACHOO! Phoning the office to call in sick!',
        explanation: '"Call in" means to phone work or summon an expert.'
      },
      {
        particle: 'OFF',
        isCorrect: true,
        mishapAnim: 'cancel_event',
        mishapProp: 'phone',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Call off" means to cancel a scheduled event.'
      },
      {
        particle: 'UP',
        isCorrect: false,
        mishapAnim: 'mishap_chat_lunch',
        mishapProp: 'phone',
        mishapCaption: 'HI MOM! Chatting casually on the studio hotline!',
        explanation: '"Call up" means to telephone someone for a conversation.'
      }
    ]
  },
  {
    id: 'turn_down',
    shift: 3,
    region: 'REYKJAVIK DESK',
    headlineTag: 'FINAL SCOOP',
    baseVerb: 'TURN',
    targetParticle: 'DOWN',
    sentenceBefore: 'The honest mayor chose to ',
    sentenceAfter: ' the shady sponsor\'s offer right away.',
    briefCue: 'INTENDED: Politely reject an offer',
    briefAnim: 'reject_offer',
    briefProp: 'folder',
    briefPose: 0,
    successCaption: 'ON AIR! "Turn down" = refuse or reject an offer.',
    meaningTip: 'TURN DOWN = reject an offer',
    options: [
      {
        particle: 'UP',
        isCorrect: false,
        mishapAnim: 'mishap_blast_speaker',
        mishapProp: 'megaphone',
        mishapCaption: 'BOOM! Blasting the studio volume to maximum!',
        explanation: '"Turn up" means to raise volume or arrive unexpectedly.'
      },
      {
        particle: 'IN',
        isCorrect: false,
        mishapAnim: 'mishap_nap_desk',
        mishapProp: 'folder',
        mishapCaption: 'ZZZ! Putting on a nightcap to go to sleep!',
        explanation: '"Turn in" means to go to bed or hand in an assignment.'
      },
      {
        particle: 'OUT',
        isCorrect: false,
        mishapAnim: 'mishap_empty_pockets',
        mishapProp: 'folder',
        mishapCaption: 'HUH? Flipping pockets inside out in confusion!',
        explanation: '"Turn out" means to end up a certain way or attend.'
      },
      {
        particle: 'DOWN',
        isCorrect: true,
        mishapAnim: 'reject_offer',
        mishapProp: 'folder',
        mishapCaption: 'Clear dispatch!',
        explanation: '"Turn down" means to refuse or reject an offer.'
      }
    ]
  }
];

export const ANCHOR_TIPS: AnchorTip[] = [
  {
    title: 'CALM ANCHOR PAUSE — SHIFT 1 CLEAR!',
    subtitle: 'Take a deep breath. The broadcast clock is paused.',
    tip: 'Notice how one tiny particle flips a verb\'s entire meaning: GIVE UP (quit) vs. GIVE AWAY (reveal a secret), and PUT OFF (postpone) vs. PUT OUT (extinguish).',
    example: 'Coach Tip: Picture the action in the studio monitor before plugging the wire!'
  },
  {
    title: 'CALM ANCHOR PAUSE — SHIFT 2 CLEAR!',
    subtitle: 'Great wiring! Catch your breath before the final headline rush.',
    tip: 'LOOK INTO means investigate deeply, while LOOK UP means search a reference. CARRY OUT executes a plan, while CARRY ON keeps going!',
    example: 'Up Next: Final Shift — Watch out for "COMPLY WITH", "CALL OFF", and "TURN DOWN"!'
  }
];
