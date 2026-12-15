---
source: src/modules/webhooks/tests/unit/backoff.test.ts
source_sha256: 51156171dc3776c1e4b625a8c64182e0020c8b39b5ab8645f3ceb4c45aa52a70
context_sha256: 6736011fbd8b7f76093f9ad450c5fbcef3730e2002629b5154a030076af3c772
generated_at: 2026-12-14T15:01:03.086083+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/backoff.test.ts

## Purpose
Unit tests for the webhook retry backoff schedule and the auto-disable rule. These are pure rules defined in `src/modules/webhooks/domain/backoff.ts`. The tests pin down the delay tiers, the exhausted-retries signal, the attempt cap, and the conditions under which a failing webhook is auto-disabled.

## Key elements
- **`nextRetryDelayMs` tests**
  - For each 1-based failed attempt, the result equals the matching entry in `WEBHOOK_RETRY_DELAYS_MS`.
  - It returns `undefined` once the tiers are spent (attempt `length + 1`). This is the "exhausted" signal.
  - The delay table is strictly increasing.
- **`WEBHOOK_MAX_ATTEMPTS` test**
  - It equals the number of retry tiers plus one, i.e. the initial try plus one per tier.
- **`nextAttemptAt` tests**
  - It returns the given `now` plus the tier delay.
  - It returns `undefined` at `WEBHOOK_MAX_ATTEMPTS`.
  - With no clock argument it uses the real clock. This is checked with a before/after `Date.now()` window rather than an exact value.
- **`shouldAutoDisable` tests**
  - It is `false` below `WEBHOOK_MAX_CONSECUTIVE_FAILURES`, however old the streak is.
  - It is `false` at or past the count threshold if `failingSince` is recent (including equal to `now`).
  - It is `false` when `failingSince` is `undefined`.
  - It is `true` only when both the count and the time floor (`WEBHOOK_MIN_FAILING_MS`) are met. This is checked at the count and at the count plus 5.
  - The time floor is inclusive: a streak exactly `WEBHOOK_MIN_FAILING_MS` old triggers it.
  - With no clock argument it uses the real clock.

## Relationships
- Tests the rules in `src/modules/webhooks/domain/backoff.ts`.
- Imports every symbol (the constants and the three functions) through the `@modules/webhooks/domain` path rather than from `backoff.ts` directly.

## Notes
- Most expectations are derived from the exported constants (e.g. `WEBHOOK_RETRY_DELAYS_MS`) rather than hardcoded numbers. The tests therefore check the relationships between the rules and don't lock in specific delay values.
- Time-dependent cases pass a fixed `now` of `2026-01-01T00:00:00.000Z`. Only the "defaults to the real clock" cases use the real clock.
