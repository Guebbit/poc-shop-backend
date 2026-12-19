---
source: src/infrastructure/adapters/antibot-verdict.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:03:22.765684+00:00
=======
generated_at: 2026-12-19T06:12:15.573269+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-verdict.ts

## Purpose
<<<<<<< HEAD
Defines the single verdict type that every anti-automation rung returns: `ok` lets the caller proceed, `refused` refuses. It is shared so rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) use one vocabulary for the same yes/no question instead of drifting apart.

## Key elements
- `RungVerdict`: the type `'ok' | 'refused'`. It says whether a rung allows the caller to proceed. This is the file's only export.

## Relationships
The file imports nothing. Its graph neighbors are `src/infrastructure/adapters/antibot.ts`, `src/infrastructure/adapters/antibot-providers/index.ts`, `src/infrastructure/adapters/antibot-providers/altcha.ts` and `src/infrastructure/adapters/antibot-providers/turnstile.ts`. The file's content doesn't show which of them use the type.

The file's own doc comment says rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) answer with `RungVerdict`.

## Notes
- It contains only a type, with no runtime code. A string-literal union keeps the verdict free of any provider-specific result shape.
- New rungs should reuse this type. Adding a second verdict vocabulary is what the file exists to prevent.
=======
Defines the single verdict type that every anti-automation rung returns: `ok` lets the caller proceed, `refused` refuses. It is shared so that rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) use one vocabulary for the same yes/no question instead of drifting apart.

## Key elements
- `RungVerdict` — type alias, `'ok' | 'refused'`. Says whether a rung allows the caller to proceed. It is the file's only export.

## Relationships
The file's content shows no imports. Its doc comment names `checkEmailPolicy` (rung 2) and `HumanChallengeProvider.verify` (rung 3) as the functions that share the verdict. The file doesn't say where either is defined.
- `src/infrastructure/adapters/antibot.ts`, `src/infrastructure/adapters/antibot-providers/index.ts`, `src/infrastructure/adapters/antibot-providers/altcha.ts` and `src/infrastructure/adapters/antibot-providers/turnstile.ts` are linked to it in the dependency graph. Presumably they use `RungVerdict` for the rung 2 and rung 3 results. The file itself doesn't confirm this.

## Notes
- This is a types-only module with no runtime code.
- The verdict is binary. It has no third state such as "challenge" or "error".
>>>>>>> core
