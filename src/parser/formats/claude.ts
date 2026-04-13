/**
 * Cursor / Claude / generic assistant transcript parser.
 *
 * Handles:
 * 1. Cursor JSON exports (messages array with role field)
 * 2. Claude-style markdown (Human: / Assistant:)
 * 3. Claude JSON API export
 */

import { Turn, CanonicalRole } from '../../types';

// ---------------------------------------------------------------------------
// Cursor JSON format
// ---------------------------------------------------------------------------

interface CursorMessage {
  role: string;
  content: string;
  type?: string;
}

export function parseCursorJson(content: string): Turn[] {
  const parsed = JSON.parse(content);
  const turns: Turn[] = [];

  const messages: CursorMessage[] = parsed.messages || parsed.conversation || parsed;

  if (!Array.isArray(messages)) return [];

  for (const msg of messages) {
    const role = normalizeRole(msg.role);
    if (!role) continue;

    const text = typeof msg.content === 'string' ? msg.content : '';
    if (!text.trim()) continue;

    turns.push({ role, content: text.trim() });
  }

  return turns;
}

// ---------------------------------------------------------------------------
// Claude markdown format (Human: / Assistant:)
// ---------------------------------------------------------------------------

export function parseClaudeMarkdown(content: string): Turn[] {
  const turns: Turn[] = [];

  // Split on "Human:" or "Assistant:" markers at start of line
  const segments = content.split(/^(?=(?:Human|Assistant|User|AI)\s*:)/im);

  for (const segment of segments) {
    const trimmed = segment.trim();
    if (!trimmed) continue;

    const match = trimmed.match(/^(Human|Assistant|User|AI)\s*:\s*([\s\S]*)/i);
    if (!match) continue;

    const role = normalizeRole(match[1]);
    const text = match[2].trim();
    if (!role || !text) continue;

    turns.push({ role, content: text });
  }

  return turns;
}

// ---------------------------------------------------------------------------
// Claude JSON format (API export / chat_messages)
// ---------------------------------------------------------------------------

interface ClaudeJsonMessage {
  role?: string;
  sender?: string;
  text?: string;
  content?: string | Array<{ text?: string; type?: string }>;
}

export function parseClaudeJson(content: string): Turn[] {
  const parsed = JSON.parse(content);
  const turns: Turn[] = [];

  const messages: ClaudeJsonMessage[] =
    parsed.chat_messages || parsed.messages || parsed;

  if (!Array.isArray(messages)) return [];

  for (const msg of messages) {
    const role = normalizeRole(msg.role || msg.sender);
    if (!role) continue;

    let text = '';
    if (typeof msg.text === 'string') {
      text = msg.text;
    } else if (typeof msg.content === 'string') {
      text = msg.content;
    } else if (Array.isArray(msg.content)) {
      text = msg.content
        .filter((block) => block.type === 'text' && block.text)
        .map((block) => block.text!)
        .join('\n');
    }

    if (!text.trim()) continue;
    turns.push({ role, content: text.trim() });
  }

  return turns;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Normalizes all role variants to CanonicalRole ('user' | 'assistant').
 * Returns null for system/tool roles that should be dropped.
 */
function normalizeRole(role: string | undefined): CanonicalRole | null {
  if (!role) return null;
  const lower = role.toLowerCase();
  if (['user', 'human', 'developer'].includes(lower)) return 'user';
  if (['assistant', 'ai', 'model', 'claude'].includes(lower)) return 'assistant';
  return null;
}
