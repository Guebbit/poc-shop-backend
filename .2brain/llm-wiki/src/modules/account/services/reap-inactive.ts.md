---
source: src/modules/account/services/reap-inactive.ts
source_sha256: 5a3e09ece9123b369bab30c4bd000c2462152b0b67b5b072e537c2ff009a0423
context_sha256: a5f7889656a263ca3574b137e98b989ec6cb245e7faa30fb558927133ca0aa2e
generated_at: 2026-12-14T11:40:15.280718+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/reap-inactive.ts

## Purpose
Implements the stages of the inactive-account reaper, kept separate from the cron script so the stage order is testable. It uses two day-count dials: `minimiseDays` for stage 0, and `inactiveDays` for the deletion path. The deletion path is warn, then soft delete, then hard delete, with a fixed 30-day pause between deletion stages.

## Key elements
- `reapInactiveAccounts({ inactiveDays, minimiseDays })` is the only function exported. It runs stage 0 if `minimiseDays > 0` and the deletion stages if `inactiveDays > 0`. Each dial set to `0` switches off its own stages. Stage 0 runs even when deletion is off. It returns `InactiveReapCounts`.
- `InactiveReapCounts` is the exported result type: `minimised`, `warned`, `softDeleted` and `hardDeleted`. A stage that was off or had nothing to do counts as zero.
- `minimiseStage` calls `accountUserService.minimiseInactiveBefore` for accounts quiet past `minimiseDays`, logs the result, and returns the `minimised` count. Per-account failures are logged and retried the next night without stopping the rest.
- `deletionStages` covers stages 1-3:
  1. **Warn.** It finds unwarned inactive users and calls `warn` on each.
  2. **Soft delete.** It finds warned users who are still inactive, `GRACE_DAYS` after the warning, and calls `softDeleteInactive` with `systemCallerContext('User')`.
  3. **Hard delete.** It finds reaper-soft-deleted users past the grace period and calls `eraseInactive` with a system caller context.
- `warn` builds the warning email with `inactivityWarningEmail`, using the user's locale or the default locale. It enqueues the email, then calls `markInactivityWarned` so the account isn't warned twice.
- `GRACE_DAYS` is a fixed 30. `daysAgo` computes the cutoff date from `DAY_MS`.

## Relationships
- `@modules/users/friends/account` supplies `accountUserService`, which does all the finding, minimising, stamping, soft deleting and erasing. This file only orchestrates it.
- `../emails` supplies `inactivityWarningEmail` and `greetableName`.
- `@infrastructure/adapters/mailer` supplies `enqueueEmail`.
- `@infrastructure/i18n` supplies `getDefaultLocale`.
- `@infrastructure/adapters/logger` is used for stage summaries and warnings.
- `@kernel/permissions` supplies `systemCallerContext`.
- `@domain-primitives/time` supplies `DAY_MS`.
- `@modules/users` supplies the `UserDocument` type.
- The cron script that calls this is presumably the account jobs module, `jobs.ts`. The `src/modules/account/services/index.ts` barrel and `src/modules/account/tests/integration/reap-inactive.test.ts` are also neighbors. The file itself doesn't import any of these.

## Notes
- The caller must register every module's hooks, because minimise and erase come from the manifests. For the warning mail the caller must also boot translations. The caller also owns the job's lease.
- Stages run in series, and warnings are sent one account at a time.
- The warning email greets the user by name only when the address is the verified one. Display names are user-supplied, and the mail also goes to unverified accounts.
- If `softDeleteInactive` returns false, the account has gained a staff role since it was read. It is left alone, not counted, and logged as a warning.
- The deletion path writes no HTTP-style audit record, so it passes a system caller context to the soft delete and the hard delete instead.
- `warned` and `hardDeleted` are the lengths of the fetched lists, not confirmed successes. `softDeleted` counts only accounts that were actually deleted.
- The docs reference is `docs/understand/data-retention-accounts.md#inactive-accounts-minimise-don-t-delete`.
