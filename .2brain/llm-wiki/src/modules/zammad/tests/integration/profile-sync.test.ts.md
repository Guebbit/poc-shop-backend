---
source: src/modules/zammad/tests/integration/profile-sync.test.ts
source_sha256: 2961737f07141637edb666a5e40782f5ff2ce79762232f479dc907b88866edf6
context_sha256: 7b68a4b3dece4684a16d9f7d1c9ec8d17308a6ec59ba16546177b86639b510e8
generated_at: 2026-12-14T15:12:46.086032+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/profile-sync.test.ts

## Purpose
Integration tests for the Zammad module's profile sync. When a user's email changes, the mapped Zammad customer receives the current address and nothing else. There is one pending sync row per account, and a refusal that Zammad would repeat forever is logged and dropped. The tests run against a stubbed Zammad server and a real test database.

## Key elements
- `zammad` — the per-test Zammad stub from `useZammad()`.
- `puts()` — returns the stub's recorded `PUT` requests.
- `rename(userId, username)` — updates a username through `userService.updateById` as an admin, then calls `settleOutboxNudges()`. It is used to check that a non-email change writes no sync row.
- `changeEmail(user, email)` — saves the new address via `userRepository`, then calls the Zammad service's `onProfileChanged({ userId, changed: ['email'] })`. This uses the module's own listener, the same entry point the `user.profile_changed` event reaches.
- Test cases in `describe('profile sync')`:
  - Overwrites the mapped customer (`PUT /users/612`) with the current address only. The body is exactly `{ email }`, and the sync row is gone after `sweepProfiles()` returns 1.
  - A burst of changes coalesces into one row and one call carrying the last address.
  - No row and no PUT when a change leaves the email alone (a rename).
  - No row when the account is not a Zammad customer.
  - A refusal because the address belongs to another customer (`holdAddress(..., 777)`) is logged through `logger.error` with a message containing "already another customer". The row is dropped.
  - A failure that may pass (stub stopped) keeps the row. `attempts` is 1, `nextAttemptAt` is in the future, and the customer mapping is retained.

## Relationships
- `@tests/setup-test-db` (`setupTestDb`) sets up the test database.
- `@tests/callers` (`callerContextAs('admin')`) provides the caller context for `rename`.
- `users/tests/factories` supplies `createUser` and `userRepository`. `@modules/users` supplies `userService` and the `UserDocument` type.
- `zammad/services` supplies `zammadService`, whose `onProfileChanged` and `sweepProfiles` are called.
- `zammad/model` supplies `zammadProfileSyncModel` and `zammadCustomerModel`, which are used for row counts and inspection.
- `zammad/repository` supplies `upsertCustomer`, which maps a user to a Zammad customer id.
- `../harness` supplies `useZammad`.
- `@kernel/outbox` supplies `settleOutboxNudges`.
- `@infrastructure/adapters/logger` supplies `logger`, whose `error` method is spied on to assert the drop is logged.

## Notes
- `@infrastructure/adapters/mailer` is mocked so `enqueueEmail` resolves to nothing, and no email goes out.
- In the refusal test, the `logger.error` spy is restored manually with `mockRestore()` at the end of the test. If an assertion fails first, the restore does not run.
- Sweeps are triggered explicitly with `zammadService.sweepProfiles()`. The tests do not wait on a scheduler.
