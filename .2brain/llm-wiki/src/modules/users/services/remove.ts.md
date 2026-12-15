---
source: src/modules/users/services/remove.ts
source_sha256: 6c1afaaa32f41e64f5cfc147cf86d31a1b7da8c1d9f2222d994c0934103c4f66
context_sha256: dae27ce0930e18a9312115d0bae5ffb482777bcf478dae740536aff31263392e
generated_at: 2026-12-14T14:41:28.393030+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/remove.ts

## Purpose

Implements soft delete, hard delete (erasure), and restore for user accounts. A hard delete runs a transactional erasure cascade across every registered personal-data eraser, and the service also covers cancelling an owner-requested deletion during its grace period.

## Key elements

- **`remove(user, hardDelete = false, context?)`** (exported, `@internal`): the step beneath `removeById`.
  - Hard delete calls `erase` and returns `200` with `undefined`.
  - Soft delete is idempotent: an already-deleted user is returned unchanged.
  - Otherwise it stamps `deletedAt`, calls `markSessionsEnded` so a restore does not revive old tokens, sets `deletedBy = 'reaper'` if the caller is the system, saves, and records an audit row (`SYSTEM_USER_SOFT_DELETED` for a system caller, otherwise `ADMIN_USER_SOFT_DELETED`).
- **`erase(user, context?, claim?, erasedAt?)`** (exported, `@internal`): the hard delete.
  - Inside `withTransaction`, it optionally runs a `claim` first. If the claim resolves `false`, nothing is deleted and `erase` returns `false`.
  - If the claim is won, it runs `runErasureCascade`.
  - After commit it calls `nudgeOutbox()`, runs the deferred post-erase steps, removes the user's image via `imageStore`, and records an audit row (`SYSTEM_USER_ERASED` for a system caller, otherwise `ADMIN_USER_ERASED`). It returns `true`.
- **`runErasureCascade`** (private): builds the erasure subject with `erasureSubjectOf`, runs each eraser from `personalDataErasers()` sequentially, and collects any returned `AfterErase` callbacks. It then calls `deleteJobsMentioning(addressesOf(subject))`, deletes the user via `userRepository.deleteOne`, and enqueues a `USER_ERASED` outbox event in the same transaction.
- **`runAfterErase`** (private): runs the deferred callbacks after commit. Each failure is caught and logged individually, so this step never rejects.
- **`restoreById(id, context)`** (exported): undoes a soft delete, wrapped in `withClearedAccount`.
  - It returns 409 `USER_NOT_DELETED` if the user is not deleted.
  - If `deletedBy === 'owner'`, it delegates to `restoreScheduled`.
  - Otherwise it clears `deletedAt` and `deletedBy`, saves, and records `ADMIN_USER_RESTORED`.
- **`restoreScheduled`** (private): cancels an owner-requested deletion. It returns 409 `USER_ERASURE_DUE` if `purgeAt` is missing or already passed. Otherwise it calls `userRepository.restoreScheduledDeletion(id, now, session)` inside `announceInTransaction`, which emits `USER_DELETION_CANCELED`. It then audits and reloads the user.
- **`removeById(id, hardDelete = false, context)`** (exported): loads the account through `withClearedAccount`, which refuses staff accounts the caller may not manage, then delegates to `remove`.

## Relationships

- **Persistence:** `userRepository` (`../repository`) handles `save`, `deleteOne`, `restoreScheduledDeletion` and `findById`. `deleteJobsMentioning` (`job-store`) purges held jobs that reference the user's addresses. `withTransaction` (`runtime/database`) supplies the `ClientSession`.
- **Erasure:** `personalDataErasers` (`../erasure-registry`) supplies the hooks. The `AfterErase` type comes from `@kernel/registry`. `erasureSubjectOf` and `addressesOf` come from the sibling `./personal-data-subject`.
- **Events:** `@kernel/outbox` provides `enqueueOutboxEvent`, `announceInTransaction` and `nudgeOutbox`. `../events` defines `USER_ERASED` and `USER_DELETION_CANCELED`.
- **Audit:** `recordAudit` (`observability/audit`) is called with the actions from `../audit` (`usersAuditActions`).
- **Side effects:** `imageStore` (`adapters/image-store`) deletes the user's image. `logger` reports post-erasure failures.
- **HTTP and i18n:** `generateSuccess` and `generateReject` (`http/response`) build the results, and `t` (`i18n`) supplies localized error messages.
- **Siblings:** `./credentials` (`markSessionsEnded`) and `./cleared-account` (`withClearedAccount`).

## Notes

- The erasers run sequentially on purpose. A `ClientSession` handles one operation at a time, and concurrent use fails with a misleading "sharded cluster" error.
- The `USER_ERASED` outbox event commits with the erasure, so the third-party deletion is retried by the outbox rather than lost to a crash after commit.
- Post-commit failures (deferred steps) are only logged. They never turn a committed erasure into a failure. The image removal and audit row are chained after them and are not individually caught.
- `remove` and `erase` are marked `@internal` and are meant to sit beneath the checked entry points (`removeById` and the named doors). Calling them directly skips the staff-management check.
- A soft delete by the system caller sets `deletedBy = 'reaper'`. A restore of an account with `deletedBy === 'owner'` goes through the grace-period path.
- `context` is optional on `remove` and `erase`. It is absent for callers with no request or audit stake, and `recordAudit` is still called with it.
- `restoreById` leaves sessions revoked, so the owner must log in again.
