/**
 * Shared utility functions for parsers.
 */

import { PATTERNS } from './patterns';

/**
 * Counts words by splitting on whitespace.
 */
export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Counts fenced code blocks in text.
 */
export function countCodeBlocks(text: string): number {
  const matches = text.match(PATTERNS.codeBlock);
  return matches ? matches.length : 0;
}

/**
 * Counts total characters inside fenced code blocks.
 */
export function countCodeBlockChars(text: string): number {
  const matches = text.match(PATTERNS.codeBlock);
  if (!matches) return 0;

  return matches.reduce((total, block) => {
    // Strip opening and closing ``` (and optional language tag)
    const inner = block.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
    return total + inner.length;
  }, 0);
}

/**
 * Generates a session ID from a filename.
 */
export function generateSessionId(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '');
  const clean = base.replace(/[^a-zA-Z0-9_\-]/g, '_').toLowerCase();
  return clean || `session_${Date.now()}`;
}
