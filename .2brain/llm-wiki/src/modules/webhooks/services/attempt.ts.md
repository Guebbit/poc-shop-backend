---
source: src/modules/webhooks/services/attempt.ts
source_sha256: a5b725a1aa4680d0e59877a8e50e5f68843859a061058bd71161e080a939b809
context_sha256: 9ad059fe63d8d40d4442d5fc6cbc19590122c767b17931b58a29a7aa42c4a336
generated_at: 2026-12-14T14:56:12.686487+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/attempt.ts

## Purpose
Implements the core webhook delivery attempt: check the subscription is still deliverable, sign and POST the payload via `deliverWebhook`, then record the outcome on the delivery row and on the subscription's failure streak. It is shared by the queued job path (`processDeliveryJob`) and the synchronous admin `replay` in `./deliveries.ts`, so both paths agree on what "recording an outcome" means.

## Key elements
- `attemptDelivery(delivery, subscription)` (exported): takes an already-claimed delivery (`leaseToken` set) and a caller-supplied subscription.
  - It finalizes the delivery as undeliverable if the subscription is disabled, the event no longer matches `eventTypes`, or there are no active secrets.
  - Otherwise it calls `deliverWebhook` with a Standard Webhooks-style payload: `type`, `timestamp` (from `delivery.createdAt`, so it is stable across retries) and `data`.
  - It then routes to `recordSuccess` or `recordFailure`.
  - It returns the saved row, or `null` if the lease was lost mid-attempt.
- `processDeliveryJob(payload)` (exported): handler for `worker.webhook.deliver` jobs. It claims the row, loads the subscription, and attempts delivery. It acks (`true`) once the row is settled or was already claimed by a sibling. A rejected write is left to reject so `consumeFromQueue` requeues it. Its body is cut off in the source provided, so only the docblock is visible here.
- `deliverIfPossible`: calls `attemptDelivery`, or finalizes as "Subscription no longer exists" when the subscription is `null`.
- `finalizeUndeliverable`: writes a terminal `exhausted` status with the given error, clearing response code, duration and next attempt.
- `recordSuccess`: increments the success metric, applies a `succeeded` outcome, then resets the subscription's failure streak via `recordOutcome(..., true)`.
- `recordFailure`: increments the failure metric. If `nextAttemptAt(delivery.attempt)` yields a time, it sets the row back to `pending` with `attempt + 1` and no subscription write. Otherwise it calls `recordExhaustion`.
- `recordExhaustion`: marks the row `exhausted` and records a failed outcome on the subscription. If `shouldAutoDisable` says so, it disables the subscription, increments the auto-disabled metric, and announces it.
- `announceAutoDisable`: a no-op if the subscription was already disabled. Otherwise it records a system-actor audit entry and emits `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`.
- `requireLeaseToken`: narrows `leaseToken` to a `string`, and throws if it is missing.

## Relationships
- **`../repository`**: the delivery repository performs every outcome write (via `applyOutcome`), which applies only while the lease token still matches. `webhookSubscriptionRepository` provides `recordOutcome` and `disable`. `claimPending`/`claimForReplay` are what stamp the lease token.
- **`../domain`**: supplies `matchesEventFilter`, `nextAttemptAt` (backoff ladder) and `shouldAutoDisable`.
- **`../secrets`**: `activeRingSecrets` selects the signing secrets.
- **`../transport/webhook-delivery`**: `deliverWebhook` does the SSRF-checked signed POST.
- **`../metrics`**: delivery-attempt and auto-disabled counters.
- **`../events`** and **`@kernel/events`**: `emitDomainEvent` publishes `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`, with `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant`.
- **`../audit`**, **`@infrastructure/observability/audit`** and **`@kernel/permissions`**: `recordAudit` is called with `systemCallerContext('WebhookSubscription')`, using the `SYSTEM_WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` action.
- **`../model`**: provides the `WebhookDeliveryDocument` and `WebhookSubscriptionDocument` types.
- **`./deliveries`**: its `replay` reuses `attemptDelivery`.
- **`src/modules/notifications/tests/integration/staff.test.ts`**: a graph neighbor. The visible file content shows no direct interaction.

## Notes
- The delivery must already be claimed. A missing lease token throws, which indicates an upstream bug.
- A failed attempt with retries left does not touch the subscription. Only a fully exhausted chain counts toward `consecutiveFailures` and auto-disable.
- The audit entry is recorded before the domain event is emitted, and regardless of the event's outcome. The audit trail is the record, and the event is a courtesy to subscribers.
- The auto-disable alert here is separate from the operator-facing `QueueJobsParked` alert, which is Alertmanager's job.
- Delivery uses the subscription's current URL and secrets. A filter change after queuing makes retries and replays of that event finalize as undeliverable.
- The module docblock says `processDeliveryJob` is registered on the webhooks module's `consumers` manifest entry, and that the workers app calls `consumeFromQueue` with it.
