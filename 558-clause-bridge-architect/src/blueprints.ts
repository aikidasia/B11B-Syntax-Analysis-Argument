import type {
  BlueprintLevel,
  BridgeClass,
  ClausePiece,
  ConnectorId,
  ConnectorMeta,
  JointEvaluation,
  SpanEvaluation,
} from './types';

export const CONNECTORS: Record<ConnectorId, ConnectorMeta> = {
  gap: {
    id: 'gap',
    symbol: 'GAP',
    renderedText: ' [UNJOINED] ',
    label: 'Unjoined Gap',
    shortDesc: 'Choppy break (fails load!)',
  },
  comma: {
    id: 'comma',
    symbol: ',',
    renderedText: ', ',
    label: 'Comma',
    shortDesc: 'After intro dependent clause',
  },
  semicolon: {
    id: 'semicolon',
    symbol: ';',
    renderedText: '; ',
    label: 'Semicolon',
    shortDesc: 'Links 2 independent clauses',
  },
  comma_and: {
    id: 'comma_and',
    symbol: ', and',
    renderedText: ', and ',
    label: ', + and',
    shortDesc: 'FANBOYS addition',
  },
  comma_but: {
    id: 'comma_but',
    symbol: ', but',
    renderedText: ', but ',
    label: ', + but',
    shortDesc: 'FANBOYS contrast',
  },
  comma_so: {
    id: 'comma_so',
    symbol: ', so',
    renderedText: ', so ',
    label: ', + so',
    shortDesc: 'FANBOYS cause/effect',
  },
  comma_yet: {
    id: 'comma_yet',
    symbol: ', yet',
    renderedText: ', yet ',
    label: ', + yet',
    shortDesc: 'FANBOYS contrast',
  },
  none: {
    id: 'none',
    symbol: '∅',
    renderedText: ' ',
    label: 'No Punctuation',
    shortDesc: 'Before trailing dependent clause',
  },
};

export const BRIDGE_CLASS_NAMES: Record<BridgeClass, string> = {
  simple: 'Simple',
  compound: 'Compound',
  complex: 'Complex',
  'compound-complex': 'Compound-Complex',
};

export const BLUEPRINTS: BlueprintLevel[] = [
  // CLASS 1: SIMPLE (2 Blueprints)
  {
    id: 'bp-01',
    index: 0,
    code: 'BP-01',
    title: 'Single-Girder Span',
    bridgeClass: 'simple',
    classLabel: 'CLASS 1 • SIMPLE',
    badgeName: 'Simple Span Certified',
    loadBonus: 120,
    classifySentence: 'The suspension cables carry the morning traffic across the river.',
    classifyHighlights: [
      { text: 'The suspension cables carry the morning traffic across the river.', kind: 'independent' },
    ],
    classifyExplanation:
      'One complete subject + predicate with no dependent clauses forms a Simple sentence.',
    goalPrompt:
      'Snap the solid Blue Independent Clause girder into Slot 1 (avoid the Amber fragment!).',
    slotTypes: ['independent'],
    expectedPieceIds: ['bp01-ind'],
    pieces: [
      {
        id: 'bp01-dep-dist',
        type: 'dependent',
        text: 'Because the fog rolled over the steel towers',
        isDistractor: true,
      },
      {
        id: 'bp01-ind',
        type: 'independent',
        text: 'The steel arch supports the entire commuter railway',
      },
    ],
    joints: [],
  },
  {
    id: 'bp-02',
    index: 1,
    code: 'BP-02',
    title: 'Compound-Subject Beam',
    bridgeClass: 'simple',
    classLabel: 'CLASS 1 • SIMPLE',
    badgeName: 'Solid Beam Master',
    loadBonus: 140,
    classifySentence: 'Engineers and welders inspected the steel trusses before dawn.',
    classifyHighlights: [
      { text: 'Engineers and welders inspected the steel trusses before dawn.', kind: 'independent' },
    ],
    classifyExplanation:
      'A compound subject ("Engineers and welders") inside one independent clause is still a Simple sentence.',
    goalPrompt:
      'Select the single complete Blue Independent Girder (even with two subjects, it is 1 Simple beam).',
    slotTypes: ['independent'],
    expectedPieceIds: ['bp02-ind'],
    pieces: [
      {
        id: 'bp02-ind',
        type: 'independent',
        text: 'Surveyors and crane operators measured every girder accurately',
      },
      {
        id: 'bp02-dep-dist',
        type: 'dependent',
        text: 'While the river barge passed underneath the center pier',
        isDistractor: true,
      },
    ],
    joints: [],
  },

  // CLASS 2: COMPOUND (2 Blueprints)
  {
    id: 'bp-03',
    index: 2,
    code: 'BP-03',
    title: 'Twin-Girder Compound',
    bridgeClass: 'compound',
    classLabel: 'CLASS 2 • COMPOUND',
    badgeName: 'FANBOYS Connector',
    loadBonus: 180,
    classifySentence: 'The wind howled through the canyon, yet the steel deck held steady.',
    classifyHighlights: [
      { text: 'The wind howled through the canyon', kind: 'independent' },
      { text: ', yet ', kind: 'punctuation' },
      { text: 'the steel deck held steady.', kind: 'independent' },
    ],
    classifyExplanation:
      'Two independent clauses joined by a comma + FANBOYS (", yet") make a Compound sentence.',
    goalPrompt:
      'Combine two choppy independent girders with ", but", ", yet", or ";" — never leave a GAP or bare comma!',
    slotTypes: ['independent', 'independent'],
    expectedPieceIds: ['bp03-ind1', 'bp03-ind2'],
    pieces: [
      {
        id: 'bp03-ind1',
        type: 'independent',
        text: 'The storm struck at midnight',
      },
      {
        id: 'bp03-ind2',
        type: 'independent',
        text: 'The bridge crew stayed on watch',
        lowerText: 'the bridge crew stayed on watch',
      },
    ],
    joints: [
      {
        initialConnector: 'gap',
        options: ['comma_but', 'comma_yet', 'semicolon', 'comma', 'gap'],
        validConnectors: ['comma_but', 'comma_yet', 'semicolon'],
      },
    ],
  },
  {
    id: 'bp-04',
    index: 3,
    code: 'BP-04',
    title: 'Semicolon Truss Span',
    bridgeClass: 'compound',
    classLabel: 'CLASS 2 • COMPOUND',
    badgeName: 'Splice Eliminator',
    loadBonus: 200,
    classifySentence: 'The drawbridge rose for the freighter; traffic waited patiently behind the gate.',
    classifyHighlights: [
      { text: 'The drawbridge rose for the freighter', kind: 'independent' },
      { text: '; ', kind: 'punctuation' },
      { text: 'traffic waited patiently behind the gate.', kind: 'independent' },
    ],
    classifyExplanation:
      'Two closely related independent clauses joined by a semicolon (";") form a Compound sentence.',
    goalPrompt:
      'Warning: Joint J1 starts with a comma splice (",")! Scan or Stress Test to repair it into Titanium.',
    slotTypes: ['independent', 'independent'],
    expectedPieceIds: ['bp04-ind1', 'bp04-ind2'],
    pieces: [
      {
        id: 'bp04-ind1',
        type: 'independent',
        text: 'The cables tightened under the ballast load',
      },
      {
        id: 'bp04-ind2',
        type: 'independent',
        text: 'The laser sensors recorded zero drift',
        lowerText: 'the laser sensors recorded zero drift',
      },
    ],
    joints: [
      {
        initialConnector: 'comma', // Pre-seeded comma splice for scan / fracture repair!
        options: ['semicolon', 'comma_and', 'comma', 'none'],
        validConnectors: ['semicolon', 'comma_and'],
      },
    ],
  },

  // CLASS 3: COMPLEX (2 Blueprints)
  {
    id: 'bp-05',
    index: 4,
    code: 'BP-05',
    title: 'Leading Cantilever',
    bridgeClass: 'complex',
    classLabel: 'CLASS 3 • COMPLEX',
    badgeName: 'Intro Comma Specialist',
    loadBonus: 220,
    classifySentence: 'Although the fog hid the towers, the beacon guided every ferry.',
    classifyHighlights: [
      { text: 'Although the fog hid the towers', kind: 'dependent' },
      { text: ', ', kind: 'punctuation' },
      { text: 'the beacon guided every ferry.', kind: 'independent' },
    ],
    classifyExplanation:
      'An introductory dependent clause followed by a comma and an independent clause is a Complex sentence.',
    goalPrompt:
      'Snap the Amber Dependent bracket into Slot 1, Blue Independent girder into Slot 2, and use a comma (",") at J1.',
    slotTypes: ['dependent', 'independent'],
    expectedPieceIds: ['bp05-dep', 'bp05-ind'],
    pieces: [
      {
        id: 'bp05-ind',
        type: 'independent',
        text: 'Engineers opened the floodgates immediately',
        lowerText: 'engineers opened the floodgates immediately',
      },
      {
        id: 'bp05-dep',
        type: 'dependent',
        text: 'Because the river rose rapidly',
      },
    ],
    joints: [
      {
        initialConnector: 'none', // Missing intro comma -> fracture if not fixed!
        options: ['comma', 'none', 'semicolon', 'comma_and'],
        validConnectors: ['comma'],
      },
    ],
  },
  {
    id: 'bp-06',
    index: 5,
    code: 'BP-06',
    title: 'Trailing Cantilever',
    bridgeClass: 'complex',
    classLabel: 'CLASS 3 • COMPLEX',
    badgeName: 'Clean Cantilever Pro',
    loadBonus: 240,
    classifySentence: 'The inspectors cheered when the final bolt locked into place.',
    classifyHighlights: [
      { text: 'The inspectors cheered', kind: 'independent' },
      { text: ' ', kind: 'punctuation' },
      { text: 'when the final bolt locked into place.', kind: 'dependent' },
    ],
    classifyExplanation:
      'An independent clause followed directly by a dependent clause (no comma needed) is a Complex sentence.',
    goalPrompt:
      'Place Blue Independent in Slot 1 + Amber Dependent in Slot 2. Use ∅ (No Punctuation) before a trailing dependent clause.',
    slotTypes: ['independent', 'dependent'],
    expectedPieceIds: ['bp06-ind', 'bp06-dep'],
    pieces: [
      {
        id: 'bp06-dep',
        type: 'dependent',
        text: 'While the laser sensors tracked every beam',
        lowerText: 'while the laser sensors tracked every beam',
      },
      {
        id: 'bp06-ind',
        type: 'independent',
        text: 'The test rig crossed the center span',
      },
    ],
    joints: [
      {
        initialConnector: 'semicolon', // Flawed semicolon before dependent clause!
        options: ['none', 'comma', 'semicolon', 'gap'],
        validConnectors: ['none'],
      },
    ],
  },

  // CLASS 4: COMPOUND-COMPLEX (2 Blueprints)
  {
    id: 'bp-07',
    index: 6,
    code: 'BP-07',
    title: 'Grand Compound-Complex',
    bridgeClass: 'compound-complex',
    classLabel: 'CLASS 4 • COMPOUND-COMPLEX',
    badgeName: 'Grand Truss Architect',
    loadBonus: 280,
    classifySentence: 'When the alarm sounded, the crew sealed the deck, and the cranes halted immediately.',
    classifyHighlights: [
      { text: 'When the alarm sounded', kind: 'dependent' },
      { text: ', ', kind: 'punctuation' },
      { text: 'the crew sealed the deck', kind: 'independent' },
      { text: ', and ', kind: 'punctuation' },
      { text: 'the cranes halted immediately.', kind: 'independent' },
    ],
    classifyExplanation:
      'One dependent clause + two independent clauses create a Compound-Complex sentence.',
    goalPrompt:
      'Build 3-span Compound-Complex: Amber Dependent [ , ] Blue Independent [ , and / ; ] Blue Independent.',
    slotTypes: ['dependent', 'independent', 'independent'],
    expectedPieceIds: ['bp07-dep', 'bp07-ind1', 'bp07-ind2'],
    pieces: [
      {
        id: 'bp07-ind2',
        type: 'independent',
        text: 'The deck remained completely level',
        lowerText: 'the deck remained completely level',
      },
      {
        id: 'bp07-dep',
        type: 'dependent',
        text: 'Although the canyon winds surged',
      },
      {
        id: 'bp07-ind1',
        type: 'independent',
        text: 'The main truss absorbed the force',
        lowerText: 'the main truss absorbed the force',
      },
    ],
    joints: [
      {
        initialConnector: 'comma',
        options: ['comma', 'none', 'semicolon', 'comma_and'],
        validConnectors: ['comma'],
      },
      {
        initialConnector: 'comma', // Comma splice waiting at J2!
        options: ['comma_and', 'semicolon', 'comma', 'gap'],
        validConnectors: ['comma_and', 'semicolon'],
      },
    ],
  },
  {
    id: 'bp-08',
    index: 7,
    code: 'BP-08',
    title: 'Master Cantilever Viaduct',
    bridgeClass: 'compound-complex',
    classLabel: 'CLASS 4 • COMPOUND-COMPLEX',
    badgeName: 'Master Prose Architect',
    loadBonus: 320,
    classifySentence:
      'The architect checked the tension readings, and the foreman logged the results before the rain arrived.',
    classifyHighlights: [
      { text: 'The architect checked the tension readings', kind: 'independent' },
      { text: ', and ', kind: 'punctuation' },
      { text: 'the foreman logged the results', kind: 'independent' },
      { text: ' ', kind: 'punctuation' },
      { text: 'before the rain arrived.', kind: 'dependent' },
    ],
    classifyExplanation:
      'Two independent clauses joined by ", and" plus a trailing dependent clause make a Compound-Complex sentence.',
    goalPrompt:
      'Final Viaduct: Blue Independent [ , so / ; ] Blue Independent [ ∅ ] Amber Dependent.',
    slotTypes: ['independent', 'independent', 'dependent'],
    expectedPieceIds: ['bp08-ind1', 'bp08-ind2', 'bp08-dep'],
    pieces: [
      {
        id: 'bp08-dep',
        type: 'dependent',
        text: 'Before the heavy convoy arrived',
        lowerText: 'before the heavy convoy arrived',
      },
      {
        id: 'bp08-ind1',
        type: 'independent',
        text: 'The lead architect revised the blueprint',
      },
      {
        id: 'bp08-ind2',
        type: 'independent',
        text: 'The welders reinforced the piers',
        lowerText: 'the welders reinforced the piers',
      },
    ],
    joints: [
      {
        initialConnector: 'gap',
        options: ['comma_so', 'semicolon', 'comma', 'gap'],
        validConnectors: ['comma_so', 'semicolon'],
      },
      {
        initialConnector: 'comma', // Unnecessary comma before trailing dependent clause!
        options: ['none', 'comma', 'semicolon', 'gap'],
        validConnectors: ['none'],
      },
    ],
  },
];

export function getPieceById(bp: BlueprintLevel, id: string | null): ClausePiece | null {
  if (!id) return null;
  return bp.pieces.find((p) => p.id === id) ?? null;
}

export function formatClauseForSlot(piece: ClausePiece, slotIndex: number): string {
  if (slotIndex === 0) return piece.text;
  if (piece.lowerText) return piece.lowerText;
  return piece.text.charAt(0).toLowerCase() + piece.text.slice(1);
}

/**
 * Evaluates the current bridge span and produces crisp CAD diagnostics
 * for both the Grammar Laser Scanner and the Stress Test.
 */
export function evaluateSpan(
  bp: BlueprintLevel,
  placedIds: (string | null)[],
  jointConnectors: ConnectorId[]
): SpanEvaluation {
  const placedPieces = placedIds.map((id) => getPieceById(bp, id));
  const allSlotsFilled = placedPieces.every((p) => p !== null);
  const indCount = placedPieces.filter((p) => p?.type === 'independent').length;
  const hasFragmentOnly = allSlotsFilled && indCount === 0;

  let wrongOrderOrDistractor = false;
  if (allSlotsFilled) {
    for (let i = 0; i < bp.slotTypes.length; i++) {
      const piece = placedPieces[i];
      if (!piece || piece.isDistractor || piece.type !== bp.slotTypes[i]) {
        wrongOrderOrDistractor = true;
        break;
      }
    }
  }

  const jointEvals: JointEvaluation[] = [];
  let hasUnjoinedGap = false;
  let firstFlawedJoint = -1;

  for (let j = 0; j < bp.joints.length; j++) {
    const conn = jointConnectors[j] ?? 'gap';
    const leftPiece = placedPieces[j];
    const rightPiece = placedPieces[j + 1];
    const spec = bp.joints[j];

    if (!leftPiece || !rightPiece) {
      jointEvals.push({
        jointIndex: j,
        connector: conn,
        valid: false,
        isUnjoined: true,
        flawCode: 'empty_slot',
        message: 'EMPTY SPAN SLOT — Snap clause girders on both sides.',
      });
      hasUnjoinedGap = true;
      continue;
    }

    if (conn === 'gap') {
      hasUnjoinedGap = true;
      jointEvals.push({
        jointIndex: j,
        connector: conn,
        valid: false,
        isUnjoined: true,
        flawCode: 'unjoined_choppy',
        message: 'UNJOINED CHOPPY BREAK — Bridge will collapse without a valid connector!',
      });
      continue;
    }

    const isExpectedOrder =
      leftPiece.type === bp.slotTypes[j] && rightPiece.type === bp.slotTypes[j + 1];

    if (isExpectedOrder && spec.validConnectors.includes(conn)) {
      jointEvals.push({
        jointIndex: j,
        connector: conn,
        valid: true,
        isUnjoined: false,
        flawCode: 'ok',
        message: 'JOINT OK — Load-bearing punctuation verified.',
      });
      continue;
    }

    // Specific grammar flaw diagnostics
    let flawCode: JointEvaluation['flawCode'] = 'wrong_connector';
    let message = 'STRUCTURAL FLAW — Select valid punctuation for this clause joint.';

    if (leftPiece.type === 'independent' && rightPiece.type === 'independent') {
      if (conn === 'comma') {
        flawCode = 'comma_splice';
        message = 'COMMA SPLICE! Two independent clauses need ", + FANBOYS" or ";".';
      } else if (conn === 'none') {
        flawCode = 'run_on';
        message = 'RUN-ON FUSED SENTENCE! Separate independent clauses with ", + FANBOYS" or ";".';
      }
    } else if (leftPiece.type === 'dependent' && rightPiece.type === 'independent') {
      if (conn === 'none') {
        flawCode = 'missing_intro_comma';
        message = 'MISSING COMMA! Place a comma (",") after an introductory dependent clause.';
      } else if (conn === 'semicolon') {
        flawCode = 'bad_semicolon';
        message = 'INVALID SEMICOLON! Semicolons only join two independent clauses; use ",".';
      } else {
        message = 'Use a simple comma (",") after an introductory dependent clause.';
      }
    } else if (leftPiece.type === 'independent' && rightPiece.type === 'dependent') {
      if (conn === 'semicolon') {
        flawCode = 'bad_semicolon';
        message = 'INVALID SEMICOLON! Never use ";" before a dependent clause; use ∅ (None).';
      } else if (conn === 'comma') {
        flawCode = 'bad_trailing_comma';
        message = 'UNNECESSARY COMMA! Trailing dependent clauses connect cleanly with ∅ (No Punctuation).';
      }
    }

    if (firstFlawedJoint === -1) firstFlawedJoint = j;
    jointEvals.push({
      jointIndex: j,
      connector: conn,
      valid: false,
      isUnjoined: false,
      flawCode,
      message,
    });
  }

  let collapseReason: string | null = null;
  if (!allSlotsFilled) {
    collapseReason = 'INCOMPLETE SPAN — Snap all required clause girders before stress testing!';
  } else if (hasFragmentOnly) {
    collapseReason =
      'FRAGMENT COLLAPSE — A dependent clause cannot stand alone without a Blue Independent Girder!';
  } else if (wrongOrderOrDistractor) {
    collapseReason =
      'WRONG CLAUSE ORDER — Match each slot color (Blue = Independent, Amber = Dependent)!';
  } else if (hasUnjoinedGap) {
    collapseReason =
      'UNJOINED CHOPPY COLLAPSE — Choppy sentences left unjoined snapped under load!';
  }

  const allValid =
    collapseReason === null &&
    jointEvals.every((e) => e.valid);

  return {
    allSlotsFilled,
    hasFragmentOnly,
    wrongOrderOrDistractor,
    hasUnjoinedGap,
    jointEvals,
    firstFlawedJoint,
    collapseReason,
    allValid,
  };
}
