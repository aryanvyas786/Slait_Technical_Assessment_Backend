/**
 * Evaluation Engine — main entry point.
 *
 * Orchestrates: SessionFeatures → DimensionResults → CompositeResult → EvaluationReport
 */

import {
  SessionFeatures,
  EvaluationReport,
  DimensionResult,
  DimensionName,
  ComparisonReport,
} from '../types';
import {
  scorePromptSpecificity,
  scoreTaskDecomposition,
  scoreCriticalEvaluation,
  scoreIterativeRefinement,
  scoreContextManagement,
  scorePhaseCoverage,
  scoreOutcomeEfficiency,
  DIMENSION_WEIGHTS,
} from './dimensions';
import { computeComposite } from './composite';

export { DIMENSION_WEIGHTS } from './dimensions';
export { computeComposite } from './composite';

/**
 * Evaluates a session's features and produces a full report.
 */
export function evaluate(features: SessionFeatures, fileName: string, format: string): EvaluationReport {
  // Score all 7 dimensions
  const dimensionResults: DimensionResult[] = [
    scorePromptSpecificity(features),
    scoreTaskDecomposition(features),
    scoreCriticalEvaluation(features),
    scoreIterativeRefinement(features),
    scoreContextManagement(features),
    scorePhaseCoverage(features),
    scoreOutcomeEfficiency(features),
  ];

  // Build dimensions map
  const dimensions = {} as Record<DimensionName, DimensionResult>;
  for (const result of dimensionResults) {
    dimensions[result.name] = result;
  }

  // Compute composite
  const composite = computeComposite(dimensionResults);

  // Generate insights
  const insights = generateInsights(dimensionResults, features);

  return {
    sessionId: features.sessionId,
    fileName,
    format,
    turnCount: {
      total: features.humanTurnCount + features.assistantTurnCount,
      human: features.humanTurnCount,
      assistant: features.assistantTurnCount,
    },
    dimensions,
    composite,
    insights,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * Compares multiple evaluation reports.
 */
export function compareReports(reports: EvaluationReport[]): ComparisonReport {
  const dimensionNames: DimensionName[] = [
    'promptSpecificity', 'taskDecomposition', 'criticalEvaluation',
    'iterativeRefinement', 'contextManagement', 'phaseCoverage', 'outcomeEfficiency',
  ];

  // Compute averages per dimension
  const dimensionAverages = {} as Record<DimensionName, number>;
  for (const dim of dimensionNames) {
    const scores = reports.map((r) => r.dimensions[dim].score);
    dimensionAverages[dim] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }

  // Aggregate composite
  const aggregateComposite = computeComposite(
    dimensionNames.map((name) => ({
      name,
      label: '',
      score: dimensionAverages[name],
      confidence: 1,
      weight: DIMENSION_WEIGHTS[name],
      details: {},
    }))
  );

  // Best / worst
  const sorted = [...reports].sort((a, b) => a.composite.score - b.composite.score);
  const worstSession = { id: sorted[0].sessionId, score: sorted[0].composite.score };
  const bestSession = { id: sorted[sorted.length - 1].sessionId, score: sorted[sorted.length - 1].composite.score };

  // Cross-session recommendations
  const crossRecs: string[] = [];
  for (const dim of dimensionNames) {
    const scores = reports.map((r) => r.dimensions[dim].score);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    if (max - min > 20) {
      crossRecs.push(
        `${dim}: scores range from ${min} to ${max} across sessions — inconsistent performance`
      );
    }
    if (dimensionAverages[dim] < 40) {
      crossRecs.push(
        `${dim}: average score is ${dimensionAverages[dim]} — this is a consistent weakness`
      );
    }
  }

  return {
    sessionCount: reports.length,
    sessions: reports.map((r) => r.sessionId),
    reports,
    aggregateComposite,
    dimensionAverages,
    bestSession,
    worstSession,
    crossSessionRecommendations: crossRecs,
  };
}

// ---------------------------------------------------------------------------
// Insight generation
// ---------------------------------------------------------------------------

function generateInsights(results: DimensionResult[], features: SessionFeatures) {
  // Find strongest / weakest
  const sorted = [...results]
    .filter((r) => r.confidence > 0)
    .sort((a, b) => a.score - b.score);

  const weakest = sorted[0]?.name || 'promptSpecificity';
  const strongest = sorted[sorted.length - 1]?.name || 'promptSpecificity';

  // Generate targeted recommendations
  const recommendations: string[] = [];

  for (const result of results) {
    if (result.score < 40) {
      recommendations.push(...getRecommendations(result.name, features));
    }
  }

  // Always include at least one recommendation
  if (recommendations.length === 0 && sorted.length > 0) {
    recommendations.push(...getRecommendations(weakest, features));
  }

  return {
    strongestDimension: strongest,
    weakestDimension: weakest,
    recommendations,
  };
}

function getRecommendations(dim: DimensionName, f: SessionFeatures): string[] {
  const recs: string[] = [];

  switch (dim) {
    case 'promptSpecificity':
      if (f.contextDensityRatio < 0.25) recs.push('Include code snippets, file paths, or error traces in prompts to give AI actionable context');
      if (f.constraintDensity < 1) recs.push('Add explicit constraints (e.g., "must", "should", "max", "avoid") to narrow AI output');
      if (f.outputSpecRate < 0.15) recs.push('Specify expected output format or behavior (e.g., "return a function that takes X and returns Y")');
      if (f.avgPromptLength < 15) recs.push('Prompts are very short — add more context to reduce ambiguity');
      break;

    case 'taskDecomposition':
      if (f.megaPromptRatio > 0.2) recs.push('Break large requests into smaller, focused steps instead of mega-prompts');
      if (f.sequentialStepRatio < 0.1) recs.push('Use sequential language ("first, then, next") to structure multi-step workflows');
      break;

    case 'criticalEvaluation':
      if (f.correctionRate < 0.1) recs.push('Review AI output critically — correct mistakes rather than accepting blindly');
      if (f.testEvidenceRate < 0.1) recs.push('Test AI-generated code before moving on — share results in follow-up prompts');
      if (f.partialAdoptionRate < 0.05) recs.push('Selectively adopt parts of AI output rather than accepting/rejecting wholesale');
      break;

    case 'iterativeRefinement':
      if (f.vagueRetryRate > 0.2) recs.push('Replace vague retries ("not working") with specific error messages and expected behavior');
      if (f.contradictionRate > 0.15) recs.push('Plan requirements before prompting to avoid contradicting earlier requests');
      if (f.directedFollowUpRate < 0.2) recs.push('Make follow-ups directional ("now add X", "extend this with Y") rather than restating problems');
      break;

    case 'contextManagement':
      if (f.codeInclusionRate < 0.2) recs.push('Include relevant code snippets in prompts so AI can reference actual implementation');
      if (f.techStackRate < 0.15) recs.push('Mention technologies and versions (e.g., "Node 18, Express 4") for framework-specific advice');
      if (f.sessionContinuityRate < 0.2) recs.push('Reference earlier conversation context ("building on the schema from step 2...")');
      break;

    case 'phaseCoverage':
      if (!f.hasPlanningPhase) recs.push('Start sessions with a planning phase — discuss architecture before jumping to implementation');
      if (f.phaseCount < 2) recs.push('Use AI across multiple phases (planning, implementation, testing, documentation) — not just code generation');
      break;

    case 'outcomeEfficiency':
      if (f.productiveTurnRatio < 0.7) recs.push('Reduce wasted turns — each follow-up should add new information or direction');
      if (f.wordsPerResolution > 150) recs.push('Prompts are verbose — be more concise while maintaining essential context');
      if (f.wordsPerResolution < 10) recs.push('Prompts are too terse — add enough context for AI to produce accurate output');
      break;
  }

  return recs;
}
