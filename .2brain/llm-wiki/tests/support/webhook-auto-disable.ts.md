---
source: tests/support/webhook-auto-disable.ts
source_sha256: a81c8767ea2560f17febf302e8d3dfb1b52c847718c515e38a5f3ee7541f3df8
context_sha256: eed86a206db2700e6fb83edce4fc40cd9b93caab72de9997e22fae0b6309c90d
generated_at: 2026-12-14T16:07:55.900237+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/webhook-auto-disable.ts

## Purpose
Test fixture that sets up the state the webhook retry sweep needs in order to auto-disable a subscription: a failure streak one chain short of the limit, plus a pending delivery on its final attempt. It is shared by the core half of the retry-job test (subscription gets disabled) and the shop half (staff get notified).

## Key elements
- `armAutoDisable(): Promise<string>` – the only export. It:
  - Mints a secret via `mintRingSecret()`.
  - Creates a subscription for `TEST_TENANT_ID` with URL `https://example.invalid/hook`, `eventTypes: ['*']`, `consecutiveFailures` set to `WEBHOOK_MAX_CONSECUTIVE_FAILURES - 1`, and `failingSince` older than `WEBHOOK_MIN_FAILING_MS` by 60 seconds.
  - Creates a `pending` delivery for that subscription (`eventId: 'evt_last'`, `eventType: 'order.paid'`, `attempt: WEBHOOK_MAX_ATTEMPTS`, `nextAttemptAt` 1 second in the past), so it is already due.
  - Returns the subscription id as a string.

## Relationships
- `src/modules/webhooks/repository.ts`: its subscription and delivery repositories (`webhookSubscriptionRepository`, `webhookDeliveryRepository`) are used to create the seed records.
- `src/modules/webhooks/secrets.ts`: `mintRingSecret` supplies the secret `entry` stored on the subscription.
- `src/modules/webhooks/domain/index.ts`: supplies the `WEBHOOK_MAX_ATTEMPTS`, `WEBHOOK_MAX_CONSECUTIVE_FAILURES` and `WEBHOOK_MIN_FAILING_MS` thresholds, so the fixture tracks the real limits.
- `tests/support/callers.ts` (imported as `@tests/callers`): provides `TEST_TENANT_ID`.
- `tests/integration/ops-webhook-retry-job.test.ts` and `tests/integration/ops-webhook-retry-job-shop.test.ts`: the two tests that use this helper (per the module doc).

## Notes
- The fixture only arms the state. The next failed send in the sweep must trigger the disable.
- The URL uses the `.invalid` TLD, so any delivery attempt cannot reach a real host.
