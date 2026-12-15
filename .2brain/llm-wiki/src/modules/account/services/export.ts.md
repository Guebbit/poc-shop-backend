---
source: src/modules/account/services/export.ts
generated_at: 2026-12-15T06:09:30.645379+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/export.ts

## Purpose
Implements the account "give me my data" export (`POST /account/export`, `GET /account/export`) as a background job. A request records an `account_export` row and queues a build. A worker (`./export-job.ts`) writes the file, and a mailed link downloads it. The file doesn't prove identity (`requireFreshAuth` does that on both routes) and doesn't change the account.

## Key elements
- `requestExport(userId, context)` asks for the caller's own export.
  - It loads the account through `withOwnAccount` with `accountUserService.getById`. No credentials are needed.
  - It resolves a row through `rowOrRefusal`, records an `AUTH_DATA_EXPORT_REQUESTED` audit event, and dispatches a job only when the row is new.
  - It returns `202` with the presented export, `401` when the account is gone, or `429` when the mailbox budget refuses.
- `readOwnExport(userId)` returns the caller's export status, or `undefined` if there is none or it is past `expiresAt`. A `building` row older than the build limit reads as `failed`.
- `openOwnExport(userId, context)` opens a `ready`, unexpired export as a stream and returns `{ stream, requestedDay }`, where `requestedDay` is the UTC `YYYY-MM-DD` of `createdAt`. It records an `AUTH_DATA_EXPORT_DOWNLOADED` audit event. Anything else (building, failed, expired, missing file, no row) returns `undefined`.
- `eraseExports(userId, session)` is this module's `personalData.erase`. It deletes the row inside the erasure transaction and returns an `AfterErase` step that removes the files only after commit.
- `settleInlineExports()` waits (up to 30 s) for inline builds. It is meant for tests.
- Internal helpers:
  - `insertRow` inserts a `building` row, named `<id>.json`, with expiry from `exportRetentionMs()`.
  - `rowOrRefusal` picks the row to answer with or a 429.
  - `dispatch` hands the job to `dispatchJob` on `WORKER_CHANNELS.ACCOUNT_EXPORT`.
  - `isStale` and `isRow` are small predicates.

## Relationships
- **Controllers:** `src/modules/account/controllers/post-account-export.ts` and `src/modules/account/controllers/get-account-export.ts` are the route entry points. Judging by the exports, they call `requestExport`, `readOwnExport` and `openOwnExport`.
- **Job and rows:** `./export-job.ts` (`runExportJob`) builds the file, `./export-rows.ts` (`removeRow`) deletes a replaced row, and `./export-store` provides `openExport` and `removeExport` for the file. None of these are among the graph neighbors listed for this page.
- **Persistence:** `accountExportRepository` is used for insert, find by user and delete by user. `src/infrastructure/persistence/mongo-errors.ts` (`isDuplicateKey`) detects the unique-index race.
- **Job dispatch:** `src/infrastructure/adapters/job-dispatch.ts` queues the build. When it returns `'inline'`, the build runs in this process, tracked in `inlineBuilds`.
- **Runtime:** `src/infrastructure/runtime/settle.ts` (`settleWithin`) backs `settleInlineExports`.
- **Mail budget:** `src/modules/account/mail-budget.ts` (`mailRecipientRefusal`) rate-limits new builds, because each ends in a mailed link. `src/modules/account/emails.ts` (`recipientLocale`) picks the locale for the job.
- **Audit:** `src/modules/account/audit.ts` supplies the action names. `src/infrastructure/observability/audit.ts` (`recordAudit`) records the events.
- **Config and presentation:** `src/modules/account/config.ts` (`exportRetentionMs`) sets retention. `../presenter` (`presentExport`) shapes the response. `src/infrastructure/http/response.ts` supplies `generateSuccess` and the `ResponseSuccess`/`ResponseReject` types.
- **Time and logging:** `src/domain-primitives/time.ts` provides `MINUTE_MS`. `src/infrastructure/adapters/logger.ts` logs failed inline builds.
- **Kernel and module wiring:** `src/kernel/registry.ts` defines `AfterErase` and `PersonalDataSection`, which come from the owning modules' `collect`. `src/modules/account/module.ts` is not imported here, and nothing visible shows how `eraseExports` is registered.

## Notes
- **One live export per account.** A fresh `building` row is returned as is, uncharged, with `created: false`. Any other existing row (`ready`, `failed`, or `building` past the limit) is deleted and replaced by a new request.
- **Budget check first.** The mail budget is asked before the old export is deleted, so a refused request leaves the `ready` export downloadable.
- **Race handling.** If two requests race, the unique index lets one insert win and the other returns the winner's row. If the winner has vanished, the original error is rethrown.
- **Stale builds.** `EXPORT_BUILD_LIMIT_MS` is 30 minutes. A `building` row past it counts as `failed`. The build is not killed, but a late finish finds its row gone and deletes its own file.
- **Inline builds.** With no broker configured, the build runs after the response and is not awaited. A deploy that cuts it off leaves the row `building` until the limit.
- **Cleanup.** The nightly `reap:account-exports` job in `./export-rows.ts` deletes exports past `NODE_ACCOUNT_EXPORT_TTL_DAYS`. Until then, an expired row reads as absent.
- **Data sources.** Sections come from each owning module's `collect`. This file never reaches around them to a repository or model.
