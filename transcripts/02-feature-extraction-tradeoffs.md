# Phase 2: Feature Extraction Tradeoffs

## The Problem
After the parser was working, I had to figure out how to measure behavior. I thought about just using an LLM to grade everything, but I binned that. It's too slow, expensive, and the scores jump around every time you run it. I needed a stable, math-based layer that stays the same.

## Key Design Choices
- **Heuristics over ML:** I used regex to find specific engineering signals like *"I ran this and got X"* or *"Wait, let's fix this"*. It's not about if the code is perfect, it's about if the developer is actually thinking.
- **Turn Isolation:** I made the turn extraction entirely separate from the session math. Each turn signal is a pure function, which made it much easier to debug and test.

## Where I Stumbled & Refined
- **The "Mean" Trap:** I was using averages for prompt length, but one big copy-paste of a library file would ruin the score. I switched to the `median` to ignore those outliers.
- **Confidence Gating:** For 1-2 turn sessions, the median is still noisy. I realized I had to add a "low confidence" flag if the turn count was too low to trust the data.
- **Context Dumping:** Regex is blind to meaning. Some people just paste giant logs without any instructions. I added a `codeToProseRatio` to catch people who are just dumping context without actually guiding the AI.

## The Transcript

User: how do we measure prompt quality? maybe word count?
Assistant: Word count is a good proxy for detail. I'll add a signal for that.
User: word count is noisy. a dev could paste a 500 line log and get an 'A' while saying nothing. we need a ratio.
Assistant: I see. I'll implement a code-to-prose ratio instead.
User: also, don't use the mean for length. one big dump ruins the average. use median.
Assistant: Median is better. I'll update the aggregator.
User: wait, if there are only 2 turns, median doesn't help. we need to flag these as "low confidence" if the turnover is low.
Assistant: Good point. I'll add a confidence check based on turn count.
