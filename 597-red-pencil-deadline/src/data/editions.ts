import { GalleyEdition } from '../types';

export const GALLEY_EDITIONS: GalleyEdition[] = [
  // =========================================================================
  // EDITION 1: THE MORNING CHRONICLE (8 errors + 5 already-correct decoys)
  // =========================================================================
  {
    id: 'edition-1',
    masthead: 'THE MORNING CHRONICLE',
    volumeLine: 'VOL. LXII — NO. 14',
    editionLine: 'FINAL CITY EDITION',
    priceLine: 'FIVE CENTS',
    proofCode: 'GALLEY #104 — COPY DESK FINAL',
    headline: 'Harbor Bridge Reopens Ahead of Schedule',
    byline: 'By Clara Holloway, Metro Desk',
    dateline: 'BAYSIDE —',
    deadlineSeconds: 150,
    paragraphs: [
      [
        { type: 'text', text: 'Commuters cheered at dawn as city engineers swung open the gates of the newly reinforced Harbor Bridge. ' },
        {
          type: 'span',
          span: {
            id: 'e1-1',
            originalText: 'The crew of structural engineers have finished',
            isError: true,
            category: 'subject-verb',
            options: [
              { text: 'The crew of structural engineers has finished', isCorrect: true },
              { text: 'The crew of structural engineers were finishing', isCorrect: false },
              { text: 'The crew of structural engineers are finished', isCorrect: false },
            ],
            explanation: 'Singular subject "crew" takes the singular verb "has finished."',
          },
        },
        { type: 'text', text: ' the steel decking three weeks ahead of the winter timetable. ' },
        {
          type: 'span',
          span: {
            id: 'e1-d1',
            originalText: 'Ferry operators adjusted their morning schedules',
            isError: false,
            explanation: 'Already correct! "Their" properly shows possession for "Ferry operators."',
          },
        },
        { type: 'text', text: ' to ease downtown congestion.' },
      ],
      [
        { type: 'text', text: 'Local merchants expect a sharp rise in foot traffic, noting that the repairs will have a lasting ' },
        {
          type: 'span',
          span: {
            id: 'e1-2',
            originalText: 'affect on waterfront shops',
            isError: true,
            category: 'homophone',
            options: [
              { text: 'effect on waterfront shops', isCorrect: true },
              { text: 'affecting on waterfront shops', isCorrect: false },
              { text: 'infect on waterfront shops', isCorrect: false },
            ],
            explanation: 'Use the noun "effect" for a result; "affect" is usually a verb.',
          },
        },
        { type: 'text', text: ' all winter long.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-3',
            originalText: 'Traffic moved smoothly across the span, drivers honked in celebration.',
            isError: true,
            category: 'comma-splice',
            options: [
              { text: 'Traffic moved smoothly across the span, and drivers honked in celebration.', isCorrect: true },
              { text: 'Traffic moved smoothly, across the span drivers honked in celebration.', isCorrect: false },
              { text: 'Traffic moved smoothly across the span drivers honked in celebration.', isCorrect: false },
            ],
            explanation: 'Two independent clauses cannot be joined with only a comma; add a conjunction or semicolon.',
          },
        },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-4',
            originalText: 'Walking along the new pedestrian lane, the harbor skyline sparkled in the mist.',
            isError: true,
            category: 'dangling-modifier',
            options: [
              { text: 'Walking along the new pedestrian lane, joggers watched the harbor skyline sparkle in the mist.', isCorrect: true },
              { text: 'Walking along the new pedestrian lane, the mist sparkled over the skyline.', isCorrect: false },
              { text: 'The harbor skyline, walking along the new pedestrian lane, sparkled.', isCorrect: false },
            ],
            explanation: 'The skyline cannot walk! Place the actual walker ("joggers") right after the introductory phrase.',
          },
        },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-d2',
            originalText: 'Neither the mayor nor the council members expected',
            isError: false,
            explanation: 'Already correct! With "neither...nor," the verb agrees with the nearer subject ("members").',
          },
        },
        { type: 'text', text: ' such brisk progress after October storms.' },
      ],
      [
        { type: 'text', text: 'Inspectors checked every suspension cable to verify ' },
        {
          type: 'span',
          span: {
            id: 'e1-5',
            originalText: "it's tension rating",
            isError: true,
            category: 'homophone',
            options: [
              { text: 'its tension rating', isCorrect: true },
              { text: "its' tension rating", isCorrect: false },
              { text: 'it is tension rating', isCorrect: false },
            ],
            explanation: '"Its" is possessive; "it\'s" is a contraction meaning "it is."',
          },
        },
        { type: 'text', text: ' before certifying the bridge for heavy transit buses.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-6',
            originalText: 'Each of the four tollbooths are equipped',
            isError: true,
            category: 'subject-verb',
            options: [
              { text: 'Each of the four tollbooths is equipped', isCorrect: true },
              { text: 'Each of the four tollbooths were equipped', isCorrect: false },
              { text: 'Each of the four tollbooths have equipped', isCorrect: false },
            ],
            explanation: '"Each" is always singular and requires the singular verb "is equipped."',
          },
        },
        { type: 'text', text: ' with automated lighting sensors.' },
      ],
      [
        { type: 'text', text: 'Officials announced that ' },
        {
          type: 'span',
          span: {
            id: 'e1-7',
            originalText: 'a seperate ribbon-cutting ceremony',
            isError: true,
            category: 'spelling-caps',
            options: [
              { text: 'a separate ribbon-cutting ceremony', isCorrect: true },
              { text: 'a separete ribbon-cutting ceremony', isCorrect: false },
              { text: 'a Seperate ribbon-cutting ceremony', isCorrect: false },
            ],
            explanation: '"Separate" is spelled with an "a" in the middle (sep-a-rate).',
          },
        },
        { type: 'text', text: ' will honor the ironworkers on Saturday.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-d3',
            originalText: 'Although the wind stayed brisk, spectators lingered by the rail.',
            isError: false,
            explanation: 'Already correct! Dependent clause followed by a comma and independent clause.',
          },
        },
      ],
      [
        { type: 'text', text: 'Transit officials promised that ' },
        {
          type: 'span',
          span: {
            id: 'e1-8',
            originalText: 'at this current point in time, buses will resume',
            isError: true,
            category: 'concision',
            options: [
              { text: 'buses will now resume', isCorrect: true },
              { text: 'at this exact present moment of time, buses will resume', isCorrect: false },
              { text: 'currently at this point in time, buses will resume', isCorrect: false },
            ],
            explanation: '"At this current point in time" is wordy filler; "now" conveys the same meaning cleanly.',
          },
        },
        { type: 'text', text: ' regular express routes.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-d4',
            originalText: 'The Bayside Historical Society archived blueprints',
            isError: false,
            explanation: 'Already correct! Proper organization names are capitalized.',
          },
        },
        { type: 'text', text: ' from the 1938 dedication.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e1-d5',
            originalText: 'Engineers credited careful planning for the early finish.',
            isError: false,
            explanation: 'Already correct! Clear, concise, and grammatically sound.',
          },
        },
      ],
    ],
  },

  // =========================================================================
  // EDITION 2: THE EVENING DISPATCH (9 errors + 5 already-correct decoys)
  // =========================================================================
  {
    id: 'edition-2',
    masthead: 'THE EVENING DISPATCH',
    volumeLine: 'VOL. XLVIII — NO. 219',
    editionLine: 'LATE NIGHT EDITION',
    priceLine: 'FIVE CENTS',
    proofCode: 'GALLEY #209 — PRESS LOCK IN 3 MIN',
    headline: 'City Observatory Tracks Rare Emerald Comet',
    byline: 'By Arthur Finch, Science Desk',
    dateline: 'CRESTVIEW —',
    deadlineSeconds: 165,
    paragraphs: [
      [
        { type: 'text', text: 'Hundreds of stargazers gathered on Observatory Hill last night as astronomers aimed ' },
        {
          type: 'span',
          span: {
            id: 'e2-1',
            originalText: 'there brass telescopes toward the northern horizon',
            isError: true,
            category: 'homophone',
            options: [
              { text: 'their brass telescopes toward the northern horizon', isCorrect: true },
              { text: "they're brass telescopes toward the northern horizon", isCorrect: false },
              { text: 'theirs brass telescopes toward the northern horizon', isCorrect: false },
            ],
            explanation: 'Use possessive "their," not location word "there."',
          },
        },
        { type: 'text', text: '. ' },
        {
          type: 'span',
          span: {
            id: 'e2-d1',
            originalText: 'The comet, which orbits the sun every four centuries,',
            isError: false,
            explanation: 'Already correct! Nonessential relative clause is properly set off with commas.',
          },
        },
        { type: 'text', text: ' glowed faintly above the pine ridge.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e2-2',
            originalText: 'Peering through the main lens, the glowing tail looked like spun silver.',
            isError: true,
            category: 'dangling-modifier',
            options: [
              { text: 'Peering through the main lens, visitors saw a glowing tail like spun silver.', isCorrect: true },
              { text: 'Peering through the main lens, spun silver looked like the glowing tail.', isCorrect: false },
              { text: 'The glowing tail, peering through the main lens, looked like silver.', isCorrect: false },
            ],
            explanation: 'The comet\'s tail cannot peer through a lens; name the observers ("visitors") right after the modifier.',
          },
        },
        { type: 'text', text: ' ' },
        {
          type: 'span',
          span: {
            id: 'e2-3',
            originalText: 'The dome rotated slowly, the crowd fell silent.',
            isError: true,
            category: 'comma-splice',
            options: [
              { text: 'The dome rotated slowly; the crowd fell silent.', isCorrect: true },
              { text: 'The dome rotated slowly the crowd fell silent.', isCorrect: false },
              { text: 'The dome, rotated slowly, the crowd fell silent.', isCorrect: false },
            ],
            explanation: 'Join two complete sentences with a semicolon or a comma plus conjunction.',
          },
        },
      ],
      [
        { type: 'text', text: 'Director Evelyn Park noted that ' },
        {
          type: 'span',
          span: {
            id: 'e2-4',
            originalText: 'a collection of glass star plates were displayed',
            isError: true,
            category: 'subject-verb',
            options: [
              { text: 'a collection of glass star plates was displayed', isCorrect: true },
              { text: 'a collection of glass star plates are displayed', isCorrect: false },
              { text: 'a collection of glass star plates have displayed', isCorrect: false },
            ],
            explanation: 'Singular subject "collection" requires the singular verb "was displayed."',
          },
        },
        { type: 'text', text: ' in the rotunda for visiting students. ' },
        {
          type: 'span',
          span: {
            id: 'e2-d2',
            originalText: 'High clouds drifted east before midnight,',
            isError: false,
            explanation: 'Already correct! Clear phrasing and punctuation.',
          },
        },
        { type: 'text', text: ' leaving crisp skies until dawn.' },
      ],
      [
        { type: 'text', text: 'Volunteers reminded families that ' },
        {
          type: 'span',
          span: {
            id: 'e2-5',
            originalText: 'the observatory is farther than',
            isError: false,
            explanation: 'Already correct! "Farther" properly refers to physical distance.',
          },
        },
        { type: 'text', text: ' the lower parking terrace, so flashlights were handed out. ' },
        {
          type: 'span',
          span: {
            id: 'e2-6',
            originalText: 'Local science clubs plan to meet next tuesday',
            isError: true,
            category: 'spelling-caps',
            options: [
              { text: 'Local science clubs plan to meet next Tuesday', isCorrect: true },
              { text: 'Local Science Clubs plan to meet next tuesday', isCorrect: false },
              { text: 'Local science clubs plan to meet Next Tuesday', isCorrect: false },
            ],
            explanation: 'Days of the week ("Tuesday") must always be capitalized.',
          },
        },
        { type: 'text', text: ' to compare sketches of the nucleus.' },
      ],
      [
        { type: 'text', text: 'Because the comet moves ' },
        {
          type: 'span',
          span: {
            id: 'e2-7',
            originalText: 'past Jupiter quicker then earlier charts predicted',
            isError: true,
            category: 'homophone',
            options: [
              { text: 'past Jupiter quicker than earlier charts predicted', isCorrect: true },
              { text: 'passed Jupiter quicker then earlier charts predicted', isCorrect: false },
              { text: 'past Jupiter quicker there earlier charts predicted', isCorrect: false },
            ],
            explanation: 'Use "than" for comparisons; "then" refers to time.',
          },
        },
        { type: 'text', text: ', staff updated the public viewing calendar. ' },
        {
          type: 'span',
          span: {
            id: 'e2-8',
            originalText: 'The viewing deck will remain completely and totally open',
            isError: true,
            category: 'concision',
            options: [
              { text: 'The viewing deck will remain open', isCorrect: true },
              { text: 'The viewing deck will remain fully and completely open', isCorrect: false },
              { text: 'The viewing deck will stay totally and utterly open', isCorrect: false },
            ],
            explanation: '"Completely and totally" are redundant modifiers; cut them for crisp newspaper copy.',
          },
        },
        { type: 'text', text: ' through Friday night.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e2-9',
            originalText: 'Students recorded the measurements, they also photographed the horizon.',
            isError: true,
            category: 'comma-splice',
            options: [
              { text: 'Students recorded the measurements and photographed the horizon.', isCorrect: true },
              { text: 'Students recorded, the measurements, they photographed the horizon.', isCorrect: false },
              { text: 'Students recorded the measurements they also photographed the horizon.', isCorrect: false },
            ],
            explanation: 'Fix the comma splice by combining into a clean compound predicate or using a semicolon.',
          },
        },
        { type: 'text', text: ' ' },
        {
          type: 'span',
          span: {
            id: 'e2-d4',
            originalText: 'Park praised the young observers for their patience',
            isError: false,
            explanation: 'Already correct! Proper verb tense and pronoun agreement.',
          },
        },
        { type: 'text', text: ', calling the night ' },
        {
          type: 'span',
          span: {
            id: 'e2-10',
            originalText: 'a truely unforgettable celestial show.',
            isError: true,
            category: 'spelling-caps',
            options: [
              { text: 'a truly unforgettable celestial show.', isCorrect: true },
              { text: 'a truley unforgettable celestial show.', isCorrect: false },
              { text: 'a trueley unforgettable celestial show.', isCorrect: false },
            ],
            explanation: '"Truly" drops the silent "e" from "true."',
          },
        },
        { type: 'text', text: ' ' },
        {
          type: 'span',
          span: {
            id: 'e2-d5',
            originalText: 'Admission remains free for all city residents.',
            isError: false,
            explanation: 'Already correct! Clean, direct closing sentence.',
          },
        },
      ],
    ],
  },

  // =========================================================================
  // EDITION 3: THE SUNDAY GAZETTE (10 errors + 6 already-correct decoys)
  // =========================================================================
  {
    id: 'edition-3',
    masthead: 'THE SUNDAY GAZETTE',
    volumeLine: 'VOL. LXXX — NO. 42',
    editionLine: 'SUNDAY SPECIAL EDITION',
    priceLine: 'TEN CENTS',
    proofCode: 'GALLEY #318 — FINAL PRESS RUN',
    headline: 'Botanical Conservatory Unveils Restored Glass Dome',
    byline: 'By Miriam Vance, Civic Features',
    dateline: 'OAKRIDGE —',
    deadlineSeconds: 180,
    paragraphs: [
      [
        { type: 'text', text: 'Sunlight poured through two thousand hand-fitted panes yesterday as the Civic Conservatory reopened its Victorian palm house. ' },
        {
          type: 'span',
          span: {
            id: 'e3-1',
            originalText: 'The list of rare tropical ferns are posted',
            isError: true,
            category: 'subject-verb',
            options: [
              { text: 'The list of rare tropical ferns is posted', isCorrect: true },
              { text: 'The list of rare tropical ferns were posted', isCorrect: false },
              { text: 'The list of rare tropical ferns have posted', isCorrect: false },
            ],
            explanation: 'Singular subject "list" takes the singular verb "is posted."',
          },
        },
        { type: 'text', text: ' beside the iron archway. ' },
        {
          type: 'span',
          span: {
            id: 'e3-d1',
            originalText: 'Botanists carefully acclimated every orchid',
            isError: false,
            explanation: 'Already correct! Clear active voice and accurate spelling.',
          },
        },
        { type: 'text', text: ' during the six-month restoration.' },
      ],
      [
        { type: 'text', text: 'Architects designed vents so ' },
        {
          type: 'span',
          span: {
            id: 'e3-2',
            originalText: 'warm air can rise without loosing humidity',
            isError: true,
            category: 'homophone',
            options: [
              { text: 'warm air can rise without losing humidity', isCorrect: true },
              { text: 'warm air can rise without loosed humidity', isCorrect: false },
              { text: 'warm air can rise without lossing humidity', isCorrect: false },
            ],
            explanation: '"Losing" means ceasing to retain; "loosing" means untying or releasing.',
          },
        },
        { type: 'text', text: ' during July heat waves. ' },
        {
          type: 'span',
          span: {
            id: 'e3-3',
            originalText: 'Strolling beneath the banyan canopy, the scent of jasmine greeted every guest.',
            isError: true,
            category: 'dangling-modifier',
            options: [
              { text: 'Strolling beneath the banyan canopy, guests inhaled the scent of jasmine.', isCorrect: true },
              { text: 'Strolling beneath the banyan canopy, jasmine greeted every guest.', isCorrect: false },
              { text: 'The scent of jasmine, strolling beneath the canopy, greeted guests.', isCorrect: false },
            ],
            explanation: 'A scent cannot stroll! Place "guests" immediately after the participial phrase.',
          },
        },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e3-4',
            originalText: 'Rainwater feeds the courtyard fountain, it also waters the citrus grove.',
            isError: true,
            category: 'comma-splice',
            options: [
              { text: 'Rainwater feeds the courtyard fountain, and it also waters the citrus grove.', isCorrect: true },
              { text: 'Rainwater feeds, the courtyard fountain it also waters the citrus grove.', isCorrect: false },
              { text: 'Rainwater feeds the courtyard fountain it also waters the citrus grove.', isCorrect: false },
            ],
            explanation: 'Add a coordinating conjunction ("and") after the comma to fix the comma splice.',
          },
        },
        { type: 'text', text: ' ' },
        {
          type: 'span',
          span: {
            id: 'e3-d2',
            originalText: 'Although the project required custom ironwork,',
            isError: false,
            explanation: 'Already correct! Introductory subordinate clause with proper comma.',
          },
        },
        { type: 'text', text: ' private grants covered the entire budget.' },
      ],
      [
        { type: 'text', text: 'Head curator Thomas Reed said ' },
        {
          type: 'span',
          span: {
            id: 'e3-5',
            originalText: 'his staff will gladly recieve school tours',
            isError: true,
            category: 'spelling-caps',
            options: [
              { text: 'his staff will gladly receive school tours', isCorrect: true },
              { text: 'his staff will gladly receve school tours', isCorrect: false },
              { text: 'his staff will gladly recive school tours', isCorrect: false },
            ],
            explanation: 'Remember "i before e, except after c": "receive."',
          },
        },
        { type: 'text', text: ' every weekday morning. ' },
        {
          type: 'span',
          span: {
            id: 'e3-6',
            originalText: 'Everyone among the volunteers bring',
            isError: true,
            category: 'subject-verb',
            options: [
              { text: 'Everyone among the volunteers brings', isCorrect: true },
              { text: 'Everyone among the volunteers are bringing', isCorrect: false },
              { text: 'Everyone among the volunteers were bringing', isCorrect: false },
            ],
            explanation: 'Indefinite pronoun "Everyone" is singular and takes "brings."',
          },
        },
        { type: 'text', text: ' years of horticulture experience.' },
      ],
      [
        { type: 'text', text: 'Visitors asked whether ' },
        {
          type: 'span',
          span: {
            id: 'e3-7',
            originalText: 'the conservatory sits near oakridge river',
            isError: true,
            category: 'spelling-caps',
            options: [
              { text: 'the conservatory sits near Oakridge River', isCorrect: true },
              { text: 'the Conservatory sits near oakridge river', isCorrect: false },
              { text: 'the conservatory sits near Oakridge river', isCorrect: false },
            ],
            explanation: 'Capitalize both words in a specific geographic proper noun ("Oakridge River").',
          },
        },
        { type: 'text', text: ', and guides pointed out the shaded footpath. ' },
        {
          type: 'span',
          span: {
            id: 'e3-d3',
            originalText: 'The historic clock tower chimes on the hour.',
            isError: false,
            explanation: 'Already correct! Proper subject-verb agreement and clear wording.',
          },
        },
      ],
      [
        { type: 'text', text: 'Reed added that ' },
        {
          type: 'span',
          span: {
            id: 'e3-8',
            originalText: 'the glass panes reflect to much glare',
            isError: true,
            category: 'homophone',
            options: [
              { text: 'the glass panes reflect too much glare', isCorrect: true },
              { text: 'the glass panes reflect two much glare', isCorrect: false },
              { text: 'the glass panes reflect to many glare', isCorrect: false },
            ],
            explanation: 'Use "too" to mean "excessively"; "to" is a preposition.',
          },
        },
        { type: 'text', text: ' unless canvas shades are lowered at noon. ' },
        {
          type: 'span',
          span: {
            id: 'e3-9',
            originalText: 'In order to be able to protect the seedlings,',
            isError: true,
            category: 'concision',
            options: [
              { text: 'To protect the seedlings,', isCorrect: true },
              { text: 'For the purpose of being able to protect the seedlings,', isCorrect: false },
              { text: 'In order to have the ability to protect the seedlings,', isCorrect: false },
            ],
            explanation: 'Replace wordy "In order to be able to" with a crisp infinitive: "To protect."',
          },
        },
        { type: 'text', text: ' gardeners mist the beds twice daily.' },
      ],
      [
        {
          type: 'span',
          span: {
            id: 'e3-10',
            originalText: 'The brass plaques shine brightly, the wooden benches smell of cedar.',
            isError: true,
            category: 'comma-splice',
            options: [
              { text: 'The brass plaques shine brightly; the wooden benches smell of cedar.', isCorrect: true },
              { text: 'The brass plaques shine brightly the wooden benches smell of cedar.', isCorrect: false },
              { text: 'The brass plaques, shine brightly, the wooden benches smell of cedar.', isCorrect: false },
            ],
            explanation: 'Separate the two independent clauses with a semicolon or period.',
          },
        },
        { type: 'text', text: ' ' },
        {
          type: 'span',
          span: {
            id: 'e3-d4',
            originalText: 'Weekend concerts will begin next month,',
            isError: false,
            explanation: 'Already correct! Clean grammar and punctuation.',
          },
        },
        { type: 'text', text: ' featuring ' },
        {
          type: 'span',
          span: {
            id: 'e3-d5',
            originalText: 'musicians from the municipal chamber ensemble.',
            isError: false,
            explanation: 'Already correct! No capitalization or agreement errors.',
          },
        },
        { type: 'text', text: ' ' },
        {
          type: 'span',
          span: {
            id: 'e3-d6',
            originalText: 'Tickets may be reserved at the main gate.',
            isError: false,
            explanation: 'Already correct! Clear, concise closing line.',
          },
        },
      ],
    ],
  },
];

export function countEditionSpans(edition: GalleyEdition): { errors: number; decoys: number } {
  let errors = 0;
  let decoys = 0;
  for (const para of edition.paragraphs) {
    for (const seg of para) {
      if (seg.type === 'span') {
        if (seg.span.isError) errors++;
        else decoys++;
      }
    }
  }
  return { errors, decoys };
}
