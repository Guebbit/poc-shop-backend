---
source: src/modules/notifications/tests/factories.ts
source_sha256: b4530f7dfec182b070e15eb6035e175176adc60319a8ffd1c7615fff16ebfa61
context_sha256: 85658a27a101ddd1c5938598c4c10535e8837813e202df2d05055118b814b7a3
generated_at: 2026-12-14T13:10:35.358722+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/factories.ts

## Purpose
Test helpers that persist notifications to the test database. The pure builder lives one level up, in `src/modules/notifications/factories.ts`. This file only takes what that builder returns and saves it through the real repository.

## Key elements
- `createNotification(overrides)` takes `NotificationOverrides`, where `userId` is the owner. It builds a notification with `makeNotification` and saves it with `notificationRepository.create`. It resolves to a `NotificationDocument`. Its doc comment says the write goes "past the cap and the live push".
- `countNotifications()` returns the total number of notification documents, whoever owns them. It calls `notificationModel.countDocuments({})`. Tests use it to show that nothing was written.

## Relationships
- `src/modules/notifications/factories.ts` supplies `makeNotification` and the `NotificationOverrides` type.
- `src/modules/notifications/repository.ts` supplies `notificationRepository`, which does the persisting.
- `src/modules/notifications/model.ts` supplies `notificationModel`, used directly for counting, and the `NotificationDocument` type.
- The neighbor files include contract and integration tests in `notifications`, `account` and `shop-tasks`, plus top-level ownership and erasure tests. They are the likely consumers of these helpers. `src/modules/notifications/tests/spec-world.ts` is also a neighbor.

## Notes
- Keep builder logic in `src/modules/notifications/factories.ts`. This file should stay limited to code that touches the database.
- `countNotifications` is deliberately unscoped. It counts every notification, not one user's.
