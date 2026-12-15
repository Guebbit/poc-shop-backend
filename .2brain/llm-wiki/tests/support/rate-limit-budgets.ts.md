---
source: tests/support/rate-limit-budgets.ts
source_sha256: ab589cbb8004635f2d0608e316538a267940d375038379c7e4961692b7f59a3a
context_sha256: 53a8e08d2e8ed78813005bfbe0862fd6cc39a27751bb63f1c54f72520535cefe
generated_at: 2026-12-14T16:03:55.152533+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/rate-limit-budgets.ts

## Purpose
A small test helper for unit suites that check the relationship between a module's declared rate-limit budgets. It looks up a single `RateLimitBudget` by its `namespace` and fails loudly if it's missing, so tests never read from `undefined`.

## Key elements
- `budgetIn(budgets, namespace)`: searches a `readonly RateLimitBudget[]` for the entry whose `namespace` matches. It returns that budget, or throws `Error('No rate-limit budget named "<namespace>"')` if none matches.

## Relationships
- Imports the `RateLimitBudget` type from `@types`. The neighbors `src/types/index.ts` and `src/types/rate-limit-budget.ts` are where that type is exposed and defined.
- Used by the per-module unit suites `src/modules/account/tests/unit/rate-limits.test.ts`, `src/modules/cart/tests/unit/rate-limits.test.ts`, `src/modules/payments/tests/unit/rate-limits.test.ts` and `src/modules/tasks/tests/unit/rate-limits.test.ts`. The file's header comment cites the account suite and its tasks/payments "twins" as examples.

## Notes
- The import is type-only, so the helper has no runtime dependencies.
- It returns the first budget whose namespace matches. The file does not check for duplicate namespaces.
