import { CueData, LightingProfile, MoodOption, ToneOption } from '../types';

export const TONE_OPTIONS: ToneOption[] = [
  'Sarcastic',
  'Reverent',
  'Anxious',
  'Playful',
  'Cynical',
];

export const MOOD_OPTIONS: MoodOption[] = [
  'Eerie',
  'Triumphant',
  'Melancholic',
  'Tense',
  'Whimsical',
];

export const TONE_LIGHTING: Record<ToneOption, { beamColor: number; warmth: number }> = {
  Sarcastic: { beamColor: 0xff70a6, warmth: 0.55 },
  Reverent: { beamColor: 0xffdf8e, warmth: 0.9 },
  Anxious: { beamColor: 0xff6b4a, warmth: 0.65 },
  Playful: { beamColor: 0xffb84d, warmth: 0.85 },
  Cynical: { beamColor: 0x9aa6b8, warmth: 0.35 },
};

export const MOOD_LIGHTING: Record<MoodOption, LightingProfile> = {
  Eerie: {
    washColor: 0x204d49,
    beamColor: 0x56e0c2,
    intensity: 0.62,
    particleStyle: 'mist',
    chordHz: [146.83, 174.61, 207.65], // D diminished
  },
  Triumphant: {
    washColor: 0x6b4518,
    beamColor: 0xffd166,
    intensity: 0.92,
    particleStyle: 'stars',
    chordHz: [196.0, 246.94, 293.66], // G major
  },
  Melancholic: {
    washColor: 0x1e2c4a,
    beamColor: 0x76a9e0,
    intensity: 0.58,
    particleStyle: 'rain',
    chordHz: [164.81, 196.0, 246.94], // E minor
  },
  Tense: {
    washColor: 0x541b25,
    beamColor: 0xff5964,
    intensity: 0.78,
    particleStyle: 'sparks',
    chordHz: [138.59, 185.0, 207.65], // C# sus4/tension
  },
  Whimsical: {
    washColor: 0x4b2a5c,
    beamColor: 0xf4a8ff,
    intensity: 0.84,
    particleStyle: 'motes',
    chordHz: [220.0, 277.18, 329.63], // A major bright
  },
};

export const DESIGNER_RANKS: { minScore: number; title: string }[] = [
  { minScore: 0, title: 'Apprentice Tech' },
  { minScore: 800, title: 'Booth Operator' },
  { minScore: 1600, title: 'Lighting Director' },
  { minScore: 2400, title: 'Master Mixer' },
  { minScore: 3100, title: 'Stage Maestro' },
];

export function getDesignerRank(score: number): string {
  let rank = DESIGNER_RANKS[0].title;
  for (const tier of DESIGNER_RANKS) {
    if (score >= tier.minScore) rank = tier.title;
  }
  return rank;
}

export const THEATER_CUES: CueData[] = [
  {
    id: 'act1',
    actNumber: 'ACT I',
    title: 'Act I — The Clockwork Conservatory',
    propKey: 'prop_conservatory',
    timeLimitSeconds: 45,
    targetTone: 'Playful',
    targetMood: 'Whimsical',
    segments: [
      { text: 'Brass butterflies ' },
      {
        text: 'tumbled',
        clueId: 'c1_1',
        clueType: 'tone',
        clueNote: 'Tone: "tumbled" carries a lighthearted, playful attitude.',
      },
      { text: ' clumsily out of the teapot, ' },
      {
        text: 'giggling',
        clueId: 'c1_2',
        clueType: 'tone',
        clueNote: 'Tone: "giggling" shows the narrator’s amused, playful voice.',
      },
      { text: ' in tiny chimes as they swirled beneath ' },
      {
        text: 'glowing amber lanterns',
        clueId: 'c1_3',
        clueType: 'mood',
        clueNote: 'Mood: "glowing amber lanterns" creates a warm, whimsical atmosphere.',
      },
      { text: ' that painted the glasshouse in honeyed light.' },
    ],
    directorSuccessNote:
      'Spot on! Lighthearted verbs like "tumbled" and "giggling" show a Playful narrator, while "glowing amber lanterns" wraps the audience in a Whimsical mood.',
    directorMismatchNote:
      'Look closely at the diction: "tumbled" and "giggling" signal a Playful Tone, while the "glowing amber lanterns" evoke a Whimsical Mood.',
  },
  {
    id: 'act2',
    actNumber: 'ACT II',
    title: 'Act II — The Hollow Manor',
    propKey: 'prop_manor',
    timeLimitSeconds: 45,
    targetTone: 'Anxious',
    targetMood: 'Eerie',
    segments: [
      { text: 'I ' },
      {
        text: 'clutched',
        clueId: 'c2_1',
        clueType: 'tone',
        clueNote: 'Tone: "clutched" reveals nervous, urgent tension.',
      },
      { text: ' the rusted latch, my breath ' },
      {
        text: 'faltering',
        clueId: 'c2_2',
        clueType: 'tone',
        clueNote: 'Tone: "faltering" signals an Anxious narrator.',
      },
      { text: ' as ' },
      {
        text: 'cobwebbed shadows crept',
        clueId: 'c2_3',
        clueType: 'mood',
        clueNote: 'Mood: "cobwebbed shadows crept" chills the reader with an Eerie mood.',
      },
      { text: ' across the floorboards like fingers reaching from the dark.' },
    ],
    directorSuccessNote:
      'Chilling precision! "Clutched" and "faltering" reveal an Anxious narrator, while "cobwebbed shadows crept" immerses the audience in an Eerie mood.',
    directorMismatchNote:
      'Separate attitude from setting: "clutched" and "faltering" show an Anxious Tone, while "cobwebbed shadows crept" creates an Eerie Mood.',
  },
  {
    id: 'act3',
    actNumber: 'ACT III',
    title: 'Act III — The Gilded Decree',
    propKey: 'prop_decree_desk',
    timeLimitSeconds: 45,
    targetTone: 'Sarcastic',
    targetMood: 'Tense',
    segments: [
      { text: 'How ' },
      {
        text: 'generously',
        clueId: 'c3_1',
        clueType: 'tone',
        clueNote: 'Tone: "generously" is ironic praise—classic Sarcastic diction.',
      },
      { text: ' the Duke ' },
      {
        text: 'boasted',
        clueId: 'c3_2',
        clueType: 'tone',
        clueNote: 'Tone: "boasted" mocks the Duke’s hollow pride.',
      },
      { text: ' of his paper crown while ' },
      {
        text: 'storm drums rattled',
        clueId: 'c3_3',
        clueType: 'mood',
        clueNote: 'Mood: "storm drums rattled" builds a Tense, high-stakes atmosphere.',
      },
      { text: ' the locked palace doors and guards tightened their grip on every spear.' },
    ],
    directorSuccessNote:
      'Brilliant contrast! Ironic praise ("generously", "boasted") nails the Sarcastic tone, while "storm drums rattled" and locked doors build a Tense mood.',
    directorMismatchNote:
      'Notice the contrast: mocking diction ("generously", "boasted") sets a Sarcastic Tone, while "storm drums rattled" and gripping spears create a Tense Mood.',
  },
  {
    id: 'act4',
    actNumber: 'ACT IV',
    title: 'Act IV — The Fogbound Pier',
    propKey: 'prop_harbor_pier',
    timeLimitSeconds: 45,
    targetTone: 'Reverent',
    targetMood: 'Melancholic',
    segments: [
      { text: 'We ' },
      {
        text: 'bowed',
        clueId: 'c4_1',
        clueType: 'tone',
        clueNote: 'Tone: "bowed" expresses deep, solemn respect.',
      },
      { text: ' beside the ' },
      {
        text: 'weathered',
        clueId: 'c4_2',
        clueType: 'tone',
        clueNote: 'Tone: "weathered" honors enduring age with Reverent awe.',
      },
      { text: ' bell, listening to ' },
      {
        text: 'pale tidewater sigh',
        clueId: 'c4_3',
        clueType: 'mood',
        clueNote: 'Mood: "pale tidewater sigh" bathes the scene in a Melancholic mood.',
      },
      { text: ' against empty pilings where the last ferry had vanished into gray mist.' },
    ],
    directorSuccessNote:
      'Deeply moving mix! "Bowed" and "weathered" show a Reverent attitude, while "pale tidewater sigh" and gray mist leave the reader in a Melancholic mood.',
    directorMismatchNote:
      'Look at how respect meets sorrow: "bowed" and "weathered" convey a Reverent Tone, while "pale tidewater sigh" and gray mist establish a Melancholic Mood.',
  },
  {
    id: 'act5',
    actNumber: 'ACT V',
    title: 'Act V — The Beacon on the Cliff',
    propKey: 'prop_lighthouse',
    timeLimitSeconds: 45,
    targetTone: 'Reverent',
    targetMood: 'Triumphant',
    segments: [
      { text: 'With ' },
      {
        text: 'steadfast',
        clueId: 'c5_1',
        clueType: 'tone',
        clueNote: 'Tone: "steadfast" shows admiring, Reverent respect.',
      },
      { text: ' grace, the keeper ' },
      {
        text: 'lifted',
        clueId: 'c5_2',
        clueType: 'tone',
        clueNote: 'Tone: "lifted" treats the keeper’s act with solemn admiration.',
      },
      { text: ' the blazing lens until ' },
      {
        text: 'golden beams shattered',
        clueId: 'c5_3',
        clueType: 'mood',
        clueNote: 'Mood: "golden beams shattered" fills the hall with a Triumphant mood.',
      },
      { text: ' the gale and guided every homeward sail into harbor.' },
    ],
    directorSuccessNote:
      'Radiant cues! Admiring diction ("steadfast", "lifted") reflects a Reverent tone, while "golden beams shattered" lifts the audience into a Triumphant mood.',
    directorMismatchNote:
      'Notice the pairing: "steadfast" and "lifted" show a Reverent Tone toward the keeper, while "golden beams shattered" creates a Triumphant Mood.',
  },
  {
    id: 'act6',
    actNumber: 'ACT VI',
    title: 'Act VI — The Marble Encore',
    propKey: 'prop_gala_pedestal',
    timeLimitSeconds: 45,
    targetTone: 'Cynical',
    targetMood: 'Eerie',
    segments: [
      { text: 'Another ' },
      {
        text: 'hollow',
        clueId: 'c6_1',
        clueType: 'tone',
        clueNote: 'Tone: "hollow" reveals a jaded, Cynical perspective.',
      },
      { text: ' medal for another ' },
      {
        text: 'scheming',
        clueId: 'c6_2',
        clueType: 'tone',
        clueNote: 'Tone: "scheming" shows distrustful, Cynical diction.',
      },
      { text: ' baron, gleaming beneath ' },
      {
        text: 'flickering gaslight',
        clueId: 'c6_3',
        clueType: 'mood',
        clueNote: 'Mood: "flickering gaslight" casts an unsettling, Eerie atmosphere.',
      },
      { text: ' while velvet curtains whispered secrets no one dared repeat.' },
    ],
    directorSuccessNote:
      'Masterful finale! "Hollow" and "scheming" expose a Cynical narrator, while "flickering gaslight" and whispering curtains seal an Eerie mood.',
    directorMismatchNote:
      'Check the narrator’s distrust: "hollow" and "scheming" signal a Cynical Tone, while "flickering gaslight" and whispered secrets evoke an Eerie Mood.',
  },
];
