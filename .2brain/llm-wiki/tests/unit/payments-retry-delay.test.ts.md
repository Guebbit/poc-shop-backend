---
source: tests/unit/payments-retry-delay.test.ts
source_sha256: 4229da377d2901429607339b4127eeaa7e11df1d4d4ffb982e207b3bd8e299ba
context_sha256: d8452be0eb7fe0ebc78b1a1b0c91bb041250cf339a00b7f9b961edd188eee790
generated_at: 2026-12-14T16:34:04.910207+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/payments-retry-delay.test.ts

## Purpose
Unit tests for `nextRefundAttemptAt`, which computes when a failed refund should next be retried. The tests cover three behaviors: the delay doubles from a base wait, it is capped at one day, and no retry time is returned for a final refusal.

## Key elements
- `NOW`: a fixed `Date` (`2026-01-01T00:00:00Z`) used as the instant the delay is counted from, so results are deterministic.
- `describe('nextRefundAttemptAt')` with three cases:
  - **Doubling**: with reason `'provider_unavailable'` and base `5`, attempts `1, 2, 3` give waits of `5, 10, 20` minutes. The test divides the millisecond difference by `60_000`, so the base is in minutes.
  - **Day cap**: with reason `'unknown'` and attempts `30`, the wait is exactly `24 * 60 * 60_000` ms (24 hours).
  - **Final refusal**: with reason `'declined'`, the result is asserted with `toBeUndefined()`, so no retry time is returned.

## Relationships
- Imports `nextRefundAttemptAt` from `@modules/payments/domain` (`src/modules/payments/domain/index.ts`), the module's public entry point, so the test goes through that barrel rather than the implementation file.
- `src/modules/payments/domain/lifecycle.ts` is a graph neighbor. This file does not import it directly, so any link is through the domain index.

## Notes
- The first two tests use a non-null assertion (`!`) on the result, so they assume a `Date` is returned for `'provider_unavailable'` and `'unknown'`. If nothing were returned, they would throw rather than fail on an assertion.
- Only one final-refusal reason (`'declined'`) and two retryable reasons are exercised. The tests do not show which other reasons count as final.
- `describe`, `it` and `expect` are used without imports, so they come from a global test runner configuration.
