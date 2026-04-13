/**
 * Dimension scoring functions.
 * 
 * Refactored to address linear addition weaknesses and single-turn edge cases.
 */

import { SessionFeatures, DimensionResult, DimensionName } from '../types';

export const DIMENSION_WEIGHTS: Record<DimensionName, number> = {
  promptSpecificity: 0.25,
  taskDecomposition: 0.15,
  criticalEvaluation: 0.20,
  iterativeRefinement: 0.15,
  contextManagement: 0.15,
  phaseCoverage: 0.0,      // Dropped as a primary scoring dimension
  outcomeEfficiency: 0.10,
};

const DIMENSION_LABELS: Record<DimensionName, string> = {
  promptSpecificity: 'Prompt Clarity & Specificity',
  taskDecomposition: 'Task Decomposition',
  criticalEvaluation: 'Critical Evaluation & Debugging',
  iterativeRefinement: 'Iteration Quality',
  contextManagement: 'Context & Constraint Management',
  phaseCoverage: 'Workflow Phase Coverage',
  outcomeEfficiency: 'Outcome Efficiency',
};

// ---------------------------------------------------------------------------
// Scoring functions
// ---------------------------------------------------------------------------

export function scorePromptSpecificity(f: SessionFeatures): DimensionResult {
  const lengthScore = scorePromptLength(f.avgPromptLength);

  // BASE SCORE: Weighted addition
  let raw =
    f.contextDensityRatio * 40 +
    f.outputSpecRate * 30 +
    lengthScore * 30;

  // ROBUSTNESS FIX: Multiplicative Cap for missing constraints
  // If an engineer literally never uses constraining language, their prompt cannot be "Excellent"
  if (f.constraintDensity < 0.5) {
    raw = Math.min(raw, 75); // Cap to a 'C' grade
  }

  return buildResult('promptSpecificity', raw, f.humanTurnCount, f);
}

export function scoreTaskDecomposition(f: SessionFeatures): DimensionResult {
  // ROBUSTNESS FIX: Guard against penalizing single-turn brilliance
  if (f.turnsPerSession === 1 && f.megaPromptRatio === 0) {
    return buildResult('taskDecomposition', 100, 1, f, { note: 'Perfect single-turn resolution' });
  }

  const turnScore = Math.min(f.turnsPerSession / 5, 1);
  const raw =
    turnScore * 20 +
    (1 - f.megaPromptRatio) * 40 +
    f.sequentialStepRatio * 20 +
    f.scopeConsistency * 20;

  return buildResult('taskDecomposition', raw, f.humanTurnCount, f);
}

export function scoreCriticalEvaluation(f: SessionFeatures): DimensionResult {
  // ROBUSTNESS FIX: The "Single-Turn Master" edge case
  // If followUpTurnCount is 0, they didn't review anything. But if they solved it instantly,
  // we shouldn't punish them with a generic 0. We infer from outcome efficiency.
  if (f.followUpTurnCount === 0) {
    const inferredScore = f.productiveTurnRatio === 1 ? 100 : 0;
    return buildResult('criticalEvaluation', inferredScore, 0, f, { note: 'Inferred from single-turn success state' });
  }

  const raw =
    f.correctionRate * 35 +
    f.testEvidenceRate * 40 +
    f.specificReferenceRate * 25;

  return buildResult('criticalEvaluation', raw, f.followUpTurnCount, f);
}

export function scoreIterativeRefinement(f: SessionFeatures): DimensionResult {
  // ROBUSTNESS FIX: Handle single-turn brilliance
  if (f.followUpTurnCount === 0) {
    return buildResult('iterativeRefinement', 100, 0, f, { note: 'No iterations required (resolved in 1 turn)' });
  }

  // ROBUSTNESS FIX: Severe multiplicative punishment for bad iterations
  // Instead of vaguely adding good and bad signals, if they contradict or thrash wildly, 
  // they cannot score high regardless of their good followups.
  let raw = (f.directedFollowUpRate * 60) + (f.errorReferencedRate * 40);

  if (f.vagueRetryRate > 0.3) raw *= 0.5; // Cut score in half if 30% of turns are vague retries
  if (f.contradictionRate > 0.2) raw *= 0.7; // 30% penalty for frequent scope contradictions

  return buildResult('iterativeRefinement', raw, f.followUpTurnCount, f);
}

export function scoreContextManagement(f: SessionFeatures): DimensionResult {
  const codeProseScore = scoreCodeToProseRatio(f.codeToProseRatio);

  const raw =
    f.codeInclusionRate * 30 +
    codeProseScore * 30 +
    f.techStackRate * 20 +
    f.sessionContinuityRate * 20;

  return buildResult('contextManagement', raw, f.humanTurnCount, f);
}

export function scorePhaseCoverage(f: SessionFeatures): DimensionResult {
  const raw = Math.min((f.phaseCount / 3) * 100, 100);
  return buildResult('phaseCoverage', raw, f.humanTurnCount, f);
}

export function scoreOutcomeEfficiency(f: SessionFeatures): DimensionResult {
  const raw =
    f.productiveTurnRatio * 60 +
    f.conversationBalance * 20 +
    f.assistantCodeRate * 20;

  return buildResult('outcomeEfficiency', raw, f.humanTurnCount, f);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildResult(name: DimensionName, rawScore: number, signalCount: number, f: SessionFeatures, overrides: any = {}): DimensionResult {
  return {
    name,
    label: DIMENSION_LABELS[name],
    score: Math.round(Math.min(Math.max(rawScore, 0), 100)),
    confidence: signalCount === 0 ? 0.3 : Math.min(signalCount / 3, 1),
    weight: DIMENSION_WEIGHTS[name],
    details: { ...overrides }
  };
}

function scorePromptLength(avgLength: number): number {
  if (avgLength >= 20 && avgLength <= 100) return 1.0;
  if (avgLength < 10) return 0.0;
  if (avgLength < 20) return (avgLength - 10) / 10;
  return Math.max(0, 1 - (avgLength - 100) / 200);
}

function scoreCodeToProseRatio(ratio: number): number {
  if (ratio >= 0.1 && ratio <= 0.6) return 1.0;
  if (ratio < 0.1) return ratio / 0.1;
  return Math.max(0, 1 - (ratio - 0.6) / 0.4);
}
