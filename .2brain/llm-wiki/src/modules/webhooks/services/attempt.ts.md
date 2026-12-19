---
source: src/modules/webhooks/services/attempt.ts
source_sha256: a5b725a1aa4680d0e59877a8e50e5f68843859a061058bd71161e080a939b809
<<<<<<< HEAD
context_sha256: 9ad059fe63d8d40d4442d5fc6cbc19590122c767b17931b58a29a7aa42c4a336
generated_at: 2026-12-14T14:56:12.686487+00:00
=======
context_sha256: a3876c6742c1ce59ad15a2c7b8a4f32cb4b148998fb207e6111166d5305a7ebe
generated_at: 2026-12-19T06:26:25.784896+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/attempt.ts

## Purpose
<<<<<<< HEAD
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
=======
Implements the core webhook delivery attempt: SSRF-checked, signed POST of a delivery to its subscription, then recording the outcome on the delivery row and the subscription's failure streak. It is shared by the queued path (`processDeliveryJob`, registered as a consumer in the webhooks module manifest) and the admin `replay` path, so both define "recording an outcome" identically.

## Key elements
- `attemptDelivery(delivery, subscription)` (exported): takes an **already-claimed** delivery (`leaseToken` set) and a caller-supplied subscription.
  - It finalizes the delivery as `exhausted` without sending if the subscription is disabled, the event type no longer matches `eventTypes`, or no active secret exists.
  - Otherwise it calls `deliverWebhook` with a Standard Webhooks-style payload: `type`, `timestamp` (the delivery's `createdAt`, so it is stable across retries), and `data`. It then calls `recordSuccess` or `recordFailure`.
  - It returns the updated row, or `null` if the lease was lost mid-attempt.
- `processDeliveryJob` (exported): handles one `worker.webhook.deliver` job. It claims the row, loads the subscription, and attempts delivery. It returns `true` (ack) once the row is settled or was already claimed or resolved by someone else. Write errors reject, so the queue requeues the job. Its body is cut off in the source I was given.
- `deliverIfPossible`: calls `attemptDelivery`, or finalizes with "Subscription no longer exists" if the subscription is missing.
- `finalizeUndeliverable`: terminal `exhausted` write with the response code, duration and next attempt cleared.
- `recordSuccess`: increments the success metric, marks the row `succeeded`, and resets the subscription's failure streak.
- `recordFailure`: increments the failure metric. If `nextAttemptAt(delivery.attempt)` yields a time, it sets the row back to `pending` with `attempt + 1`. Otherwise it calls `recordExhaustion`.
- `recordExhaustion`: marks the row `exhausted` and records a failure on the subscription. If `shouldAutoDisable` says so, it disables the subscription, increments the auto-disabled metric, and calls `announceAutoDisable`.
- `announceAutoDisable`: does nothing if `disable` returned `null`. Otherwise it records a system-actor audit entry and emits `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`.
- `requireLeaseToken`: narrows `leaseToken` to `string` and throws if it is missing.

## Relationships
- `../repository`: `webhookDeliveryRepository` is the only way outcomes are written (via a lease-token-guarded outcome write). `webhookSubscriptionRepository` records outcomes and disables subscriptions.
- `../secrets`: `activeRingSecrets` selects the secrets to sign with.
- `../domain` (`backoff`, `event-filter`): `nextAttemptAt`, `shouldAutoDisable` and `matchesEventFilter`.
- `../metrics`: `webhookDeliveryAttemptsTotal` and `webhookSubscriptionsAutoDisabledTotal`.
- `../audit` and `@infrastructure/observability/audit`: `recordAudit` with the webhooks system auto-disable audit action.
- `../events` and `@kernel/events`: `emitDomainEvent` with `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`, using `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant`.
- `@kernel/permissions`: `systemCallerContext('WebhookSubscription')` supplies the audit actor.
- `../model`: provides the `WebhookDeliveryDocument` and `WebhookSubscriptionDocument` types.

## Notes
- Only a fully exhausted retry chain counts against the subscription's failure streak. A single failed attempt that gets rescheduled does not touch the subscription.
- A retry is left as `pending` for the sweep to pick up. It is not re-sent inline.
- The subscription is supplied by the caller rather than re-fetched, so the attempt uses its current URL and secret ring. The event filter is re-checked at attempt time.
- The audit entry is written regardless of whether the domain event succeeds. The event is a courtesy notification, and the audit trail is the record.
- The auto-disable announcement is separate from the operator alert (`QueueJobsParked`), which Alertmanager handles.
>>>>>>> core
