import type { SpanPuzzle } from '../types';

export const SPAN_PUZZLES: SpanPuzzle[] = [
  {
    id: 1,
    title: 'The Vanished Compass',
    genre: 'Observatory Mystery',
    inferenceClaim: 'Maya left the observatory in a sudden hurry.',
    sentences: [
      'Rain tapped softly against the arched glass dome of the old observatory.',
      'Maya’s brass astrolabe sat neatly folded inside its velvet case on the shelf.',
      'Beside the open door, her half-drunk mug of tea was still steaming next to an overturned stool.',
      'A faded star chart hung crookedly above the stone fireplace.',
    ],
    correctSentenceIndex: 2,
    wrongSentenceHint:
      'Look for physical evidence that shows someone exited just moments ago in haste—check the details near the open door.',
    deductions: [
      {
        id: 's1_a',
        text: 'A still-steaming mug and overturned stool beside an open door show someone departed abruptly moments ago.',
        isSound: true,
        collapseReason: '',
      },
      {
        id: 's1_b',
        text: 'Maya was chased out of the observatory by a rival astronomer.',
        isSound: false,
        collapseReason:
          'Unsupported leap! The passage never mentions a rival or anyone chasing Maya—stick to what the overturned stool and steaming tea prove.',
      },
      {
        id: 's1_c',
        text: 'Maya hated the taste of the tea and threw her stool in anger.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Nothing in the text suggests anger or disliking the tea—choose the tighter deduction backed by the clues.',
      },
    ],
    redHerrings: [{ id: 'rh_1_1', label: 'The star chart was stolen' }],
  },
  {
    id: 2,
    title: 'Frost on the Conservatory',
    genre: 'Botanical Science',
    inferenceClaim: 'The rare desert orchids will not survive if the skylight remains broken.',
    sentences: [
      'Every winter, the botanical curator checked the brass thermometer hanging beside the glass arches.',
      'Overnight, a windstorm cracked the roof skylight, letting freezing night air pour into the orchid wing.',
      'By dawn, the desert orchids’ fleshy leaves had turned translucent and limp wherever frost touched them.',
      'Nearby, the hardy pine saplings near the stone doorway showed no change at all.',
    ],
    correctSentenceIndex: 2,
    wrongSentenceHint:
      'Find the sentence showing how the freezing air actually affected the desert orchids themselves.',
    deductions: [
      {
        id: 's2_a',
        text: 'Every single plant in the entire conservatory will freeze before noon.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Sentence 4 states the pine saplings showed no change, so the claim cannot apply to every plant.',
      },
      {
        id: 's2_b',
        text: 'Visible frost damage turning the orchid leaves limp proves freezing air from the skylight harms them.',
        isSound: true,
        collapseReason: '',
      },
      {
        id: 's2_c',
        text: 'The curator cracked the skylight on purpose to test the pine saplings.',
        isSound: false,
        collapseReason:
          'Unsupported leap! The text explicitly says a windstorm cracked the skylight overnight.',
      },
    ],
    redHerrings: [{ id: 'rh_2_1', label: 'Pine saplings froze first' }],
  },
  {
    id: 3,
    title: 'The Clockmaker’s Ledger',
    genre: 'Historical Fiction',
    inferenceClaim: 'Master Lin trusted his apprentice Clara with the shop’s most delicate work.',
    sentences: [
      'Dust motes floated above the rows of pocket watches ticking along the cedar workbench.',
      'Whenever a customer brought in a simple wall clock, Master Lin repaired it himself at the front counter.',
      'Yet for the mayor’s jewel-geared chronometer, he placed the magnifying loupe directly in Clara’s hands without a word.',
      'Outside, carriage bells echoed down the cobblestone lane at dusk.',
    ],
    correctSentenceIndex: 2,
    wrongSentenceHint:
      'Look for the moment Master Lin assigns a high-stakes, delicate repair to Clara instead of doing it himself.',
    deductions: [
      {
        id: 's3_a',
        text: 'Master Lin was retiring the next morning and signing the shop over to Clara.',
        isSound: false,
        collapseReason:
          'Unsupported leap! The passage mentions no retirement or ownership transfer—focus on what handing over the loupe demonstrates.',
      },
      {
        id: 's3_b',
        text: 'Master Lin had forgotten how to repair jewel-geared watches.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Nothing suggests Master Lin lost his skill; he simply chose Clara for the delicate chronometer.',
      },
      {
        id: 's3_c',
        text: 'Silently handing Clara the loupe for the intricate chronometer shows deep confidence in her skill.',
        isSound: true,
        collapseReason: '',
      },
    ],
    redHerrings: [
      { id: 'rh_3_1', label: 'Clara broke the wall clock' },
      { id: 'rh_3_2', label: 'The mayor refused to pay' },
    ],
  },
  {
    id: 4,
    title: 'Signal from the Lighthouse',
    genre: 'Maritime Mystery',
    inferenceClaim: 'Captain Reyes recognized the irregular lamp pattern as a deliberate warning.',
    sentences: [
      'Thick sea fog swallowed the rocky breakwater just after midnight.',
      'Normally, the north lighthouse swept a steady white beam every ten seconds without pause.',
      'Tonight, the lamp flashed three sharp bursts, went dark, and repeated—so Captain Reyes immediately ordered full reverse on the engines.',
      'Below deck, the galley cook secured the brass kettles for rough water.',
    ],
    correctSentenceIndex: 2,
    wrongSentenceHint:
      'Select the sentence that pairs the unusual flashing rhythm with Captain Reyes’s immediate reaction.',
    deductions: [
      {
        id: 's4_a',
        text: 'Reversing the engines the instant the rhythm changed shows Reyes read the bursts as an intentional alert.',
        isSound: true,
        collapseReason: '',
      },
      {
        id: 's4_b',
        text: 'The lighthouse keeper fell asleep and accidentally bumped the lamp switch.',
        isSound: false,
        collapseReason:
          'Unsupported leap! A repeating pattern of three sharp bursts is deliberate, and no sleeping keeper is mentioned.',
      },
      {
        id: 's4_c',
        text: 'Captain Reyes planned to abandon the ship in the fog before sunrise.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Ordering full reverse avoids danger—it does not mean abandoning the vessel.',
      },
    ],
    redHerrings: [
      { id: 'rh_4_1', label: 'The lamp burned out completely' },
      { id: 'rh_4_2', label: 'The cook signaled the bridge' },
    ],
  },
  {
    id: 5,
    title: 'The Buried Amphitheater',
    genre: 'Archaeology',
    inferenceClaim: 'The ancient builders engineered the hillside theater to carry voices without amplifiers.',
    sentences: [
      'Excavators brushed volcanic ash from thirty semicircular tiers of pale limestone seating.',
      'Coins and pottery shards discovered near the entrance dated the site to the third century BCE.',
      'When Dr. Okafor whispered from the center stone tile, a teammate standing on the highest back row heard every syllable clearly.',
      'Steep drainage channels ran beneath the lowest steps to divert rainwater.',
    ],
    correctSentenceIndex: 2,
    wrongSentenceHint:
      'Choose the sentence that directly tests how sound travels across the amphitheater.',
    deductions: [
      {
        id: 's5_a',
        text: 'The ancient builders hid metallic speakers beneath the limestone seats.',
        isSound: false,
        collapseReason:
          'Unsupported leap! The text mentions no hidden speakers—the sound travels naturally through the stone tiers.',
      },
      {
        id: 's5_b',
        text: 'A whisper carrying clearly from center stage to the top row demonstrates effective acoustic architecture.',
        isSound: true,
        collapseReason: '',
      },
      {
        id: 's5_c',
        text: 'Only quiet whispered plays were ever performed in the theater.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Testing acoustics with a whisper does not tell us what styles of plays were performed.',
      },
    ],
    redHerrings: [
      { id: 'rh_5_1', label: 'Rainwater ruined the acoustics' },
      { id: 'rh_5_2', label: 'No one sat in the back row' },
    ],
  },
  {
    id: 6,
    title: 'The Unopened Telegram',
    genre: 'Literary Inference',
    inferenceClaim: 'Julian already suspected the expedition had been canceled before reading the telegram.',
    sentences: [
      'A wax-sealed telegram from the Geographical Society lay untouched beside Julian’s inkwell.',
      'All morning, he had watched the harbor freighters unload crates marked with his expedition’s crest back onto the pier.',
      'Without breaking the seal, Julian quietly folded his maps and slid his field journal to the back of the drawer.',
      'A brass pendulum clock chimed three times in the silent study.',
    ],
    correctSentenceIndex: 2,
    wrongSentenceHint:
      'Find the action Julian takes BEFORE opening the wax seal that reveals what he already concluded.',
    deductions: [
      {
        id: 's6_a',
        text: 'Julian could not read the language printed inside the telegram.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Nothing suggests a language barrier—he never even broke the wax seal.',
      },
      {
        id: 's6_b',
        text: 'Julian decided to launch a secret rival expedition later that night.',
        isSound: false,
        collapseReason:
          'Unsupported leap! Sliding his journal to the back of the drawer indicates shelving the trip, not launching a secret one.',
      },
      {
        id: 's6_c',
        text: 'Packing away his maps before opening the envelope shows he deduced the cancellation from the unloaded crates.',
        isSound: true,
        collapseReason: '',
      },
    ],
    redHerrings: [
      { id: 'rh_6_1', label: 'The telegram was empty' },
      { id: 'rh_6_2', label: 'The freighters already sailed' },
      { id: 'rh_6_3', label: 'Julian burned his journal' },
    ],
  },
];
