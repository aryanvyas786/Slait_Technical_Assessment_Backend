# Phase 4: LLM Integration Strategy

## The Problem
The math engine is solid, but it's blind to the actual meaning. Someone could paste 1,000 lines of garbage and my regex would still give them an 'A' for detail. I needed an LLM to act as a sanity check, but I couldn't let it take over the whole score because it's too unpredictable.

## Key Design Choices
- **The LLM Modifier:** I kept the LLM as a "modifier" instead of the primary scorer. The math engine sets the base grade, and the LLM can only nudge it up or down by a small amount (1.05x or 0.85x). This keeps the scores stable.
- **Failing open:** If the API times out or breaks, the system just defaults to 1.0. It's better to have a slightly less accurate score than a CLI that crashes.

## Where I Stumbled & Refined
- **The "Vibe" Problem:** In early tests, the LLM was giving bonuses just because the developer was "polite." I had to strip all the fluff from the prompt so it would ignore the "vibes" and actually look at the logical structure of the commands.
- **Integer flakiness:** I tried letting the LLM give a raw score out of 100, but it was useless. A 72 vs a 75 didn't mean anything. I switched to discrete labels (Excellent, Standard, Poor) so the logic is much tighter and easier to explain.
- **Reasoning first:** To stop the LLM from hallucinating, I forced it to output its reasoning *before* picking a label. If it penalizes a core, it has to explain exactly why in the CLI output.

## The Transcript

User: i want to use an llm to help with the score. let's just ask it for a 0-100 grade.
Assistant: I can do that. I'll add a step to send the whole session to GPT-4o.
User: i don't trust the model to give a specific number. it'll fluctuate every time. use discrete tiers.
Assistant: Tiers like 'Excellent', 'Good', 'Poor'?
User: yeah, and map them to fixed multipliers like 1.05 or 0.85. no arbitrary 72s or 74s.
Assistant: Got it. I'll also add a 'reasoning' field so we know why it chose that tier.
User: one more thing: if the api fails, don't crash. just default to 1.0 and print a warning.
Assistant: Implementing graceful failure now.
