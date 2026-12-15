---
source: src/infrastructure/security/reencrypt.ts
generated_at: 2026-12-15T06:06:43.926513+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/reencrypt.ts

## Purpose
Generic engine that re-encrypts the stored secrets of one collection onto the newest key of their key ring, so a key rotation can retire old keys. Owning modules describe where their encrypted fields live; this file does the paging, rewrapping and writing. It is run by the `reencrypt` ops script through the modules' services.

## Key elements
- `EncryptedField`: one encrypted value in a document: dotted `path` (the write target), `stored` ciphertext, `binding` (a `SecretBinding` that must match the one it was written under), and a `label` used in reports and errors.
- `ReencryptJob<TDocument>`: what a module supplies for a collection: `model`, optional `filter` and `select` (for hidden fields), `fieldsOf(document)` returning its `EncryptedField[]`, and `ring`, whose first entry is the target key.
- `ReencryptSpec`: a `ReencryptJob` without `model`.
- `ReencryptReport`: `found` (label → key label → count, tallied before any move; labels not in the ring count as `unknown`), `rewritten` (the number of writes), and `unreadable` (`{ field, documentId }` list, filled only on dry runs).
- `reencryptOf(model)`: binds the engine to a model and returns `(spec, dryRun = false) => Promise<ReencryptReport>`. Repositories expose this as their `reencrypt` method, so the model stays inside the repository.
- `emptyReport()` and `mergeReports(a, b)`: create a report and combine two. `mergeReports` merges `found` by spread, so it assumes labels don't collide across collections, and it sums `rewritten`.
- Internal helpers:
  - `tally`: counts a field under its key version.
  - `isReadable`: tries to decrypt and returns a boolean instead of throwing.
  - `writeOf`: builds an `updateOne` filtered on `_id` and the old ciphertext.
  - `planField` / `planPage`: build the writes for a field or a page.
  - `reencryptCollection`: the paging loop.

## Relationships
- `./versioned-secret` supplies `decryptVersionedSecret`, `rewrapVersionedSecret`, `keyVersionOf`, and the `SecretBinding` and `VersionedKey` types. All cryptography lives there.
- The `repository.ts` files under `addresses`, `delivery`, `invoicing`, `users` and `webhooks` are the intended callers of `reencryptOf(model)`.
- `src/modules/addresses/reencrypt.ts` and the `services/reencrypt.ts` files under `delivery`, `invoicing`, `orders`, `users` and `webhooks` are where the modules declare their `ReencryptSpec`. The module services call the repositories' `reencrypt` method.
- `scripts/ops/reencrypt.ts` is the ops entry point that triggers the run. The module header says the run goes through the owning modules' services.
- `src/kernel/registry.ts` is a graph neighbor. This file does not show how it is used.

## Notes
- **Paging:** it reads 200 rows per batch (`BATCH_SIZE`), sorted by `_id` and using an `_id > cursor` filter. It stops when a page is shorter than the batch size. Pages are chained through recursive promises.
- **Idempotent:** `rewrapVersionedSecret` returning the same string means the value is already on the newest key, and no write is made.
- **Concurrency-safe:** each write filters on the ciphertext that was read. If another process edited the field in the meantime, the filter doesn't match, the write is skipped, and the next run picks the row up. `rewritten` counts the writes sent, not the writes that matched.
- **Quiet writes:** it uses the driver's `model.collection.bulkWrite`, bypassing mongoose hooks, `updatedAt` and ETag changes.
- **Dry run:** nothing is written. It decrypts every value to find the ones no ring key opens, and it reports them by field and document ID without exposing the value. A non-dry run does not catch rewrap errors here, so they propagate.
- **Lean reads:** documents are read lean, so `fieldsOf` receives plain objects.
