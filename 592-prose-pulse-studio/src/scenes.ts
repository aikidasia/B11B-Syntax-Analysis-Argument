import type { PunctuationMark, SceneData, ToolInfo } from './types';

export const ALL_TOOLS: ToolInfo[] = [
  {
    mark: 'none',
    symbol: '␣',
    label: 'Flow',
    hotkey: '1',
    unlockRound: 1,
    description: 'Seamless clause join with no pause—extends a long flowing wave.',
    rhythmEffect: 'Continuous rolling wave',
  },
  {
    mark: ',',
    symbol: ',',
    label: 'Comma',
    hotkey: '2',
    unlockRound: 1,
    description: 'Soft rhythmic breath that sustains a smooth, reflective memoir swell.',
    rhythmEffect: 'Gentle breath, smooth swell',
  },
  {
    mark: '.',
    symbol: '.',
    label: 'Period',
    hotkey: '3',
    unlockRound: 1,
    description: 'Full stop that shortens sentence length into sharp staccato thriller beats.',
    rhythmEffect: 'Crisp staccato spike & cut',
  },
  {
    mark: '—',
    symbol: '—',
    label: 'Em-Dash',
    hotkey: '4',
    unlockRound: 2,
    description: 'Sudden rhetorical interruption—creates a sharp suspense surge and cliff drop.',
    rhythmEffect: 'Dramatic jolt & sharp drop',
  },
  {
    mark: ';',
    symbol: ';',
    label: 'Semicolon',
    hotkey: '5',
    unlockRound: 3,
    description: 'Balanced parallel bridge linking two poised clauses in taut harmony.',
    rhythmEffect: 'Twin-peak resonant bridge',
  },
  {
    mark: '...',
    symbol: '…',
    label: 'Ellipsis',
    hotkey: '6',
    unlockRound: 4,
    description: 'Lingering suspension that fades the wave into a haunting, held hush.',
    rhythmEffect: 'Trailing fade & hush',
  },
];

export const TOOL_BY_MARK: Record<PunctuationMark, ToolInfo> = Object.fromEntries(
  ALL_TOOLS.map((t) => [t.mark, t])
) as Record<PunctuationMark, ToolInfo>;

export const SCENES: SceneData[] = [
  {
    id: 'porch-swing',
    round: 1,
    genre: 'memoir',
    title: 'The Porch Swing',
    directorNote: 'Let the memory breathe—soften these choppy stops into one long, flowing reflective wave.',
    masterSummary: 'Commas weave separate clauses into a wide, unhurried memoir cadence.',
    segments: [
      'Summer rain tapped the tin roof',
      'while my grandfather hummed softly',
      'folding paper boats from old receipts',
      'and letting the afternoon drift away',
    ],
    endingPunctuation: '.',
    initialMarks: ['.', '.', '.'],
    targetMarks: [',', ',', ','],
    unlocksNext: '—',
  },
  {
    id: 'hallway-footsteps',
    round: 2,
    genre: 'thriller',
    title: 'Hallway Footsteps',
    directorNote: 'Cut the tension—slice this run-on into breathless staccato fragments, then jolt the reveal with an em-dash.',
    masterSummary: 'Short staccato fragments accelerate urgency, and the em-dash snaps the final twist into focus.',
    segments: [
      'The doorknob turned',
      'no footsteps',
      'just a cold draft',
      'someone was already inside',
    ],
    endingPunctuation: '.',
    initialMarks: [',', ',', ','],
    targetMarks: ['.', '.', '—'],
    unlocksNext: ';',
  },
  {
    id: 'two-sides-river',
    round: 3,
    genre: 'memoir',
    title: 'Two Sides of the River',
    directorNote: 'Balance the opening contrast with a semicolon, glide smoothly through the middle, and land the turn with an em-dash.',
    masterSummary: 'A semicolon balances parallel memories, an open flow glides forward, and the em-dash delivers quiet weight.',
    segments: [
      'She packed for the city',
      'I stayed by the docks',
      'watching the ferry lights fade',
      'until the water swallowed them',
      'nothing felt the same again',
    ],
    endingPunctuation: '.',
    initialMarks: ['.', '.', '.', '.'],
    targetMarks: [';', ',', 'none', '—'],
    keepCapitalized: [1],
    unlocksNext: '...',
  },
  {
    id: 'signal-tower',
    round: 4,
    genre: 'thriller',
    title: 'The Signal Tower',
    directorNote: 'Suspend the opening hush with an ellipsis, fire two razor-sharp fragments, and slam the reveal on an em-dash.',
    masterSummary: 'The ellipsis stretches dread before rapid staccato hits and an em-dash twist shatter the silence.',
    segments: [
      'The radio hissed',
      'a voice whispered my name',
      'wrong frequency',
      'locked bunker',
      'the broadcast came from upstairs',
    ],
    endingPunctuation: '.',
    initialMarks: [',', ',', ',', ','],
    targetMarks: ['...', '.', '.', '—'],
  },
  {
    id: 'last-tape',
    round: 5,
    genre: 'thriller',
    title: 'The Last Tape',
    directorNote: 'Master mix: open with a soft comma, poise the turning point on a semicolon, trail off with an ellipsis, then snap a beat and em-dash.',
    masterSummary: 'Blending flowing reflection, parallel tension, lingering hush, and staccato shock creates cinema-grade prose pacing.',
    segments: [
      'Years later I found the reel',
      'dusty and unlabelled',
      'my hands shook',
      'the tape began to spin',
      'click',
      'my own voice answered back',
    ],
    endingPunctuation: '.',
    initialMarks: ['.', '.', ',', '.', ','],
    targetMarks: [',', ';', '...', '.', '—'],
  },
];

export function getUnlockedTools(round: number): PunctuationMark[] {
  return ALL_TOOLS.filter((t) => t.unlockRound <= round).map((t) => t.mark);
}

/**
 * Formats a segment's leading capitalization dynamically based on the preceding punctuation mark.
 */
export function formatSegmentText(
  scene: SceneData,
  segmentIndex: number,
  marks: PunctuationMark[]
): string {
  const raw = scene.segments[segmentIndex];
  if (!raw) return '';
  if (segmentIndex === 0) return raw;
  if (scene.keepCapitalized?.includes(segmentIndex)) return raw;

  const prevMark = marks[segmentIndex - 1];
  const shouldCap = prevMark === '.';
  if (shouldCap) {
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return raw.charAt(0).toLowerCase() + raw.slice(1);
}
