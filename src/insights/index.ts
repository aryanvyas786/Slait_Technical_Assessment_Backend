/**
 * Insight generation module.
 *
 * Re-exports evaluation engine insights functionality.
 * Extended with additional utility functions for
 * formatting and enriching insight reports.
 */

import { EvaluationReport, DimensionName } from '../types';

/**
 * Generates a human-readable summary from an evaluation report.
 */
export function generateSummary(report: EvaluationReport): string {
  const { composite, insights, turnCount } = report;
  const lines: string[] = [];

  lines.push(`Session "${report.sessionId}" evaluated: ${composite.grade} (${composite.score}/100)`);
  lines.push(`${turnCount.total} total turns (${turnCount.human} human, ${turnCount.assistant} assistant)`);
  lines.push('');
  lines.push(`Strongest: ${formatDimensionName(insights.strongestDimension)}`);
  lines.push(`Weakest:   ${formatDimensionName(insights.weakestDimension)}`);

  if (insights.recommendations.length > 0) {
    lines.push('');
    lines.push('Recommendations:');
    for (const rec of insights.recommendations) {
      lines.push(`  - ${rec}`);
    }
  }

  return lines.join('\n');
}

/**
 * Determines which dimensions have low confidence scores.
 */
export function getLowConfidenceDimensions(report: EvaluationReport): DimensionName[] {
  return Object.values(report.dimensions)
    .filter((d) => d.confidence < 0.5)
    .map((d) => d.name);
}

/**
 * Returns dimension names sorted by score (ascending = weakest first).
 */
export function getDimensionRanking(report: EvaluationReport): Array<{ name: DimensionName; score: number }> {
  return Object.values(report.dimensions)
    .map((d) => ({ name: d.name, score: d.score }))
    .sort((a, b) => a.score - b.score);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDimensionName(name: DimensionName): string {
  const labels: Record<DimensionName, string> = {
    promptSpecificity: 'Prompt Specificity & Clarity',
    taskDecomposition: 'Task Decomposition',
    criticalEvaluation: 'Critical Evaluation of AI Output',
    iterativeRefinement: 'Iterative Refinement Quality',
    contextManagement: 'Context & Constraint Management',
    phaseCoverage: 'Workflow Phase Coverage',
    outcomeEfficiency: 'Outcome Efficiency',
  };
  return labels[name] || name;
}
