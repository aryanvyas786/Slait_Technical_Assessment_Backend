import { Turn, TranscriptFormat } from '../types';

/**
 * Context payload passed to all parsers.
 * 
 * Performance Fix: We pre-parse JSON once at the registry level. 
 * Otherwise, if we have 5 JSON-based AI tools, we would run JSON.parse() 
 * 5 times in every `canParse` loop, which destroys performance on large transcripts.
 */
export interface ParseContext {
  raw: string;
  json: any | null; // Null if the file is markdown/plaintext
}

export interface ITranscriptParser {
  /** The identifier for the format this parser handles */
  readonly formatId: TranscriptFormat;

  /** Checks structural signatures (e.g. specific JSON keys or Markdown markers) */
  canParse(ctx: ParseContext): boolean;

  /** 
   * Normalizes the specific format into our canonical Turn[] structure.
   * Responsibilities:
   *  - Filter system prompts
   *  - Order messages chronologically
   *  - Normalize 'human', 'user' -> 'user'
   */
  parse(ctx: ParseContext): Turn[];
}
