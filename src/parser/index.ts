import { ITranscriptParser, ParseContext } from './base';
import { ChatGPTParser } from './formats/chatgpt';
import { PlaintextParser } from './formats/plaintext';
import { Session } from '../types';

export class ParserRegistry {
  private parsers: ITranscriptParser[] = [];

  constructor() {
    // Register parsers in order of priority (most specific first)
    this.parsers.push(new ChatGPTParser());
    // this.parsers.push(new CursorParser());
    // this.parsers.push(new ClaudeParser());
    
    // Always keep plaintext as the last fallback
    this.parsers.push(new PlaintextParser()); 
  }

  /**
   * Main entry point for the Parser Layer.
   * Auto-detects the format and normalizes it.
   */
  public process(rawContent: string, fileName: string): Session {
    // 1. Context initialization (Performance Fix)
    // We try to parse JSON exactly once here. All downstream parsers
    // simply check ctx.json rather than calling JSON.parse() repeatedly.
    const ctx: ParseContext = { raw: rawContent, json: null };
    const trimmed = rawContent.trim();
    
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        ctx.json = JSON.parse(trimmed);
      } catch {
        // Not valid JSON, ctx.json stays null
      }
    }

    // 2. Format detection and dispatch
    for (const parser of this.parsers) {
      if (parser.canParse(ctx)) {
        try {
          const turns = parser.parse(ctx);
          
          if (!turns || turns.length === 0) {
              throw new Error("Parsed zero turns.");
          }

          return {
            id: fileName.replace(/\.[^/.]+$/, ""), // Strip extension for clean ID
            format: parser.formatId,
            turns
          };
        } catch (error) {
          // Edge case: A parser thought it could handle it, but failed.
          // We log the warning and let the loop continue to the fallback parser.
          console.warn(`[Parser Warning] ${parser.formatId} failed on ${fileName}:`, error);
        }
      }
    }

    throw new Error(`No compatible parser found for transcript: ${fileName}`);
  }
}
