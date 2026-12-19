---
source: src/modules/webhooks/rules.yaml
source_sha256: f8e39dc775af4bfdb388e64fb92dd2490259ae51236db8aa42c2f3fd6531adb0
context_sha256: 53ae50e9c1a6a98b5bf839b76971ac66ad442138a8a6aba13f84063506922466
generated_at: 2026-12-19T12:25:56.413345+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/rules.yaml

## Purpose
Plain-data definition of webhook delivery's retry and auto-disable numbers. The header comment says it exists so the PHP twin can copy the values. It is not read at boot. `npm run regenerate` writes a generated TypeScript file from it. Rules files contain no expressions, so durations are written out in full milliseconds, with units in the key names.

## Key elements
- `retry.delaysMs`: `[5000, 300000, 1800000, 7200000, 36000000]`, which is 5 s, 5 min, 30 min, 2 h and 10 h. The delay before each retry, indexed by the attempt that just failed. It is 1-based, so the first entry is the wait after attempt 1 fails.
- `autoDisable.maxConsecutiveFailures`: `5`. The number of consecutive EXHAUSTED events before a subscription auto-disables. An EXHAUSTED event is a whole retry chain giving up, not a single failed attempt.
- `autoDisable.minFailingMs`: `259200000` (3 days). The minimum time a failing streak must run before it can auto-disable. It matches Stripe's own threshold. It is time-based so that a platform-side outage can't disable every busy subscriber at once.

## Relationships
The listed neighbors, `asyncapi.domain-events.yaml` and `module.yaml`, are not referenced in the file's content. The only concrete links it shows are the output of `npm run regenerate` and the PHP twin that copies these values.

## Notes
- Edit this file, then run `npm run regenerate`. Changing it doesn't affect the running app until the generated TypeScript is rewritten.
- Write durations as literal millisecond numbers, because expressions such as `5 * 60 * 1000` aren't supported.
- The two failure thresholds are separate conditions: a count of exhausted chains and a minimum elapsed time. The file's comments describe both as thresholds for auto-disabling. It doesn't say how they are combined.
