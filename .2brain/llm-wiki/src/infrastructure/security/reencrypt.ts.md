---
source: src/infrastructure/security/reencrypt.ts
generated_at: 2026-12-14T11:16:50.402059+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/reencrypt.ts

## Purpose
Generic engine that re-encrypts the stored secrets of one collection onto the newest key of a key ring, so a key rotation can retire the old key. Each owning module describes where its encrypted fields live; this file does the paging, rewrapping and writing. It is the only thing that re-encrypts old rows, and it is run by the `reencrypt` ops script through the owning modules' services.

## Key elements
- `EncryptedField`: one encrypted value in a document. It holds the dotted `path` (the write target), the `stored` ciphertext, the `binding` it was written under, and a `label` used in reports and errors.
- `ReencryptJob<TDocument>`: what a module hands the engine. It has the `model`, an optional `filter` and `select`, a `fieldsOf(document)` function that returns the document's `EncryptedField[]`, and the `ring`. The ring's first entry is the target key.
- `ReencryptSpec`: a `ReencryptJob` without `model`. A module's service supplies it, and the repository adds the model.
- `ReencryptReport`: the result of a run.
  - `found` maps field label to key label to value count, counted before any move. A label that no ring key has is counted as `unknown`.
  - `rewritten` is the number of values rewritten.
  - `unreadable` lists `{ field, documentId }` pairs that failed to decrypt. It is only filled on a dry run.
- `reencryptOf(model)`: returns `(spec, dryRun = false) => Promise<ReencryptReport>`. Repositories expose this as their `reencrypt` method, so the model never leaves the repository.
- `emptyReport()` and `mergeReports(a, b)`: build an empty report, and combine two reports. Merging puts the `found` maps side by side, sums `rewritten` and concatenates `unreadable`.
- Internal helpers:
  - `tally` counts a field by key version.
  - `isReadable` is a try/catch around decryption.
  - `writeOf` builds one `updateOne`.
  - `planField` and `planPage` decide the writes.
  - `reencryptCollection` is the paging loop.

## Relationships
- `versioned-secret.ts` provides `decryptVersionedSecret`, `rewrapVersionedSecret` and `keyVersionOf`. It also provides the `SecretBinding` and `VersionedKey` types.
- The `repository.ts` files in addresses, delivery, invoicing, orders, users and webhooks use `reencryptOf` to bind their model.
- The `src/modules/*/services/reencrypt.ts` files (delivery, invoicing, orders, users, webhooks) and `src/modules/addresses/reencrypt.ts` describe each module's encrypted fields and ring as a `ReencryptSpec`.
- `scripts/ops/reencrypt.ts` is the ops entry point. It reaches this engine through those services.
- `src/kernel/registry.ts` is a graph neighbor. The file itself shows no direct interaction with it.

## Notes
- **Batching:** it pages by `_id` in batches of 200 (`BATCH_SIZE`). Paging is done by recursion, with a `_id > cursor` filter and an ascending sort. The read is `lean`.
- **Idempotent:** `rewrapVersionedSecret` returns the same string for a value already on the newest key. No write is planned in that case, so a second run writes nothing.
- **Concurrency-safe:** each `updateOne` filters on `_id` and on the ciphertext that was read (`[path]: stored`). If another writer changed the field first, the filter no longer matches and the row is left for the next run.
- **No side effects:** it writes through `model.collection.bulkWrite`, the raw driver. Mongoose hooks, `updatedAt` and ETag changes are skipped on purpose, because only the envelope changes.
- **Dry run:** a dry run writes nothing. It tallies every value and decrypts each one to find the unreadable ones. A real run does not catch decrypt failures in `isReadable`. Any error from `rewrapVersionedSecret` propagates and the run fails.
- **`found` is not merged by label:** `mergeReports` spreads `found` objects, so it assumes labels are unique across collections. A repeated label would be overwritten, not summed.
