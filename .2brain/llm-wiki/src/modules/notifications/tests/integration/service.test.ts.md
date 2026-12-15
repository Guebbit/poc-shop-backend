---
source: src/modules/notifications/tests/integration/service.test.ts
source_sha256: fa397d5d8bc96d514f5d0e4981a6665c8a4cd50af798200c597844ac7d070e13
context_sha256: aaf9a0d07a56eeaf8c12486a86ff35a6e0844fd9190fba70ef4d959e705d38e3
generated_at: 2026-12-14T13:10:58.626358+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/service.test.ts

## Purpose
Integration tests for `notificationsService`, run against a real test database. They check that an inbox belongs only to its owner (another user's id gets a 404, never a delete), that it stays bounded by a per-user cap, and that changes are pushed to the owner's open streams.

## Key elements
- **`jest.mock` of `stream`**: replaces `publishToUser` with a `jest.fn` that wraps the real implementation. It is a recording wrapper, not a spy, because `jest.spyOn` can't redefine the non-configurable property a CommonJS namespace import exposes under the swc transform. `beforeEach` clears it.
- **`setupTestDb()`**: sets up the test database.
- **`inboxOf(userId)`**: lists a user's notification ids via `notificationsService.list`, newest first.
- **`aged(userId, minutesAgo)`**: creates a notification with a back-dated `createdAt`, so ordering doesn't depend on insert speed.
- **`rowsOf(userId)`**: reads all of a user's row ids straight from `notificationModel`, whatever the audience.
- **`describe` blocks**:
  - `notificationsList`: owner-only rows, newest first. An empty inbox returns `{ items: [] }`.
  - `notificationsCreate`: one row per entry, and an empty list is a no-op that resolves successfully (`toBeUndefined`). It pushes `notifications.created` with the whole notification. Each pushed payload must pass `NotificationCreatedPayloadSchema` (the AsyncAPI contract). No `notifications.deleted` push is sent when the inbox is within the cap.
  - `the per-user cap`: keeps the newest N and deletes the oldest. It publishes `notifications.deleted` with `{ all: false, ids }` for the trimmed rows. Each owner is trimmed separately. `CAP` is read from `NODE_NOTIFICATIONS_MAX_PER_USER`, defaulting to 100.
  - `notificationDelete`: `remove` deletes the owner's row and publishes `notifications.deleted`. It returns 404 with the message "This notification was not found." for someone else's row or a nonexistent id. For a foreign row, the row is left alone and nothing is published.
  - `notificationsDismissAll`: empties only the owner's inbox. It succeeds on an empty inbox and publishes `{ all: true, ids: [] }`.
  - `notificationsDismissAll with an audience`: `dismissAll(userId, 'staff' | 'own')` deletes only that audience's rows. The visible cases show `staff` rows being identified by a `staff: { tenantId, sets }` field.

## Relationships
- Calls `notificationsService` from `src/modules/notifications/services/index.ts`, which is the unit under test.
- Mocks and wraps `publishToUser` from `src/modules/notifications/services/stream.ts`, and asserts on the events it publishes.
- Uses `notificationRepository` (calling `count()`) and the `NewNotification` type from `src/modules/notifications/repository.ts`.
- Uses `notificationModel` from `src/modules/notifications/model.ts` for direct reads.
- Seeds data through `createNotification` (`src/modules/notifications/tests/factories.ts`) and `createUser` (`src/modules/users/tests/factories.ts`).
- Imports `NotificationCreatedPayloadSchema` from `@types` (`src/types/index.ts`) to validate pushed payloads.
- Calls `setupTestDb` from `tests/support/setup-test-db.ts`.
- Imports `withTransaction` from `src/infrastructure/runtime/database.ts`. The visible portion doesn't use it.

## Notes
- `makeRow(userId)` is used before any visible definition. It is presumably defined elsewhere in the file, and its definition isn't in the visible part.
- The cap tests seed `CAP` rows, so they depend on the environment's configured cap.
