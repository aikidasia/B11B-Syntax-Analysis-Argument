import type { HeadlineScenario } from './types';

export const SCENARIOS: HeadlineScenario[] = [
  {
    id: 'budget-mayor',
    publication: 'Civic Business Weekly',
    coreFact: 'The mayor spent less money than the city budget allowed this year.',
    briefType: 'positive',
    briefTitle: 'Flattering Profile',
    briefDescription: 'Praise the mayor’s smart, disciplined stewardship of taxpayer funds.',
    headlineBefore: 'Mayor’s',
    headlineAfter: 'Budget Plan Saves City Millions',
    words: [
      { word: 'miserly', level: -2, nuance: 'Strongly negative — implies greedy hoarding' },
      { word: 'stingy', level: -1, nuance: 'Negative — suggests unwilling to spend fairly' },
      { word: 'economical', level: 0, nuance: 'Neutral — factual and cost-efficient' },
      { word: 'frugal', level: 1, nuance: 'Positive — careful and disciplined with money' },
      { word: 'thrifty', level: 2, nuance: 'Warm positive — clever, admirable resourcefulness' },
    ],
  },
  {
    id: 'curious-reporter',
    publication: 'City Arts Review',
    coreFact: 'A columnist asked detailed questions about the director’s private studio notes.',
    briefType: 'negative',
    briefTitle: 'Critical Review',
    briefDescription: 'Criticize the columnist for overstepping boundaries during the interview.',
    headlineBefore: 'Critics Call Out',
    headlineAfter: 'Columnist Over Backstage Questions',
    words: [
      { word: 'prying', level: -2, nuance: 'Strongly negative — intrusive and invasive' },
      { word: 'nosy', level: -1, nuance: 'Negative — meddlesome and overly curious' },
      { word: 'interested', level: 0, nuance: 'Neutral — simply paying attention' },
      { word: 'curious', level: 1, nuance: 'Positive — eager to learn and explore' },
      { word: 'inquisitive', level: 2, nuance: 'Warm positive — sharp, thoughtful curiosity' },
    ],
  },
  {
    id: 'confident-captain',
    publication: 'The Metro Chronicle',
    coreFact: 'The robotics team captain spoke firmly about their design before finals.',
    briefType: 'neutral',
    briefTitle: 'Objective Report',
    briefDescription: 'Deliver a balanced, matter-of-fact news report without praising or judging.',
    headlineBefore: 'Robotics Captain Remains',
    headlineAfter: 'Ahead of Regional Finals',
    words: [
      { word: 'conceited', level: -2, nuance: 'Strongly negative — vain and full of oneself' },
      { word: 'arrogant', level: -1, nuance: 'Negative — overly proud and dismissive' },
      { word: 'assertive', level: 0, nuance: 'Neutral — direct and clear without ego' },
      { word: 'confident', level: 1, nuance: 'Positive — steady self-belief' },
      { word: 'self-assured', level: 2, nuance: 'Warm positive — poised, admirable composure' },
    ],
  },
  {
    id: 'youthful-inventor',
    publication: 'Tech & Tomorrow',
    coreFact: 'A 14-year-old student built a solar water filter for her neighborhood park.',
    briefType: 'positive',
    briefTitle: 'Flattering Profile',
    briefDescription: 'Celebrate the student’s fresh spirit and inspiring innovation.',
    headlineBefore: 'Meet the',
    headlineAfter: 'Inventor Powering Park Clean-Water Stations',
    words: [
      { word: 'childish', level: -2, nuance: 'Strongly negative — foolishly immature' },
      { word: 'immature', level: -1, nuance: 'Negative — lacking experience or judgment' },
      { word: 'young', level: 0, nuance: 'Neutral — plain statement of age' },
      { word: 'energetic', level: 1, nuance: 'Positive — lively and full of drive' },
      { word: 'youthful', level: 2, nuance: 'Warm positive — fresh, vibrant, inspiring' },
    ],
  },
  {
    id: 'unique-museum',
    publication: 'Architecture Today',
    coreFact: 'The new science museum features a spiral glass roof unlike nearby buildings.',
    briefType: 'negative',
    briefTitle: 'Critical Review',
    briefDescription: 'Question the museum’s unusual design as jarring and out of place.',
    headlineBefore: 'Residents Debate Downtown’s',
    headlineAfter: 'New Spiral Glass Museum',
    words: [
      { word: 'bizarre', level: -2, nuance: 'Strongly negative — shockingly strange' },
      { word: 'weird', level: -1, nuance: 'Negative — odd and off-putting' },
      { word: 'unconventional', level: 0, nuance: 'Neutral — simply departs from tradition' },
      { word: 'distinctive', level: 1, nuance: 'Positive — memorably original' },
      { word: 'unique', level: 2, nuance: 'Warm positive — rare and one of a kind' },
    ],
  },
  {
    id: 'relaxed-chef',
    publication: 'Evening Dispatch',
    coreFact: 'The bakery owner works at a slow, steady pace and takes no rush orders.',
    briefType: 'neutral',
    briefTitle: 'Objective Report',
    briefDescription: 'Describe the bakery’s pace neutrally for a neighborhood business brief.',
    headlineBefore: 'Corner Bakery Keeps an',
    headlineAfter: 'Schedule Despite Morning Lines',
    words: [
      { word: 'lazy', level: -2, nuance: 'Strongly negative — unwilling to put in effort' },
      { word: 'careless', level: -1, nuance: 'Negative — sloppy or inattentive' },
      { word: 'unhurried', level: 0, nuance: 'Neutral — calm and deliberate pace' },
      { word: 'easygoing', level: 1, nuance: 'Positive — friendly and pleasant manner' },
      { word: 'relaxed', level: 2, nuance: 'Warm positive — peaceful, inviting atmosphere' },
    ],
  },
  {
    id: 'persistent-activist',
    publication: 'Green City Magazine',
    coreFact: 'A neighborhood volunteer attended six council meetings to protect the oak grove.',
    briefType: 'positive',
    briefTitle: 'Flattering Profile',
    briefDescription: 'Spotlight the volunteer’s admirable grit and dedication to local parks.',
    headlineBefore: 'Oak Grove Saved Thanks to',
    headlineAfter: 'Neighborhood Volunteer',
    words: [
      { word: 'obstinate', level: -2, nuance: 'Strongly negative — unreasonably refuses to listen' },
      { word: 'stubborn', level: -1, nuance: 'Negative — inflexible and hardheaded' },
      { word: 'firm', level: 0, nuance: 'Neutral — steady and unchanging' },
      { word: 'determined', level: 1, nuance: 'Positive — focused and committed' },
      { word: 'resolute', level: 2, nuance: 'Warm positive — noble, unwavering courage' },
    ],
  },
  {
    id: 'lean-marathoner',
    publication: 'Metro Sports Wire',
    coreFact: 'The marathon winner has a narrow, light athletic frame after winter training.',
    briefType: 'neutral',
    briefTitle: 'Objective Report',
    briefDescription: 'Report the runner’s physical conditioning factually with zero bias.',
    headlineBefore: 'Spring Marathon Winner Credits',
    headlineAfter: 'Build for Record Finish',
    words: [
      { word: 'scrawny', level: -2, nuance: 'Strongly negative — unhealthily thin and weak' },
      { word: 'gaunt', level: -1, nuance: 'Negative — drained or overly worn down' },
      { word: 'lean', level: 0, nuance: 'Neutral — factual athletic conditioning' },
      { word: 'slim', level: 1, nuance: 'Positive — trim and well-proportioned' },
      { word: 'slender', level: 2, nuance: 'Warm positive — graceful and poised' },
    ],
  },
  {
    id: 'crowded-festival',
    publication: 'Transit & City Beat',
    coreFact: 'Over ten thousand visitors filled the riverfront street fair on Saturday.',
    briefType: 'negative',
    briefTitle: 'Critical Review',
    briefDescription: 'Highlight overcrowding and chaotic walkways in a tough event review.',
    headlineBefore: 'Riverfront Street Fair Left',
    headlineAfter: 'by Record Weekend Turnout',
    words: [
      { word: 'mobbed', level: -2, nuance: 'Strongly negative — chaotic and overwhelming' },
      { word: 'crowded', level: -1, nuance: 'Negative — uncomfortably tight for space' },
      { word: 'packed', level: 0, nuance: 'Neutral — filled to full capacity' },
      { word: 'lively', level: 1, nuance: 'Positive — upbeat and bustling' },
      { word: 'vibrant', level: 2, nuance: 'Warm positive — electric, joyful energy' },
    ],
  },
  {
    id: 'historic-theater',
    publication: 'Culture & Heritage',
    coreFact: 'The 1928 downtown cinema still uses its original brass lobby fixtures.',
    briefType: 'positive',
    briefTitle: 'Flattering Profile',
    briefDescription: 'Celebrate the theater’s enduring charm for a weekend heritage feature.',
    headlineBefore: 'Restored',
    headlineAfter: 'Cinema Reopens Downtown Doors',
    words: [
      { word: 'decrepit', level: -2, nuance: 'Strongly negative — crumbling and run-down' },
      { word: 'outdated', level: -1, nuance: 'Negative — behind the times' },
      { word: 'historic', level: 0, nuance: 'Neutral — factually from an earlier era' },
      { word: 'classic', level: 1, nuance: 'Positive — respected and well-loved style' },
      { word: 'timeless', level: 2, nuance: 'Warm positive — forever elegant and cherished' },
    ],
  },
  {
    id: 'vocal-debate',
    publication: 'Campus Dispatch',
    coreFact: 'The guest speaker raised her voice sharply during the town hall debate.',
    briefType: 'negative',
    briefTitle: 'Critical Review',
    briefDescription: 'Critique the speaker’s harsh delivery in an opinion column.',
    headlineBefore: 'Town Hall Audience Reacts to',
    headlineAfter: 'Keynote Debate Remarks',
    words: [
      { word: 'shrill', level: -2, nuance: 'Strongly negative — piercing and grating' },
      { word: 'loud', level: -1, nuance: 'Negative — noisy and overpowering' },
      { word: 'vocal', level: 0, nuance: 'Neutral — outspoken and audible' },
      { word: 'passionate', level: 1, nuance: 'Positive — heartfelt and enthusiastic' },
      { word: 'eloquent', level: 2, nuance: 'Warm positive — persuasive and articulate' },
    ],
  },
  {
    id: 'compact-cafe',
    publication: 'Neighborhood Guide',
    coreFact: 'The new espresso bar has six stools inside a 200-square-foot storefront.',
    briefType: 'neutral',
    briefTitle: 'Objective Report',
    briefDescription: 'Give readers an accurate, neutral description of the cafe’s footprint.',
    headlineBefore: 'New',
    headlineAfter: 'Espresso Bar Opens Near Train Station',
    words: [
      { word: 'cramped', level: -2, nuance: 'Strongly negative — uncomfortably tight' },
      { word: 'tiny', level: -1, nuance: 'Negative — very small, possibly limiting' },
      { word: 'compact', level: 0, nuance: 'Neutral — efficiently small footprint' },
      { word: 'snug', level: 1, nuance: 'Positive — pleasantly tucked-in' },
      { word: 'cozy', level: 2, nuance: 'Warm positive — warm, charming, welcoming' },
    ],
  },
];

export function buildShiftDeck(count = 8): HeadlineScenario[] {
  const positives = SCENARIOS.filter((s) => s.briefType === 'positive');
  const neutrals = SCENARIOS.filter((s) => s.briefType === 'neutral');
  const negatives = SCENARIOS.filter((s) => s.briefType === 'negative');

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const p = shuffle(positives);
  const n = shuffle(neutrals);
  const neg = shuffle(negatives);

  // Pick a balanced mix of 3 positive, 2 neutral, 3 negative (or proportional for count)
  const picked: HeadlineScenario[] = [
    ...p.slice(0, 3),
    ...n.slice(0, 2),
    ...neg.slice(0, 3),
  ].slice(0, count);

  return shuffle(picked);
}
