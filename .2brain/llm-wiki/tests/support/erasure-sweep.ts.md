---
source: tests/support/erasure-sweep.ts
source_sha256: 4c47a9653924a452381b4a953bedba83fe5695df644dc4405cae37c7252032b2
context_sha256: edf6024079bcc8bf0f1133c8b83345b0883561c234ce6c20c4c644c2be1134c3
generated_at: 2026-12-14T16:00:20.665412+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/erasure-sweep.ts

## Purpose
Shared test helper for the account-erasure tests. It sweeps every MongoDB collection to check that no stored document still names an erased account, and it holds the list of collections that are allowed to keep such data, each with a reason.

## Key elements
- `textOf(value)`: serialises a document to lower-case JSON text. ObjectIds become hex strings, so a deep text scan finds an id whether it is stored as a string or an ObjectId.
- `collectionsNaming(needles)`: lists all collections on the active `mongoose.connection.db`, reads every document, and returns the sorted names of collections where any document contains any needle. `needles` must be lower-case ids and addresses. It scans every collection, so it also finds homes nobody anticipated.
- `KEPT_BY_LAW`: a `as const` map from collection name to the retention reason for data that may legitimately survive the purge:
  - `auditlogs`: audit window
  - `outboxevents`: outbox retention (published rows kept seven days, ids only)
  - `webhookdeliveries`: delivery log retention (the `user.erased` notice carries the id only; the log expires after 30 days)
  - `erasureledgers`: erasure proof that outlives backups (id only; expires per `NODE_ERASURE_LEDGER_RETENTION_DAYS`)

## Relationships
- The module doc names `tests/integration/erasure.test.ts` (the generic erasure test) and `tests/integration/erasure-shop.test.ts` (the shop's) as its consumers. The shop test adds the shop's own entries, such as orders and invoices, to the base list.
- The other graph neighbors are `tests/cross-cutting/personal-data-export-isolation.test.ts`, `tests/integration/export-note-translations.test.ts` and `tests/unit/scripts/contracts/asyncapi-breaking.test.ts`. Nothing in this file shows how they use it.

## Notes
- Each `KEPT_BY_LAW` entry is meant to be an argued decision to keep personal data. The file says an entry is not a way to quiet a failing test.
- The list covers only the base app. A build without the shop is held to the shorter list.
- The sweep reads all documents of every collection into memory, one collection at a time. That is fine for test databases but not cheap.
- `collectionsNaming` uses a non-null assertion on `mongoose.connection.db`, so a connection must already be open.
