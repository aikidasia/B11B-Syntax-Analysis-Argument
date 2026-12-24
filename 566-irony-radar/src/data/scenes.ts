import type { ScenePrompt } from '../types';

export const SCENE_BANK: ScenePrompt[] = [
  // ===================== VERBAL IRONY (6) =====================
  {
    id: 'v-01',
    title: 'DELUGE AT THE PICNIC',
    ironyType: 'verbal',
    propFrame: 0,
    sceneText:
      'Rain dumps sideways through the torn canopy as hail rattles the picnic basket. Maya wrings out her soaking sweater and beams, "Well, thank goodness we picked such a dry, sunny afternoon!"',
    expectation: 'Maya praises the weather as dry and sunny.',
    reality: 'She is drenched in a hailstorm and means the exact opposite.',
    effect: 'Comedic understatement highlights how miserably the outing went wrong.',
  },
  {
    id: 'v-02',
    title: 'THE CRUMBLING CASTLE',
    ironyType: 'verbal',
    propFrame: 2,
    sceneText:
      'Stepping into the drafty attic filled with cobwebs and a leaking ceiling, Baron Vance sighs, "Ah, truly the finest five-star penthouse in the kingdom."',
    expectation: 'He calls the room a luxurious five-star penthouse.',
    reality: 'He is mocking a damp, dilapidated attic.',
    effect: 'Dry sarcasm adds sharp humor and reveals the Baron’s snooty disgust.',
  },
  {
    id: 'v-03',
    title: 'SILENT REHEARSAL',
    ironyType: 'verbal',
    propFrame: 1,
    sceneText:
      'A trumpet blares off-key while two stagehands drop a stack of metal folding chairs. The director rubs her temples and murmurs, "Please, keep it down—this library-like silence is deafening."',
    expectation: 'The director describes the hall as library-quiet.',
    reality: 'The backstage noise is chaotic and ear-splitting.',
    effect: 'Wry exaggeration lampoons the noisy chaos with deadpan comedy.',
  },
  {
    id: 'v-04',
    title: 'SPEEDY DELIVERY',
    ironyType: 'verbal',
    propFrame: 1,
    sceneText:
      'After waiting ninety minutes for a single bowl of lukewarm soup, Eli glances at his watch and tells the waiter, "Careful—service this lightning-fast might break the sound barrier."',
    expectation: 'Eli compliments the service as lightning-fast.',
    reality: 'The meal took an eternity and arrived cold.',
    effect: 'Playful sarcasm vents frustration while keeping the tone witty.',
  },
  {
    id: 'v-05',
    title: 'FEATHERWEIGHT TRUNK',
    ironyType: 'verbal',
    propFrame: 3,
    sceneText:
      'Groaning under an ironbound prop chest packed with brass bells, Leo gasps to his co-star, "No need to help—it’s practically as light as a soap bubble."',
    expectation: 'Leo claims the trunk weighs as little as a bubble.',
    reality: 'It is crushingly heavy and he desperately wants help.',
    effect: 'Ironic exaggeration creates comedic contrast with his strained effort.',
  },
  {
    id: 'v-06',
    title: 'MASTERPIECE OF NEATNESS',
    ironyType: 'verbal',
    propFrame: 0,
    sceneText:
      'Opening the costume closet, an avalanche of feathered hats and tangled scarves buries Nora’s boots. "I just adore how organized this theater is," she deadpans.',
    expectation: 'Nora praises the closet’s spotless organization.',
    reality: 'The closet is a hilarious disaster zone.',
    effect: 'Deadpan verbal irony underscores the backstage mess for laughs.',
  },

  // ===================== SITUATIONAL IRONY (6) =====================
  {
    id: 's-01',
    title: 'THE FIRE SAFETY AWARD',
    ironyType: 'situational',
    propFrame: 3,
    sceneText:
      'At the annual Fire Prevention Banquet, the chief proudly lights a towering celebratory sparkler beside the velvet banner—immediately setting off every sprinkler in the hall.',
    expectation: 'A fire-safety expert should prevent fire hazards.',
    reality: 'His own celebration triggers the fire sprinklers.',
    effect: 'The unexpected reversal creates slapstick satire of overconfidence.',
  },
  {
    id: 's-02',
    title: 'THE UNBREAKABLE WATCH',
    ironyType: 'situational',
    propFrame: 1,
    sceneText:
      'Master clockmaker Henri spends ten years inventing a "guaranteed punctual" pocket watch, only to arrive forty minutes late to its unveiling because the watch jammed.',
    expectation: 'A master clockmaker’s pride-and-joy watch should keep perfect time.',
    reality: 'The watch malfunctions and makes him embarrassingly late.',
    effect: 'Poetic reversal delivers a punchy, humbling comedic twist.',
  },
  {
    id: 's-03',
    title: 'THE GREAT LOCKSMITH',
    ironyType: 'situational',
    propFrame: 2,
    sceneText:
      'After boasting that no vault on Earth can outsmart her, renowned locksmith Clara steps outside to check the mail and accidentally locks herself out of her own workshop.',
    expectation: 'A master locksmith should never be defeated by a lock.',
    reality: 'Her own front door traps her outside in slippers.',
    effect: 'The abrupt flip deflates her pride for crisp comedic irony.',
  },
  {
    id: 's-04',
    title: 'THE WEATHERMAN’S UMBRELLA',
    ironyType: 'situational',
    propFrame: 0,
    sceneText:
      'Meteorologist Julian cancels the town’s outdoor play, guaranteeing a historic monsoon—yet the afternoon turns out to be the clearest, calmest blue sky of the entire decade.',
    expectation: 'The expert weather forecaster’s storm warning should come true.',
    reality: 'The sky stays completely cloudless and calm.',
    effect: 'The flipped outcome playfully mocks blind faith in predictions.',
  },
  {
    id: 's-05',
    title: 'THE CHAMPION’S TROPHY',
    ironyType: 'situational',
    propFrame: 3,
    sceneText:
      'To protect his prized "Graceful Balance" ballet trophy from clumsy guests, Devon builds a velvet pedestal—then trips over his own shoelace and knocks it flat.',
    expectation: 'A balance champion guarding a trophy should keep it safe.',
    reality: 'His own clumsiness topples the award for grace.',
    effect: 'The sharp contrast between title and outcome creates wry humor.',
  },
  {
    id: 's-06',
    title: 'THE SECRET SHORTCUT',
    ironyType: 'situational',
    propFrame: 1,
    sceneText:
      'Determined to beat traffic to the theater audition, Sam ignores the main boulevard for a "clever" back alley—which dead-ends behind a parade of slow-moving marching tubas.',
    expectation: 'A shortcut should save time and avoid delays.',
    reality: 'It traps Sam behind the slowest parade in town.',
    effect: 'The backfiring plan builds amusing frustration and comic payoff.',
  },

  // ===================== DRAMATIC IRONY (6) =====================
  {
    id: 'd-01',
    title: 'THE TRAPDOOR KEY',
    ironyType: 'dramatic',
    propFrame: 2,
    sceneText:
      'In Act I, the audience watches the scheming butler hide the royal key beneath the chandelier. In Act II, the young detective searches the garden, declaring, "It couldn’t possibly be indoors!"',
    expectation: 'The detective assumes the key is hidden outside in the garden.',
    reality: 'Audience knows the butler already hid it indoors under the chandelier.',
    effect: 'Knowing the secret creates playful tension as the detective looks in the wrong spot.',
  },
  {
    id: 'd-02',
    title: 'THE SWAPPED SCRIPT',
    ironyType: 'dramatic',
    propFrame: 1,
    sceneText:
      'Viewers see the prankster replace the tragic monologue with a pancake recipe. Striding onto center stage, the pompous lead actor announces, "Prepare to weep at my most solemn lines!"',
    expectation: 'The actor believes he is about to read a tear-jerking speech.',
    reality: 'Audience knows he is holding a recipe for buttermilk pancakes.',
    effect: 'Anticipating his shock generates delicious comedic suspense.',
  },
  {
    id: 'd-03',
    title: 'THE PAINTED BENCH',
    ironyType: 'dramatic',
    propFrame: 0,
    sceneText:
      'The audience sees a painter hang a "WET BLUE PAINT" sign that immediately blows away in the wind. Moments later, the Duchess in her snow-white gown sighs, "What a spotless bench to rest on!"',
    expectation: 'The Duchess thinks the park bench is clean and dry.',
    reality: 'Audience knows the bench is coated in wet blue paint.',
    effect: 'Foreknowledge creates classic comic dread right before she sits.',
  },
  {
    id: 'd-04',
    title: 'THE RIVAL IN DISGUISE',
    ironyType: 'dramatic',
    propFrame: 2,
    sceneText:
      'Earlier, the audience watched Countess Mira put on a stagehand’s cap and fake mustache. Now the gullible playwright hands her his secret finale, whispering, "Guard this from Mira at all costs!"',
    expectation: 'The playwright thinks he is trusting a loyal stagehand.',
    reality: 'Audience knows the "stagehand" is Countess Mira herself.',
    effect: 'This secret knowledge spikes dramatic suspense and intrigue.',
  },
  {
    id: 'd-05',
    title: 'THE SURPRISE PARTY',
    ironyType: 'dramatic',
    propFrame: 3,
    sceneText:
      'The audience watches twenty friends duck behind the velvet curtains holding confetti cannons. Unlocking the dark theater, Theo mutters sadly, "Guess nobody remembered my opening night."',
    expectation: 'Theo believes his friends completely forgot his big night.',
    reality: 'Audience knows twenty friends are hiding ready to celebrate.',
    effect: 'Shared audience knowledge turns his loneliness into warm anticipation.',
  },
  {
    id: 'd-06',
    title: 'THE SILENCED BELL',
    ironyType: 'dramatic',
    propFrame: 3,
    sceneText:
      'Viewers see the mischievous cat untie the clapper from the backstage warning bell. Confidently pacing the wings, the stage manager boasts, "Don’t worry—that bell will warn us the second the curtain drops!"',
    expectation: 'The stage manager relies on the bell to ring in time.',
    reality: 'Audience knows the bell has no clapper and cannot make a sound.',
    effect: 'The gap in knowledge builds suspenseful comic countdown energy.',
  },
];

export function buildShuffledDeck(count: number): ScenePrompt[] {
  // Ensure balanced mix across all 3 irony types
  const verbal = shuffle(SCENE_BANK.filter((s) => s.ironyType === 'verbal'));
  const situational = shuffle(SCENE_BANK.filter((s) => s.ironyType === 'situational'));
  const dramatic = shuffle(SCENE_BANK.filter((s) => s.ironyType === 'dramatic'));

  const perType = Math.ceil(count / 3);
  const selected: ScenePrompt[] = [
    ...verbal.slice(0, perType),
    ...situational.slice(0, perType),
    ...dramatic.slice(0, perType),
  ];

  // Shuffle while avoiding 3 identical types in a row
  const deck = shuffle(selected).slice(0, count);
  for (let i = 2; i < deck.length; i++) {
    if (
      deck[i].ironyType === deck[i - 1].ironyType &&
      deck[i].ironyType === deck[i - 2].ironyType
    ) {
      const swapIdx = deck.findIndex(
        (item, idx) => idx > i && item.ironyType !== deck[i].ironyType,
      );
      if (swapIdx !== -1) {
        const tmp = deck[i];
        deck[i] = deck[swapIdx];
        deck[swapIdx] = tmp;
      }
    }
  }
  return deck;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
