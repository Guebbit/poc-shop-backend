---
source: src/modules/notes/rate-limits.ts
source_sha256: b4c94f2597af85585863c1254aa491adf31402e5318df71c1aef447575abb87b
context_sha256: 8d29a354d3327d666fa3ebc7b9315dffae1929e55b98116ac43a491ee4664b2b
generated_at: 2026-12-14T13:01:24.705514+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rate-limits.ts

## Purpose
Defines the notes module's rate-limit budgets as data and turns them into Express middleware. The module has one budget, a per-account cap on note creation. The shared `buildRateLimiter` that every module uses does the middleware construction.

## Key elements
- `CREATE_NOTE_BUDGET` (module-private): a `RateLimitBudget` built from `notesRateLimitData.noteCreate` (imported from `./rate-limits.generated`) merged with `ACCOUNT_KEYING`. It is keyed on the account, not the address, so one noisy account can't starve others behind the same address. A successful create spends the budget.
- `createNoteLimiter`: a `RequestHandler` built with `buildRateLimiter(CREATE_NOTE_BUDGET)`. It is the limiter for `POST /notes`.
- `notesRateLimits`: a readonly array of the module's budgets (currently only `CREATE_NOTE_BUDGET`). `module.ts` lists it as `rateLimits`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: provides `buildRateLimiter` and `ACCOUNT_KEYING`, both used here.
- `src/types/rate-limit-budget.ts` / `src/types/index.ts`: supply the `RateLimitBudget` type, imported via the `@types` alias.
- `src/modules/notes/module.ts`: consumes `notesRateLimits`.
- `src/modules/notes/routes.ts`: uses `createNoteLimiter` on the `POST /notes` route mount.
- `src/modules/notes/tests/unit/manifest.test.ts`: a neighboring test in the dependency graph. The file content doesn't show how it uses this module.

## Notes
- The numeric limits come from the generated `./rate-limits.generated` file, not from this file.
- The header says to delete this file if the module needs no budget (along with its route mount).
- Background is in `docs/understand/security.md#the-rate-limit-budgets`.
