---
source: src/infrastructure/adapters/antibot-verdict.ts
generated_at: 2026-12-19T10:54:23.817070+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-verdict.ts

## Purpose
Defines the single verdict type that every anti-automation "rung" returns. It is shared so rung 2 (`checkEmailPolicy`) and rung 3 (`HumanChallengeProvider.verify`) use one vocabulary for the same yes/no question and can't drift apart.

## Key elements
- `RungVerdict` — a type alias, `'ok' | 'refused'`. `'ok'` means the caller may proceed. `'refused'` means the caller is refused.

## Relationships
The file's own content shows no imports or exports beyond the type. It is listed alongside these neighbors in the dependency graph:
- `src/infrastructure/adapters/antibot.ts`, the sibling antibot adapter.
- `src/infrastructure/adapters/antibot-providers/index.ts`, `altcha.ts` and `turnstile.ts`, the provider implementations.

The doc comment names `checkEmailPolicy` (rung 2) and `HumanChallengeProvider.verify` (rung 3) as the intended users of the type. The file doesn't show which neighbor defines or calls each of them.

## Notes
- It is a types-only module with no runtime code.
- Rungs answer with this string union, not a boolean. Keep any new rung on `'ok'` / `'refused'` rather than adding another verdict vocabulary.
