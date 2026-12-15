---
source: src/modules/webhooks/tests/unit/schema-contract.test.ts
source_sha256: cb64a331752d16ee4ca297e6b2239cd5294f1eed55bbc33a4bdfaff2ed5d2f1d
context_sha256: 68cf0c8b7b83cb227b9e657c47633cb347659e9def36e2c80e929a4b78751991
generated_at: 2026-12-14T15:01:40.236230+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/schema-contract.test.ts

## Purpose
Unit tests that pin the *declarations* of the two webhook Mongoose schemas (`webhookSubscriptionSchema`, `webhookDeliverySchema`): required paths, defaults, enums, sub-schema options, indexes and index options, and timestamps. Integration tests that save only valid fixtures can't detect a dropped `required`, a flipped default, or a TTL index detached from its config, so this file inspects the schema objects directly.

## Key elements
- `DELIVERY_RETENTION_SECONDS` — `NODE_WEBHOOK_DELIVERY_RETENTION_DAYS` (falling back to 30) converted to seconds, read via `currentEnvironment()`. The TTL assertion uses it instead of a literal.
- `describe('webhookSubscriptionSchema')` asserts:
  - Required paths are exactly `consecutiveFailures`, `eventTypes`, `tenant`, `url`.
  - There is no `enabled` path, and `consecutiveFailures` defaults to `0`.
  - `secrets` defaults to `[]`, and its sub-schema has `_id: false`.
  - Each `secrets` entry requires `ciphertext` and `id`.
  - Indexes are `disabledAt+eventTypes` and `tenant+createdAt(-1)`, with neither unique nor sparse.
  - `timestamps` is `true`.
- `describe('webhookDeliverySchema')` asserts:
  - Required paths are `attempt`, `eventId`, `eventType`, `payload`, `status`, `subscriptionId`, `tenant`.
  - The outcome, lease and `subjectId` fields (`responseCode`, `durationMs`, `error`, `nextAttemptAt`, `subjectId`, `leaseToken`, `leaseExpiresAt`) are not required.
  - `attempt` defaults to `1` and `status` to `'pending'`.
  - The `status` enum is `pending`, `in_flight`, `succeeded`, `exhausted`.
  - There are seven indexes in total.
  - Only the `createdAt_1` index has `expireAfterSeconds` (equal to the configured retention), and only `subscriptionId_1_eventId_1` is unique.
  - `timestamps` is `true`.

## Relationships
- `src/modules/webhooks/model.ts` — supplies the two schemas under test. The `status` enum is described as mirroring `WebhookDeliveryStatus` there, and the retention default as mirroring its own.
- `tests/support/schema.ts` (imported as `@tests/schema`) — introspection helpers: `requiredPaths`, `defaultOf`, `enumOf`, `optionsOf`, `subSchema`, `indexSpecs`, `indexOptionSpecs`. They produce the string forms the index assertions compare against, such as `tenant_1_createdAt_-1: tenant+1, createdAt-1`.
- `src/infrastructure/config/store.ts` — `currentEnvironment()` supplies the retention-days setting.

## Notes
- Index assertions are exact, ordered lists, so adding, removing or reordering an index in `model.ts` fails them.
- The `?? 30` fallback duplicates `model.ts`'s default, so the two must stay in sync.
- The TTL index must be ascending on `createdAt`. The same field appears descending in compound indexes, and mixing them up would produce an index that never deletes anything.
- Comments reference `secrets.ts` (`activeRingSecrets`, which assumes `secrets` is always an array) and `src/modules/webhooks/services/subscriptions.ts` (whose cap is meant to be the only limit on how many subscriptions a tenant holds). Those files are not imported here.
