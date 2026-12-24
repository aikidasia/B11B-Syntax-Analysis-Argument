import { FallacyDefinition, FallacyId } from '../types';

export const FALLACIES: FallacyDefinition[] = [
  {
    id: 'strawman',
    name: 'Strawman',
    shortName: 'Strawman',
    keyHint: '1',
    color: '#ff9f43',
    bgTint: 'rgba(255, 159, 67, 0.16)',
    tagline: 'Twists & exaggerates the claim',
    definition:
      'Misrepresenting or exaggerating someone’s actual argument to make it easier to attack.',
    example:
      '“You want shorter homework? So you think kids should never learn anything!”',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="3"/><path d="M5 12h14"/><path d="M12 9v11"/><path d="M8 20l4-4 4 4"/><path d="M9 5l-2-2m8 2l2-2"/></svg>`,
  },
  {
    id: 'ad_hominem',
    name: 'Ad Hominem',
    shortName: 'Ad Hominem',
    keyHint: '2',
    color: '#ff4d8d',
    bgTint: 'rgba(255, 77, 141, 0.16)',
    tagline: 'Attacks the person, not the idea',
    definition:
      'Dismissing an argument by insulting or attacking the speaker’s character, looks, or traits.',
    example:
      '“Don’t listen to his recycling plan—he wears mismatched socks!”',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M18 4l3 3m0-3l-3 3"/></svg>`,
  },
  {
    id: 'slippery_slope',
    name: 'Slippery Slope',
    shortName: 'Slippery Slope',
    keyHint: '3',
    color: '#a855f7',
    bgTint: 'rgba(168, 85, 247, 0.16)',
    tagline: 'Small step → total disaster',
    definition:
      'Claiming one minor action will inevitably trigger a wild chain reaction of extreme disasters.',
    example:
      '“If we let students chew gum, next they’ll ignore all rules and the school will collapse!”',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l18 14"/><circle cx="7" cy="5" r="2"/><path d="M14 19h7v-5"/></svg>`,
  },
  {
    id: 'bandwagon',
    name: 'Bandwagon',
    shortName: 'Bandwagon',
    keyHint: '4',
    color: '#38bdf8',
    bgTint: 'rgba(56, 189, 248, 0.16)',
    tagline: '“Everyone’s doing it!”',
    definition:
      'Arguing that an idea must be true, right, or best simply because it is popular.',
    example:
      '“Two million people bought this energy mist, so it obviously boosts your IQ!”',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="2.5"/><circle cx="16" cy="9" r="2"/><path d="M4 18a5 5 0 0 1 10 0"/><path d="M14 18a4 4 0 0 1 6 0"/><path d="M17 4l3 1-1 3"/></svg>`,
  },
  {
    id: 'false_dilemma',
    name: 'False Dilemma',
    shortName: 'False Dilemma',
    keyHint: '5',
    color: '#facc15',
    bgTint: 'rgba(250, 204, 21, 0.16)',
    tagline: 'Only two extreme choices',
    definition:
      'Presenting only two extreme options as if no middle ground or other choices exist.',
    example:
      '“Either we ban video games forever or teenagers will forget how to read!”',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20v-7"/><path d="M12 13L5 6"/><path d="M12 13l7-7"/><path d="M5 10V6h4"/><path d="M19 10V6h-4"/></svg>`,
  },
  {
    id: 'circular_reasoning',
    name: 'Circular Reasoning',
    shortName: 'Circular',
    keyHint: '6',
    color: '#2dd4bf',
    bgTint: 'rgba(45, 212, 191, 0.16)',
    tagline: 'Proves a claim with itself',
    definition:
      'Using the conclusion itself as its own proof instead of offering real evidence.',
    example:
      '“This smoothie is the healthiest drink because no other drink is as healthy as it is.”',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg>`,
  },
];

export const FALLACY_MAP: Record<FallacyId, FallacyDefinition> = FALLACIES.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<FallacyId, FallacyDefinition>,
);

export const VERDICT_LABELS: Record<'valid' | FallacyId, string> = {
  valid: 'SOUND ARGUMENT',
  strawman: 'STRAWMAN',
  ad_hominem: 'AD HOMINEM',
  slippery_slope: 'SLIPPERY SLOPE',
  bandwagon: 'BANDWAGON',
  false_dilemma: 'FALSE DILEMMA',
  circular_reasoning: 'CIRCULAR REASONING',
};
