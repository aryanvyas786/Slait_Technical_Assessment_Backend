/**
 * LLM prompt templates for enhanced semantic analysis.
 */

/**
 * Prompt to analyze prompt quality at a semantic level
 * (beyond what regex can detect).
 */
export function buildAnalysisPrompt(humanTurns: string[]): string {
  const turnsList = humanTurns
    .map((t, i) => `[Turn ${i + 1}]: ${t.slice(0, 500)}${t.length > 500 ? '...' : ''}`)
    .join('\n\n');

  return `You are an expert evaluator of AI-assisted engineering workflows.

Analyze the following human prompts from a coding session and provide a structured JSON assessment.

== PROMPTS ==
${turnsList}
== END ==

Respond ONLY with valid JSON matching this schema:
{
  "overallQuality": "excellent" | "good" | "average" | "poor",
  "phaseProgression": ["planning", "implementation", "debugging", etc.],
  "promptClarity": 1-10,
  "taskDecomposition": 1-10,
  "criticalThinking": 1-10,
  "contextProvided": 1-10,
  "keyStrengths": ["strength1", "strength2"],
  "keyWeaknesses": ["weakness1", "weakness2"],
  "summary": "2-3 sentence summary of workflow quality"
}`;
}
