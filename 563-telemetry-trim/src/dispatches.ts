import type { DispatchMission, PhraseSegment } from './types';

/**
 * Computes the rendered text of a dispatch given the set of trimmed segment IDs.
 * Cleans up double spaces and punctuation spacing when a redundant modifier is removed.
 */
export function buildDispatchText(
  segments: PhraseSegment[],
  trimmedIds: ReadonlySet<string>
): string {
  const raw = segments
    .map((seg) => {
      if (seg.kind === 'wordy' && trimmedIds.has(seg.id)) {
        return seg.replacement ?? '';
      }
      return seg.text;
    })
    .join('');

  return raw
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();
}

export function countBytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

interface RawMissionSpec {
  id: string;
  code: string;
  title: string;
  priority: 'URGENT' | 'CRITICAL' | 'PRIORITY';
  channel: string;
  briefing: string;
  segments: PhraseSegment[];
}

const RAW_MISSIONS: RawMissionSpec[] = [
  {
    id: 'orbital-burn',
    code: 'TX-01',
    title: 'Orbital Burn',
    priority: 'URGENT',
    channel: 'NAV-COM 14.2 GHz',
    briefing: 'Trim wordy phrases so thruster ignition telemetry clears the uplink limit.',
    segments: [
      { id: 'm1-p1', kind: 'plain', text: 'Ignite ' },
      {
        id: 'm1-e1',
        kind: 'essential',
        text: 'Thruster B',
        note: '"Thruster B" identifies which engine must fire — cannot cut.',
      },
      { id: 'm1-p2', kind: 'plain', text: ' ' },
      {
        id: 'm1-w1',
        kind: 'wordy',
        text: 'at this point in time',
        replacement: 'now',
        category: 'Wordy Phrase',
        note: 'Replace "at this point in time" with "now".',
      },
      { id: 'm1-p3', kind: 'plain', text: ' for ' },
      {
        id: 'm1-e2',
        kind: 'essential',
        text: '14 seconds',
        note: '"14 seconds" is the exact burn duration — cannot cut.',
      },
      { id: 'm1-p4', kind: 'plain', text: ' ' },
      {
        id: 'm1-w2',
        kind: 'wordy',
        text: 'in order to',
        replacement: 'to',
        category: 'Wordy Preposition',
        note: 'Replace "in order to" with "to".',
      },
      { id: 'm1-p5', kind: 'plain', text: ' reach a ' },
      {
        id: 'm1-e3',
        kind: 'essential',
        text: '420 km orbit',
        note: '"420 km orbit" is the target altitude — cannot cut.',
      },
      { id: 'm1-p6', kind: 'plain', text: ' and verify the ' },
      {
        id: 'm1-w3',
        kind: 'wordy',
        text: 'end result',
        replacement: 'result',
        category: 'Redundancy',
        note: 'A result is already at the end — trim to "result".',
      },
      { id: 'm1-p7', kind: 'plain', text: '.' },
    ],
  },
  {
    id: 'solar-array',
    code: 'TX-02',
    title: 'Solar Array Alignment',
    priority: 'PRIORITY',
    channel: 'PWR-BUS 08.6 GHz',
    briefing: 'Eliminate redundant modifiers and clutter from the power-routing brief.',
    segments: [
      { id: 'm2-p1', kind: 'plain', text: 'Rotate ' },
      {
        id: 'm2-e1',
        kind: 'essential',
        text: 'Panel 4',
        note: '"Panel 4" specifies which solar wing to rotate — cannot cut.',
      },
      { id: 'm2-p2', kind: 'plain', text: ' by ' },
      {
        id: 'm2-e2',
        kind: 'essential',
        text: '18 degrees',
        note: '"18 degrees" is the required angle — cannot cut.',
      },
      { id: 'm2-p3', kind: 'plain', text: ' ' },
      {
        id: 'm2-w1',
        kind: 'wordy',
        text: 'due to the fact that',
        replacement: 'because',
        category: 'Wordy Clause',
        note: 'Replace "due to the fact that" with "because".',
      },
      { id: 'm2-p4', kind: 'plain', text: ' shadow drift reduced ' },
      {
        id: 'm2-w2',
        kind: 'wordy',
        text: 'each and every',
        replacement: 'each',
        category: 'Redundant Pair',
        note: '"Each" and "every" repeat the same idea — use "each".',
      },
      { id: 'm2-p5', kind: 'plain', text: ' cell. Good ' },
      {
        id: 'm2-w3',
        kind: 'wordy',
        text: 'advance planning',
        replacement: 'planning',
        category: 'Redundancy',
        note: 'Planning is always done in advance — trim to "planning".',
      },
      { id: 'm2-p6', kind: 'plain', text: ' is needed ' },
      {
        id: 'm2-w4',
        kind: 'wordy',
        text: 'for the purpose of',
        replacement: 'to',
        category: 'Wordy Preposition',
        note: 'Replace "for the purpose of" with "to".',
      },
      { id: 'm2-p7', kind: 'plain', text: ' hold ' },
      {
        id: 'm2-e3',
        kind: 'essential',
        text: '92% power',
        note: '"92% power" is the minimum output threshold — cannot cut.',
      },
      { id: 'm2-p8', kind: 'plain', text: '.' },
    ],
  },
  {
    id: 'micrometeoroid-alert',
    code: 'TX-03',
    title: 'Micrometeoroid Alert',
    priority: 'CRITICAL',
    channel: 'DEF-WARN 22.0 GHz',
    briefing: 'Compress this hull-hazard warning without losing sector or debris specs.',
    segments: [
      {
        id: 'm3-w1',
        kind: 'wordy',
        text: 'In the event that',
        replacement: 'If',
        category: 'Wordy Clause',
        note: 'Replace "In the event that" with "If".',
      },
      { id: 'm3-p1', kind: 'plain', text: ' ' },
      {
        id: 'm3-e1',
        kind: 'essential',
        text: 'Sector 7',
        note: '"Sector 7" is the threatened hull zone — cannot cut.',
      },
      { id: 'm3-p2', kind: 'plain', text: ' is ' },
      {
        id: 'm3-w2',
        kind: 'wordy',
        text: 'completely surrounded on all sides',
        replacement: 'surrounded',
        category: 'Redundancy',
        note: 'To be surrounded already means on all sides — trim to "surrounded".',
      },
      { id: 'm3-p3', kind: 'plain', text: ' by ' },
      {
        id: 'm3-e2',
        kind: 'essential',
        text: '0.6 mm debris',
        note: '"0.6 mm debris" tells engineers the impact threat size — cannot cut.',
      },
      { id: 'm3-p4', kind: 'plain', text: ', raise the ' },
      {
        id: 'm3-e3',
        kind: 'essential',
        text: 'hull shield',
        note: '"hull shield" is the critical protective system — cannot cut.',
      },
      { id: 'm3-p5', kind: 'plain', text: '. Our ' },
      {
        id: 'm3-w3',
        kind: 'wordy',
        text: 'past history',
        replacement: 'history',
        category: 'Redundancy',
        note: 'All history is in the past — trim to "history".',
      },
      { id: 'm3-p6', kind: 'plain', text: ' prevents an ' },
      {
        id: 'm3-w4',
        kind: 'wordy',
        text: 'unexpected surprise',
        replacement: 'surprise',
        category: 'Redundancy',
        note: 'A surprise is by definition unexpected — trim to "surprise".',
      },
      { id: 'm3-p7', kind: 'plain', text: '.' },
    ],
  },
  {
    id: 'docking-sequence',
    code: 'TX-04',
    title: 'Docking Sequence',
    priority: 'URGENT',
    channel: 'PORT-SYNC 11.4 GHz',
    briefing: 'Tighten the approach procedure so docking clamps receive clean commands.',
    segments: [
      { id: 'm4-p1', kind: 'plain', text: 'Approach ' },
      {
        id: 'm4-e1',
        kind: 'essential',
        text: 'Airlock 2',
        note: '"Airlock 2" designates the active docking port — cannot cut.',
      },
      { id: 'm4-p2', kind: 'plain', text: ' at ' },
      {
        id: 'm4-e2',
        kind: 'essential',
        text: '0.2 m/s',
        note: '"0.2 m/s" is the safe closing velocity — cannot cut.',
      },
      { id: 'm4-p3', kind: 'plain', text: ' ' },
      {
        id: 'm4-w1',
        kind: 'wordy',
        text: 'in the near future',
        replacement: 'soon',
        category: 'Wordy Phrase',
        note: 'Replace "in the near future" with "soon".',
      },
      { id: 'm4-p4', kind: 'plain', text: '. In ' },
      {
        id: 'm4-w2',
        kind: 'wordy',
        text: 'close proximity',
        replacement: 'proximity',
        category: 'Redundancy',
        note: 'Proximity already means nearness — trim to "proximity".',
      },
      { id: 'm4-p5', kind: 'plain', text: ', review the ' },
      {
        id: 'm4-w3',
        kind: 'wordy',
        text: 'basic fundamentals',
        replacement: 'fundamentals',
        category: 'Redundancy',
        note: 'Fundamentals are already basic — trim to "fundamentals".',
      },
      { id: 'm4-p6', kind: 'plain', text: ' checked ' },
      {
        id: 'm4-w4',
        kind: 'wordy',
        text: 'on a daily basis',
        replacement: 'daily',
        category: 'Wordy Phrase',
        note: 'Replace "on a daily basis" with "daily".',
      },
      { id: 'm4-p7', kind: 'plain', text: ' so the ' },
      {
        id: 'm4-w5',
        kind: 'wordy',
        text: 'final outcome',
        replacement: 'outcome',
        category: 'Redundancy',
        note: 'An outcome is already final — trim to "outcome".',
      },
      { id: 'm4-p8', kind: 'plain', text: ' is a ' },
      {
        id: 'm4-e3',
        kind: 'essential',
        text: 'hard seal',
        note: '"hard seal" confirms full pressurized lock — cannot cut.',
      },
      { id: 'm4-p9', kind: 'plain', text: '.' },
    ],
  },
  {
    id: 'life-support',
    code: 'TX-05',
    title: 'Life Support Check',
    priority: 'CRITICAL',
    channel: 'ENV-CTL 06.8 GHz',
    briefing: 'Slash verbose clutter from the cabin atmosphere diagnostic.',
    segments: [
      {
        id: 'm5-w1',
        kind: 'wordy',
        text: 'In spite of the fact that',
        replacement: 'Although',
        category: 'Wordy Clause',
        note: 'Replace "In spite of the fact that" with "Although".',
      },
      { id: 'm5-p1', kind: 'plain', text: ' ' },
      {
        id: 'm5-w2',
        kind: 'wordy',
        text: 'a large number of',
        replacement: 'many',
        category: 'Wordy Quantifier',
        note: 'Replace "a large number of" with "many".',
      },
      { id: 'm5-p2', kind: 'plain', text: ' sensors pinged ' },
      {
        id: 'm5-e1',
        kind: 'essential',
        text: 'Cabin C',
        note: '"Cabin C" identifies the affected crew compartment — cannot cut.',
      },
      { id: 'm5-p3', kind: 'plain', text: ', the ' },
      {
        id: 'm5-e2',
        kind: 'essential',
        text: 'O2 scrubber',
        note: '"O2 scrubber" names the life-support hardware — cannot cut.',
      },
      { id: 'm5-p4', kind: 'plain', text: ' keeps ' },
      {
        id: 'm5-e3',
        kind: 'essential',
        text: '21.0% oxygen',
        note: '"21.0% oxygen" is the exact breathable ratio — cannot cut.',
      },
      { id: 'm5-p5', kind: 'plain', text: ' ' },
      {
        id: 'm5-w3',
        kind: 'wordy',
        text: 'at all times',
        replacement: 'always',
        category: 'Wordy Phrase',
        note: 'Replace "at all times" with "always".',
      },
      { id: 'm5-p6', kind: 'plain', text: '. Log the ' },
      {
        id: 'm5-w4',
        kind: 'wordy',
        text: 'true facts',
        replacement: 'facts',
        category: 'Redundancy',
        note: 'Facts are true by definition — trim to "facts".',
      },
      { id: 'm5-p7', kind: 'plain', text: ' before we ' },
      {
        id: 'm5-w5',
        kind: 'wordy',
        text: 'revert back',
        replacement: 'revert',
        category: 'Redundancy',
        note: '"Revert" already means return back — trim to "revert".',
      },
      { id: 'm5-p8', kind: 'plain', text: ' to reserve.' },
    ],
  },
  {
    id: 'thermal-flush',
    code: 'TX-06',
    title: 'Thermal Radiator Flush',
    priority: 'URGENT',
    channel: 'THM-OPS 17.5 GHz',
    briefing: 'Cut redundant verbs and filler words to transmit the cooling sequence.',
    segments: [
      {
        id: 'm6-w1',
        kind: 'wordy',
        text: 'First and foremost',
        replacement: 'First',
        category: 'Redundant Pair',
        note: 'Replace "First and foremost" with "First".',
      },
      { id: 'm6-p1', kind: 'plain', text: ', open the ' },
      {
        id: 'm6-e1',
        kind: 'essential',
        text: 'coolant valve',
        note: '"coolant valve" is the required mechanical control — cannot cut.',
      },
      { id: 'm6-p2', kind: 'plain', text: ' on ' },
      {
        id: 'm6-e2',
        kind: 'essential',
        text: 'Loop Alpha',
        note: '"Loop Alpha" specifies the overheated thermal circuit — cannot cut.',
      },
      { id: 'm6-p3', kind: 'plain', text: '. Flushing ' },
      {
        id: 'm6-w2',
        kind: 'wordy',
        text: 'has the ability to',
        replacement: 'can',
        category: 'Wordy Verb Phrase',
        note: 'Replace "has the ability to" with "can".',
      },
      { id: 'm6-p4', kind: 'plain', text: ' ' },
      {
        id: 'm6-w3',
        kind: 'wordy',
        text: 'completely eliminate',
        replacement: 'eliminate',
        category: 'Redundancy',
        note: '"Eliminate" already means remove completely — trim to "eliminate".',
      },
      { id: 'm6-p5', kind: 'plain', text: ' spikes above ' },
      {
        id: 'm6-e3',
        kind: 'essential',
        text: '115°C',
        note: '"115°C" is the critical thermal ceiling — cannot cut.',
      },
      { id: 'm6-p6', kind: 'plain', text: '. Do not ' },
      {
        id: 'm6-w4',
        kind: 'wordy',
        text: 'repeat again',
        replacement: 'repeat',
        category: 'Redundancy',
        note: '"Repeat" already means do again — trim to "repeat".',
      },
      { id: 'm6-p7', kind: 'plain', text: '; send a ' },
      {
        id: 'm6-w5',
        kind: 'wordy',
        text: 'brief summary',
        replacement: 'summary',
        category: 'Redundancy',
        note: 'A summary is already brief — trim to "summary".',
      },
      { id: 'm6-p8', kind: 'plain', text: '.' },
    ],
  },
  {
    id: 'deep-space-relay',
    code: 'TX-07',
    title: 'Deep-Space Relay',
    priority: 'CRITICAL',
    channel: 'DSN-X 32.0 GHz',
    briefing: 'Final long-range packet! Maximize clarity across 1.4 AU of deep space.',
    segments: [
      {
        id: 'm7-w1',
        kind: 'wordy',
        text: 'Prior to',
        replacement: 'Before',
        category: 'Wordy Preposition',
        note: 'Replace "Prior to" with "Before".',
      },
      { id: 'm7-p1', kind: 'plain', text: ' aiming ' },
      {
        id: 'm7-e1',
        kind: 'essential',
        text: 'Dish 9',
        note: '"Dish 9" is the high-gain antenna ID — cannot cut.',
      },
      { id: 'm7-p2', kind: 'plain', text: ' toward ' },
      {
        id: 'm7-e2',
        kind: 'essential',
        text: 'Mars Relay',
        note: '"Mars Relay" is the target receiver — cannot cut.',
      },
      { id: 'm7-p3', kind: 'plain', text: ' at ' },
      {
        id: 'm7-e3',
        kind: 'essential',
        text: '1.4 AU',
        note: '"1.4 AU" is the transmission distance — cannot cut.',
      },
      { id: 'm7-p4', kind: 'plain', text: ', flight directors must ' },
      {
        id: 'm7-w2',
        kind: 'wordy',
        text: 'make a decision',
        replacement: 'decide',
        category: 'Wordy Verb Phrase',
        note: 'Replace "make a decision" with "decide".',
      },
      { id: 'm7-p5', kind: 'plain', text: ' with a ' },
      {
        id: 'm7-w3',
        kind: 'wordy',
        text: 'consensus of opinion',
        replacement: 'consensus',
        category: 'Redundancy',
        note: 'Consensus already means shared opinion — trim to "consensus".',
      },
      { id: 'm7-p6', kind: 'plain', text: '. Hold ' },
      {
        id: 'm7-e4',
        kind: 'essential',
        text: '128 kbps',
        note: '"128 kbps" is the locked carrier bitrate — cannot cut.',
      },
      { id: 'm7-p7', kind: 'plain', text: ' on the ' },
      {
        id: 'm7-w4',
        kind: 'wordy',
        text: 'exact same',
        replacement: 'same',
        category: 'Redundancy',
        note: '"Same" already means identical — trim to "same".',
      },
      { id: 'm7-p8', kind: 'plain', text: ' frequency ' },
      {
        id: 'm7-w5',
        kind: 'wordy',
        text: 'until such time as',
        replacement: 'until',
        category: 'Wordy Clause',
        note: 'Replace "until such time as" with "until".',
      },
      { id: 'm7-p9', kind: 'plain', text: ' the ' },
      {
        id: 'm7-w6',
        kind: 'wordy',
        text: 'period of time',
        replacement: 'period',
        category: 'Redundancy',
        note: 'A period already refers to time — trim to "period".',
      },
      { id: 'm7-p10', kind: 'plain', text: ' ends.' },
    ],
  },
];

/**
 * Derive exact targetBytes and targetWords from the fully trimmed version of each dispatch
 * so every mission requires trimming all bloated phrases to fit under the strict byte limit.
 */
export const MISSIONS: DispatchMission[] = RAW_MISSIONS.map((spec) => {
  const allWordyIds = new Set(
    spec.segments.filter((s) => s.kind === 'wordy').map((s) => s.id)
  );
  const fullyTrimmedText = buildDispatchText(spec.segments, allWordyIds);
  return {
    ...spec,
    targetBytes: countBytes(fullyTrimmedText),
    targetWords: countWords(fullyTrimmedText),
  };
});
