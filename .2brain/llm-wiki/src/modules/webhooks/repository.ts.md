---
source: src/modules/webhooks/repository.ts
source_sha256: 30b26eb6a0f6520bd6e8428b81aa8210088e686f0343d26bbdd9f987bb71d13b
context_sha256: 85e2d2dc2078da65c1ef0d6f94e323d4030ee9ba129c10183df5a10223747b36
generated_at: 2026-12-14T14:54:55.975093+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/repository.ts

## Purpose
Defines the data-access layer for the two webhook collections (`webhooksubscriptions` and `webhookdeliveries`). It builds on the generic `createRepository` factory and adds the queries that factory has no shape for. These are the atomic delivery claims (`claimPending`, `claimForReplay`) and the lookup of every enabled subscription an event might match.

## Key elements
- **`StoredWebhookSubscription`**: type; a `WebhookSubscription` without `actions`. Those are added after the read because they depend on the caller.
- **`webhookSubscriptionRepository`**: the factory CRUD, plus the extras below. The factory list can filter by `disabled` and `autoDisabled` (presence of `disabledAt` / `autoDisabledAt`) and sort by `createdAt` or `url`. It is explicitly annotated with `Repository<…> & {…}` to avoid TS7056.
  - `reencrypt`: built with `reencryptOf(webhookSubscriptionModel)`.
  - `findEnabled`: every subscription with `disabledAt: null`.
  - `findEnabledIdsAmong(ids)`: one `$in` read that returns a `Set` of the ids that are enabled.
  - `findByIdInTenant(id, tenant)`: looks up by id and tenant in the same query. A wrong-tenant id and an unknown id both return `null`.
  - `recordOutcome(subscriptionId, succeeded)`: on success, resets `consecutiveFailures` to 0 and unsets `failingSince`. On failure, it delegates to `recordFailure`.
  - `disable(subscriptionId)`: sets `disabledAt` and `autoDisabledAt`, only if `disabledAt` is still `null`.
  - `forgetOwner(userId, session)`: `$unset`s `ownerUserId` on all of that user's subscriptions, inside the caller's transaction.
- **Delivery repository**: `deliveryBase`, created by `createRepository` for deliveries. It supports the `subscription` object-id filter and exact `status` / `eventType` filters.
- **`WEBHOOK_DELIVERY_SORT`**: exported sort `{ createdAt: -1, _id: -1 }` (newest first, `_id` breaking ties).
- **`findDeliveryByIdInTenant(id, tenant)`**: tenant-scoped delivery lookup, with the same reasoning as the subscription one.
- **`subjectIdsOf(ids)`**: returns a `Map` of delivery id to `subjectId` in one read. Rows without a `subjectId` are left out.
- **`LEASE_DURATION_MS` / `lease()`**: a lease of one minute (`MINUTE_MS`). `lease()` produces a fresh `leaseToken` (`randomUUID`) and `leaseExpiresAt`.
- **`claimPending(id)`**: atomic `findOneAndUpdate` from `pending` to `in_flight`. It can also take over an `in_flight` row whose lease has expired, which is a crashed worker. It returns the updated row, or `null`.
- **`claimForReplay(id)`**: the admin replay's claim. It takes the same kind of lease but over any status except a row under a live lease. This is how terminal rows (`succeeded`, `exhausted`) get re-sent. The prompt cuts off partway through this function, and the delivery repository's final export lies beyond it.

## Relationships
- Uses `createRepository`, `toObjectId` and `Repository` from `src/infrastructure/persistence/create-repository.ts`.
- Imports `setAndUnset` from `src/infrastructure/persistence/changes.ts`. The visible part of the file does not use it.
- Uses `reencryptOf`, `ReencryptSpec` and `ReencryptReport` from `src/infrastructure/security/reencrypt.ts` for the subscription `reencrypt` method.
- Uses the models, transforms and document types from `src/modules/webhooks/model.ts`.
- Uses `MINUTE_MS` from `src/domain-primitives/time.ts` for the lease length.
- Several comments name the modules that consume it:
  - `src/modules/webhooks/services/subscriptions.ts` relies on the tenant-scoped lookup's `null` result.
  - `src/modules/webhooks/services/actions.ts` adds `actions` to stored subscriptions.
  - The sweep path uses the stranded-lease read (`src/modules/webhooks/services/sweep.ts`).

## Notes
- `recordFailure` uses two writes on purpose. The first sets `failingSince` only when it does not exist yet, and the second does an atomic `$inc` of `consecutiveFailures`. The `$inc` write returns the updated document.
- Bookkeeping writes use `timestamps: false`, so they do not move `updatedAt` or the edit counter that an open form's `If-Match` compares against.
- `disable` is conditional on `disabledAt: null`. This stops a second exhausted delivery from re-stamping `disabledAt`, and stops an operator-paused subscription from being relabelled as auto-disabled.
- `findEnabled` reads the whole enabled table once per published event. The comments say it stays small because of a per-tenant subscription cap.
- The delivery serializer omits `subjectId`, so `subjectIdsOf` is the only way to read it.
