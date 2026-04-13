/**
 * CLI output formatter.
 *
 * Renders EvaluationReport and ComparisonReport as styled CLI tables
 * or raw JSON depending on the output format flag.
 */

import chalk from 'chalk';
import { EvaluationReport, ComparisonReport, DimensionResult, Grade } from '../types';

// ---------------------------------------------------------------------------
// Format selection
// ---------------------------------------------------------------------------

export type OutputFormat = 'table' | 'json';

export function formatReport(report: EvaluationReport, format: OutputFormat): string {
  return format === 'json' ? JSON.stringify(report, null, 2) : formatTable(report);
}

export function formatComparison(comparison: ComparisonReport, format: OutputFormat): string {
  return format === 'json' ? JSON.stringify(comparison, null, 2) : formatComparisonTable(comparison);
}

// ---------------------------------------------------------------------------
// Table formatting
// ---------------------------------------------------------------------------

function formatTable(report: EvaluationReport): string {
  const lines: string[] = [];

  // Extract LLM data if present
  const llm = (report as any).llmAnalysis;
  const hasLLM = !!llm;

  // 1. CLEAR OVERALL SCORE 
  lines.push('');
  lines.push(`SESSION: ${report.sessionId}`);
  
  const gradeColor = getGradeColor(report.composite.grade);
  lines.push(`GRADE:   ${gradeColor(report.composite.grade)} (${report.composite.score}/100) — ${chalk.gray(report.composite.label)}`);
  
  if (hasLLM) {
    lines.push(`LLM:     ${chalk.cyan(llm.overallQuality.toUpperCase())}`);
  }

  lines.push('');
  lines.push('METRICS:');

  // 2. DIMENSIONS
  const dims = Object.values(report.dimensions);
  for (const dim of dims) {
    lines.push(formatDimensionRow(dim));
  }
  lines.push('');

  // 3. INSIGHTS
  let hasInsights = false;

  if (hasLLM && llm.keyStrengths?.length > 0) {
    hasInsights = true;
    for (const strength of llm.keyStrengths) {
      lines.push(`${chalk.green('+')} ${strength}`);
    }
  }

  if (hasLLM && llm.keyWeaknesses?.length > 0) {
    hasInsights = true;
    for (const weakness of llm.keyWeaknesses) {
      lines.push(`${chalk.red('-')} ${weakness}`);
    }
  }

  const ruleRecs = report.insights.recommendations.filter(r => !r.startsWith('[LLM]'));
  if (ruleRecs.length > 0) {
    hasInsights = true;
    for (const rec of ruleRecs) {
      lines.push(`${chalk.yellow('→')} ${rec}`);
    }
  }

  if (!hasInsights) {
    lines.push(chalk.gray('No specific insights generated.'));
  }

  lines.push('');
  return lines.join('\n');
}

function formatDimensionRow(dim: DimensionResult): string {
  const label = dim.label.padEnd(38);
  const score = String(dim.score).padStart(3);
  const bar = renderBar(dim.score);
  const conf = dim.confidence < 0.5 ? chalk.gray(' (low confidence)') : '';

  return `  ${label} ${score}/100 ${bar}${conf}`;
}

function renderBar(score: number, width = 15): string {
  const filled = Math.round((score / 100) * width);
  const empty = width - filled;
  const color = score >= 70 ? chalk.green : score >= 40 ? chalk.yellow : chalk.red;
  return color('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
}

function getGradeColor(grade: Grade) {
  switch (grade) {
    case 'A': return chalk.green;
    case 'B': return chalk.cyan;
    case 'C': return chalk.yellow;
    case 'D': return chalk.hex('#FFA500');
    case 'F': return chalk.red;
  }
}

// ---------------------------------------------------------------------------
// Comparison table
// ---------------------------------------------------------------------------

function formatComparisonTable(comparison: ComparisonReport): string {
  const lines: string[] = [];
  const hr = chalk.gray('─'.repeat(68));

  lines.push('');
  lines.push(hr);
  lines.push(chalk.bold.white(`  📊 Multi-Session Comparison (${comparison.sessionCount} sessions)`));
  lines.push(hr);
  lines.push('');

  // Per-session scores
  for (const report of comparison.reports) {
    const grade = getGradeColor(report.composite.grade);
    lines.push(`  ${chalk.white(report.sessionId.padEnd(30))} ${grade(String(report.composite.score).padStart(3))} ${grade(report.composite.grade)}`);
  }

  lines.push('');
  lines.push(hr);

  // Aggregate
  const aggGrade = getGradeColor(comparison.aggregateComposite.grade);
  lines.push(`  ${chalk.bold('AGGREGATE:')}  ${aggGrade(String(comparison.aggregateComposite.score))}  ${aggGrade(comparison.aggregateComposite.grade)}`);
  lines.push('');

  // Best / worst
  lines.push(`  ${chalk.green('Best:')}   ${comparison.bestSession.id} (${comparison.bestSession.score})`);
  lines.push(`  ${chalk.red('Worst:')}  ${comparison.worstSession.id} (${comparison.worstSession.score})`);
  lines.push('');

  // Cross-session recommendations
  if (comparison.crossSessionRecommendations.length > 0) {
    lines.push(hr);
    lines.push('');
    lines.push(chalk.bold.white('  💡 Cross-Session Insights'));
    lines.push('');
    for (const rec of comparison.crossSessionRecommendations) {
      lines.push(`  ${chalk.yellow('→')} ${rec}`);
    }
  }

  lines.push('');
  lines.push(hr);
  lines.push('');
  return lines.join('\n');
}
