---
source: src/infrastructure/adapters/antibot-verdict.ts
generated_at: 2026-12-14T10:46:23.156628+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-verdict.ts

## Purpose
Defines the single verdict type that every anti-automation rung answers with. It is shared so that rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) use one vocabulary for the same yes/no question instead of drifting into two.

## Key elements
- `RungVerdict` — type alias: `'ok' | 'refused'`. `'ok'` means the caller may proceed; `'refused'` means the caller is refused.

## Relationships
The file's own doc comment names two consumers, `checkEmailPolicy` (rung 2) and `HumanChallengeProvider.verify` (rung 3). The graph neighbors are `src/infrastructure/adapters/antibot.ts`, `src/infrastructure/adapters/antibot-providers/index.ts`, `src/infrastructure/adapters/antibot-providers/turnstile.ts` and `src/infrastructure/adapters/antibot-providers/altcha.ts`. The file itself imports nothing and exports only this type. The neighbors are presumably where those rungs and providers live, but this file does not show how they use the type.

## Notes
- It is a type-only module with no runtime code.
- The verdict is binary. It carries no reason, score or detail.
