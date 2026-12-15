---
source: src/modules/zammad/repository.ts
source_sha256: 8bcd540e3daba377154daa379906058186cc16fe13d3ab77de784a8c2591bc0b
context_sha256: c510a1a074a62994a5b2b36714a8070941fd71b37e8e7728053f1e4887db0601
generated_at: 2026-12-14T15:08:52.391200+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/repository.ts

## Purpose
The single data-access layer for the Zammad module's five Mongoose collections (contacts, customers, erase jobs, profile syncs, setup). The sweeps claim rows with a lease (one atomic update stamps a token and an expiry), so two runners never send the same message. Writes that finish a row filter on the lease token, so a runner whose lease lapsed cannot undo a newer attempt.

## Key elements
- **Lease helpers (private):** `LEASE_MS` (2 minutes), `lease()` (new UUID token plus expiry), and `unclaimed(now)` (no `leaseExpiresAt`, or one in the past).
- **`CONTACT_PERSONAL_FIELDS`:** the fields unset when a message becomes a tombstone (name, email, subject, message, category, reference, subjectId, lease fields).
- **Contact queue:**
  - `addPendingContact(message)` stores a `ContactMessage` as `pending`, due at `receivedAt`, with `attempts: 0` and `unclear: false`. Optional fields are only written when present.
  - `claimDueContact()` claims the oldest due, unclaimed pending row using an aggregation-pipeline `findOneAndUpdate`. It sets `unclear` to true if the row still carries a `leaseToken`, meaning an earlier claim was never released and a ticket may already exist.
  - `holdsContact(id, token)` checks that the claim is still held and the row still exists.
  - `deleteContactById(id)` deletes by id only and returns whether this call deleted it.
  - `rescheduleContact(id, token, retry)` records attempts, next attempt time and `unclear`, and unsets the lease.
  - `tombstoneContact(id, token)` sets state `fell_back` with `fellBackAt` and strips the personal fields.
- **Subject-scoped contact access (export and erasure):** `findOwnContacts(subject)` and `deleteOwnContacts(subject, session)`. Both use the private `ownContactsFilter`, which matches pending rows by `subjectId`, or by email only when `emailVerified` is true. Deletion runs inside the caller's transaction.
- **Metrics reads:** `oldestPendingContactAgeSeconds()` and `countFallbackTombstones()`, both read at scrape time.
- **Customer mapping:** `findCustomer`, `upsertCustomer`, `findCustomerIn` (in a session), `deleteCustomer` (in a session), and `deleteCustomerByZammadId`.
- **Profile sync:** `requestProfileSync(userId)` upserts one row per account, due now, with attempts reset. `claimDueProfileSync()` leases the oldest due row. `finishProfileSync(row)` deletes the row only if the lease token and `requestedAt` still match, so a change made after the claim leaves the row due.
- The file continues with more exports, covering the erase-job and setup collections, that are not described here.

## Relationships
- Uses `MINUTE_MS` from `src/domain-primitives/time.ts` for the lease duration.
- Uses `toObjectId` from `src/infrastructure/persistence/create-repository.ts` to convert string ids.
- Takes the `ContactMessage` type from `src/modules/tasks` (`index.ts`), which handles contact delivery (`contact-delivery.ts`).
- Imports the collection models and document types from `src/modules/zammad/model.ts`.
- The services (`erase-job`, `export-section`, `handover`, `personal-data`, `profile-sync`, `retention`, `setup`) and `metrics.ts` are the neighbors that sit alongside this repository in the graph. By its own doc comments, it serves the hand-over, export, erasure, profile-sync and scrape-time metrics paths.
- The integration tests `customer-mapping.test.ts` and `dedup.test.ts` also touch it.

## Notes
- `claimDueContact` uses an update pipeline, so it passes `updatePipeline: true`. Mongoose refuses an array update without it.
- A due row that still has a `leaseToken` is treated as `unclear`: the process may have died mid-call, so a ticket lookup must run before one is created. `rescheduleContact` unsets the token to mark a clean release.
- `deleteContactById` deliberately ignores the token. This is where the erasure race ends, and `false` means an erasure already deleted the row.
- Unverified emails never match a person's pending messages, because anyone can sign up with a stranger's address.
- `claimDueProfileSync` writes out the `$or` condition inline instead of calling `unclaimed()`.
