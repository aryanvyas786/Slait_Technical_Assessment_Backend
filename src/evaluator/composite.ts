/**
 * Composite score calculation.
 *
 * Takes DimensionResults and produces a weighted
 * CompositeResult with grade and label. Protects against
 * edge cases where a fatal flaw in one dimension is masked
 * by high scores in others.
 */

import { DimensionResult, CompositeResult, Grade } from '../types';

/**
 * Computes the weighted composite score, applying fatal flaw guardrails.
 */
export function computeComposite(dimensions: DimensionResult[]): CompositeResult {
  let weightedSum = 0;
  let totalWeight = 0;

  let lowestScore = 100;
  let lowestDimension = '';

  for (const dim of dimensions) {
    weightedSum += dim.score * dim.weight;
    totalWeight += dim.weight;

    if (dim.score < lowestScore && dim.weight > 0) {
      lowestScore = dim.score;
      lowestDimension = dim.name;
    }
  }

  // Calculate base mathematical score
  let score = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;

  // ROBUSTNESS FIX: The "Fatal Flaw" Veto
  // A weighted average allows catastrophic failure in one area to be masked
  // by perfection in others. If an engineer has terrible Critical Evaluation or
  // Iteration Quality (< 35), they are inherently a liability, and cannot score an 'A' or 'B'.
  const criticalDimensions = ['criticalEvaluation', 'iterativeRefinement'];

  for (const dim of dimensions) {
    // Apply veto only when signal confidence is sufficient to avoid penalizing sparse data
    if (criticalDimensions.includes(dim.name) && dim.score < 35 && score >= 70 && dim.confidence >= 0.5) {
      // Hard cap the composite score to a 'C' (69) if a critical dimension fails
      score = 69;
    }
  }

  const grade = scoreToGrade(score);
  const label = gradeLabel(grade);

  return { score, grade, label };
}

/**
 * Maps a numeric score to a letter grade.
 */
function scoreToGrade(score: number): Grade {
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

/**
 * Produces a human-readable label for a grade.
 */
function gradeLabel(grade: Grade): string {
  switch (grade) {
    case 'A': return 'Expert AI-assisted engineer';
    case 'B': return 'Proficient — strong patterns with minor gaps';
    case 'C': return 'Competent — functional but room for improvement';
    case 'D': return 'Developing — over-reliance on AI or weak prompting';
    case 'F': return 'Ineffective — AI used as crutch, minimal critical evaluation';
  }
}
