---
source: src/modules/webhooks/model.ts
source_sha256: 55921168000535805bc2b4bd59cf18cfa88143ffd671c5884fe07d6f82081162
context_sha256: 03d55df4d8a3f2155b919ff8fe3f1298860738fa34aef18473214595f7de62f9
generated_at: 2026-12-14T14:53:39.036329+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/model.ts

## Purpose
Defines the two Mongoose collections the webhooks module owns: `webhooksubscriptions` (a tenant's standing subscription to a slice of the public event catalogue) and `webhookdeliveries` (one row per event × subscription, tracking attempts through to success, exhaustion, or never being sent because the subscription was disabled first).

## Key elements
- **`WebhookSecretRingEntry`**: one secret in a subscription's ring (`id`, `ciphertext`, `createdAt`). Only ciphertext is ever persisted.
- **`WebhookSubscriptionDocument` / `WebhookSubscriptionModel`**: document and model types for subscriptions. Fields include `tenant`, `url`, `description`, `eventTypes`, `consecutiveFailures`, `disabledAt`, `autoDisabledAt`, `failingSince`, `ownerUserId`, `secrets`.
- **`webhookSubscriptionSchema`**: the subscription schema.
  - `tenant` is lowercased and trimmed.
  - `eventTypes` must be non-empty.
  - `secrets` is an embedded sub-schema with `_id: false`, an explicit string `id`, and `createdAt` only.
  - It uses the `revisionPlugin` (the edit counter behind `ETag`/`If-Match`).
  - Indexes: `{tenant, createdAt: -1}` and `{disabledAt, eventTypes}`. The second serves `publish`'s fan-out read.
- **`applyWebhookSubscriptionTransform`**: serialization via `applySerialization`.
  - Omits `tenant`, `ownerUserId` and `failingSince`.
  - Replaces `secrets` with `secretIds` (live ring ids) and `retiringSecrets`.
  - Derives `enabled` from `disabledAt`.
- **`webhookSubscriptionModel`**: the model, registered as `WebhookSubscription`.
- **`WebhookDeliveryDocument` / `WebhookDeliveryModel`**: document and model types for deliveries. Fields include `subscriptionId`, `eventId`, `eventType`, `subjectId`, `payload`, `attempt`, `status`, `responseCode`, `durationMs`, `error`, `nextAttemptAt`, `leaseToken`, `leaseExpiresAt`.
- **`webhookDeliverySchema`**: the delivery schema.
  - `status` is an enum of `WebhookDeliveryStatus`, defaulting to `pending`.
  - `attempt` defaults to 1.
  - `subscriptionId` refs `WebhookSubscription`.
  - Indexes:
    - unique `{subscriptionId, eventId}`
    - `{tenant, createdAt: -1}`
    - `{subscriptionId, createdAt: -1}`
    - `{status, createdAt: -1}`
    - a further index for the retry sweep, which is cut off in the visible content.

## Relationships
- **`src/infrastructure/persistence/revision-plugin.ts`**: supplies the plugin applied to the subscription schema.
- **`src/infrastructure/persistence/serialize.ts`**: provides `applySerialization`, used for the subscription wire shape.
- **`src/modules/webhooks/secrets.ts`**: `liveRingEntries` and `retiringRingSecrets` build `secretIds` and `retiringSecrets`. `mintRingSecret` mints the ring entry `id` before save.
- **`src/modules/webhooks/config.ts`**: `getWebhookDeliveryRetentionDays` supplies the retention period, read at import time.
- **`src/domain-primitives/time.ts`**: `DAY_SECONDS` is imported. Its use falls beyond the visible content, though the retention setting suggests a TTL index.
- **`src/modules/webhooks/repository.ts`**: its `disable`, `recordOutcome` and `enable` manage `disabledAt`, `autoDisabledAt` and `failingSince`. Its `claimPending`/`claimForReplay` set the `in_flight` lease, and `applyOutcome` writes only while the lease token matches.
- **`src/modules/webhooks/services/publish.ts`**: relies on the unique `{subscriptionId, eventId}` index for idempotent fan-out. It also reads subscriptions through the `{disabledAt, eventTypes}` index.
- **`src/modules/webhooks/services/sweep.ts`**: the retry sweep (`sweep:webhook-retries`) reads due rows using the delivery index described in the schema comments.

## Notes
- There is no stored `enabled` flag. It is derived from the absence of `disabledAt`, so the two can never disagree.
- `autoDisabledAt` is set only by the failure guard, which distinguishes an auto-disable from a manual pause.
- `failingSince` is present only while `consecutiveFailures` is greater than 0.
- `ownerUserId` is an id pointer rather than an email copy, for GDPR data minimisation. It is omitted from API output.
- `in_flight` is a leased claim, never set directly by callers. A row whose lease has expired becomes claimable again, which is the crash-recovery path.
- A failed attempt with retries left returns to `pending` with a later `nextAttemptAt`. Only `exhausted` is terminal.
- The `secrets` transform reads and deletes the field inside `after` because `omit` runs before `after`. It lives in the transform rather than a presenter because list reads use lean rows that never reach a presenter.
- The delivery retention is read once at import, because the TTL index is created at startup.
