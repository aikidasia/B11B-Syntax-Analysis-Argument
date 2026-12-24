import type { Manuscript } from '../types';

export const MANUSCRIPTS: Manuscript[] = [
  {
    id: 'ms-1',
    folio: 'FOLIO I',
    title: "The Horologist's Ledger",
    inkEnabled: false,
    inkIntervalSec: 0,
    baseReward: 140,
    segments: [
      { type: 'text', text: 'The brass pendulum stopped at midnight', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' only one gear had slipped from its track. ', clauseKind: 'independent' },
      { type: 'text', text: 'The apprentice packed three essentials', clauseKind: 'independent' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' oil, tweezers, and a magnifying loupe.', clauseKind: 'list' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'semicolon',
        magnifierHint: 'Two complete, closely linked clauses with no "and/but" → Semicolon (;)',
        shortDiagrams: {
          colon: {
            headline: 'Colon needs a list or explanation—these are two equal full clauses!',
            badSchematic: '[Full Clause] ✕ [ : ] ✕ [Related Full Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
          emdash: {
            headline: 'No abrupt interruption here—join two balanced full clauses cleanly!',
            badSchematic: '[Full Clause] ✕ [ — ] ✕ [Balanced Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'colon',
        magnifierHint: 'Full clause introducing an exact list ("oil, tweezers, and a loupe") → Colon (:)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! A semicolon cannot precede a bare list fragment.',
            badSchematic: '[Full Clause] ✕ [ ; ] ✕ [List Fragment]',
            goodSchematic: '[Full Clause] ── [ : ] ── [List]',
          },
          emdash: {
            headline: 'Use the Colon Spotlight to introduce a formal list after a full clause!',
            badSchematic: '[Three Essentials] ✕ [ — ] ✕ [List]',
            goodSchematic: '[Full Clause] ── [ : ] ── [List]',
          },
        },
      },
    },
  },
  {
    id: 'ms-2',
    folio: 'FOLIO II',
    title: 'Botanical Dispatch',
    inkEnabled: true,
    inkIntervalSec: 11,
    baseReward: 165,
    segments: [
      { type: 'text', text: 'The glasshouse held a rare specimen', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' a midnight orchid not seen in sixty years! ', clauseKind: 'aside' },
      { type: 'text', text: 'Frost crept across the upper panes', clauseKind: 'independent' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' however, the copper steam pipes kept the roots warm.', clauseKind: 'independent' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'emdash',
        magnifierHint: 'Dramatic punchy reveal / emphatic break ("a midnight orchid...!") → Em-Dash (—)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! "a midnight orchid..." is a fragment, not a full clause.',
            badSchematic: '[Full Clause] ✕ [ ; ] ✕ [Fragment]',
            goodSchematic: '[Full Clause] ── [ — ] ── [Dramatic Aside]',
          },
          colon: {
            headline: 'This exclamation swings into a dramatic aside—use the Em-Dash!',
            badSchematic: '[Clause] ✕ [ : ] ✕ [Sudden Exclamation!]',
            goodSchematic: '[Clause] ── [ — ] ── [Dramatic Reveal!]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'semicolon',
        magnifierHint: 'Two full clauses joined with "however," → Semicolon (;) before "however"',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! Never place a colon before a conjunctive adverb like "however".',
            badSchematic: '[Clause] ✕ [ : ] ✕ [however, Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [however, Full Clause]',
          },
          emdash: {
            headline: 'Pair conjunctive adverbs ("however,") between full clauses with a Semicolon!',
            badSchematic: '[Clause] ✕ [ — ] ✕ [however, Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [however, Full Clause]',
          },
        },
      },
    },
  },
  {
    id: 'ms-3',
    folio: 'FOLIO III',
    title: 'Observatory Monograph',
    inkEnabled: true,
    inkIntervalSec: 10,
    baseReward: 190,
    segments: [
      { type: 'text', text: 'The brass telescope revealed one certainty', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' the comet would skim the outer rings by dawn. ', clauseKind: 'explanation' },
      { type: 'text', text: 'Every astronomer', clauseKind: 'fragment' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' even the skeptical chief curator', clauseKind: 'aside' },
      { type: 'socket', socketId: 's3' },
      { type: 'text', text: ' leaned forward to verify the brass dial.', clauseKind: 'fragment' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'colon',
        magnifierHint: 'Full clause ("revealed one certainty") introducing an explanation → Colon (:)',
        shortDiagrams: {
          semicolon: {
            headline: 'Here the second clause directly defines "one certainty"—spotlight it with a Colon!',
            badSchematic: '[One Certainty] ✕ [ ; ] ✕ [Definition]',
            goodSchematic: '[Full Clause] ── [ : ] ── [Explanation]',
          },
          emdash: {
            headline: 'Formal monograph introducing a stated certainty calls for a Colon Spotlight!',
            badSchematic: '[One Certainty] ✕ [ — ] ✕ [Explanation]',
            goodSchematic: '[Full Clause] ── [ : ] ── [Explanation]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'emdash',
        magnifierHint: 'Mid-sentence parenthetical aside after a subject fragment → Em-Dash (—)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! "Every astronomer" is only a subject fragment—never put a colon there!',
            badSchematic: '[Subject Fragment] ✕ [ : ]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
          semicolon: {
            headline: 'Semicolon short! "Every astronomer" is not a complete clause.',
            badSchematic: '[Fragment] ✕ [ ; ] ✕ [Aside]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
        },
      },
      s3: {
        id: 's3',
        expected: 'emdash',
        magnifierHint: 'Closing the paired mid-sentence aside before the verb → Em-Dash (—)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! You cannot place a colon right before the main verb "leaned"!',
            badSchematic: '[Aside] ✕ [ : ] ✕ [Main Verb]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
          semicolon: {
            headline: 'Semicolon short! "leaned forward..." lacks a subject—close the Em-Dash pair!',
            badSchematic: '[Aside] ✕ [ ; ] ✕ [Verb Fragment]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
        },
      },
    },
  },
  {
    id: 'ms-4',
    folio: 'FOLIO IV',
    title: 'Steam-Press Editorial',
    inkEnabled: true,
    inkIntervalSec: 9.5,
    baseReward: 215,
    segments: [
      { type: 'text', text: 'The iron rollers hissed under pressure', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' fresh ink perfumed the entire pressroom. ', clauseKind: 'independent' },
      { type: 'text', text: 'Our morning edition promised three breakthroughs', clauseKind: 'independent' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' cleaner copper plates, sharper serifs, and zero smudges', clauseKind: 'list' },
      { type: 'socket', socketId: 's3' },
      { type: 'text', text: ' if the boiler held steady.', clauseKind: 'aside' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'semicolon',
        magnifierHint: 'Two independent clauses painting one scene → Semicolon (;)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! The second clause is a parallel scene, not a list or definition.',
            badSchematic: '[Scene A] ✕ [ : ] ✕ [Scene B]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
          emdash: {
            headline: 'No sudden twist here—couple these two full clauses smoothly with a Semicolon!',
            badSchematic: '[Full Clause] ✕ [ — ] ✕ [Full Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'colon',
        magnifierHint: 'Full clause introducing a numbered trio of breakthroughs → Colon (:)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! A semicolon cannot introduce a noun list.',
            badSchematic: '[Full Clause] ✕ [ ; ] ✕ [List]',
            goodSchematic: '[Full Clause] ── [ : ] ── [List]',
          },
          emdash: {
            headline: 'Use a Colon Spotlight right after "three breakthroughs" to launch the list!',
            badSchematic: '[Three Breakthroughs] ✕ [ — ] ✕ [List]',
            goodSchematic: '[Full Clause] ── [ : ] ── [List]',
          },
        },
      },
      s3: {
        id: 's3',
        expected: 'emdash',
        magnifierHint: 'Trailing punchy conditional aside ("if the boiler held steady") → Em-Dash (—)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! "if the boiler held steady" is a dependent clause—never use a semicolon!',
            badSchematic: '[Clause] ✕ [ ; ] ✕ [Dependent "if..." Clause]',
            goodSchematic: '[Clause] ── [ — ] ── [Punchy "if..." Aside]',
          },
          colon: {
            headline: 'Colon short! A second colon in one sentence creates a double-spotlight short.',
            badSchematic: '[List] ✕ [ : ] ✕ [Dependent Clause]',
            goodSchematic: '[List] ── [ — ] ── [Dramatic Caveat]',
          },
        },
      },
    },
  },
  {
    id: 'ms-5',
    folio: 'FOLIO V',
    title: "Cartographer's Addendum",
    inkEnabled: true,
    inkIntervalSec: 9,
    baseReward: 240,
    segments: [
      { type: 'text', text: 'The northern strait looked calm on parchment', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' in reality, hidden reefs tore past every keel. ', clauseKind: 'independent' },
      { type: 'text', text: 'Captain Vale ignored the harbor master', clauseKind: 'independent' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' a mistake that cost three brass compasses', clauseKind: 'aside' },
      { type: 'socket', socketId: 's3' },
      { type: 'text', text: ' yet still charted the cove.', clauseKind: 'fragment' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'semicolon',
        magnifierHint: 'Two contrasting full clauses ("looked calm" vs "hidden reefs tore") → Semicolon (;)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! The second full clause contrasts the first—join them with a Semicolon!',
            badSchematic: '[Full Clause] ✕ [ : ] ✕ [Contrasting Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [in reality, Full Clause]',
          },
          emdash: {
            headline: 'Formal contrast using "in reality," pairs cleanly with a Semicolon Coupler!',
            badSchematic: '[Full Clause] ✕ [ — ] ✕ [in reality, Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'emdash',
        magnifierHint: 'Interrupting editorial aside mid-sentence → Em-Dash (—)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! "a mistake that cost..." is a noun phrase, not an independent clause.',
            badSchematic: '[Clause] ✕ [ ; ] ✕ [Noun Fragment]',
            goodSchematic: '[Clause] ── [ — ] ── [Aside] ── [ — ] ── [Continuation]',
          },
          colon: {
            headline: 'This editorial remark interrupts the sentence before "yet still charted"—use Em-Dashes!',
            badSchematic: '[Clause] ✕ [ : ] ✕ [Mid-Sentence Aside]',
            goodSchematic: '[Clause] ── [ — ] ── [Aside] ── [ — ] ── [Continuation]',
          },
        },
      },
      s3: {
        id: 's3',
        expected: 'emdash',
        magnifierHint: 'Closing the paired em-dash aside before "yet still charted" → Em-Dash (—)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! "yet still charted the cove" has no subject—close the Em-Dash pair!',
            badSchematic: '[Aside] ✕ [ ; ] ✕ [Verb Phrase]',
            goodSchematic: '[Clause] ── [ — ] ── [Aside] ── [ — ] ── [Verb Phrase]',
          },
          colon: {
            headline: 'Colon short! Never place a colon before "yet" or an incomplete verb phrase.',
            badSchematic: '[Aside] ✕ [ : ] ✕ [yet Verb Phrase]',
            goodSchematic: '[Clause] ── [ — ] ── [Aside] ── [ — ] ── [Verb Phrase]',
          },
        },
      },
    },
  },
  {
    id: 'ms-6',
    folio: 'FOLIO VI',
    title: "The Archivist's Proof",
    inkEnabled: true,
    inkIntervalSec: 8.5,
    baseReward: 270,
    segments: [
      { type: 'text', text: 'The vault demanded strict protocol', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' cotton gloves, low lamps, and silent footsteps. ', clauseKind: 'list' },
      { type: 'text', text: 'One folio lay unsealed on the slate desk', clauseKind: 'independent' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' someone had already broken the wax. ', clauseKind: 'independent' },
      { type: 'text', text: 'The culprit left only a clue', clauseKind: 'independent' },
      { type: 'socket', socketId: 's3' },
      { type: 'text', text: ' a single brass semicolon gleaming in the dust.', clauseKind: 'aside' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'colon',
        magnifierHint: 'Full clause introducing a 3-item protocol list → Colon (:)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! "cotton gloves, low lamps..." is a list, not a full clause.',
            badSchematic: '[Full Clause] ✕ [ ; ] ✕ [List]',
            goodSchematic: '[Full Clause] ── [ : ] ── [List]',
          },
          emdash: {
            headline: 'Formal protocol followed by an exact three-item list calls for a Colon!',
            badSchematic: '[Strict Protocol] ✕ [ — ] ✕ [List]',
            goodSchematic: '[Full Clause] ── [ : ] ── [List]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'semicolon',
        magnifierHint: 'Two tense, closely connected full clauses → Semicolon (;)',
        shortDiagrams: {
          colon: {
            headline: 'These are two independent observations—couple them with a Semicolon!',
            badSchematic: '[Observation A] ✕ [ : ] ✕ [Observation B]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
          emdash: {
            headline: 'Link two balanced independent clauses cleanly using the Semicolon Coupler!',
            badSchematic: '[Full Clause] ✕ [ — ] ✕ [Full Clause]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
        },
      },
      s3: {
        id: 's3',
        expected: 'emdash',
        magnifierHint: 'Dramatic mystery reveal of a single striking object → Em-Dash (—)',
        shortDiagrams: {
          semicolon: {
            headline: 'Semicolon short! "a single brass semicolon..." has no verb—it is a fragment!',
            badSchematic: '[Full Clause] ✕ [ ; ] ✕ [Noun Fragment]',
            goodSchematic: '[Full Clause] ── [ — ] ── [Dramatic Reveal]',
          },
          colon: {
            headline: 'Give this dramatic mystery reveal a sharp pause with the Em-Dash!',
            badSchematic: '[Only a Clue] ✕ [ : ] ✕ [Cliffhanger Twist]',
            goodSchematic: '[Full Clause] ── [ — ] ── [Dramatic Reveal]',
          },
        },
      },
    },
  },
  {
    id: 'ms-7',
    folio: 'FOLIO VII',
    title: 'Grand Foundry Manifesto',
    inkEnabled: true,
    inkIntervalSec: 8,
    baseReward: 320,
    segments: [
      { type: 'text', text: 'Great prose relies on one rule', clauseKind: 'independent' },
      { type: 'socket', socketId: 's1' },
      { type: 'text', text: ' every mark must carry exact voltage. ', clauseKind: 'explanation' },
      { type: 'text', text: 'A careless comma weakens the bridge', clauseKind: 'independent' },
      { type: 'socket', socketId: 's2' },
      { type: 'text', text: ' a forged brass coupler holds fast. ', clauseKind: 'independent' },
      { type: 'text', text: 'Master typographers', clauseKind: 'fragment' },
      { type: 'socket', socketId: 's3' },
      { type: 'text', text: ' armed with steady hands and sharp eyes', clauseKind: 'aside' },
      { type: 'socket', socketId: 's4' },
      { type: 'text', text: ' turn raw clauses into living light.', clauseKind: 'fragment' },
    ],
    sockets: {
      s1: {
        id: 's1',
        expected: 'colon',
        magnifierHint: 'Full clause ("relies on one rule") directly introducing that rule → Colon (:)',
        shortDiagrams: {
          semicolon: {
            headline: 'The second clause explicitly defines "one rule"—spotlight it with a Colon!',
            badSchematic: '[One Rule] ✕ [ ; ] ✕ [The Rule]',
            goodSchematic: '[Full Clause] ── [ : ] ── [Explanation]',
          },
          emdash: {
            headline: 'Stating a formal rule after a full clause calls for the Colon Spotlight!',
            badSchematic: '[One Rule] ✕ [ — ] ✕ [Formal Rule]',
            goodSchematic: '[Full Clause] ── [ : ] ── [Explanation]',
          },
        },
      },
      s2: {
        id: 's2',
        expected: 'semicolon',
        magnifierHint: 'Two parallel, balanced independent clauses in contrast → Semicolon (;)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! These two parallel full clauses contrast each other—use a Semicolon!',
            badSchematic: '[Weakens] ✕ [ : ] ✕ [Holds Fast]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Contrasting Full Clause]',
          },
          emdash: {
            headline: 'Parallel balanced clauses belong together with a Semicolon Coupler!',
            badSchematic: '[Clause A] ✕ [ — ] ✕ [Balanced Clause B]',
            goodSchematic: '[Full Clause] ── [ ; ] ── [Full Clause]',
          },
        },
      },
      s3: {
        id: 's3',
        expected: 'emdash',
        magnifierHint: 'Opening a mid-sentence aside right after the subject "Master typographers" → Em-Dash (—)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! "Master typographers" is only a subject fragment—never use a colon!',
            badSchematic: '[Subject Fragment] ✕ [ : ]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
          semicolon: {
            headline: 'Semicolon short! "Master typographers" is not a complete clause.',
            badSchematic: '[Fragment] ✕ [ ; ] ✕ [Aside]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
        },
      },
      s4: {
        id: 's4',
        expected: 'emdash',
        magnifierHint: 'Closing the paired aside before the main verb "turn raw clauses..." → Em-Dash (—)',
        shortDiagrams: {
          colon: {
            headline: 'Colon short! Never place a colon directly before the main verb "turn"!',
            badSchematic: '[Aside] ✕ [ : ] ✕ [Verb "turn..."]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
          semicolon: {
            headline: 'Semicolon short! "turn raw clauses into living light" has no subject—close the Em-Dash!',
            badSchematic: '[Aside] ✕ [ ; ] ✕ [Verb Phrase]',
            goodSchematic: '[Subject] ── [ — ] ── [Aside] ── [ — ] ── [Verb]',
          },
        },
      },
    },
  },
];
