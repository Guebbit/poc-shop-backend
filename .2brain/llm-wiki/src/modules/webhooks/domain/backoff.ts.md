---
source: src/modules/webhooks/domain/backoff.ts
source_sha256: f1fc516f9008383e9b8fece5dca16220525611e739814fee763502db6a0ff942
context_sha256: b48a47516e83836de478bfe55c83a479f7509b3207a9f7646aff3d5b14dd836d
generated_at: 2026-12-14T14:52:29.089584+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/domain/backoff.ts

## Purpose
Pure rules for webhook delivery retry timing and subscription auto-disable. It gives the sweep, the worker and the unit tests a single shared table for "how long until the next try". The numbers come from `rules.generated` (sourced from `rules.yaml`). They describe the shape of the backoff (short delays, then hours), not precise timing, because the granularity is the sweep interval.

## Key elements
- `WEBHOOK_RETRY_DELAYS_MS`: readonly array of retry delays in ms, indexed by the attempt that just failed (1-based, so index 0 is the wait after attempt 1). Taken from `retryRules.delaysMs`.
- `WEBHOOK_MAX_ATTEMPTS`: total attempts per delivery, equal to the number of delay tiers plus 1.
- `nextRetryDelayMs(failedAttempt)`: the delay for the next attempt, or `undefined` once all tiers are spent. `undefined` is the signal to mark the delivery `exhausted`.
- `nextAttemptAt(failedAttempt, now?)`: `now` plus that delay as a `Date`, or `undefined` when exhausted. `now` is injectable for tests.
- `WEBHOOK_MAX_CONSECUTIVE_FAILURES`: number of consecutive exhausted chains before auto-disable. From `autoDisableRules.maxConsecutiveFailures`.
- `WEBHOOK_MIN_FAILING_MS`: minimum time a failure streak must run before auto-disable. From `autoDisableRules.minFailingMs`.
- `shouldAutoDisable(consecutiveFailures, failingSince, now?)`: true only when the chain count threshold is met, `failingSince` is defined, and at least `WEBHOOK_MIN_FAILING_MS` has elapsed since `failingSince`.

## Relationships
- `src/modules/webhooks/services/attempt.ts`: its `recordFailure` stamps `nextAttemptAt` with the value from this file's `nextAttemptAt`.
- `src/modules/webhooks/domain/index.ts`: a neighbor in the dependency graph. The file content doesn't show how the two connect.
- `src/modules/webhooks/tests/unit/backoff.test.ts`: the unit tests for these rules, which use the injectable `now`.

## Notes
- `failedAttempt` is 1-based. Passing 0 or a negative number indexes outside the array and returns `undefined`, which reads as "exhausted".
- "Failures" for auto-disable means whole retry chains that gave up (exhausted events), not individual failed attempts.
- `failingSince` is stamped by `repository.ts#recordOutcome` on the first failure after a success and cleared on the next success. It feeds `shouldAutoDisable`.
- The time floor is deliberate. The retry ladder gives up well before the floor elapses, so a platform-side outage (egress blocked, DNS broken) would otherwise exhaust every chain and auto-disable every busy subscriber at once. Both conditions must hold for `shouldAutoDisable` to return true.
