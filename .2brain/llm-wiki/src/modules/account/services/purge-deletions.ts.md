---
source: src/modules/account/services/purge-deletions.ts
source_sha256: a5afc6cd8ef9f15b7886e200d9cccbfd8b805bfff9ce05a63ea4a92de91f5010
context_sha256: f5aeb7303ff342f0abce7067e1e6c8a3b1c52c9508fb4ab01f804fca720d557f
generated_at: 2026-12-14T11:39:58.886102+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/purge-deletions.ts

## Purpose
Erases every account whose self-deletion grace period has expired. The `reap:scheduled-deletions` job runs it hourly. The module comment says only this purge discharges GDPR Art. 17. The lock applied when deletion is requested is only a restriction.

## Key elements
- **`PurgeCounts`** (interface): the result of one run, with `purged`, `skipped` and `failed` counts.
  - `skipped` means the account was restored between the read and the erase.
  - `failed` means erasure threw. These accounts stay due and the next run retries them.
- **`purgeOne(user)`** (internal): erases one account through `accountUserService.eraseScheduledDeletion`, using a system caller context for `'User'`.
  - It copies `id`, `email`, `locale` and the greetable name first, because a hard delete leaves no document to read them from.
  - If the erase returns falsy, it returns `'skipped'`.
  - On success it records an `AUTH_ACCOUNT_DELETE_COMPLETED` audit entry, increments `authAccountDeleteTotal{status:'purged'}`, and sends an "account deleted" email without awaiting it. It returns `'purged'`.
  - On an exception it increments `authAccountDeleteTotal{status:'failure'}`, logs the error and returns `'failed'`.
- **`purgeScheduledDeletions()`** (exported): fetches accounts due as of `new Date()` with `findDueScheduledDeletions`. It purges them one at a time and logs a summary. It returns the `PurgeCounts`.

## Relationships
- **`@modules/users/friends/account`** (`accountUserService`): finds the due accounts and performs the erasure. `UserDocument` comes from `@modules/users`.
- **`@kernel/permissions`**: `systemCallerContext` supplies the caller context for the erase and the audit call.
- **`@infrastructure/observability/audit`** and **`../audit`**: `recordAudit` and `accountAuditActions` record the completion event.
- **`../metrics`**: the `authAccountDeleteTotal` counter.
- **`../emails`**: `accountDeletedEmail`, `greetableName` and `recipientLocale` build the farewell message.
- **`./mail`**: `sendAccountMail` delivers the farewell message.
- **`@infrastructure/adapters/logger`**: logs per-account failures and the run summary.
- The job `reap:scheduled-deletions` (see `../jobs`) is the caller described in the module comment.

## Notes
- Accounts are processed sequentially. A failure is logged and counted but does not stop the rest of the run.
- The due cutoff uses app time (`new Date()`), not database time, because the demo clock moves only the app's clock.
- The caller must have every module's erase hooks registered and translations booted. The caller also owns the job's lease.
- The farewell email is fire-and-forget (`void`). The code comment says `sendAccountMail` never rejects because `enqueueEmail` logs its own failure.
- Further background is in `docs/understand/data-retention-accounts.md#self-deletion-a-grace-under-one-month`.
