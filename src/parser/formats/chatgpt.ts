import { ITranscriptParser, ParseContext } from '../base';
import { Turn } from '../../types';

export class ChatGPTParser implements ITranscriptParser {
  readonly formatId = 'chatgpt';
  
  canParse(ctx: ParseContext): boolean {
    if (!ctx.json) return false;

    const parsed = ctx.json;
    
    // Check structural signatures
    if (parsed.mapping && typeof parsed.mapping === 'object') return true;
    if (Array.isArray(parsed) && parsed[0] && (parsed[0].mapping || parsed[0].author)) return true;
    
    return false;
  }

  parse(ctx: ParseContext): Turn[] {
    const parsed = ctx.json;
    
    if (parsed.mapping) {
      return this.parseTreeFormat(parsed.mapping);
    }
    if (Array.isArray(parsed)) {
      return this.parseArrayFormat(parsed);
    }

    throw new Error('Unrecognized ChatGPT JSON structure');
  }

  private parseTreeFormat(mapping: any): Turn[] {
    const orderedMessages = this.extractOrderedMessages(mapping);
    return this.mapToNormalizedTurns(orderedMessages);
  }

  private parseArrayFormat(arr: any[]): Turn[] {
    if (!arr.length) return [];
    
    // Edge case: Sometimes the export has multiple root conversations in an array.
    // For now we take the first conversation's tree if mapping exists.
    if (arr[0].mapping) {
       return this.parseTreeFormat(arr[0].mapping);
    }
    
    return this.mapToNormalizedTurns(arr.map(a => ({ message: a })));
  }

  private mapToNormalizedTurns(nodes: Array<{ message?: any | null }>): Turn[] {
    const turns: Turn[] = [];

    for (const node of nodes) {
      if (!node.message) continue;
      
      const rawRole = node.message.role || node.message.author?.role;
      const role = this.normalizeRole(rawRole);
      
      // Edge Case: Drop 'system', 'tool', 'function' roles to avoid noise
      if (!role) continue;

      const text = this.extractText(node.message.content);
      // Edge Case: Drop empty nodes (ChatGPT sometimes generates empty branches)
      if (!text || !text.trim()) continue;

      turns.push({ role, content: text.trim() });
    }

    return turns;
  }

  private normalizeRole(role?: string): 'user' | 'assistant' | null {
    if (!role) return null;
    const lower = role.toLowerCase();
    if (['user', 'human', 'developer'].includes(lower)) return 'user';
    if (['assistant', 'chatgpt', 'gpt'].includes(lower)) return 'assistant';
    return null; 
  }

  private extractText(content: any): string {
    if (typeof content === 'string') return content;
    if (content && typeof content === 'object' && 'parts' in content) {
      const parts = content.parts;
      if (Array.isArray(parts)) {
        // Edge case: Ignore non-string parts (sometimes ChatGPT exports objects for DALL-E)
        return parts.filter(p => typeof p === 'string').join('\n');
      }
    }
    return '';
  }

  private extractOrderedMessages(mapping: any) {
    const allChildren = new Set<string>();
    for (const node of Object.values(mapping) as any[]) {
      node.children?.forEach((c: string) => allChildren.add(c));
    }

    let rootId = Object.keys(mapping).find(id => !allChildren.has(id)) || Object.keys(mapping)[0];
    const ordered: Array<{ message?: any | null }> = [];
    
    // Weakness Fix: Circular dependency protection
    const visited = new Set<string>();

    const traverse = (id: string) => {
      if (!id || visited.has(id)) return;
      visited.add(id);
      
      const node = mapping[id];
      if (!node) return;
      
      // Edge case: sometimes message is null but children exist
      if (node.message) ordered.push({ message: node.message });
      
      if (node.children && node.children.length > 0) {
        // Always take the most recently edited conversation branch
        traverse(node.children[node.children.length - 1]); 
      }
    };

    traverse(rootId);
    return ordered;
  }
}
