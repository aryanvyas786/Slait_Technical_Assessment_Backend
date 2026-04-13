/**
 * Evaluation output types.
 *
 * DimensionResult represents one scored dimension (D1–D7).
 * EvaluationReport is the complete output of the evaluation engine.
 */

// ---------------------------------------------------------------------------
// Dimension scoring
// ---------------------------------------------------------------------------

export type DimensionName =
  | 'promptSpecificity'
  | 'taskDecomposition'
  | 'criticalEvaluation'
  | 'iterativeRefinement'
  | 'contextManagement'
  | 'phaseCoverage'
  | 'outcomeEfficiency';

export interface DimensionResult {
  /** Which dimension */
  name: DimensionName;

  /** Human-readable label */
  label: string;

  /** Score 0–100 */
  score: number;

  /** Confidence 0–1 based on signal density */
  confidence: number;

  /** Weight used in composite calculation */
  weight: number;

  /** Metric breakdown for this dimension */
  details: Record<string, number | string | boolean | string[]>;
}

// ---------------------------------------------------------------------------
// Composite score
// ---------------------------------------------------------------------------

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface CompositeResult {
  /** Weighted score 0–100 */
  score: number;

  /** Letter grade */
  grade: Grade;

  /** Human-readable label for the grade */
  label: string;
}

// ---------------------------------------------------------------------------
// Insights & recommendations
// ---------------------------------------------------------------------------

export interface InsightReport {
  strongestDimension: DimensionName;
  weakestDimension: DimensionName;
  recommendations: string[];
}

// ---------------------------------------------------------------------------
// Full evaluation report — what the system outputs
// ---------------------------------------------------------------------------

export interface EvaluationReport {
  /** Session metadata */
  sessionId: string;
  fileName: string;
  format: string;

  /** Turn counts */
  turnCount: {
    total: number;
    human: number;
    assistant: number;
  };

  /** Per-dimension results */
  dimensions: Record<DimensionName, DimensionResult>;

  /** Composite score */
  composite: CompositeResult;

  /** Actionable insights */
  insights: InsightReport;

  /** Timestamp of evaluation */
  evaluatedAt: string;
}

// ---------------------------------------------------------------------------
// Multi-transcript comparison
// ---------------------------------------------------------------------------

export interface ComparisonReport {
  sessionCount: number;
  sessions: string[];
  reports: EvaluationReport[];
  aggregateComposite: CompositeResult;
  dimensionAverages: Record<DimensionName, number>;
  bestSession: { id: string; score: number };
  worstSession: { id: string; score: number };
  crossSessionRecommendations: string[];
}
