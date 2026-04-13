/**
 * Transcript format auto-detection.
 *
 * Examines raw file content and determines the source tool
 * based on structural signatures unique to each format.
 */

import { TranscriptFormat } from '../types';

/**
 * Detects the transcript format from raw file content.
 *
 * Detection priority:
 * 1. JSON parse → check for known structures (ChatGPT export, Cursor)
 * 2. Markdown role markers (## Human / ## Assistant, etc.)
 * 3. Fallback to plaintext
 */
export function detectFormat(content: string, fileName: string): TranscriptFormat {
  const trimmed = content.trim();

  // --------------------------------------------------
  // JSON-based formats
  // --------------------------------------------------
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);

      // ChatGPT export format: array of conversations or single conversation
      if (Array.isArray(parsed)) {
        const first = parsed[0];
        if (first?.mapping || first?.message) return 'chatgpt';
        if (first?.role && first?.content) return 'chatgpt';
      }

      // ChatGPT single conversation with mapping
      if (parsed.mapping && typeof parsed.mapping === 'object') return 'chatgpt';

      // Cursor conversation format
      if (parsed.conversation || parsed.messages) {
        if (fileName.toLowerCase().includes('cursor') || parsed.source === 'cursor') {
          return 'cursor';
        }
        // Generic messages array — treat as ChatGPT-like
        return 'chatgpt';
      }

      // Claude export
      if (parsed.chat_messages || parsed.uuid) return 'claude';

      return 'unknown';
    } catch {
      // Not valid JSON — fall through to text detection
    }
  }

  // --------------------------------------------------
  // Markdown-based formats
  // --------------------------------------------------
  const lower = trimmed.toLowerCase();

  // ChatGPT shared conversation (markdown with "You:" / "ChatGPT:" markers)
  if (lower.includes('chatgpt') || (lower.includes('you:') && lower.includes('chatgpt:'))) {
    return 'chatgpt';
  }

  // Cursor markdown export
  if (lower.includes('cursor') || lower.includes('## user') || lower.includes('## assistant')) {
    return 'cursor';
  }

  // Claude conversation markers
  if (lower.includes('human:') && lower.includes('assistant:')) {
    return 'claude';
  }

  // Copilot
  if (lower.includes('copilot') || lower.includes('github copilot')) {
    return 'unknown';
  }

  // Generic role markers
  if (/^(user|human|me)\s*:/im.test(trimmed) && /(assistant|ai|bot|model|gpt)\s*:/im.test(trimmed)) {
    return 'plaintext';
  }

  return 'plaintext';
}
