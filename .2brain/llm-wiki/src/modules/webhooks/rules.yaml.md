---
source: src/modules/webhooks/rules.yaml
source_sha256: f8e39dc775af4bfdb388e64fb92dd2490259ae51236db8aa42c2f3fd6531adb0
context_sha256: e4e9356007140c8ca962b102b84af863d6d7c564ca6c911f8019d495903967ae
generated_at: 2026-12-14T14:55:20.314103+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/rules.yaml

## Purpose
Plain-data definition of webhook delivery's retry and auto-disable numbers, written so the PHP counterpart can copy them. It is not read at boot: `npm run regenerate` generates a TypeScript rules file from it. Rules files contain no expressions, and units are encoded in key names, so durations are written out in full milliseconds.

## Key elements
- `retry.delaysMs`: `[5000, 300000, 1800000, 7200000, 36000000]`. Delay before each retry, indexed by the attempt that just failed (1-based; the first entry is the wait after attempt 1 fails). That is 5 s, 5 min, 30 min, 2 h, 10 h.
- `autoDisable.maxConsecutiveFailures`: `5`. Number of consecutive EXHAUSTED events (a whole retry chain giving up, not a single failed attempt) before a subscription auto-disables.
- `autoDisable.minFailingMs`: `259200000` (3 days). Minimum time a failure streak must last before auto-disable can occur. It matches Stripe's threshold and is time-based so a platform-side outage can't disable every busy subscriber at once.

## Relationships
- Sits alongside `src/modules/webhooks/module.yaml` in the webhooks module. The file content shows no direct reference between the two.

## Notes
- Edit this file, then re-run `npm run regenerate`. Don't expect runtime changes without regenerating, and don't hand-edit the generated output.
- Both auto-disable conditions are described as thresholds: the failure count and the minimum streak duration.
- The comments say the PHP twin copies these values, so changes here need mirroring there.
