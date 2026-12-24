export type BridgeClass = 'simple' | 'compound' | 'complex' | 'compound-complex';

export type ClauseType = 'independent' | 'dependent';

export type ConnectorId =
  | 'gap'
  | 'comma'
  | 'semicolon'
  | 'comma_and'
  | 'comma_but'
  | 'comma_so'
  | 'comma_yet'
  | 'none';

export interface ConnectorMeta {
  id: ConnectorId;
  symbol: string;
  renderedText: string;
  label: string;
  shortDesc: string;
}

export interface ClausePiece {
  id: string;
  type: ClauseType;
  text: string;
  /** Optional lowercase-start version when placed after a connector (not slot 0). */
  lowerText?: string;
  /** True if this piece is a distractor fragment that should NOT be placed on the span. */
  isDistractor?: boolean;
}

export interface JointSpec {
  /** Initial connector when blueprint starts (can be 'gap' or a flawed 'comma' splice). */
  initialConnector: ConnectorId;
  /** Connectors offered in the joint selector popover. */
  options: ConnectorId[];
  /** Connectors considered grammatically valid for this joint when slots are properly filled. */
  validConnectors: ConnectorId[];
}

export interface ClassifyHighlight {
  text: string;
  kind: 'independent' | 'dependent' | 'punctuation';
}

export interface BlueprintLevel {
  id: string;
  index: number;
  code: string;
  title: string;
  bridgeClass: BridgeClass;
  classLabel: string;
  badgeName: string;
  loadBonus: number;
  /** Phase 1: Live sentence to classify. */
  classifySentence: string;
  classifyHighlights: ClassifyHighlight[];
  classifyExplanation: string;
  /** Phase 2: Assembly target. */
  goalPrompt: string;
  /** Expected clause types per slot (length 1, 2, or 3). */
  slotTypes: ClauseType[];
  /** Ordered IDs of pieces that belong in each slot (supports exact order). */
  expectedPieceIds: string[];
  /** All pieces in the drafting tray (shuffled or ordered). */
  pieces: ClausePiece[];
  /** Joint specs (length = slotTypes.length - 1). */
  joints: JointSpec[];
}

export type JointVisualState = 'idle' | 'ok' | 'fractured' | 'titanium' | 'collapsed';

export type GamePhase =
  | 'title'
  | 'classify'
  | 'assemble'
  | 'testing'
  | 'fracture_repair'
  | 'collapsed'
  | 'passed'
  | 'victory';

export interface JointEvaluation {
  jointIndex: number;
  connector: ConnectorId;
  valid: boolean;
  isUnjoined: boolean;
  flawCode:
    | 'ok'
    | 'empty_slot'
    | 'unjoined_choppy'
    | 'comma_splice'
    | 'run_on'
    | 'missing_intro_comma'
    | 'bad_trailing_comma'
    | 'bad_semicolon'
    | 'wrong_connector';
  message: string;
}

export interface SpanEvaluation {
  allSlotsFilled: boolean;
  hasFragmentOnly: boolean;
  wrongOrderOrDistractor: boolean;
  hasUnjoinedGap: boolean;
  jointEvals: JointEvaluation[];
  firstFlawedJoint: number;
  collapseReason: string | null;
  allValid: boolean;
}

export interface GameSaveData {
  schemaVersion: number;
  currentBlueprintIndex: number;
  completedIds: string[];
  titaniumRepairs: number;
  totalLoadCapacity: number;
  score: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    phase: GamePhase;
    score: number;
    lives: number;
    blueprintIndex: number;
    blueprintCode: string;
    loadCapacity: number;
    badgesEarned: number;
    titaniumRepairs: number;
    scannerActive: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startBlueprint(index?: number): void;
  answerClassify(choice: BridgeClass): boolean;
  placePiece(pieceId: string, slotIndex: number): boolean;
  setJoint(jointIndex: number, connector: ConnectorId): boolean;
  toggleScanner(): boolean;
  runStressTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
