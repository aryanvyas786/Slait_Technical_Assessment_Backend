/**
 * Feature extraction types.
 *
 * TurnSignals are boolean/numeric signals extracted per turn.
 * SessionFeatures are aggregated metrics across the full session.
 */

// ---------------------------------------------------------------------------
// Per-turn signal extraction
// ---------------------------------------------------------------------------

import { CanonicalRole } from './transcript';

export interface TurnSignals {
  turnIndex: number;
  role: CanonicalRole;
  isFollowUp: boolean;

  // Content metrics
  wordCount: number;
  charCount: number;
  codeBlockCount: number;
  codeBlockChars: number;

  // D1 — Prompt Specificity signals
  hasCodeBlock: boolean;
  hasErrorTrace: boolean;
  hasFilePath: boolean;
  hasConstraint: boolean;
  hasOutputSpec: boolean;
  hasAdequateLength: boolean;

  // D2 — Task Decomposition signals
  imperativeVerbCount: number;
  isMegaPrompt: boolean;
  hasSequentialLanguage: boolean;

  // D3 — Critical Evaluation signals (follow-ups only)
  hasCorrection: boolean;
  hasTestEvidence: boolean;
  hasPartialAdoption: boolean;
  hasSpecificReference: boolean;
  hasPushback: boolean;

  // D4 — Iterative Refinement signals (follow-ups only)
  isDirectedFollowUp: boolean;
  isVagueRetry: boolean;
  isContradiction: boolean;
  hasErrorReference: boolean;

  // D5 — Context Management signals
  hasTechStackMention: boolean;
  hasEnvInfo: boolean;
  referencesEarlierTurn: boolean;
  hasDataExample: boolean;

  // D6 — Phase detection
  detectedPhases: string[];
}

// ---------------------------------------------------------------------------
// Session-level aggregated features
// ---------------------------------------------------------------------------

export interface SessionFeatures {
  sessionId: string;

  // Raw counts
  humanTurnCount: number;
  assistantTurnCount: number;
  followUpTurnCount: number;
  totalHumanWordCount: number;
  totalHumanCharCount: number;
  totalCodeBlockChars: number;

  // D1 — Prompt Specificity metrics
  contextDensityRatio: number;
  constraintDensity: number;
  outputSpecRate: number;
  avgPromptLength: number;

  // D2 — Task Decomposition metrics
  turnsPerSession: number;
  megaPromptRatio: number;
  sequentialStepRatio: number;
  scopeConsistency: number;

  // D3 — Critical Evaluation metrics
  correctionRate: number;
  testEvidenceRate: number;
  partialAdoptionRate: number;
  specificReferenceRate: number;

  // D4 — Iterative Refinement metrics
  directedFollowUpRate: number;
  vagueRetryRate: number;
  contradictionRate: number;
  errorReferencedRate: number;

  // D5 — Context Management metrics
  codeInclusionRate: number;
  codeToProseRatio: number;
  techStackRate: number;
  sessionContinuityRate: number;

  // D6 — Phase Coverage metrics
  phaseCount: number;
  detectedPhases: string[];
  turnsByPhase: Record<string, number[]>;
  phaseEvenness: number;
  hasPlanningPhase: boolean;

  // D7 — Outcome Efficiency metrics
  productiveTurnRatio: number;
  conversationBalance: number;
  assistantCodeRate: number;
  wordsPerResolution: number;

  // Per-turn signal arrays (for detailed output)
  turnSignals: TurnSignals[];
}
