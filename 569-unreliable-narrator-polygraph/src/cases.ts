import type { CaseData } from './types';

export const CASES: CaseData[] = [
  {
    id: 'case_01_trophy',
    numberLabel: 'CASE 01 / 03',
    title: 'The Silver Trophy Incident',
    narratorName: 'MARCUS VANCE',
    narratorRole: 'Debate Captain',
    documentType: 'SWORN STATEMENT',
    segments: [
      { text: 'After Tuesday’s meeting, ' },
      {
        text: 'I stayed in Room 204 completely alone to polish the glass trophy case.',
        claimId: 'c1_alone',
        claimCode: 'A',
      },
      { text: ' I barely touched the frame, yet ' },
      {
        text: 'the latch was already rusted shut, so the top shelf collapsed all by itself.',
        claimId: 'c1_latch',
        claimCode: 'B',
      },
      { text: ' I caught the silver cup before it hit the linoleum, and ' },
      {
        text: 'everyone on the team thanked me for saving the championship trophy.',
        claimId: 'c1_thanked',
        claimCode: 'C',
      },
    ],
    claims: [
      {
        id: 'c1_alone',
        code: 'A',
        shortLabel: 'Claim A: Completely alone',
        matchingEvidenceId: 'e1_log',
        sealText: 'OMISSION EXPOSED',
        citationText:
          'Cited: The Custodian’s Sign-In Log proves Devon entered Room 204 with Marcus—contradicting his claim of being alone.',
        wrongHint:
          'Check who was actually in Room 204 with Marcus—look for a record of room entry.',
      },
      {
        id: 'c1_latch',
        code: 'B',
        shortLabel: 'Claim B: Rusted latch',
        matchingEvidenceId: 'e1_hinge',
        sealText: 'CONTRADICTION VERIFIED',
        citationText:
          'Cited: Fresh wrench scratches and an unrusted latch show the case was tampered with, not broken by rust.',
        wrongHint:
          'Look closely at the physical condition of the trophy case hardware.',
      },
      {
        id: 'c1_thanked',
        code: 'C',
        shortLabel: 'Claim C: Team thanked him',
        matchingEvidenceId: 'e1_priya',
        sealText: 'BIAS EXPOSED',
        citationText:
          'Cited: Priya’s reaction reveals teammates were upset about a stunt gone wrong—nobody thanked him.',
        wrongHint:
          'Compare Marcus’s boast about praise against how a teammate actually reacted.',
      },
    ],
    evidence: [
      {
        id: 'e1_hinge',
        source: 'PHYSICAL CLUE // CASE HINGE',
        category: 'PHYSICAL CLUE',
        text: 'Fresh metal wrench scratches mark the brass hinge; zero rust appears anywhere on the unbroken latch.',
        tiltDeg: -1.1,
        pinVariant: 'red',
      },
      {
        id: 'e1_priya',
        source: 'MARGIN REACTION // PRIYA',
        category: 'WITNESS REACTION',
        text: 'Priya crossed her arms and muttered, "He dropped the cup while filming a stunt—nobody applauded."',
        tiltDeg: 0.9,
        pinVariant: 'brass',
      },
      {
        id: 'e1_log',
        source: 'CUSTODIAN SIGN-IN LOG',
        category: 'MARGIN RECORD',
        text: 'Hallway log records Marcus Vance and Devon Park unlocking Room 204 together at 3:40 PM.',
        tiltDeg: -0.7,
        pinVariant: 'red',
      },
    ],
    biasType: 'Self-Serving Bias & Selective Omission',
    biasSummary:
      'Marcus reshapes an embarrassing mistake into a heroic rescue. By omitting his accomplice, blaming phantom rust, and inventing applause, he proves himself an unreliable narrator protecting his own image.',
  },
  {
    id: 'case_02_greenhouse',
    numberLabel: 'CASE 02 / 03',
    title: 'The Midnight Greenhouse',
    narratorName: 'CLARA OSEI',
    narratorRole: 'Visiting Cousin',
    documentType: 'DIARY ENTRY',
    segments: [
      { text: 'At 11:30 PM, ' },
      {
        text: 'from the attic window in thick fog, I clearly saw Mr. Hale tearing up Aunt Mae’s rare orchids.',
        claimId: 'c2_orchids',
        claimCode: 'A',
      },
      { text: ' I raced downstairs to stop him, and ' },
      {
        text: 'he fled the greenhouse the instant he heard my footsteps on the wooden porch.',
        claimId: 'c2_footsteps',
        claimCode: 'B',
      },
      { text: ' The next morning, ' },
      {
        text: 'Aunt Mae was furious when she found the greenhouse door standing open.',
        claimId: 'c2_aunt',
        claimCode: 'C',
      },
    ],
    claims: [
      {
        id: 'c2_orchids',
        code: 'A',
        shortLabel: 'Claim A: Tearing up orchids',
        matchingEvidenceId: 'e2_cloth',
        sealText: 'PERSPECTIVE LIMIT',
        citationText:
          'Cited: Frost-cover cloth and intact pots prove Mr. Hale was shielding the orchids from a freeze, not destroying them.',
        wrongHint:
          'What physical evidence inside the greenhouse shows what Mr. Hale actually did to the plants?',
      },
      {
        id: 'c2_footsteps',
        code: 'B',
        shortLabel: 'Claim B: Heard footsteps',
        matchingEvidenceId: 'e2_distance',
        sealText: 'CONTRADICTION VERIFIED',
        citationText:
          'Cited: At 90 yards away without his hearing aid, Mr. Hale could not possibly have heard footsteps on the porch.',
        wrongHint:
          'Check whether Mr. Hale could physically hear Clara from the porch.',
      },
      {
        id: 'c2_aunt',
        code: 'C',
        shortLabel: 'Claim C: Aunt Mae furious',
        matchingEvidenceId: 'e2_mae',
        sealText: 'MISREAD REACTION',
        citationText:
          'Cited: Aunt Mae’s warm smile and gratitude directly contradict Clara’s assumption that she was furious.',
        wrongHint:
          'Check Aunt Mae’s actual words and expression in the margin note.',
      },
    ],
    evidence: [
      {
        id: 'e2_mae',
        source: 'MARGIN REACTION // AUNT MAE',
        category: 'WITNESS REACTION',
        text: 'Aunt Mae smiled warmly at the open latch: "Bless Arthur for rushing over before the frost hit."',
        tiltDeg: 1.0,
        pinVariant: 'brass',
      },
      {
        id: 'e2_almanac',
        source: 'WEATHER ALMANAC CLIPPING',
        category: 'BACKGROUND NOTE',
        text: 'Overnight temperature dropped to 29°F with dense valley fog rolling in after 11:00 PM.',
        isRedHerring: true,
        redHerringHint:
          'Careful! The weather clipping confirms the fog and freeze—it does not contradict Clara’s claims.',
        tiltDeg: -0.9,
        pinVariant: 'brass',
      },
      {
        id: 'e2_distance',
        source: 'ESTATE MAP & KITCHEN NOTE',
        category: 'MARGIN RECORD',
        text: 'The greenhouse sits 90 yards from the porch; Mr. Hale’s hearing aid was left charging on his kitchen counter.',
        tiltDeg: 0.7,
        pinVariant: 'red',
      },
      {
        id: 'e2_cloth',
        source: 'PHYSICAL CLUE // GREENHOUSE BENCH',
        category: 'PHYSICAL CLUE',
        text: 'Neatly draped thermal frost-cloths cover every rare orchid; zero torn petals or broken stems exist.',
        tiltDeg: -1.2,
        pinVariant: 'red',
      },
    ],
    biasType: 'Limited Perspective & Confirmation Bias',
    biasSummary:
      'Clara is not deliberately lying, yet her narration is still unreliable. Viewing a foggy yard from a distant attic window, she misinterprets a neighbor’s rescue as sabotage and projects her suspicion onto Aunt Mae.',
  },
  {
    id: 'case_03_audition',
    numberLabel: 'CASE 03 / 03',
    title: 'The Audition Ledger',
    narratorName: 'JULIAN REYES',
    narratorRole: 'Lead Violinist',
    documentType: 'REHEARSAL JOURNAL',
    segments: [
      { text: 'During chair auditions, ' },
      {
        text: 'my solo sailed effortlessly without a single missed beat or tempo slip.',
        claimId: 'c3_tempo',
        claimCode: 'A',
      },
      { text: ' Yet the decision was rigged: ' },
      {
        text: 'Conductor Lin only praised Elena because they share the same conservatory.',
        claimId: 'c3_school',
        claimCode: 'B',
      },
      { text: ' Unlike them, I stayed gracious—' },
      {
        text: 'I offered Elena my spare rosin out of pure sportsmanship before she went onstage.',
        claimId: 'c3_rosin',
        claimCode: 'C',
      },
    ],
    claims: [
      {
        id: 'c3_tempo',
        code: 'A',
        shortLabel: 'Claim A: Flawless tempo',
        matchingEvidenceId: 'e3_tape',
        sealText: 'SELF-BIAS EXPOSED',
        citationText:
          'Cited: The metronome log and marked score document three rushed measures at Bar 18—contradicting a flawless solo.',
        wrongHint:
          'Look for an objective recording or score measurement of Julian’s tempo.',
      },
      {
        id: 'c3_school',
        code: 'B',
        shortLabel: 'Claim B: Shared conservatory',
        matchingEvidenceId: 'e3_directory',
        sealText: 'FALSE MOTIVE EXPOSED',
        citationText:
          'Cited: The Faculty Directory confirms Conductor Lin and Elena attended completely different schools.',
        wrongHint:
          'Verify whether Conductor Lin and Elena actually share a conservatory background.',
      },
      {
        id: 'c3_rosin',
        code: 'C',
        shortLabel: 'Claim C: Pure sportsmanship',
        matchingEvidenceId: 'e3_sam',
        sealText: 'CONTRADICTION VERIFIED',
        citationText:
          'Cited: Sam witnessed Julian hiding his good rosin and handing Elena a cracked block—undermining his claim of sportsmanship.',
        wrongHint:
          'Check what a backstage witness actually saw Julian hand to Elena.',
      },
    ],
    evidence: [
      {
        id: 'e3_program',
        source: 'SPRING SHOWCASE PROGRAM',
        category: 'BACKGROUND NOTE',
        text: 'Act I features two back-to-back solo violin pieces adjudicated by the orchestra faculty.',
        isRedHerring: true,
        redHerringHint:
          'That program only lists the concert schedule—it doesn’t contradict Julian’s testimony.',
        tiltDeg: 0.8,
        pinVariant: 'brass',
      },
      {
        id: 'e3_directory',
        source: 'FACULTY & STUDENT DIRECTORY',
        category: 'MARGIN RECORD',
        text: 'Conductor Lin graduated from Harbor Conservatory; Elena transferred from Northwind Arts last fall.',
        tiltDeg: -1.0,
        pinVariant: 'red',
      },
      {
        id: 'e3_sam',
        source: 'BACKSTAGE WITNESS // SAM',
        category: 'WITNESS REACTION',
        text: 'Sam whispered to the stagehand, "Julian pocketed his good rosin and gave her the cracked block right before curtain."',
        tiltDeg: 1.1,
        pinVariant: 'red',
      },
      {
        id: 'e3_tape',
        source: 'PHYSICAL CLUE // METRONOME LOG',
        category: 'PHYSICAL CLUE',
        text: 'Rehearsal tape flags three rushed measures in Bar 18; the conductor’s pencil circles "4 BPM too fast."',
        tiltDeg: -0.8,
        pinVariant: 'brass',
      },
    ],
    biasType: 'Emotional Bias & Defensive Rationalization',
    biasSummary:
      'Threatened by a skilled rival, Julian inflates his own performance, invents favoritism to explain losing first chair, and disguises sabotage as noble sportsmanship.',
  },
];
