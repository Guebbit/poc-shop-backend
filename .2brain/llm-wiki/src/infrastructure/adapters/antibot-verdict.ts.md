---
source: src/infrastructure/adapters/antibot-verdict.ts
generated_at: 2026-12-15T06:03:22.765684+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-verdict.ts

## Purpose
Defines the single verdict type that every anti-automation rung returns: `ok` lets the caller proceed, `refused` refuses. It is shared so rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) use one vocabulary for the same yes/no question instead of drifting apart.

## Key elements
- `RungVerdict`: the type `'ok' | 'refused'`. It says whether a rung allows the caller to proceed. This is the file's only export.

## Relationships
The file imports nothing. Its graph neighbors are `src/infrastructure/adapters/antibot.ts`, `src/infrastructure/adapters/antibot-providers/index.ts`, `src/infrastructure/adapters/antibot-providers/altcha.ts` and `src/infrastructure/adapters/antibot-providers/turnstile.ts`. The file's content doesn't show which of them use the type.

The file's own doc comment says rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) answer with `RungVerdict`.

## Notes
- It contains only a type, with no runtime code. A string-literal union keeps the verdict free of any provider-specific result shape.
- New rungs should reuse this type. Adding a second verdict vocabulary is what the file exists to prevent.
