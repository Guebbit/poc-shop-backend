---
source: src/modules/tasks/tests/unit/rate-limits.test.ts
source_sha256: 0f52fe68b5c0f55ff88452c8101ce5d8413272f873f77043ee079c6d0bb68157
context_sha256: 88a7910d003a926d5db7df0bd0512410818f71a43c2c79e4b2ea46c3ab3aa0b8
generated_at: 2026-12-14T14:31:10.905701+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/rate-limits.test.ts

## Purpose
Unit tests that pin the relationships between the contact-form rate-limit budgets declared in `src/modules/tasks/rate-limits.ts`. They check that the contact budgets stay well below the general browsing budget, and that the address-block budget stays above the address budget it widens. Behavioural checks (spent by success, keyed on identity/address/block) are deliberately left to integration tests.

## Key elements
- `budget(namespace)` — local helper that looks up one of the tasks module's declared budgets by its `namespace`, via `budgetIn(tasksRateLimits, namespace)`.
- `describe('contactLimiters')` with two tests:
  - Both `submissions` and `submission-identity` have a `defaultMax` less than `DEFAULT_RATE_LIMIT_MAX / 5`, so a contact form filed once by a person does not share a bucket with ordinary browsing.
  - `submission-block` has a `defaultMax` greater than `submissions`' `defaultMax`.

## Relationships
- `src/modules/tasks/rate-limits.ts` — provides `tasksRateLimits`, the declared budgets under test.
- `src/infrastructure/http/middlewares/rate-limit.ts` — provides `DEFAULT_RATE_LIMIT_MAX`, the browsing baseline the contact budgets are compared against.
- `tests/support/rate-limit-budgets.ts` — provides `budgetIn`, imported through the `@tests/rate-limit-budgets` alias.

## Notes
- No request is sent through `express-rate-limit` here. The header comment says `no-restricted-imports` treats that as an integration concern, so this file only compares numbers. The header points to integration tests for the behavioural side.
- The "fraction of browsing" check uses a divisor of 5 as its ceiling, so it is a bound rather than an exact value.
