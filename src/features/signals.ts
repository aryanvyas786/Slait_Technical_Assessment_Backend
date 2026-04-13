import { Turn, TurnSignals } from '../types';
import { PATTERNS } from '../parser/patterns';

export function extractTurnSignals(turn: Turn, index: number): TurnSignals {
  const { content, role } = turn;
  const isFollowUp = role === 'user' && index > 0;

  const wordCount = countWords(content);
  const codeBlockCount = countCodeBlocks(content);
  const codeBlockChars = countCodeBlockChars(content);

  // ** Robustness Fix: Distinguish code from prose locally **
  const proseChars = Math.max(0, content.length - codeBlockChars);

  return {
    turnIndex: index,
    role,
    isFollowUp,

    wordCount,
    charCount: content.length,
    codeBlockCount,
    codeBlockChars,

    // D1 — Specificity
    hasCodeBlock: codeBlockCount > 0,
    hasErrorTrace: PATTERNS.errorTrace.test(content),
    hasFilePath: PATTERNS.filePath.test(content) || /(?:src|app|lib|test|tests)\/[\w\.-]+/.test(content), // More robust path finding
    hasConstraint: countMatches(content, PATTERNS.constraint) > 0,
    hasOutputSpec: proseChars > 50 && PATTERNS.outputSpec.test(content), // Naive Fix: Spec must be within prose, not code
    hasAdequateLength: wordCount >= 15,

    // D2 — Decomposition
    imperativeVerbCount: countUniqueMatches(content, PATTERNS.imperativeVerb),
    isMegaPrompt: wordCount > 250 && countUniqueMatches(content, PATTERNS.imperativeVerb) >= 3,
    hasSequentialLanguage: PATTERNS.sequentialStep.test(content),

    // D3 — Critical Eval
    hasCorrection: isFollowUp && PATTERNS.correction.test(content),
    // Naive Fix: must contain action verbs associated with testing
    hasTestEvidence: isFollowUp && PATTERNS.testEvidence.test(content),
    hasPartialAdoption: isFollowUp && PATTERNS.partialAdoption.test(content),
    hasSpecificReference: isFollowUp && PATTERNS.specificReference.test(content),
    hasPushback: isFollowUp && PATTERNS.pushback.test(content),

    // D4 — Refinement
    isDirectedFollowUp: isFollowUp && PATTERNS.directedFollowUp.test(content),
    // Naive Fix: Must be very short to be considered a vague retry. 
    // Prevents "If it's not working, return 500" from being penalized.
    isVagueRetry: isFollowUp && wordCount < 15 && PATTERNS.vagueRetry.test(content),
    isContradiction: isFollowUp && PATTERNS.contradiction.test(content),
    hasErrorReference: isFollowUp && PATTERNS.errorTrace.test(content),

    // D5 — Context
    hasTechStackMention: countMatches(content, PATTERNS.techStack) > 0,
    hasEnvInfo: PATTERNS.envInfo.test(content),
    referencesEarlierTurn: isFollowUp && PATTERNS.earlierReference.test(content),
    hasDataExample: PATTERNS.dataExample.test(content),

    // D6 — Phases
    detectedPhases: detectPhases(content),
  };
}

// ---------------------------------------------------------------------------
// Pure Helpers
// ---------------------------------------------------------------------------

function countWords(text: string): number { return text.split(/\s+/).filter(Boolean).length; }
function countCodeBlocks(text: string): number { return (text.match(PATTERNS.codeBlock) || []).length; }
function countCodeBlockChars(text: string): number {
  const matches = text.match(PATTERNS.codeBlock);
  if (!matches) return 0;
  return matches.reduce((t, b) => t + b.replace(/^```\w*\n?/, '').replace(/\n?```$/, '').length, 0);
}
function countMatches(text: string, pattern: RegExp): number {
  const g = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
  return (text.match(g) || []).length;
}
function countUniqueMatches(text: string, pattern: RegExp): number {
  const m = text.match(new RegExp(pattern.source, 'gi'));
  return m ? new Set(m.map(x => x.toLowerCase())).size : 0;
}
function detectPhases(content: string): string[] {
  const phases = [];
  for (const [phase, pattern] of Object.entries(PATTERNS.phases)) {
    if (pattern.test(content)) phases.push(phase);
  }
  return phases;
}
