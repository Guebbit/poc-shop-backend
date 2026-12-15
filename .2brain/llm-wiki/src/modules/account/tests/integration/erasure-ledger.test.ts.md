---
source: src/modules/account/tests/integration/erasure-ledger.test.ts
source_sha256: 21f69b36de078f782173d666ddb4aab4990c9930778f680a722161ff130d66dd
context_sha256: df8c002e010f1e6851806dc3df369055270b37fb39f40cd193c4d8c90c60d6cb
generated_at: 2026-12-14T11:48:20.584383+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/erasure-ledger.test.ts

## Purpose
Integration tests for the account module's erasure ledger. The ledger is written inside the erasure transaction and is absent after a rollback. Scheduling or canceling a deletion also notes it. `reapplyErasures` replays the ledger on a restored database. The suite checks that the latest event per account wins, that erased beats everything, and that a second run changes nothing.

## Key elements
- **Setup**: `setupTestDb()`, `registerModules([accountModule, usersModule])` before each test, and `resetDomainEvents()` plus `jest.restoreAllMocks()` after each. The audit port and the mailer's `enqueueEmail` are mocked.
- **Helpers**:
  - `ledger()` returns every ledger row, oldest first.
  - `rowsOf(userId)` returns one account's rows.
  - `backdate()` moves a row's `at` back in time.
  - `restoreFromSnapshot()` recreates an erased user with the same id and email.
  - `plantRow()` writes a `scheduled` or `canceled` row.
  - `lockedInSnapshot()` creates an owner-locked user.
  - `since()` returns a date ten days back.
  - `DAY` is one day in milliseconds.
- **`describe('the ledger is written with the erasure')`**:
  - An erasure adds exactly one row with `_id`, `userId`, `kind`, `at` and `expiresAt`, and nothing personal. Expiry is 220 days after `at`.
  - A failed erasure rolls back and writes no row. The test forces this by making `userRepository.deleteOne` reject.
  - An admin hard delete via `userService.removeById` writes an `erased` row.
  - Restoring by link notes a single `canceled` row.
- **`describe('reapplyErasures')`**:
  - Only `erased` rows since `since` are replayed. Rows from before the snapshot are not.
  - The original date is kept and no second row is added.
  - A row written afresh by `accountUserService.eraseAgain` is dated and expired from the original erasure.
  - An account the restored database never held goes into `alreadyGone`, and a second run returns the same report.
  - A failure goes into `failed`, the account is left in place, and the next run finishes it.
  - The restoration log is emitted as `AUTH_ERASURES_REAPPLIED`, with `by`, `snapshot`, `erased` and `failed` in its metadata.
  - The ledger itself is unchanged by a run.
- **`describe('reapplyErasures — deletion locks')`**: Covers owner locks canceled after the snapshot, including when `purgeAt` has passed. The visible part of the file ends there.

## Relationships
- **`services/erasure-ledger`**: supplies the code under test, `reapplyErasures`, `countsOf` and `recordSchedule`.
- **`services/account-deletion`**: provides `handleRestoredByStaff` and `restoreAccountByLink`. `restoreAccountByLink` is also reached through `accountService` from `services/index`.
- **`model` and `repository`**: `erasureLedgerModel` is used to inspect, backdate and plant rows. `erasureLedgerRepository` is imported from the repository.
- **`modules/users`** (`friends/account`, `index`, and `tests/factories`): the account-facing `friends/account` entry point and the users module index are imported. `createUser`, `eraseAsScheduled` and `userRepository` are test helpers from the users factories.
- **`kernel/registry`, `kernel/events`, `kernel/permissions`**: register the modules, reset domain events, and supply `systemCallerContext`.
- **`infrastructure/observability/audit`**: mocked and observed. `account/audit` supplies `accountAuditActions`.
- **`infrastructure/persistence/job-store`**: imports `holdJob` and `jobModel`.
- **`../factories`**: `plantToken` and `tokenRowsOf`.

## Notes
- Several imports (`handleRestoredByStaff`, `erasureLedgerRepository`, `markDomainEventsWired`, `onDomainEvent`, `recordSchedule`, `holdJob`, `jobModel`, `tokenRowsOf`) are not used in the visible part. They are probably used in the later, unseen tests.
- The default ledger retention is 220 days, which the comments say is past the oldest backup.
- The tests rely on the user-document delete being the last write of the erasure cascade, after the ledger write. The rollback test depends on this.
