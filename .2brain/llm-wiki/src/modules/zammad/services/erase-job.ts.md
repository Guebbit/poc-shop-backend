---
source: src/modules/zammad/services/erase-job.ts
source_sha256: aca89128ed6a031672700b036330071597492e7b400359a7297db130ece67d6e
context_sha256: 89392c92ba795e54efbd19309cb3ad6255aef2a1135a8a727bef8bc56b5b5b08
generated_at: 2026-12-14T15:09:02.308204+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/erase-job.ts

## Purpose
Implements the erase job for erased accounts. The account's Zammad customer is deleted through Zammad's own Data Privacy task, which removes the customer, their tickets and articles, their index entries and what only they referred to. The erase hook writes a job row inside the erasure's transaction. A leased sweep then files one task per customer and follows it to `completed`. The file owns the `zammaderasejobs` rows and their states (`pending`, `completed`, `failed`).

## Key elements
- `sweepErasures()`: the scheduled pass. It claims and advances due jobs one at a time, up to `PASS_LIMIT` (50), and returns how many it handled. It does nothing (returns 0) while `zammadSettings()` is unset, so rows wait until the module is switched on.
- `queueErasure(subject, zammadUserIds, session)`: writes the job inside the erasure's transaction. A job is always written when the mapping names customers. With no mapping, a job is written only if the email is verified and `groupsVerified()` says Zammad was ever set up. The email is stored only when verified.
- `queueRaceErasure(zammadUserId, userId?)`: queues a job for a customer created by a ticket filed while the account was being erased. It runs outside a session.
- `replayErasures(options)`: after Zammad alone is restored from a dump, reopens every erase job completed since `since` (back to pending) and records a restoration-log audit row. The caller then drives `sweepErasures`. The visible part of the file cuts off partway through this function.
- Internal helpers:
  - `advance` resolves the address, then steps each customer in turn.
  - `advanceTarget` moves one customer forward by one step.
  - `fileTask` files a deletion task, or follows the existing one when Zammad answers 422.
  - `withAddressCustomers` does the one-time email lookup.
  - `drain` loops over claimed jobs.
  - `failedPass` reschedules a job after a Zammad error.

## Relationships
- `../client`: the Zammad API calls (`getUser`, `findUsersByEmail`, `fileDataPrivacyTask`, `findDataPrivacyTask`, `getDataPrivacyTask`) and the `isPlainCustomer` check.
- `../repository`: all job persistence (`addEraseJob`, `claimDueEraseJob`, `completeEraseJob`, `failEraseJob`, `rescheduleEraseJob`, `saveEraseProgress`, `reopenEraseJobsSince`) and `groupsVerified`.
- `../config`: `zammadSettings` supplies the Zammad location.
- `../model`: the `ZammadEraseJobDocument` and `ZammadEraseTarget` types.
- `../audit`, `@infrastructure/observability/audit` and `@kernel/permissions`: imported for the restoration-log audit row, which sits in the part of the file past the visible portion. They are `zammadAuditActions`, `recordAudit` and `systemCallerContext`.
- `@kernel/outbox`: `outboxBackoffMs` sets the retry delay when Zammad can't be reached.
- `@modules/account`: `erasureLedgerRetentionMs()` is passed to `completeEraseJob`.
- `@infrastructure/adapters/logger`: the warning and error logs.
- Not called anywhere in the visible part of the file: the neighbors `../services/handover`, `../services/personal-data`, `../services/index`, `account/config` and `account/two-factor/registry`.

## Notes
- The job never gives up. A Zammad error only reschedules it with backoff (`failedPass`). The `ZammadEraseFailed` and `ZammadEraseStuck` gauges are how a person learns of a problem.
- A job is parked as `failed` in two cases: a deletion task reports `failed`, or a non-customer Zammad user (for example an agent) shares the erased address. Staff are never filed for deletion and are left for a person. Their log entry carries only ids and role names, not the address.
- The address lookup happens once per job (`emailResolved`). It adds every plain customer holding the address, because a person may have written before they had an account.
- Customers are processed sequentially to keep Zammad's task queue calm.
- A customer that Zammad no longer has counts as done. A task Zammad no longer lists while the customer remains causes a fresh task to be filed.
- A job completes only when every target is done.
