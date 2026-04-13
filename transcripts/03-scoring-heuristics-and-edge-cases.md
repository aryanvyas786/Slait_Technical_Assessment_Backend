# Phase 3: Scoring & Core Logic

## The Problem
Having a bunch of signals is fine, but they don't give you a grade. I needed a way to turn those features into a 0-100 score that actually made sense and didn't feel like a black box.

## Key Design Choices
- **Multipliers over Adding:** Adding scores up is a bad way to grade. If someone thrashes around with "not working" prompts, I want a penalty that actually hurts the score. I used multipliers instead—if you thrash too much, your iteration score gets slashed in half.
- **The One-Turn Guard:** If someone solves a problem perfectly in one turn, my math initially gave them a 0 for iteration because there was no data. I had to add a check to detect these "Single-Turn" sessions and give them full points so I wasn't penalizing people for being efficient.

## Where I Stumbled & Refined
- **Averages hide bad habits:** My first version used a weighted average for the total grade. It was bad. Someone could have perfect prompts but never verify the code, and their score would still be an 80. In engineering, not checking the output isn't a "room for improvement" thing—it's a fail.
- **The Hard Veto:** To fix the average, I added a veto. If your critical evaluation score is too low, the engine caps your final grade at a C. You can't be an 'A' developer if you stop thinking once the AI writes code.
- **Fixed Thresholds:** I tried making the veto "relative" to the average, but it was too complex to explain. I binned it and used a hard number (35). It's simpler and easier to trust.

## The Transcript

User: let's build the scoring. 30% clarity, 40% iteration, 30% decomposition.
Assistant: That adds up to 100%. I'll write the linear weights now.
User: no, pure addition is a lie. a dev with 100 clarity but 0 evaluation is a liability. we need a veto.
Assistant: Okay, I'll add a condition: if evaluation is < 40, the total score is capped.
User: 40 is too strict. a dev might have a brief turn that looks like bad eval but isn't. make it 35.
Assistant: Adjusted to 35. Also, what if they solve it in one turn?
User: then iteration score is 0? that's wrong. if turns === 1, then iteration = 100. they mastered it.
Assistant: Good point. I'll add the "Single-Turn Master" override.
