/**
 * Regex patterns used across all signal detectors.
 *
 * Centralized here so they can be tested independently and
 * reused across parser/feature modules.
 */

// ---------------------------------------------------------------------------
// Content detection
// ---------------------------------------------------------------------------

export const PATTERNS = {
  /** Fenced code block (``` ... ```) */
  codeBlock: /```[\s\S]*?```/g,

  /** Error / exception traces */
  errorTrace: /\b(Error|Exception|Traceback|ENOENT|ECONNREFUSED|TypeError|ReferenceError|SyntaxError|RangeError|URIError|EvalError|at\s+\S+\s+\(.*:\d+:\d+\))\b/i,

  /** File paths (relative or absolute) */
  filePath: /(?:[.\/\\][\w\-]+)+\.\w{1,5}/g,

  /** Constraint / requirement language */
  constraint: /\b(must|should|require|constraint|limit|max|min|only|do not|don't|avoid|ensure|at most|at least|no more than)\b/gi,

  /** Output specification language */
  outputSpec: /\b(return|output|respond with|produce|generate|result should|expect|should (?:return|output|give|print|render|display))\b/i,

  /** Imperative verbs (engineering actions) */
  imperativeVerb: /\b(create|build|add|implement|write|set up|configure|deploy|test|fix|update|modify|connect|design|remove|delete|refactor|extract|rename|move)\b/gi,

  /** Technology / framework / tool references */
  techStack: /\b(node|react|express|python|django|flask|postgres|postgresql|mongodb|redis|docker|aws|lambda|vercel|next\.?js|typescript|javascript|webpack|vite|prisma|sequelize|jest|mocha|jwt|oauth|graphql|rest|api|http|tcp|sql|nosql|css|html|angular|vue|svelte|fastify|nestjs|koa|gin|spring|rails|laravel)\b/gi,

  /** Environment / version info */
  envInfo: /\b(version|v\d+|node \d+|npm \d+|environment|production|staging|development|localhost|port \d+|Node\.js|runtime)\b/i,

  /** Sequential / step language */
  sequentialStep: /\b(first|then|next|after that|step \d|finally|now (?:let's|add|create|implement|write|move|let me)|moving on|building on)\b/i,

  // ---------------------------------------------------------------------------
  // Critical evaluation signals (follow-ups)
  // ---------------------------------------------------------------------------

  /** Correction of AI output */
  correction: /\b(but|however|instead|change|replace|shouldn't|won't work|incorrect|wrong|actually|no,?\s*(?:use|change|make|do|that)|not quite|that's not)\b/i,

  /** Evidence of testing / running the code */
  testEvidence: /\b(I ran|I tested|I tried|output was|it returns|it gives|it throws|result is|console shows|log shows|when I (?:run|test|execute|call|try)|got (?:this|the) (?:error|output|result))\b/i,

  /** Partial adoption of AI output */
  partialAdoption: /\b(keep the|but change|except for|modify the|looks good but|good,?\s*but|the .{3,30} part is|update only|everything else is fine|rest is fine)\b/i,

  /** Pushback on complexity or approach */
  pushback: /\b(too complex|over.?engineered|simpler|unnecessary|don't need|overkill|why did you|not what I asked|too much|overly|excessive)\b/i,

  /** Specific code element references */
  specificReference: /\b(line \d+|function \w+|variable \w+|the \w+ method|the \w+ class|in (?:the )?\w+\.\w+|on line|at line|the \w+ (?:function|variable|constant|parameter|argument|property))\b/i,

  // ---------------------------------------------------------------------------
  // Iterative refinement signals
  // ---------------------------------------------------------------------------

  /** Directed follow-up (building on previous work) */
  directedFollowUp: /\b(now|next|also add|additionally|one more|extend|and also|on top of|let's also|building on this|great,?\s*now|perfect,?\s*now|works,?\s*now|good,?\s*now)\b/i,

  /** Vague retry (unhelpful follow-up) */
  vagueRetry: /\b(not working|still broken|doesn't work|fix it|try again|still not|same error|same issue|same problem|broken|that didn't work)\b/i,

  /** Contradiction / reversal */
  contradiction: /\b(actually (?:use|do|make)|no,?\s*(?:use|do|make)|undo|go back|revert|scratch that|never ?mind|start over|from scratch|forget (?:that|what|the)|wait,?\s*(?:use|do|make|I))\b/i,

  /** Back-reference to earlier turn */
  earlierReference: /\b(above|earlier|previous|you said|you suggested|from step|from before|building on|as discussed|keep the|modify the|like you did|as you mentioned)\b/i,

  /** Data example provided */
  dataExample: /\b(for example|sample|input.*:|output.*:|request body|response body|payload|here's (?:the|my|an|a))\b/i,

  // ---------------------------------------------------------------------------
  // Phase detection
  // ---------------------------------------------------------------------------

  phases: {
    planning: /\b(architect|design|plan|structure|approach|strategy|tradeoff|should I use|which (?:approach|pattern|library|framework)|how should|pros and cons|compare|evaluate options)\b/i,
    implementation: /\b(implement|create|build|write|code|function|class|component|endpoint|route|handler|middleware|add a|set up|initialize|scaffold)\b/i,
    debugging: /\b(bug|error|fix|debug|broken|not working|crash|fail|undefined|null|exception|stack trace|issue|investigate|root cause)\b/i,
    testing: /\b(test|spec|assert|expect|mock|stub|coverage|edge case|unit test|integration test|e2e|verify|validate)\b/i,
    documentation: /\b(document|readme|jsdoc|comment|docstring|explain this|describe|API doc|changelog|annotate)\b/i,
    refactoring: /\b(refactor|clean up|simplify|extract|rename|reorganize|abstract|decouple|optimize|DRY|reduce duplication|consolidate)\b/i,
    review: /\b(review|check|verify|validate|audit|inspect|evaluate|code review|look over|approve|assess)\b/i,
  },
} as const;
