# Phase 1: Architecture & Parser Design

## The Problem
AI transcripts are a mess. Cursor uses flat JSON, Claude uses markdown markers like `Human:`, and ChatGPT has these deep conversation trees with circular refs and image objects. If I didn't fix this at the start, every single scoring function would have had `if (format == 'claude')` hacks everywhere. I needed a clear boundary to normalize everything early.

## Key Design Choices
- **The Format Registry:** I built a simple registry that checks for unique keys (like `mapping` or `Assistant:`) and dispatches to a specific parser. This keeps the rest of the app ignorant of where the data came from.
- **Shared Parse Context:** Instead of re-parsing JSON in every strategy, the registry handles `JSON.parse` once and passes the object down. It's a small performance fix but necessary for big backup files.

## Where I Stumbled & Refined
- **Simple Regex Failed:** I tried to detect formats just by checking file extensions. That was a bad assumption—a `.txt` file could be anything. I had to pivot to "fingerprinting" the actual content for specific keys to make it reliable.
- **Pacing Metrics didn't work:** I wasted time trying to calculate developer "pacing" using timestamps. Half the formats don't even include them, and the ones that do use different timezones. I dropped it and moved to `iterationDensity` instead.
- **Role Leaks:** Initially, I let the parsers use their own names for roles (`Human`, `User`). This broke the feature layer when I started doing counts. I had to define a strict `CanonicalRole` and force the parsers to map everything to it before it hits the features.

## The Transcript

User: I need a parser for AI transcripts. It should handle Cursor and Claude formats.
Assistant: You can use a Strategy pattern. Here is a basic implementation that takes a string and splits it by "Human:".
User: Wait, that only works for Claude. Cursor is a JSON object. Your code would just crash.
Assistant: You're right. I should check if the input is JSON first.
User: I don't want the parser to do the JSON.parse itself. Have the registry do it once and pass the object. It's more efficient.
Assistant: That makes sense. I'll refactor it to pass a context object.
User: Better. Also, can we normalize roles? Claude calls it 'Human' but I want to use 'user' everywhere.
Assistant: I'll add a role mapper to the base parser to handle that.
