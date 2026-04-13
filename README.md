# AI Workflow Evaluator: An Opinionated Assessment Engine

Traditional technical assessments evaluate *output*—does the code compile, does it pass tests? In AI-assisted engineering, that signal is no longer sufficient because the machine generates the output. What matters now is the **process**: how an engineer frames problems, constrains the AI, verifies correctness, and responds when the AI is wrong.

This project is a deterministic, type-safe Node.js/TypeScript pipeline that ingests raw AI transcripts (Cursor, Claude, ChatGPT), extracts behavioral signals, and scores engineering rigor.

---

## ⚙️ Architectural Decisions

### 1. Hybrid Engine: Deterministic Base + Bounded LLM
The obvious approach would be to send the whole transcript to an LLM and ask for a grade. I rejected this because LLM grading is non-deterministic and expensive. Instead, I built a hybrid system.

*   **The Deterministic Base:** The core engine is 100% rule-based. It extracts measurable signals like constraint density and error acknowledgment to create a stable, reproducible baseline.
*   **The LLM Modifier:** Since regex is semantically "blind," I added a bounded LLM layer. It doesn't assign scores; it applies a constrained adjustment (+5%, 0%, -15%) acting as a semantic sanity check rather than a judge. If the API fails, the system falls back gracefully to the baseline math.
## ⚠️ Notes on LLM Layer

The LLM integration is intentionally lightweight and optional.

It is designed as a bounded semantic modifier rather than a core dependency.

In practice:
- the system runs fully without the LLM
- the LLM layer was tested on sample transcripts to validate behavior
- its influence is deliberately constrained to avoid destabilizing scoring

This reflects a production mindset: the system should remain stable even if external AI services fail or behave unpredictably.

### 2. The "Fatal Flaw" Model
Averages hide failure. An engineer could write perfect prompts (high clarity) but never verify output (low critical evaluation), and a weighted average would still give them a high score.

I instituted a **Fatal Flaw Veto**. If a candidate scores below a threshold in critical evaluation, the final grade is hard-capped at a 'C'. In engineering, failing to verify machine output isn't a minor gap—it's a liability, and the scoring system reflects that.

The current thresholds (e.g., 35 for veto) are heuristic and intentionally configurable.

They were chosen based on observed behavior across sample transcripts and are designed to enforce minimum engineering standards rather than optimize statistical accuracy.

Future work would involve calibrating these values against larger datasets.

### 3. Parser as a Corruption Boundary
Raw transcripts are wildly inconsistent (Claude uses "Human", Cursor uses "developer", ChatGPT uses "user"). To prevent this inconsistency from leaking into the core logic, I built a registry that normalizes all roles at the absolute edge of the system.

```typescript
// INGESTION EDGE             // CANONICAL MODEL
"Human:" (Claude)      -->    { role: 'user' }
"developer" (Cursor)   -->    { role: 'user' }
"user" (ChatGPT)       -->    { role: 'user' }
```
The rest of the system assumes clean, predictable data using a strict `CanonicalRole` type.

---

## 🏗️ Project Structure

*   **/src/parser:** Format detection and normalization.
*   **/src/features:** Pure, stateless signal extraction functions.
*   **/src/evaluator:** Scoring logic and fatal flaw enforcement.
*   **/src/llm:** Optional bounded semantic modifier.
*   **/transcripts:** Engineering decision logs (not over-cleaned; they show real friction and iteration).

---

## 🧪 Testing

The core scoring logic (including the Fatal Flaw veto) is covered by a minimal unit test suite to ensure critical behaviors remain stable as the system evolves.

---

## 🧠 Workflow Reflections

Building this surfaced several patterns that correlate with strong engineering behavior:

**Constraints beat context.** I measured this while building the `constraintDensity` metric. A 20-word prompt with 3 explicit rules (`must be stateless`, `no external deps`) consistently outperformed 300-word context dumps. I found that engineers who talk a lot but never commit to specific requirements generally get worse results.

**The most important moment is when the AI is wrong.** Anyone can accept a correct answer. The real signal is what happens at the first hallucination. Do you catch it before running it? Do they push back with reasoning? I spent the most time refining the `hasCorrection` signal because it’s the hardest one to fake in a long transcript.

**Iteration quality over quantity.** I initially thought more turns meant a worse engineer, but I was wrong. A 15-turn session that systematically narrows an architectural problem shows more judgment than a 2-turn session that solved something trivial. I had to add an `informationDelta` check to track whether each turn added new data or was just a blind retry.

**Fluency is the AI's most dangerous failure mode.** The worst failures I saw came from confident-sounding answers followed by zero verification. This observation is exactly why the Fatal Flaw override exists: a high composite score is a lie if the evaluator hasn't proven the human was actually checking the machine's work.

---

## ⚠️ Known Limitations
- **Regex Gaming:** A user who knows the system could theoretically game the scores by adding meaningless constraint keywords. This is why the LLM modifier is recommended as a secondary semantic check.
- **Sampling Bias:** Heuristics are less reliable on extremely short sessions (1-2 turns). I've added confidence headers to the output to flag when there isn't enough data for a high-fidelity assessment.

---

## 🚀 Getting Started

1.  **Install:** `npm install`
2.  **Env:** Add `OPENAI_API_KEY` to `.env` (Optional).
3.  **Run:** `npx ts-node src/cli/index.ts transcripts/01-architecture-and-parser-design.md`
4.  **LLM Mode:** Append `--llm` to enable the semantic bouncer.
