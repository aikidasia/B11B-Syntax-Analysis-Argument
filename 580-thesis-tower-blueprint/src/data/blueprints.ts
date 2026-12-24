import type { FloorSpec, OutlineCard, SlotRole, TowerBlueprint } from '../types';

function makeStandardFloors(): FloorSpec[] {
  return [
    {
      floor: 5,
      elevation: 'EL +48',
      title: 'Floor 5 · Roof / Conclusion',
      badgeText: 'SYNTHESIS',
      badgeClass: 'roof',
      slots: [
        {
          id: 'conclusion',
          floor: 5,
          label: 'CONCLUSION SLOT',
          placeholder: 'Drop the synthesis conclusion (avoid copy-paste!)',
        },
      ],
    },
    {
      floor: 4,
      elevation: 'EL +36',
      title: 'Floor 4 · Body Paragraph 3',
      badgeText: 'PRONG 3',
      badgeClass: 'p3',
      prong: 3,
      slots: [
        {
          id: 'topic_3',
          floor: 4,
          label: 'TOPIC SENTENCE · P3',
          placeholder: 'Maps to Thesis Prong 3 (Violet)',
          prong: 3,
        },
        {
          id: 'evidence_3',
          floor: 4,
          label: 'EVIDENCE · P3',
          placeholder: 'Fact or study supporting Body 3',
          prong: 3,
        },
      ],
    },
    {
      floor: 3,
      elevation: 'EL +24',
      title: 'Floor 3 · Body Paragraph 2',
      badgeText: 'PRONG 2',
      badgeClass: 'p2',
      prong: 2,
      slots: [
        {
          id: 'topic_2',
          floor: 3,
          label: 'TOPIC SENTENCE · P2',
          placeholder: 'Maps to Thesis Prong 2 (Emerald)',
          prong: 2,
        },
        {
          id: 'evidence_2',
          floor: 3,
          label: 'EVIDENCE · P2',
          placeholder: 'Fact or study supporting Body 2',
          prong: 2,
        },
      ],
    },
    {
      floor: 2,
      elevation: 'EL +12',
      title: 'Floor 2 · Body Paragraph 1',
      badgeText: 'PRONG 1',
      badgeClass: 'p1',
      prong: 1,
      slots: [
        {
          id: 'topic_1',
          floor: 2,
          label: 'TOPIC SENTENCE · P1',
          placeholder: 'Maps to Thesis Prong 1 (Amber)',
          prong: 1,
        },
        {
          id: 'evidence_1',
          floor: 2,
          label: 'EVIDENCE · P1',
          placeholder: 'Fact or study supporting Body 1',
          prong: 1,
        },
      ],
    },
    {
      floor: 1,
      elevation: 'EL +00',
      title: 'Floor 1 · Foundation / Intro',
      badgeText: 'FOUNDATION',
      badgeClass: 'base',
      slots: [
        {
          id: 'hook',
          floor: 1,
          label: 'HOOK SLOT',
          placeholder: 'Opening sentence that grabs the reader',
        },
        {
          id: 'thesis',
          floor: 1,
          label: '3-PRONG THESIS SLOT',
          placeholder: 'Main claim with 3 parallel reasons',
        },
      ],
    },
  ];
}

export const TOWER_BLUEPRINTS: TowerBlueprint[] = [
  {
    id: 'urban-gardens',
    code: 'TOWER 01 // CIVIC GREEN',
    title: 'Urban Rooftop Gardens',
    subtitle: '5-Paragraph Persuasive Essay · G6–G8',
    floors: makeStandardFloors(),
    cards: [
      {
        id: 'ug-hook',
        code: 'CARD 01',
        kind: 'hook',
        targetSlot: 'hook',
        text: 'As city skylines grow denser each year, empty concrete roofs are quietly transforming into thriving green oases.',
      },
      {
        id: 'ug-thesis',
        code: 'CARD 02',
        kind: 'thesis',
        targetSlot: 'thesis',
        text: 'Cities should invest in rooftop gardens because they lower summer energy bills, grow fresh local produce, and filter urban rainwater.',
        thesisProngs: [
          { prong: 1, phrase: 'lower summer energy bills' },
          { prong: 2, phrase: 'grow fresh local produce' },
          { prong: 3, phrase: 'filter urban rainwater' },
        ],
      },
      {
        id: 'ug-topic-1',
        code: 'CARD 03',
        kind: 'topic',
        prong: 1,
        targetSlot: 'topic_1',
        text: 'First, layers of soil and vegetation insulate buildings and cut summer air-conditioning costs.',
      },
      {
        id: 'ug-ev-1',
        code: 'CARD 04',
        kind: 'evidence',
        prong: 1,
        targetSlot: 'evidence_1',
        text: 'A 2023 municipal study found that green roofs reduced rooftop heat by 30°F and trimmed cooling bills by 18%.',
      },
      {
        id: 'ug-topic-2',
        code: 'CARD 05',
        kind: 'topic',
        prong: 2,
        targetSlot: 'topic_2',
        text: 'In addition, rooftop garden beds supply neighborhoods with nutritious vegetables harvested just blocks away.',
      },
      {
        id: 'ug-ev-2',
        code: 'CARD 06',
        kind: 'evidence',
        prong: 2,
        targetSlot: 'evidence_2',
        text: 'Community rooftop farms in Chicago produce over 40,000 pounds of tomatoes, herbs, and greens for local markets each season.',
      },
      {
        id: 'ug-topic-3',
        code: 'CARD 07',
        kind: 'topic',
        prong: 3,
        targetSlot: 'topic_3',
        text: 'Finally, planted rooftops absorb heavy downpours before polluted runoff can overwhelm storm drains.',
      },
      {
        id: 'ug-ev-3',
        code: 'CARD 08',
        kind: 'evidence',
        prong: 3,
        targetSlot: 'evidence_3',
        text: 'Engineers measured that a four-inch soil layer retains nearly 65% of annual rainfall, keeping streets drier during storms.',
      },
      {
        id: 'ug-conc-good',
        code: 'CARD 09',
        kind: 'conclusion_synthesis',
        targetSlot: 'conclusion',
        text: 'By cooling overheated buildings, feeding communities, and managing storm runoff, rooftop gardens turn unused concrete into a resilient urban future.',
      },
      {
        id: 'ug-conc-bad',
        code: 'CARD 10',
        kind: 'conclusion_copypaste',
        targetSlot: null,
        text: 'In conclusion, cities should invest in rooftop gardens because they lower summer energy bills, grow fresh local produce, and filter urban rainwater.',
      },
    ],
  },
  {
    id: 'renewable-microgrids',
    code: 'TOWER 02 // CLEAN GRID',
    title: 'Solar & Wind Microgrids',
    subtitle: '5-Paragraph Argument Essay · G6–G8',
    floors: makeStandardFloors(),
    cards: [
      {
        id: 'rm-hook',
        code: 'CARD 01',
        kind: 'hook',
        targetSlot: 'hook',
        text: 'When a winter storm knocks out a single central power line, an entire town can go dark within seconds.',
      },
      {
        id: 'rm-thesis',
        code: 'CARD 02',
        kind: 'thesis',
        targetSlot: 'thesis',
        text: 'Communities should adopt renewable microgrids because they keep power on during blackouts, shrink carbon emissions, and create local technical jobs.',
        thesisProngs: [
          { prong: 1, phrase: 'keep power on during blackouts' },
          { prong: 2, phrase: 'shrink carbon emissions' },
          { prong: 3, phrase: 'create local technical jobs' },
        ],
      },
      {
        id: 'rm-topic-1',
        code: 'CARD 03',
        kind: 'topic',
        prong: 1,
        targetSlot: 'topic_1',
        text: 'Most importantly, battery-backed microgrids isolate neighborhoods from wider outages during severe weather.',
      },
      {
        id: 'rm-ev-1',
        code: 'CARD 04',
        kind: 'evidence',
        prong: 1,
        targetSlot: 'evidence_1',
        text: 'During a 2024 coastal hurricane, towns with solar microgrids kept hospitals and shelters powered for 72 hours while nearby grids failed.',
      },
      {
        id: 'rm-topic-2',
        code: 'CARD 05',
        kind: 'topic',
        prong: 2,
        targetSlot: 'topic_2',
        text: 'Beyond reliability, pairing neighborhood wind and solar panels sharply cuts greenhouse gas pollution.',
      },
      {
        id: 'rm-ev-2',
        code: 'CARD 06',
        kind: 'evidence',
        prong: 2,
        targetSlot: 'evidence_2',
        text: 'Replacing diesel backup generators with community solar arrays prevented 1,400 tons of carbon dioxide emissions in one county last year.',
      },
      {
        id: 'rm-topic-3',
        code: 'CARD 07',
        kind: 'topic',
        prong: 3,
        targetSlot: 'topic_3',
        text: 'Equally valuable, building and maintaining neighborhood grids opens high-skill careers for local residents.',
      },
      {
        id: 'rm-ev-3',
        code: 'CARD 08',
        kind: 'evidence',
        prong: 3,
        targetSlot: 'evidence_3',
        text: 'Regional workforce reports show clean-energy installations added 320 electrician and technician apprenticeships across three rural districts.',
      },
      {
        id: 'rm-conc-good',
        code: 'CARD 09',
        kind: 'conclusion_synthesis',
        targetSlot: 'conclusion',
        text: 'Renewable microgrids do more than deliver electricity—they fortify towns against storms, protect the climate, and energize local economies for decades.',
      },
      {
        id: 'rm-conc-bad',
        code: 'CARD 10',
        kind: 'conclusion_copypaste',
        targetSlot: null,
        text: 'To sum up, communities should adopt renewable microgrids because they keep power on during blackouts, shrink carbon emissions, and create local technical jobs.',
      },
    ],
  },
  {
    id: 'space-exploration',
    code: 'TOWER 03 // ORBITAL LAB',
    title: 'Robotic Space Exploration',
    subtitle: '5-Paragraph Informational Essay · G6–G8',
    floors: makeStandardFloors(),
    cards: [
      {
        id: 'se-hook',
        code: 'CARD 01',
        kind: 'hook',
        targetSlot: 'hook',
        text: 'Long before astronauts step onto distant worlds, robotic scouts are already mapping craters and analyzing alien dust.',
      },
      {
        id: 'se-thesis',
        code: 'CARD 02',
        kind: 'thesis',
        targetSlot: 'thesis',
        text: 'Space agencies should prioritize robotic missions because they protect human lives, stretch mission budgets, and endure extreme environments.',
        thesisProngs: [
          { prong: 1, phrase: 'protect human lives' },
          { prong: 2, phrase: 'stretch mission budgets' },
          { prong: 3, phrase: 'endure extreme environments' },
        ],
      },
      {
        id: 'se-topic-1',
        code: 'CARD 03',
        kind: 'topic',
        prong: 1,
        targetSlot: 'topic_1',
        text: 'First, autonomous probes eliminate the life-threatening hazards of deep-space radiation and risky planetary landings.',
      },
      {
        id: 'se-ev-1',
        code: 'CARD 04',
        kind: 'evidence',
        prong: 1,
        targetSlot: 'evidence_1',
        text: 'Uncrewed landers have executed over twenty planetary touchdowns without risking a single astronaut’s health or needing rescue plans.',
      },
      {
        id: 'se-topic-2',
        code: 'CARD 05',
        kind: 'topic',
        prong: 2,
        targetSlot: 'topic_2',
        text: 'Furthermore, robotic spacecraft deliver groundbreaking discoveries at a fraction of the cost of crewed flights.',
      },
      {
        id: 'se-ev-2',
        code: 'CARD 06',
        kind: 'evidence',
        prong: 2,
        targetSlot: 'evidence_2',
        text: 'Because rovers need no oxygen, food, or return rockets, orbital probes typically cost less than one-tenth of a comparable human mission.',
      },
      {
        id: 'se-topic-3',
        code: 'CARD 07',
        kind: 'topic',
        prong: 3,
        targetSlot: 'topic_3',
        text: 'Finally, rugged mechanical explorers can operate for years in freezing darkness and crushing atmospheric pressure.',
      },
      {
        id: 'se-ev-3',
        code: 'CARD 08',
        kind: 'evidence',
        prong: 3,
        targetSlot: 'evidence_3',
        text: 'Deep-space probes have survived temperatures below -200°C and transmitted crisp data from the outer solar system for over a decade.',
      },
      {
        id: 'se-conc-good',
        code: 'CARD 09',
        kind: 'conclusion_synthesis',
        targetSlot: 'conclusion',
        text: 'Safe, cost-effective, and remarkably tough, robotic scouts expand humanity’s reach across the cosmos and chart the path for future explorers.',
      },
      {
        id: 'se-conc-bad',
        code: 'CARD 10',
        kind: 'conclusion_copypaste',
        targetSlot: null,
        text: 'In conclusion, space agencies should prioritize robotic missions because they protect human lives, stretch mission budgets, and endure extreme environments.',
      },
    ],
  },
];

/** Deterministic Fisher-Yates shuffle so each tower starts nicely scrambled */
export function shuffleCards(cards: OutlineCard[], seed = 1337): OutlineCard[] {
  const arr = [...cards];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Assign neutral display codes (CARD A..J) after shuffling so order doesn't spoil answers
  const letters = 'ABCDEFGHIJ';
  return arr.map((card, idx) => ({
    ...card,
    code: `CARD ${letters[idx] ?? idx + 1}`,
  }));
}

export function getRejectionReason(card: OutlineCard, slotId: SlotRole): string {
  if (card.kind === 'conclusion_copypaste') {
    return 'COPY-PASTE REJECTED: A strong conclusion synthesizes ideas in fresh words rather than repeating the thesis verbatim.';
  }
  if (slotId === 'hook') {
    return 'FOUNDATION MISMATCH: The Hook slot needs an engaging opening sentence that draws readers into the topic.';
  }
  if (slotId === 'thesis') {
    return 'FOUNDATION MISMATCH: The Thesis slot needs the central claim listing all 3 parallel prongs.';
  }
  if (slotId === 'conclusion') {
    return 'ROOF MISMATCH: The Conclusion slot requires a final sentence that synthesizes all 3 prongs in fresh words.';
  }
  if (slotId.startsWith('topic_')) {
    const targetProng = slotId.slice(-1);
    if (card.kind === 'topic') {
      return `PRONG MISMATCH: That Topic Sentence belongs to Prong ${card.prong}, not Prong ${targetProng}. Check the thesis order!`;
    }
    if (card.kind === 'evidence') {
      return `ROLE MISMATCH: That card is Evidence (fact/data). Slot a Topic Sentence for Prong ${targetProng} here.`;
    }
    return `STRUCTURAL MISMATCH: This slot needs the Topic Sentence that maps to Thesis Prong ${targetProng}.`;
  }
  if (slotId.startsWith('evidence_')) {
    const targetProng = slotId.slice(-1);
    if (card.kind === 'evidence') {
      return `EVIDENCE MISMATCH: That statistic supports Prong ${card.prong}, not Floor ${Number(targetProng) + 1}'s topic.`;
    }
    if (card.kind === 'topic') {
      return 'ROLE MISMATCH: That card is a Topic Sentence. Slot concrete Evidence (study, number, or example) here.';
    }
    return `STRUCTURAL MISMATCH: This slot needs supporting Evidence for Body Paragraph ${targetProng}.`;
  }
  return 'STRUCTURAL MISMATCH: That outline card does not lock into this floor slot.';
}
