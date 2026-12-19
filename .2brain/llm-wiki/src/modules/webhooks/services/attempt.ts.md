---
source: src/modules/webhooks/services/attempt.ts
source_sha256: a5b725a1aa4680d0e59877a8e50e5f68843859a061058bd71161e080a939b809
context_sha256: 9ad059fe63d8d40d4442d5fc6cbc19590122c767b17931b58a29a7aa42c4a336
generated_at: 2026-12-19T12:26:34.413245+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/attempt.ts

## Purpose
Implements the core webhook delivery attempt: check the subscription, sign and POST the payload through `deliverWebhook`, then record the outcome on the delivery row and the subscription's failure streak. It is shared by the queued path (`processDeliveryJob`) and a synchronous admin `replay` re-send, so both paths use the same definition of "recording an outcome".

## Key elements
- **`attemptDelivery(delivery, subscription)`** (exported): takes an already-claimed delivery row (`leaseToken` set) and a caller-supplied subscription. It finalizes the row as undeliverable if the subscription is disabled, the event no longer matches `eventTypes`, or no active ring secret exists. Otherwise it calls `deliverWebhook` with a Standard Webhooks-style envelope (`type`, `timestamp` = `delivery.createdAt`, `data`), then records success or failure. It returns the updated row, or `null` if the lease was lost mid-attempt.
- **`processDeliveryJob`** (exported): the handler for `worker.webhook.deliver` jobs. It claims the row, loads the subscription, and attempts delivery. Its body is cut off in the source I was given, so only its docblock is visible. The docblock says it acks (`true`) once the row is settled or was already claimed by a sibling, and that a thrown write is left to reject so the job is requeued.
- **`deliverIfPossible`** (internal): calls `attemptDelivery`, or finalizes the row as "Subscription no longer exists" when the subscription is `null`.
- **`finalizeUndeliverable`** (internal): writes a terminal `exhausted` status with an error message and clears `responseCode`, `durationMs` and `nextAttemptAt`.
- **`recordSuccess`** (internal): increments the success metric, writes `succeeded`, then resets the subscription's failure streak.
- **`recordFailure`** (internal): increments the failure metric and uses `nextAttemptAt(delivery.attempt)`. If a retry time exists, it leaves the row `pending` with `attempt + 1` and the new `nextAttemptAt`. Otherwise it calls `recordExhaustion`.
- **`recordExhaustion`** (internal): marks the row `exhausted` and counts a failure against the subscription. If `shouldAutoDisable(consecutiveFailures, failingSince)` is true, it disables the subscription, increments `webhookSubscriptionsAutoDisabledTotal`, and calls `announceAutoDisable`.
- **`announceAutoDisable`** (internal): does nothing when `disable` returned `null`. Otherwise it records a system-actor audit entry and emits `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`.
- **`requireLeaseToken`** (internal): narrows the optional `leaseToken` to a `string` and throws if it is missing.

## Relationships
- **`../repository`**: `webhookDeliveryRepository` performs every outcome write. `webhookSubscriptionRepository` updates the failure streak and the disabled state.
- **`../domain`** (`backoff.ts`, `event-filter.ts`): provides `nextAttemptAt`, `shouldAutoDisable` and `matchesEventFilter`.
- **`../secrets`**: `activeRingSecrets` selects the secrets used for signing.
- **`../transport/webhook-delivery`**: `deliverWebhook` does the signing, SSRF check and HTTP POST.
- **`../metrics`**: the attempt counters (by outcome) and the auto-disabled counter.
- **`../audit`** and **`@infrastructure/observability/audit`**: `webhooksAuditActions` supplies the auto-disable action name, and `recordAudit` writes the entry.
- **`@kernel/permissions`**: `systemCallerContext('WebhookSubscription')` gives the audit entry a system actor.
- **`../events`** and **`@kernel/events`**: `WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` is emitted through `emitDomainEvent`.
- **`@kernel/access/tenant`**: `DEPLOYMENT_TENANT_ID` is used as the event's `tenantId`.
- **`../model`**: the `WebhookDeliveryDocument` and `WebhookSubscriptionDocument` types.

## Notes
- **Lease-guarded writes:** outcome writes apply only while the row's lease token still matches. A `null` result means the claim was lost, which the file calls rare because the lease outlasts the HTTP timeout.
- **Retry versus exhaustion:** a failed attempt with retries left does not touch the subscription. Only a fully exhausted chain counts toward the consecutive-failure streak.
- **Stable timestamp:** the payload `timestamp` is `delivery.createdAt`, so it is identical across retries.
- **Undeliverable cases:** a disabled subscription, a changed event filter, missing secrets and a deleted subscription all end `exhausted` with no retry.
- **Alerting:** the auto-disable event and audit entry are a courtesy to subscribers and an audit record. They are separate from the operator alert (`QueueJobsParked`).
