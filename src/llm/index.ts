/**
 * LLM-enhanced evaluation.
 *
 * Supplements heuristic scoring with semantic analysis from an LLM.
 * This is an optional enhancement activated by the --llm CLI flag.
 */

import { Session, EvaluationReport } from '../types';
import { buildAnalysisPrompt } from './prompts';
import { queryLLM, LLMAnalysis } from './client';

export { initClient } from './client';
export type { LLMAnalysis } from './client';

/**
 * Enhances an evaluation report with LLM-based semantic analysis.
 *
 * @returns The original report with an `llmAnalysis` field appended,
 *          or the unmodified report if LLM is unavailable.
 */
export async function enhanceWithLLM(
  session: Session,
  report: EvaluationReport,
): Promise<EvaluationReport & { llmAnalysis?: LLMAnalysis }> {
  const humanTexts = session.turns
    .filter((t) => t.role === 'user')
    .map((t) => t.content);

  if (humanTexts.length === 0) {
    return report;
  }

  const prompt = buildAnalysisPrompt(humanTexts);
  const analysis = await queryLLM(prompt);

  if (!analysis) {
    return report;
  }

  // Merge LLM insights into recommendations
  const enhancedInsights = { ...report.insights };

  if (analysis.keyWeaknesses.length > 0) {
    enhancedInsights.recommendations = [
      ...enhancedInsights.recommendations,
      ...analysis.keyWeaknesses.map((w) => `[LLM] ${w}`),
    ];
  }

  return {
    ...report,
    insights: enhancedInsights,
    llmAnalysis: analysis,
  };
}
