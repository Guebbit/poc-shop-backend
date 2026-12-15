---
source: src/modules/account/tests/integration/export-notifications.test.ts
source_sha256: e3e0015059a892d357b0115aaae01565b6ebe882c5cfaae0b7f4ecb935dd9c89
context_sha256: fab41d1720d9a81063028a0e6b35db2c3588bae99b361958f4b961f54a7aed37
generated_at: 2026-12-14T11:48:28.036749+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/export-notifications.test.ts

## Purpose
Integration test for the notifications part of the account data export. It checks that the export document lists the requesting account's own notifications and no one else's. The file is tagged `// requires-module: notifications`, so it is removed together with that module. The rest of the export is covered by `src/modules/account/tests/integration/export.test.ts`.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`jest.mock('@infrastructure/adapters/mailer')`**: keeps the real mailer module but replaces `enqueueEmail` with a resolved no-op mock.
- **`root` with `beforeEach`/`afterEach`**: each case creates a temp directory (`account-export-notifications-` prefix) and points `NODE_ACCOUNT_EXPORT_STORE_PATH` at it through `setEnvironment`. Teardown awaits `settleInlineExports()`, restores mocks and deletes the directory.
- **Test "lists the account's own notifications, and nobody else's"**:
  - Creates a verified user and a stranger.
  - Gives the user two notifications: one from the factory default and one with code `notifications.staff.outbox-dead`.
  - Gives the stranger one notification.
  - Calls `requestExport(user.id, testCallerContext)` and settles inline exports.
  - Reads `<root>/<result.data.id>.json`.
  - Asserts that the sorted `notifications[].code` values equal `notifications.staff.outbox-dead` and `notifications.staff.webhook-disabled`.

## Relationships
- `src/modules/account/services/export.ts`: the code under test. The test uses `requestExport` and `settleInlineExports`.
- `src/modules/users/tests/factories.ts`: `createUser` supplies the account and the stranger.
- `src/modules/notifications/tests/factories.ts`: `createNotification` seeds notifications for each user.
- `tests/support/callers.ts`: `testCallerContext` is the caller context passed to `requestExport`.
- `tests/support/environment.ts`: `setEnvironment` sets the export store path.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle.
- `tests/support/http.ts`: imported only for its side effect. Building the app runs every module's `onRegistered`, which installs the real export section list and the real erasers.

## Notes
- The test deliberately swaps nothing out of the section list. It relies on the section list that `@tests/http` installs.
- The expected code `notifications.staff.webhook-disabled` is not set in the test. It presumably comes from the `createNotification` factory default, so check the factory if that assertion fails.
- The export is read from a JSON file on disk, so tests must set the store path and must wait for the export to finish with `settleInlineExports()`.
