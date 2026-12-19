---
source: src/infrastructure/security/reencrypt.ts
generated_at: 2026-12-19T11:06:43.671052+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/reencrypt.ts

## Purpose
Generic engine that re-encrypts the stored secrets of one collection onto the newest key of their key ring, so a key rotation can retire old keys. Each owning module describes where its encrypted fields live. This file handles batching, rewrapping and writing. It is run by the `reencrypt` ops script through the modules' services.

## Key elements
- `reencryptOf(model)`: returns a `(spec, dryRun = false) => Promise<ReencryptReport>` function that binds the engine to one model. Repositories expose it as their `reencrypt` method, so the model never leaves the repository.
- `ReencryptJob<TDocument>`: the full job description:
  - `model`
  - an optional `filter`
  - an optional `select` for hidden fields
  - `fieldsOf(document)`, which returns the encrypted fields of a document
  - `ring`, whose first entry is the target key
- `ReencryptSpec<TDocument>`: a `ReencryptJob` without `model`. A module's service supplies this and the repository adds the model.
- `EncryptedField`: one encrypted value, with a dotted `path` (e.g. `items.2.city`), the `stored` ciphertext, its `binding`, and a `label` for reports and errors.
- `ReencryptReport`: has three parts:
  - `found`: counts per field label and key label, taken before any move, with `unknown` for a key label no ring key has.
  - `rewritten`: the number of values moved.
  - `unreadable`: values that failed to decrypt (dry run only).
- `emptyReport()` and `mergeReports(a, b)`: create a report and combine two reports. Merging assumes labels never collide across collections.
- `reencryptCollection` (internal): reads pages sorted by `_id` with `_id > cursor`, using `.lean()`, `BATCH_SIZE = 200` and the job's `select` and `filter`. It plans the writes, applies them with `model.collection.bulkWrite`, then recurses with the last `_id` until a page is short.
- `planPage`, `planField`, `tally`, `isReadable` and `writeOf` (internal): these tally each field and build one `updateOne` per stale field.

## Relationships
- `./versioned-secret` supplies `decryptVersionedSecret`, `rewrapVersionedSecret`, `keyVersionOf`, and the `SecretBinding` and `VersionedKey` types. These do the actual crypto and key-version detection.
- The per-module `repository.ts` files (addresses, delivery, invoicing, orders, users, webhooks) wrap the engine with `reencryptOf(Model)`.
- The per-module `services/reencrypt.ts` files (delivery, invoicing, orders, users, webhooks) and `src/modules/addresses/reencrypt.ts` supply the specs, meaning the filter, select, `fieldsOf` and ring.
- `scripts/ops/reencrypt.ts` is the entry point that runs the re-encryption through the owning modules' services.
- `src/kernel/registry.ts` is a graph neighbor, but this file does not show how it is used.

## Notes
- **Idempotent:** `rewrapVersionedSecret` returns the same string for a value already on the newest key. `planField` then writes nothing, so a second run is a no-op.
- **Concurrency-safe:** each write filters on `{ _id, [path]: stored }`. If another writer changed the field, the update matches nothing and the row is picked up on the next run. `rewritten` counts planned writes, not confirmed matches.
- **Quiet writes:** the driver's `bulkWrite` is used, so there are no mongoose hooks, no `updatedAt` change and no new ETag.
- **Dry run:** it decrypts every value to find unreadable ones and never writes. It reports only the field label and document id, never the value. `rewritten` stays 0.
- **Real run failures:** `rewrapVersionedSecret` is called without a catch, so an undecryptable value is not caught here. The only handling visible is the `unreadable` list in dry runs.
- **Recursion:** pages are processed by promise-chained recursion and not a loop. Memory use depends on the batch size.
