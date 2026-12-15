---
source: src/modules/notifications/model.ts
source_sha256: bd23b3cdfd7c6765989355a9ee52bfb2acb3378807818e4c75827f4184bbbd61
context_sha256: 676e81ea29aa370740f7e51c8743f3275b721183a629dd3f11482681e219baef
generated_at: 2026-12-14T13:08:04.414854+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/model.ts

## Purpose
Defines the Mongoose model and TypeScript types for notifications. A notification is one row per message per user. It stores a `code` and its `params`, never the translated sentence. The frontend translates the code from its own locale files, so stored rows survive language changes.

## Key elements
- `NotificationCode`: the union of `code` values from the contract's `Notification` type.
- `NotificationParametersByCode`: maps each code to its `params` type.
- `NotificationBody`: a union with one `{ code, params }` member per code. Narrowing on `code` also narrows `params`.
- `NotificationDocument`: the common fields combined with `NotificationBody`. The common fields are:
  - `userId`, `severity`, `audience` (`own` or `staff`), `readAt` and `createdAt`.
  - Staff-only fields: `tenantId`, `sets`, `dedupeKey` and `expiresAt`.
- `NotificationModel`: the `Model<NotificationDocument>` type.
- `notificationSchema`: the Mongoose schema.
  - `code` is a free string. The module that writes a code owns it, so there is no enum.
  - `params` is `Mixed`, defaulting to `{}`.
  - `audience` defaults to `'own'`.
  - Timestamps keep only `createdAt` (`updatedAt` is off).
- `applyNotificationTransform`: serialization normalizer built with `applySerialization`. It maps `_id` to `id` and drops `__v`.
- `notificationModel`: the registered `'Notification'` model.

### Indexes
- `{ userId: 1, createdAt: -1 }` serves the inbox read (newest first) and the cap's trim, which walks the same order from the far end.
- `{ userId: 1, dedupeKey: 1 }` is unique and partial (only where `dedupeKey` is a string). It gives one work notice per situation per recipient, and redelivered events upsert into the same row.
- `{ expiresAt: 1 }` with `expireAfterSeconds: 0` is a TTL index. Only staff rows set `expiresAt`.

## Relationships
- `src/types/index.ts`: supplies `Notification`, `NotificationAudience` and `NotificationSeverity`. All code and params types derive from it.
- `src/infrastructure/persistence/serialize.ts`: supplies `applySerialization`, used for `applyNotificationTransform`.
- `repository.ts`: holds the queries. The doc comments say the repository factory needs `applyNotificationTransform` for its lean reads.
- Rules live in `./services`, per the `NotificationModel` doc comment.
- The `staff-routing.ts` files (notifications and shop-tasks), `factories.ts`, `presenter.ts` and the tests are neighbors. Nothing in this file shows how they use it, so this page doesn't describe those interactions.

## Notes
- `NotificationDocument` is a promise kept by the writers, not something the database checks. `params` is stored as `Mixed`, and `NewNotification` is built from the same union.
- `notificationSchema` has an explicit type annotation. An inferred type grew past what TypeScript can serialize (TS7056).
- `sets` uses `default: undefined`, so the array is absent unless set. Per the field comment, it is checked at read time and never sent on the wire.
- Staff reads filter by the caller's site (`tenantId`).
- `writeSummary` rewrites a summary row's count in place. This is why the schema's own comment says `updatedAt` is off, since `readAt` is the only other later change.
