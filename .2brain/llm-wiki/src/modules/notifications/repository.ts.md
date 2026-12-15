---
source: src/modules/notifications/repository.ts
source_sha256: eec65dcd7643a5cea75cb4d8eadfa785df3315fe8c008bb4da52ff2187572128
context_sha256: ab9f19bdc6bdf9f5e4255cb4b08c61e5716c961b031da0fd6716e72ba0bc3dd7
generated_at: 2026-12-14T13:08:47.573525+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/repository.ts

## Purpose
Notification repository: the factory's standard CRUD plus the inbox-specific writes. Nearly every method is keyed by `userId`, so reading or removing another user's row yields "not found" because of how the query is built, not because a caller remembered to check. The exception is `deleteSummaries`, which is keyed by `dedupeKey` across all recipients.

## Key elements
- `NewNotification`: input shape for a new row (`userId`, `code`, `params`, `severity`).
- `NewStaffNotification`: `NewNotification` plus required `tenantId`, `sets`, `dedupeKey` and `expiresAt`. Writes through it always get `audience: 'staff'`.
- `notificationRepository`: `createRepository(...)` with `applyNotificationTransform`, extended with these methods. Its type is written out by hand because an inferred Mongoose type is too large for TypeScript to serialize at an export boundary (TS7056).
  - `listOwn(userId)`: the user's `own` rows, newest first.
  - `listStaff(userId, tenantId?)`: `staff` rows, newest first. It covers one site when `tenantId` is given and all sites otherwise (the data export).
  - `insertMany(rows)`: one bulk insert with `ordered: false`, so a bad row fails alone.
  - `insertStaffOnce(row)`: inserts a staff row and returns `null` on a duplicate-key error (a repeat). The unique `{ userId, dedupeKey }` index decides races.
  - `findSummary(userId, dedupeKey)`: a recipient's summary row for a code.
  - `writeSummary(row, reappear)`: upserts on `{ userId, dedupeKey }`. When `reappear` is true it `$unset`s `readAt`, making the row unread again.
  - `deleteSummaries(dedupeKey)`: deletes every recipient's staff summary row for a code. Returns `{ id, userId }[]`.
  - `findOwned` / `deleteOwned`: single-row lookup or delete scoped to the owner. They return `null` or `false` both for a missing row and for someone else's.
  - `deleteByUserId(userId, session?)`: empties a user's inbox, optionally inside a transaction session.
  - `deleteByAudience(userId, audience)`: deletes one audience's rows and returns the removed ids as strings.
  - `markAllRead(userId, readAt)`: stamps only rows with no `readAt`.
  - `trimToNewest(userId, keep, audience)`: deletes rows past the newest `keep` for that audience, ordered by `createdAt` then `_id`. Returns the removed ids.

## Relationships
- `src/infrastructure/persistence/create-repository.ts`: supplies `createRepository`, `toObjectId`, and the `Repository` and `Wire` types.
- `src/infrastructure/persistence/mongo-errors.ts`: `isDuplicateKey` lets `insertStaffOnce` treat a unique-index collision as `null`.
- `src/modules/notifications/model.ts`: provides `notificationModel`, `applyNotificationTransform` and `NotificationDocument`.
- `src/modules/notifications/services/inbox.ts`: a graph neighbor, presumably the consumer of these methods. The comments refer to "the service" and "the stream".
- `src/modules/notifications/tests/unit/repository.test.ts`, `src/modules/notifications/tests/integration/service.test.ts` and `src/modules/notifications/tests/factories.ts`: test the repository and build fixtures for it.

## Notes
- Every method is `async`, so a synchronous throw from `toObjectId` on a malformed id surfaces as a rejection. `create-repository.ts` explains why this matters for 4xx versus 500 responses.
- `deleteByAudience` and `trimToNewest` return the removed ids so the stream can tell open tabs which rows left.
- Each audience has its own cap, so a flood of staff notices cannot push out a person's own messages.
- `deleteSummaries` and `trimToNewest` find rows first and then delete them in a separate query. The comments do not describe this as atomic.
- `deleteByUserId` and `markAllRead` return `void`.
