---
source: src/modules/notifications/factories.ts
source_sha256: 8462501a9733d93d6f50f879158d353ed9a92fb70c1ae97cea9c78bae5f20d2b
context_sha256: 110cd203bf1f9a628ca21c2c8e2a782c3a4c5b7ac97fa843b2f5fc998ad890e8
generated_at: 2026-12-14T13:07:43.765349+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/factories.ts

## Purpose
Test and seed helper that builds notification rows. It is reachable at `@modules/notifications/factories` and is deliberately kept out of the module barrel. It writes rows directly, so it bypasses the cap and the live push that a service enforces.

## Key elements
- **`NotificationOverrides`**: the options a caller may vary. Only `userId` (24-char hex) is required. Optional fields:
  - `body`: a `NotificationBody`, so a code and its params are always supplied together.
  - `severity`
  - `readAt`
  - `staff`: `{ tenantId, sets, dedupeKey? }`
  - `createdAt`: pins the age so tests can order rows without waiting between inserts.
- **`makeNotification(overrides)`**: returns a `Partial<NotificationDocument>` ready for `notificationRepository.create`. Defaults:
  - `body`: code `notifications.staff.webhook-disabled` with a fixed `subscriptionId` param.
  - `severity`: `warning`.
  - `userId`: converted to a mongoose `ObjectId`.
  - `readAt` and `createdAt`: included only when provided, so the row is unread unless `readAt` is set.
  - `staff`: when given, the row is a staff work notice. It sets `audience: 'staff'`, `tenantId`, `sets` and `dedupeKey`, and sets `expiresAt` to 30 days from now. `dedupeKey` defaults to `test:<new ObjectId hex>`. Without `staff`, none of these fields are set (an "own message").

## Relationships
- `src/modules/notifications/model.ts`: supplies the `NotificationBody` and `NotificationDocument` types. They are imported as types only.
- `src/domain-primitives/time.ts`: supplies `DAY_MS`, used to compute the 30-day `expiresAt`.
- `src/modules/notifications/tests/factories.ts`: a related file in the dependency graph. This file's content shows no direct interaction with it.

## Notes
- The returned object is partial and is not saved. The caller must pass it to the repository.
- Staff rows get a random `dedupeKey` by default, so each call produces a distinct key. Pass `dedupeKey` explicitly to test deduplication.
- `expiresAt` is derived from `Date.now()` and cannot be overridden.
