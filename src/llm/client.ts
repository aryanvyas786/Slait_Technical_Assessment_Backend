/**
 * LLM client — OpenAI-compatible API integration.
 *
 * Used for optional semantic enhancement of evaluation scores.
 * Falls back gracefully if no API key is configured.
 */

import OpenAI from 'openai';

export interface LLMAnalysis {
  overallQuality: string;
  phaseProgression: string[];
  promptClarity: number;
  taskDecomposition: number;
  criticalThinking: number;
  contextProvided: number;
  keyStrengths: string[];
  keyWeaknesses: string[];
  summary: string;
}

let clientInstance: OpenAI | null = null;

/**
 * Initializes the OpenAI client.
 * Returns null if no API key is available.
 */
export function initClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'sk-your-key-here') {
    return null;
  }

  if (!clientInstance) {
    clientInstance = new OpenAI({ apiKey });
  }

  return clientInstance;
}

/**
 * Sends a prompt to the LLM and parses JSON response.
 */
export async function queryLLM(prompt: string): Promise<LLMAnalysis | null> {
  const client = initClient();
  if (!client) return null;

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 1000,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return null;

    return JSON.parse(content) as LLMAnalysis;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`LLM query failed: ${message}`);
    return null;
  }
}
