---
source: src/modules/account/tests/integration/purge-deletions.test.ts
source_sha256: 984a246af2d058bb52c9840399bc392dbc839c9b4882e18045124e7680a38c63
context_sha256: fb7eeabbb9364d0a4301b210a276d722855ea4d1c3a8fdb9dcf7b24e170899a4
generated_at: 2026-12-14T11:51:56.379188+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/purge-deletions.test.ts

## Purpose
Integration test for `accountService.purgeScheduledDeletions()`, the purge behind the `reap:scheduled-deletions` job. It checks that only accounts whose owner scheduled deletion and whose purge time has passed are erased, with the real cascade. It also checks that other rows are untouched, that a repeat run is a no-op, and that the audit trail attributes the erasure to the system.

## Key elements
- **Module mocks**
  - `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`.
  - `enqueueEmail` in `@infrastructure/adapters/mailer` is a `jest.fn` that resolves to `undefined`. The rest of the mailer module stays real. Tests read the queued mails back from this mock.
- **`setupTestDb()`**: sets up the test database.
- **`beforeEach`**: calls `registerModules([accountModule, usersModule])` so every module's erase hook is registered, as at boot. It also clears the `enqueueEmail` mock.
- **`afterEach`**: calls `resetDomainEvents()`.
- **`daysFromNow(days)`**: returns a `Date` offset from now. A negative value means in the past.
- **`scheduled(email, purgeAt)`**: creates a verified user soft-deleted 30 days ago with `deletedBy: 'owner'` and the given `purgeAt`. It also plants a session and an `account-restore` token for that user.
- **Test cases** (`describe('purgeScheduledDeletions')`)
  - A due account is erased along with its sessions and tokens. A not-yet-due account, an admin-deleted user (no `deletedBy`) and a reaper-deleted user (`deletedBy: 'reaper'`) are kept. The result is `{ purged: 1, skipped: 0, failed: 0 }`.
  - A second run returns all zeros.
  - Exactly one mail is queued, to the account's original address with template `account.deleted`. The audit actions include `system.user.erased` and not `admin.user.erased`. An `AUTH_ACCOUNT_DELETE_COMPLETED` event is emitted with `actorUserId` set to the user.
  - An account whose `purgeAt` is pushed into the future after being scheduled (a restore after the job read it) is not purged and still exists.

## Relationships
- Calls `accountService` from `@modules/account/services`, which is the code under test.
- Uses `registerModules` (`@kernel/registry`) with `accountModule` (`src/modules/account/module.ts`) and `usersModule` (`src/modules/users/module.ts`) to wire the cascade, and `resetDomainEvents` (`@kernel/events`) for cleanup.
- Uses `createUser` and `userRepository` from `@modules/users/tests/factories` to create users and look them up. It uses `plantSession`, `plantToken`, `sessionRowsOf` and `tokenRowsOf` from `../factories` (the account test factories).
- Uses `setupTestDb` from `@tests/setup-test-db`, and `observePort` plus `auditPortMock` from `@tests/ports` (`tests/support/ports.ts`).
- Takes `accountAuditActions` from `../../audit` (`src/modules/account/audit.ts`) for the expected audit action.
- Imports `@infrastructure/observability/audit` and `@infrastructure/adapters/mailer` mainly to mock and observe them.

## Notes
- The audit port is replaced wholesale rather than spied on (see the comment referencing `tests/support/ports.ts`). `observePort(auditPort.emitAuditEvent)` is used to read the emitted events.
- The mail assertion checks the recipient address and template name only. It does not check the rendered content.
