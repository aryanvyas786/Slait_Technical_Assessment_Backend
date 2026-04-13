# Phase 5: Type Safety & Refactoring

## The Problem
My types were all over the place. Claude used `Human`, Cursor used `developer`, and ChatGPT used `user`. I had a bunch of annoying checks in my code like `if (role === 'human' || role === 'user')`. I realized I was fighting the data instead of just fixing it at the source.

## Key Design Choices
- **One Role to rule them all:** I defined a single `CanonicalRole` and forced every module to use it. Now the features layer doesn't even know that different providers have different names—it just sees `user` or `assistant`.
- **Normalization at the edge:** I moved all the mapping logic into the parsers. By the time the data leaves the parser, it's perfectly clean. It made the rest of the refactoring much smoother.

## Where I Stumbled & Refined
- **The `any` Trap:** I tried to skip the type errors by just using `as any` in a few places to get a demo working. It was a bad move. It just hit me later when I tried to add new signals. I went back, deleted the hacks, and actually fixed the interfaces.
- **Interface Bloat:** I made a mistake adding signals like `wordCount` directly to the `Turn` model. It made the parser too complex. I realized those belonged in a separate `TurnSignals` interface after the fact, so I had to pull them out and decouple it. 
- **The compiler caught the leftovers:** Once I switched to the new strict role type, the compiler flagged a bunch of older, dead code that I had forgotten to delete. It was a nice confirmation that the refactor was actually working.

## The Transcript

User: we have a type error. 'human' vs 'user'.
Assistant: I'll just add `role as string` to bypass the check.
User: no hacks. find every instance of 'human' and replace it with a canonical 'user' type.
Assistant: That will require updating the Claude and ChatGPT parsers too.
User: do it. and while you're at it, why is 'wordCount' in the Turn interface?
Assistant: I put it there for convenience during parsing.
User: it's a feature signal. it doesn't belong in the raw transcript model. move it to TurnSignals.
Assistant: You're right, that separates concerns better. I'll refactor the interfaces now.
