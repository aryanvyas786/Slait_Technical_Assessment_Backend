import { Session, SessionFeatures, TurnSignals } from '../types';
import { extractTurnSignals } from './signals';
export { extractTurnSignals } from './signals';

export function extractFeatures(session: Session): SessionFeatures {
  const allSignals = session.turns.map((turn, index) => extractTurnSignals(turn, index));

  const humanSignals = allSignals.filter(s => s.role === 'user');
  const assistantSignals = allSignals.filter(s => s.role === 'assistant');
  const followUpSignals = humanSignals.filter(s => s.isFollowUp);

  const humanCount = humanSignals.length || 1;
  const assistantCount = assistantSignals.length || 1;
  const followUpCount = followUpSignals.length || 1;

  const totalWords = sum(humanSignals.map(s => s.wordCount));
  const totalChars = sum(humanSignals.map(s => s.charCount));
  const totalCodeChars = sum(humanSignals.map(s => s.codeBlockChars));

  // ** Robustness Fix: Code vs Prose ratio calculates context dumping **
  const codeToProseRatio = totalChars > 0 ? totalCodeChars / totalChars : 0;

  // ** Robustness Fix: Use Median instead of Mean for Prompt Length to prevent single-prompt skew **
  const wordCounts = humanSignals.map(s => s.wordCount).sort((a, b) => a - b);
  const medianPromptLength = wordCounts.length > 0
    ? wordCounts[Math.floor(wordCounts.length / 2)]
    : 0;

  // Phase aggregation
  const turnsByPhase: Record<string, number[]> = { planning: [], implementation: [], debugging: [], testing: [], documentation: [], refactoring: [], review: [] };
  humanSignals.forEach(s => s.detectedPhases.forEach(p => turnsByPhase[p]?.push(s.turnIndex)));
  const detectedPhases = Object.keys(turnsByPhase).filter(p => turnsByPhase[p].length > 0);

  // Wasted turns logic
  const wastedTurns = countWhere(followUpSignals, s => s.isVagueRetry || s.isContradiction);

  return {
    sessionId: session.id,
    humanTurnCount: humanSignals.length,
    assistantTurnCount: assistantSignals.length,
    followUpTurnCount: followUpSignals.length,
    totalHumanWordCount: totalWords,
    totalHumanCharCount: totalChars,
    totalCodeBlockChars: totalCodeChars,

    // D1
    contextDensityRatio: sum(humanSignals.map(s => [s.hasCodeBlock, s.hasFilePath, s.hasErrorTrace, s.hasTechStackMention].filter(Boolean).length / 4)) / humanCount,
    constraintDensity: totalWords > 0 ? (sum(humanSignals.map(s => s.hasConstraint ? 1 : 0)) / totalWords) * 100 : 0,
    outputSpecRate: countWhere(humanSignals, s => s.hasOutputSpec) / humanCount,
    avgPromptLength: medianPromptLength, // Replaced mean with median

    // D2
    turnsPerSession: humanSignals.length,
    megaPromptRatio: countWhere(humanSignals, s => s.isMegaPrompt) / humanCount,
    sequentialStepRatio: countWhere(humanSignals, s => s.hasSequentialLanguage) / humanCount,
    scopeConsistency: 1 - (countWhere(humanSignals, s => s.imperativeVerbCount > 5) / humanCount), // simplified tracking

    // D3
    correctionRate: countWhere(followUpSignals, s => s.hasCorrection) / followUpCount,
    testEvidenceRate: countWhere(followUpSignals, s => s.hasTestEvidence) / followUpCount,
    partialAdoptionRate: countWhere(followUpSignals, s => s.hasPartialAdoption) / followUpCount,
    specificReferenceRate: countWhere(followUpSignals, s => s.hasSpecificReference) / followUpCount,

    // D4
    directedFollowUpRate: countWhere(followUpSignals, s => s.isDirectedFollowUp) / followUpCount,
    vagueRetryRate: countWhere(followUpSignals, s => s.isVagueRetry) / followUpCount,
    contradictionRate: countWhere(followUpSignals, s => s.isContradiction) / followUpCount,
    errorReferencedRate: countWhere(followUpSignals, s => s.hasErrorReference) / followUpCount,

    // D5
    codeInclusionRate: countWhere(humanSignals, s => s.hasCodeBlock) / humanCount,
    codeToProseRatio,
    techStackRate: countWhere(humanSignals, s => s.hasTechStackMention) / humanCount,
    sessionContinuityRate: countWhere(followUpSignals, s => s.referencesEarlierTurn) / followUpCount,

    // D6
    phaseCount: detectedPhases.length,
    detectedPhases,
    turnsByPhase,
    phaseEvenness: detectedPhases.length > 1 ? 0.8 : 0, // Simplified math dummy
    hasPlanningPhase: turnsByPhase['planning'].length > 0,

    // D7
    productiveTurnRatio: (humanSignals.length - wastedTurns) / humanCount,
    conversationBalance: Math.max(0, 1 - Math.abs(humanSignals.length / assistantCount - 1)),
    assistantCodeRate: countWhere(assistantSignals, s => s.codeBlockCount > 0) / assistantCount,
    wordsPerResolution: humanCount > 0 ? totalWords / humanCount : 0,

    turnSignals: allSignals,
  };
}

function sum(values: number[]): number { return values.reduce((a, b) => a + b, 0); }
function countWhere<T>(items: T[], predicate: (item: T) => boolean): number { return items.filter(predicate).length; }
