---
source: src/modules/users/services/remove.ts
source_sha256: 6c1afaaa32f41e64f5cfc147cf86d31a1b7da8c1d9f2222d994c0934103c4f66
context_sha256: dae27ce0930e18a9312115d0bae5ffb482777bcf478dae740536aff31263392e
generated_at: 2026-12-19T12:23:28.136869+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/remove.ts

## Purpose
Implements soft delete, hard delete (erasure), and restore for user accounts. A hard delete runs a transactional erasure cascade across every registered personal-data eraser, then handles post-commit cleanup (image removal, audit row).

## Key elements
- **`runErasureCascade`** (internal): In one transaction, builds the erasure subject, runs each registered `personalDataErasers()` hook sequentially, and deletes any jobs mentioning the subject's addresses. It then deletes the user row and enqueues a `USER_ERASED` outbox event in the same transaction. It returns the `AfterErase` callbacks the erasers deferred.
- **`runAfterErase`** (internal): Runs the deferred callbacks after commit. It never rejects: each failure is caught and logged on its own, so one failing step doesn't skip the others.
- **`erase(user, context?, claim?, erasedAt?)`** (exported, `@internal`): The hard delete. It runs inside `withTransaction`, with an optional `claim` as the first write. If the claim resolves `false`, nothing is deleted and `erase` returns `false`. After commit it nudges the outbox, runs the deferred work, removes the user's image, records a `SYSTEM_USER_ERASED` or `ADMIN_USER_ERASED` audit, and returns `true`.
- **`remove(user, hardDelete=false, context?)`** (exported, `@internal`): With `hardDelete`, it calls `erase`. Otherwise it soft-deletes: it sets `deletedAt`, ends the sessions with `markSessionsEnded`, sets `deletedBy = 'reaper'` for system callers, saves, and records an audit. If `deletedAt` is already set, it returns success without changes, so retries are safe.
- **`restoreScheduled`** (internal): Cancels an owner-requested deletion while its grace period is still running. It checks `purgeAt > now`, then calls `userRepository.restoreScheduledDeletion` inside `announceInTransaction`, which emits `USER_DELETION_CANCELED`. Once the grace period has passed, or if the conditional restore matches nothing, it returns 409 `USER_ERASURE_DUE`.
- **`restoreById(id, context)`** (exported): Restores a soft-deleted user through `withClearedAccount`. It returns 409 `USER_NOT_DELETED` if the user isn't deleted, and delegates to `restoreScheduled` when `deletedBy === 'owner'`. Otherwise it clears `deletedAt` and `deletedBy` and records `ADMIN_USER_RESTORED`.
- **`removeById(id, hardDelete, context)`** (exported): Loads the account through `withClearedAccount`, which refuses staff accounts the caller may not manage, then delegates to `remove`.

## Relationships
- **Persistence:** `../repository` (`userRepository`: `save`, `deleteOne`, `findById`, `restoreScheduledDeletion`) and `../model` (`UserDocument`). `infrastructure/runtime/database` supplies `withTransaction`. `infrastructure/persistence/job-store` supplies `deleteJobsMentioning`.
- **Erasure:** `../erasure-registry` supplies `personalDataErasers`. `@kernel/registry` supplies the `AfterErase` type. `./personal-data-subject` supplies `erasureSubjectOf` and `addressesOf`.
- **Outbox and events:** `@kernel/outbox` supplies `enqueueOutboxEvent`, `nudgeOutbox`, and `announceInTransaction`. `../events` supplies `USER_ERASED` and `USER_DELETION_CANCELED`.
- **Audit:** `infrastructure/observability/audit` supplies `recordAudit`, and `../audit` supplies `usersAuditActions`.
- **Other infrastructure:**
  - `adapters/image-store` removes the user's image after erasure.
  - `adapters/logger` logs post-erasure failures.
  - `http/response` supplies `generateSuccess` and `generateReject`.
  - `i18n` supplies `t` for the reject messages. `i18n/context` is a graph neighbor, but this file doesn't use it directly.
- **Sibling services:** `./credentials` (`markSessionsEnded`) and `./cleared-account` (`withClearedAccount`).

## Notes
- The erasers run sequentially on purpose. A `ClientSession` handles one operation at a time, and concurrent use fails with a misleading "sharded cluster" error.
- Image removal and audit recording happen after commit. If they fail, the account is already gone.
- The `USER_ERASED` outbox event is committed with the erasure, so the third-party deletion is retried by the outbox instead of being lost to a post-commit crash.
- `erase` and `remove` are marked `@internal` so sibling code can't skip the staff-management check that `removeById` applies.
- Soft delete ends sessions, and restore does not reinstate them, so the owner must log in again.
- `context` is optional. Without it, no caller is recorded. With `caller.system` set (the inactivity reaper), the audit actions are `SYSTEM_*` instead of `ADMIN_*`.
- `restoreScheduled`'s `purgeAt > now` condition mirrors the scheduled purge's claim, so a restore and a purge can't both succeed.
