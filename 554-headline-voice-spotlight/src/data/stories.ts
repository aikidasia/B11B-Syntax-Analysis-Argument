import type { ShiftMeta, StoryBrief, VoiceMode } from '../types';

export const SHIFTS: ShiftMeta[] = [
  {
    shift: 1,
    name: 'EDITION 1: MORNING DESK',
    subtitle: 'Active Accountability vs. Passive Emphasis',
  },
  {
    shift: 2,
    name: 'EDITION 2: SCIENCE & MYSTERY WIRE',
    subtitle: 'Lab Results, Unknown Culprits & Intentional Focus',
  },
  {
    shift: 3,
    name: 'EDITION 3: EVENING SPECIAL',
    subtitle: 'High-Stakes Breaking Copy & Nuanced Headlines',
  },
];

export const STORIES: StoryBrief[] = [
  // ===================== SHIFT 1: MORNING DESK =====================
  {
    id: 's1_1',
    shift: 1,
    desk: 'CITY DESK',
    isBreaking: false,
    briefTitle: 'CLEAR ACCOUNTABILITY',
    briefText: 'Put the spotlight directly on who made the decision to sign the transit bill.',
    doer: 'the mayor',
    receiver: 'the transit bill',
    activeVerb: 'signed',
    passiveVerb: 'was signed',
    passiveByVerb: 'was signed by',
    startVoice: 'passive_by',
    targetVoice: 'active',
    successNote: 'Active voice puts the actor ("The mayor") first for direct accountability.',
  },
  {
    id: 's1_2',
    shift: 1,
    desk: 'CRIME & MYSTERY',
    isBreaking: false,
    briefTitle: 'UNKNOWN CULPRIT',
    briefText: 'Police have no suspects yet! Focus on the window and omit the unknown actor.',
    doer: 'an unknown vandal',
    receiver: 'the library window',
    activeVerb: 'shattered',
    passiveVerb: 'was shattered',
    passiveByVerb: 'was shattered by',
    startVoice: 'active',
    targetVoice: 'passive_omit',
    successNote: 'Agentless passive voice omits an unknown actor and spotlights what happened.',
  },
  {
    id: 's1_3',
    shift: 1,
    desk: 'SPORTS WIRE',
    isBreaking: false,
    briefTitle: 'PUNCHY ACTION LEAD',
    briefText: 'Make the sports headline energetic and direct—lead with the player who scored!',
    doer: 'forward Maya Lin',
    receiver: 'the winning goal',
    activeVerb: 'drilled',
    passiveVerb: 'was drilled',
    passiveByVerb: 'was drilled by',
    startVoice: 'passive_by',
    targetVoice: 'active',
    successNote: 'Active voice makes action verbs punchier by leading with the doer.',
  },
  {
    id: 's1_4',
    shift: 1,
    desk: 'SCIENCE LAB',
    isBreaking: true,
    briefTitle: 'SCIENTIFIC METHOD',
    briefText: 'Lab report style: emphasize the mineral sample, not the technicians who tested it.',
    doer: 'the lab assistants',
    receiver: 'the mineral sample',
    activeVerb: 'heated',
    passiveVerb: 'was heated',
    passiveByVerb: 'was heated by',
    startVoice: 'active',
    targetVoice: 'passive_omit',
    successNote: 'Scientific writing often uses passive voice without an actor to focus on the procedure.',
  },
  {
    id: 's1_5',
    shift: 1,
    desk: 'METRO BEAT',
    isBreaking: false,
    briefTitle: 'LANDMARK IMPACT',
    briefText: 'Lead with the historic footbridge that suffered damage, while still naming the storm.',
    doer: 'the coastal gale',
    receiver: 'the historic footbridge',
    activeVerb: 'damaged',
    passiveVerb: 'was damaged',
    passiveByVerb: 'was damaged by',
    startVoice: 'active',
    targetVoice: 'passive_by',
    successNote: 'Passive voice with "by" spotlights the affected landmark while keeping the cause.',
  },
  {
    id: 's1_6',
    shift: 1,
    desk: 'SCHOOL GAZETTE',
    isBreaking: true,
    briefTitle: 'CREDIT THE CREATORS',
    briefText: 'Spotlight the robotics club directly for building the solar rover.',
    doer: 'the robotics club',
    receiver: 'the solar rover',
    activeVerb: 'built',
    passiveVerb: 'was built',
    passiveByVerb: 'was built by',
    startVoice: 'passive_by',
    targetVoice: 'active',
    successNote: 'Active voice gives clear, immediate credit to the people who did the work.',
  },

  // ===================== SHIFT 2: SCIENCE & MYSTERY WIRE =====================
  {
    id: 's2_1',
    shift: 2,
    desk: 'SCIENCE LAB',
    isBreaking: false,
    briefTitle: 'RESULT OVER RESEARCHER',
    briefText: 'Focus the reader on the new reef coral discovery—leave out the routine crew.',
    doer: 'marine surveyors',
    receiver: 'a rare coral reef',
    activeVerb: 'mapped',
    passiveVerb: 'was mapped',
    passiveByVerb: 'was mapped by',
    startVoice: 'active',
    targetVoice: 'passive_omit',
    successNote: 'Omitting the routine actor keeps the spotlight squarely on the discovery.',
  },
  {
    id: 's2_2',
    shift: 2,
    desk: 'INVESTIGATIVE',
    isBreaking: false,
    briefTitle: 'HOLD THEM ACCOUNTABLE',
    briefText: 'Readers need to know who canceled the ferry route—put the agency up front!',
    doer: 'the transit board',
    receiver: 'the harbor ferry',
    activeVerb: 'canceled',
    passiveVerb: 'was canceled',
    passiveByVerb: 'was canceled by',
    startVoice: 'passive_omit',
    targetVoice: 'active',
    successNote: 'Active voice prevents hiding responsibility behind a passive headline.',
  },
  {
    id: 's2_3',
    shift: 2,
    desk: 'CRIME & MYSTERY',
    isBreaking: true,
    briefTitle: 'MYSTERY HEIST',
    briefText: 'No one saw who took the antique compass! Report the theft without naming an actor.',
    doer: 'an unidentified thief',
    receiver: 'the brass compass',
    activeVerb: 'stole',
    passiveVerb: 'was stolen',
    passiveByVerb: 'was stolen by',
    startVoice: 'active',
    targetVoice: 'passive_omit',
    successNote: 'When the doer is unknown, agentless passive voice keeps the report factual.',
  },
  {
    id: 's2_4',
    shift: 2,
    desk: 'CULTURE DESK',
    isBreaking: false,
    briefTitle: 'SPOTLIGHT THE ARTWORK',
    briefText: 'Lead with the mural itself, while still crediting the local students at the end.',
    doer: 'eighth-grade artists',
    receiver: 'the station mural',
    activeVerb: 'painted',
    passiveVerb: 'was painted',
    passiveByVerb: 'was painted by',
    startVoice: 'active',
    targetVoice: 'passive_by',
    successNote: 'Passive voice with "by" keeps the mural as the subject while still naming the artists.',
  },
  {
    id: 's2_5',
    shift: 2,
    desk: 'TECH WIRE',
    isBreaking: false,
    briefTitle: 'DIRECT ENGINEERING LEAD',
    briefText: 'Put the spotlight on the software team that patched the power-grid bug.',
    doer: 'city engineers',
    receiver: 'the grid glitch',
    activeVerb: 'patched',
    passiveVerb: 'was patched',
    passiveByVerb: 'was patched by',
    startVoice: 'passive_by',
    targetVoice: 'active',
    successNote: 'Active voice delivers a crisp, direct lead centered on the engineers.',
  },
  {
    id: 's2_6',
    shift: 2,
    desk: 'SCIENCE LAB',
    isBreaking: true,
    briefTitle: 'EXPERIMENT RESULT',
    briefText: 'Report the water-filter result first and omit the unspecified lab group.',
    doer: 'the research team',
    receiver: 'the river water',
    activeVerb: 'filtered',
    passiveVerb: 'was filtered',
    passiveByVerb: 'was filtered by',
    startVoice: 'passive_by',
    targetVoice: 'passive_omit',
    successNote: 'Removing the "by" phrase keeps a science summary concise and result-focused.',
  },

  // ===================== SHIFT 3: EVENING SPECIAL =====================
  {
    id: 's3_1',
    shift: 3,
    desk: 'CITY DESK',
    isBreaking: false,
    briefTitle: 'PUBLIC SAFETY FOCUS',
    briefText: 'Lead with the flooded tunnel—readers care about the hazard first, then the cause.',
    doer: 'a burst water main',
    receiver: 'the north tunnel',
    activeVerb: 'flooded',
    passiveVerb: 'was flooded',
    passiveByVerb: 'was flooded by',
    startVoice: 'active',
    targetVoice: 'passive_by',
    successNote: 'Leading with the affected tunnel alerts commuters immediately while keeping the cause.',
  },
  {
    id: 's3_2',
    shift: 3,
    desk: 'INVESTIGATIVE',
    isBreaking: true,
    briefTitle: 'EXPOSE THE SOURCE',
    briefText: 'Breaking leak! Put the spotlight squarely on who released the budget memo.',
    doer: 'the chief auditor',
    receiver: 'the budget memo',
    activeVerb: 'released',
    passiveVerb: 'was released',
    passiveByVerb: 'was released by',
    startVoice: 'passive_omit',
    targetVoice: 'active',
    successNote: 'Active voice shines an unmistakable spotlight on the person responsible.',
  },
  {
    id: 's3_3',
    shift: 3,
    desk: 'CRIME & MYSTERY',
    isBreaking: false,
    briefTitle: 'UNSOLVED SIGNAL',
    briefText: 'Nobody knows who jammed the radio tower—report what happened without guessing.',
    doer: 'an unknown hacker',
    receiver: 'the weather beacon',
    activeVerb: 'jammed',
    passiveVerb: 'was jammed',
    passiveByVerb: 'was jammed by',
    startVoice: 'active',
    targetVoice: 'passive_omit',
    successNote: 'Agentless passive avoids speculation when the actor is unknown.',
  },
  {
    id: 's3_4',
    shift: 3,
    desk: 'NATURE BEAT',
    isBreaking: false,
    briefTitle: 'RESCUE SPOTLIGHT',
    briefText: 'Lead with the stranded sea otter, while keeping the coast patrol credited at the end.',
    doer: 'the harbor patrol',
    receiver: 'the stranded otter',
    activeVerb: 'rescued',
    passiveVerb: 'was rescued',
    passiveByVerb: 'was rescued by',
    startVoice: 'active',
    targetVoice: 'passive_by',
    successNote: 'Passive voice with "by" puts the rescued animal first and still credits the rescuers.',
  },
  {
    id: 's3_5',
    shift: 3,
    desk: 'SCIENCE LAB',
    isBreaking: false,
    briefTitle: 'OBJECTIVE PROCEDURE',
    briefText: 'Write for the science digest: spotlight the telescope lens and omit the crew.',
    doer: 'observatory staff',
    receiver: 'the telescope lens',
    activeVerb: 'calibrated',
    passiveVerb: 'was calibrated',
    passiveByVerb: 'was calibrated by',
    startVoice: 'active',
    targetVoice: 'passive_omit',
    successNote: 'Passive voice without an actor highlights the equipment rather than the staff.',
  },
  {
    id: 's3_6',
    shift: 3,
    desk: 'FRONT PAGE',
    isBreaking: true,
    briefTitle: 'HEADLINE HEROES',
    briefText: 'Final breaking deadline! Lead directly with the volunteers who saved the park.',
    doer: 'local volunteers',
    receiver: 'the cedar grove',
    activeVerb: 'restored',
    passiveVerb: 'was restored',
    passiveByVerb: 'was restored by',
    startVoice: 'passive_by',
    targetVoice: 'active',
    successNote: 'Active voice ends the Evening Special with a strong, energetic front-page lead!',
  },
];

function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function composeHeadline(story: StoryBrief, mode: VoiceMode): string {
  if (mode === 'active') {
    return `${capitalizeFirst(story.doer)} ${story.activeVerb} ${story.receiver}.`;
  }
  if (mode === 'passive_by') {
    return `${capitalizeFirst(story.receiver)} ${story.passiveByVerb} ${story.doer}.`;
  }
  return `${capitalizeFirst(story.receiver)} ${story.passiveVerb}.`;
}

export function getVoiceLabel(mode: VoiceMode): string {
  if (mode === 'active') return 'ACTIVE VOICE • ACTOR IN SPOTLIGHT';
  if (mode === 'passive_by') return 'PASSIVE VOICE • RESULT FIRST (+ ACTOR)';
  return 'PASSIVE VOICE • ACTOR OMITTED';
}

export function getShortVoiceLabel(mode: VoiceMode): string {
  if (mode === 'active') return 'ACTIVE';
  if (mode === 'passive_by') return 'PASSIVE + BY';
  return 'PASSIVE (OMIT)';
}

export function getVerbForMode(story: StoryBrief, mode: VoiceMode): string {
  if (mode === 'active') return story.activeVerb;
  if (mode === 'passive_by') return story.passiveByVerb;
  return story.passiveVerb;
}

export function getRevisionFeedback(story: StoryBrief, chosen: VoiceMode): string {
  const target = story.targetVoice;
  if (target === 'active') {
    if (chosen === 'passive_omit') {
      return `You omitted the actor with Passive Voice. Drag "${story.doer}" into the LEFT Spotlight Slot for Active Voice!`;
    }
    return `You used Passive Voice, spotlighting "${story.receiver}". Drag "${story.doer}" to the LEFT Slot for Active Voice!`;
  }
  if (target === 'passive_by') {
    if (chosen === 'active') {
      return `You used Active Voice, spotlighting "${story.doer}". Drag "${story.doer}" to the RIGHT Slot so "${story.receiver}" leads!`;
    }
    return `Good Passive Voice, but this brief still wants "${story.doer}" named! Drag it from OMIT into the RIGHT Slot.`;
  }
  // target === 'passive_omit'
  if (chosen === 'active') {
    return `You used Active Voice. Drag "${story.doer}" down to the OMIT TRAY so "${story.receiver}" takes the spotlight alone!`;
  }
  return `Close! You used Passive Voice, but "${story.doer}" is still included. Drag it into the OMIT TRAY to deemphasize it!`;
}
