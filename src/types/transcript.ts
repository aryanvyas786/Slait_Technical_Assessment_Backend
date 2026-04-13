export type TranscriptFormat = 'chatgpt' | 'cursor' | 'claude' | 'plaintext' | 'unknown';

/**
 * Canonical role type.
 * The Parser layer normalizes all role variants ('human', 'developer', etc.) 
 * to this strict union BEFORE data enters features/evaluator.
 */
export type CanonicalRole = 'user' | 'assistant';

/**
 * Normalized representation of a single conversation turn.
 * Every downstream module relies purely on this interface.
 */
export interface Turn {
  role: CanonicalRole;
  content: string;
}

/**
 * Aggregated session containing the normalized transcript.
 */
export interface Session {
  id: string;
  format: TranscriptFormat;
  turns: Turn[];
}
