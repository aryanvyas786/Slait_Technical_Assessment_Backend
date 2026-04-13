import { ITranscriptParser, ParseContext } from '../base';
import { Turn } from '../../types';

/**
 * Fallback Parser for handling Markdown, plain text, and generic logs.
 * Example format: "User: write a script\nAssistant: here is the script"
 */
export class PlaintextParser implements ITranscriptParser {
  readonly formatId = 'plaintext';

  canParse(ctx: ParseContext): boolean {
    // If it's valid JSON, let the JSON parsers handle it.
    // Plaintext is the fallback for unstructured text containing markers.
    if (ctx.json) return false;

    // Check if it has any recognizable role markers
    const hasUser = /(?:^|\n)(user|human|me|developer)\s*:/i.test(ctx.raw);
    const hasAssistant = /(?:^|\n)(assistant|ai|bot|chatgpt|claude|copilot)\s*:/i.test(ctx.raw);
    
    return hasUser && hasAssistant;
  }

  parse(ctx: ParseContext): Turn[] {
    const turns: Turn[] = [];
    
    // Split on any line that looks like a role marker
    const REGEX_SPLIT = /(?:^|\n)(?=(?:user|human|me|developer|assistant|ai|bot|chatgpt|claude|copilot)\s*:)/i;
    const segments = ctx.raw.split(REGEX_SPLIT);

    for (const segment of segments) {
      const trimmed = segment.trim();
      if (!trimmed) continue;

      const userMatch = trimmed.match(/^(user|human|me|developer)\s*:\s*([\s\S]*)/i);
      if (userMatch) {
        turns.push({ role: 'user', content: userMatch[2].trim() });
        continue;
      }

      const assistantMatch = trimmed.match(/^(assistant|ai|bot|chatgpt|claude|copilot)\s*:\s*([\s\S]*)/i);
      if (assistantMatch) {
        turns.push({ role: 'assistant', content: assistantMatch[2].trim() });
        continue;
      }
    }

    return turns;
  }
}
