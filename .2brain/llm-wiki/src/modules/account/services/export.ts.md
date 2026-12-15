---
source: src/modules/account/services/export.ts
generated_at: 2026-12-14T11:37:25.282731+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/export.ts

## Purpose
Implements the account data-export feature (`POST /account/export` and `GET /account/export`, GDPR Art. 15/20) as a background job. A request records an export row and queues a build. A worker (`./export-job.ts`) writes the file, and a mailed link downloads it. The file doesn't prove identity (`requireFreshAuth` does that on both routes) and doesn't change the account.

## Key elements
- `requestExport(userId, context)`: starts or reuses an export.
  - It loads the caller via `withOwnAccount` with `accountUserService.getById`.
  - It resolves a row through `rowOrRefusal`, records an `AUTH_DATA_EXPORT_REQUESTED` audit event, and dispatches a job only if the row is new.
  - It returns `202` with the presented export, `401` if the account is gone, or `429` if the mail budget refuses.
- `readOwnExport(userId)`: returns the caller's `AccountExport`, or `undefined` if there is none or it is past `expiresAt`. A `building` row past the build limit is shown as `failed`.
- `openOwnExport(userId, context)`: opens a `ready`, unexpired export's file as a stream, with the UTC request day (`YYYY-MM-DD`) that names the download. It records an `AUTH_DATA_EXPORT_DOWNLOADED` audit event. Every other case, including a missing file, returns `undefined`.
- `eraseExports(userId, session)`: this module's `personalData.erase`.
  - It deletes the rows inside the erasure transaction.
  - It returns an `AfterErase` step that removes the files after commit.
- `settleInlineExports()`: waits (up to 30s) for builds running in-process. Only tests use it.
- Internal helpers:
  - `insertRow` inserts a `building` row, with a file named `<id>.json` and an expiry from `exportRetentionMs()`.
  - `rowOrRefusal` picks the existing row, a refusal, or a new row.
  - `isRow` is a type guard for that result.
  - `dispatch` hands the job to the broker.
  - `isStale` checks whether a `building` row has outlived the limit.
  - `EXPORT_BUILD_LIMIT_MS` is 30 minutes.

## Relationships
- **Repository and rows:** `../repository` supplies `accountExportRepository` and `AccountExportRow`. `./export-rows` supplies `removeRow`, and `./export-store` supplies `openExport` and `removeExport`.
- **Worker:** `./export-job` supplies `runExportJob`, which `dispatch` calls directly when `dispatchJob` returns `'inline'`. Otherwise the job goes to the account-export worker queue through `@infrastructure/adapters/job-dispatch`.
- **Mail budget and locale:** `../mail-budget` (`mailRecipientRefusal`) gates new builds. `../emails` (`recipientLocale`) picks the locale put in the job payload.
- **Account helpers:** `./caller` (`withOwnAccount`) loads the caller. `../config` (`exportRetentionMs`) sets the retention. `../presenter` (`presentExport`) shapes responses. `../audit` supplies the audit action names.
- **Infrastructure:**
  - `@infrastructure/http/response` supplies `generateSuccess`, `ResponseSuccess` and `ResponseReject`.
  - `@infrastructure/observability/audit` supplies `recordAudit`.
  - `@infrastructure/adapters/logger` logs inline-build failures.
  - `@infrastructure/persistence/mongo-errors` supplies `isDuplicateKey`.
  - `@infrastructure/runtime/settle` supplies `settleWithin`.
  - `@domain-primitives/time` supplies `MINUTE_MS`.
- **Kernel:** `AfterErase` comes from `@kernel/registry`. The header says sections come from each owning module's `collect` through `PersonalDataSection` in `kernel/registry.ts`, not from this file.
- **Entry points:** the `get-account-export` and `post-account-export` controllers are graph neighbors, and `module.ts` is also one. Their exact calls are not visible in the shown content.

## Notes
- **One live export per account:** a fresh `building` row is returned as it is, uncharged, with no new job. Any other state (`ready`, `failed`, stale `building`, or none) means a new build. A unique index settles racing inserts, and the loser gets the winner's row back.
- **Budget is checked first:** `mailRecipientRefusal` runs before the old row and file are deleted. A refused request therefore leaves a `ready` export downloadable.
- **Stale builds:** a `building` row older than 30 minutes counts as `failed`, so a build that died with its process can't hold the slot forever. The build isn't killed at the limit. A late finish finds its row gone and deletes its own file.
- **Inline builds:** with no broker configured, the build runs after the response and isn't awaited. It is tracked in `inlineBuilds`, and a rejection is logged rather than left unhandled. A deploy that cuts one off leaves the row `building` until the limit expires.
- **Erasure:** rows are deleted in the transaction, but files can't roll back, so they are deleted only after commit.
