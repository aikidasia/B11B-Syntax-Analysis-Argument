export type GameScreen = 'title' | 'playing' | 'gameover';

export type MediumChoice = 'text' | 'graphic' | 'both';

export type ChartKind = 'bar' | 'line' | 'map';

export interface ClaimItem {
  id: string;
  label: string; // e.g. "A", "B", "C"
  text: string;
}

export interface BarDatum {
  label: string;
  value: number;
  displayValue: string;
  mathNote: string;
  highlight?: boolean;
}

export interface LineDatum {
  label: string;
  value: number;
  displayValue: string;
  mathNote: string;
  inCherryPickedWindow: boolean;
}

export interface MapDistrict {
  id: string;
  name: string;
  /** Normalized 0..1 polygon vertices inside the map viewport */
  points: Array<[number, number]>;
  /** Center point 0..1 for label placement */
  center: [number, number];
  /** Actual true percentage/value */
  actualValue: number;
  /** Displayed (possibly swapped/misleading) bucket 0..4 */
  shownLevel: number;
  /** True bucket 0..4 */
  trueLevel: number;
  displayValue: string;
  mathNote: string;
}

export interface BarChartConfig {
  kind: 'bar';
  title: string;
  subtitle: string;
  yAxisLabel: string;
  unitPrefix?: string;
  unitSuffix?: string;
  truncatedMin: number;
  trueMin: number;
  maxVal: number;
  data: BarDatum[];
  tool1Label: string; // e.g. "Toggle 0-Baseline"
  tool2Label: string; // e.g. "Show Exact Math"
  unitCallout?: string; // optional highlighted unit warning when inspected
}

export interface LineChartConfig {
  kind: 'line';
  title: string;
  subtitle: string;
  yAxisLabel: string;
  unitSuffix?: string;
  minVal: number;
  maxVal: number;
  thresholdValue?: number;
  thresholdLabel?: string;
  data: LineDatum[];
  tool1Label: string; // e.g. "Expand Full Year"
  tool2Label: string; // e.g. "Show Exact Math"
}

export interface MapChartConfig {
  kind: 'map';
  title: string;
  subtitle: string;
  legendTitle: string;
  legendBuckets: string[]; // 5 labels from low to high
  palette: string[]; // 5 colors from low to high
  districts: MapDistrict[];
  tool1Label: string; // e.g. "Verify Map Legend"
  tool2Label: string; // e.g. "Pin Region Data"
}

export type GraphicConfig = BarChartConfig | LineChartConfig | MapChartConfig;

export interface AuditCase {
  id: string;
  issueNumber: string;
  deskSection: string;
  headline: string;
  byline: string;
  leadContext: string;
  claims: ClaimItem[];
  /** Claim id that contradicts the graphic, or 'aligned' if the proof is accurate */
  correctVerdict: string;
  mediumPrompt: string;
  correctMedium: MediumChoice;
  graphic: GraphicConfig;
  verdictExplanation: string;
  mediumExplanation: string;
  flawTag: string;
}

export interface CaseResult {
  caseId: string;
  headline: string;
  flawTag: string;
  verdictCorrect: boolean;
  mediumCorrect: boolean;
  pointsEarned: number;
}

export interface SavedStats {
  bestScore: number;
  shiftsCompleted: number;
  bestAccuracy: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  streak: number;
  caseIndex: number;
  totalCases: number;
  timeRemaining: number;
  maxTime: number;
  inFeedback: boolean;
  selectedVerdict: string | null;
  selectedMedium: MediumChoice | null;
  tool1Active: boolean;
  tool2Active: boolean;
  accuracyPct: number;
  player: {
    casesCleared: number;
    correctVerdicts: number;
    correctMediums: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
