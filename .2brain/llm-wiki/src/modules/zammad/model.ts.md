---
source: src/modules/zammad/model.ts
source_sha256: 3fb8c210cf9326186269a47eb080467aafbf6d6232fef876f73e4b15cf4adc43
context_sha256: 15729e1c0deb223f8d307eced5b5d703bed0823324aff7c62895280fb06e5b26
generated_at: 2026-12-14T15:08:15.922178+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/model.ts

## Purpose
Defines the five Mongoose collections the Zammad module owns. They cover delivery and erasure bookkeeping (queued contact messages, customer mapping, profile-sync queue, erase jobs, setup marker), not ticket data. Each queue-like collection carries retry and lease fields so sweeps can claim and drain rows.

## Key elements
- **`ZammadContactDocument` / `zammadContactSchema` / `zammadContactModel`** (`zammadcontacts`): a contact message waiting to become a ticket.
  - `state` is `pending` or `fell_back`. A `fell_back` row is a tombstone holding no message text, kept only so the alert can count fallbacks.
  - `attempts`, `nextAttemptAt` and `unclear` drive retries. `unclear` is sticky and means the outcome of an earlier attempt was unknown, so the next attempt looks up `request_ref` first.
  - `suspectedSpam` marks a message the email check refused.
  - `subjectId` links the signed-in sender.
  - Indexes:
    - `{state, nextAttemptAt}` for the sweep.
    - Sparse `subjectId` and `email` for erasure and export lookups.
    - A TTL index on `fellBackAt`, named `zammad_fallback_ttl`, set to 7 days (`FALLBACK_TOMBSTONE_DAYS`).
- **`ZammadCustomerDocument` / `zammadCustomerSchema` / `zammadCustomerModel`** (`zammadcustomers`): maps `userId` to `zammadUserId`. `userId` has a unique index, which makes the upsert idempotent.
- **`ZammadProfileSyncDocument` / `zammadProfileSyncSchema` / `zammadProfileSyncModel`** (`zammadprofilesyncs`): one row per account whose profile Zammad is owed.
  - `userId` is unique. A later change only moves `requestedAt`.
  - It has retry and lease fields and no timestamps.
  - A separate index on `nextAttemptAt` serves the sweep.
- **`ZammadEraseTarget`**: a subdocument with no `_id`, holding `zammadUserId`, `taskId`, `filedAt` and `done`.
- **`ZammadEraseJobDocument` / `zammadEraseJobSchema` / `zammadEraseJobModel`** (`zammaderasejobs`): a person Zammad must forget.
  - Fields: `userId` (optional), `email` (optional), `emailResolved`, `targets[]`, and `state` (`pending`, `completed` or `failed`).
  - `failed` means Zammad reported the task failed. A technician handles it and the sweep does not retry it.
  - Indexes: `{state, nextAttemptAt}`, a sparse `completedAt` index for replay, and a TTL index on `expireAt` with `expireAfterSeconds: 0` (named `zammad_erase_job_ttl`).
- **`ZammadSetupDocument` / `zammadSetupSchema` / `zammadSetupModel`** (`zammadsetups`): keyed facts left by `zammad:setup`. The documented key is `groups-verified`, meaning the integration role can read every group.

## Relationships
- Imports `DAY_SECONDS` from `src/domain-primitives/time.ts` to compute the fallback tombstone TTL.
- Uses `applySerialization` from `src/infrastructure/persistence/serialize.ts` to omit `leaseToken` and `leaseExpiresAt` from serialized output on the contact, profile-sync and erase-job schemas.
- The file's header names the module's repository, services (`erase-job`, `handover`, `profile-sync`) and tests as the code that reads and writes these collections. The model file itself imports none of them. The comments mention the retention and erasure flows only in general terms.

## Notes
- The TTL indexes depend on field presence. A pending contact row has no `fellBackAt`, and a pending or failed erase job has no `expireAt`, so neither expires.
- Per the comments, an erase job is written inside the erasure transaction. After `completed` it drops `email` and remains until the erasure ledger's window ends, so `--since` replays can use it.
- Retry and lease fields (`attempts`, `nextAttemptAt`, `leaseToken`, `leaseExpiresAt`) repeat across three schemas. Lease fields never serialize.
- `userId` and `subjectId` reference the `User` model.
