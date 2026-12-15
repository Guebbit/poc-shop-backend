---
source: tests/cross-cutting/rate-limit-budgets.test.ts
source_sha256: f102a2d53d28699cfcb08328c196543fa4b7ed177a32437e657d36e28d9f706a
context_sha256: 8cd147c5c9c73b3633a7fd5b10fd25d19d268019ae476361ddf4f2e6ed85a5fc
generated_at: 2026-12-14T15:28:15.886750+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/rate-limit-budgets.test.ts

## Purpose
A cross-cutting Jest test that checks every rate-limit budget in the app, whether module-owned or infrastructure-owned, for consistency as a set. It exists because these collisions fail silently: a duplicate env var leaves one budget unconfigurable, a duplicate namespace merges two budgets into one Redis bucket, and a duplicate name makes rows in the generated table indistinguishable.

## Key elements
- `moduleBudgets`: flattens `rateLimits` (default `[]`) from every module in `enabledModules`, tagging each budget with `owner` set to the module's `name`.
- `allBudgets`: `moduleBudgets` followed by `INFRASTRUCTURE_RATE_LIMITS`, with `owner: 'infrastructure'`.
- `duplicatesOf(field)`: counts values of `name`, `namespace` or `environmentVariable` across `allBudgets` and returns the values that occur more than once. An empty array means no duplicates.
- The `describe('rate-limit budgets, as a set')` block has four tests:
  - unique `name`
  - unique `environmentVariable`
  - unique `namespace` (the Redis key prefix)
  - no module budget reuses an `environmentVariable` that `INFRASTRUCTURE_RATE_LIMITS` already declares

## Relationships
- `src/modules.ts`: provides `enabledModules`, the source of module-declared budgets via each module's `rateLimits` and `name`.
- `src/infrastructure/http/middlewares/rate-limit.ts`: provides `INFRASTRUCTURE_RATE_LIMITS`, the infrastructure-owned budgets (imported through the `@infrastructure` alias).
- `src/types/rate-limit-budget.ts` and `src/types/index.ts`: the `RateLimitBudget` type, imported type-only from `@types`. It defines the `name`, `namespace` and `environmentVariable` fields the test checks.

## Notes
- Only enabled modules are checked. A budget in a module missing from `enabledModules` is not covered.
- The "declared in exactly one place" test compares by `environmentVariable` only, not by name or namespace. Cross-ownership name and namespace collisions are still caught by the uniqueness tests, which run over the combined set.
- Failures show the duplicate values themselves, because the assertions compare against `[]`. They do not show which owner declared them.
