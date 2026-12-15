---
source: src/modules/account/tests/integration/staff-restore.test.ts
source_sha256: 280105e883f3c80e84897752ba714dde005b048448f97c1110447cd9e88a8e95
context_sha256: b86634a88f134f43dcdd33ca055e37ea96dd9ff5d8bcbfc5d0ecd5ac45475011
generated_at: 2026-12-14T11:55:15.792633+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/staff-restore.test.ts

## Purpose
Integration test for staff cancelling an owner-requested account deletion via `POST /users/{id}/restore`. It checks the cross-module flow over HTTP with the outbox relayed. The `users` module clears the deletion schedule and announces it. The `account` module reacts by dropping the restore link and emailing the owner. The domain event is what joins the two modules, so the test exercises both.

## Key elements
- `mockOutbox`: array that collects every mail passed to the mocked `enqueueEmail` (`to`, `template`, `data`).
- `jest.mock('@infrastructure/adapters/mailer')`: keeps the real module but replaces `enqueueEmail` with a function that pushes into `mockOutbox`.
- `setupTestDb()`: sets up the test database.
- `beforeEach`: registers `accountModule` and `usersModule` and clears `mockOutbox`.
- `afterEach`: calls `resetDomainEvents()`.
- `scheduled(purgeAt, email?)`: helper that creates a verified user. The user was soft-deleted a day ago with `deletedBy: 'owner'` and the given `purgeAt`. It also plants an `account-restore` token for that user. The default email is `tess@example.com`.
- Tests in `describe('POST /users/{id}/restore on an owner-scheduled account')`:
  - **Restore:** an admin restores the user and gets 200. `deletedAt` and `purgeAt` are cleared, and no tokens remain for the user. An `account.restored` mail goes to the owner with a non-empty `staffNote`.
  - **Listing:** `GET /users?deleted=include` as admin shows `purgeAt`. `actions.restore` is `true` inside the grace period and `false` once `purgeAt` has passed.
  - **Permissions:** a `support` role caller gets 403 and the user stays scheduled (`deletedBy` is still `'owner'`).

## Relationships
- `@kernel/registry` (`registerModules`) with `accountModule` and `usersModule`: wires up the two modules under test.
- `@kernel/events` (`resetDomainEvents`): clears event subscriptions between tests.
- `@kernel/outbox` (`settleOutboxNudges`): awaited after the request so outbox-relayed events reach their handlers before the assertions.
- `@modules/users/tests/factories` (`createUser`, `userRepository`): seeds users and reads back stored state.
- `../factories` (account) (`plantToken`, `tokenTypesOf`): plants and inspects the restore tokens.
- `@tests/http` (`api`, `authenticateAs`, `authenticateAsRole`) and `@tests/setup-test-db`: HTTP client, auth helpers and DB setup. These resolve to the `tests/support` files.

## Notes
- `settleOutboxNudges()` is only awaited in the restore test. Only that test asserts on mail from the event handlers.
- The 403 test uses `authenticateAsRole('support')`. The assertion text says the caller lacks `delete:User`.
- Mail is captured by mocking the mailer's `enqueueEmail`. No real email is sent.
