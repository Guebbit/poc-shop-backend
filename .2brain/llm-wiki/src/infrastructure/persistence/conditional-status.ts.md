---
source: src/infrastructure/persistence/conditional-status.ts
source_sha256: ed8f2ab8cbd50e38a1b969d3116ddd17ad5c65711fe98f712a84bb9eef7ac31e
context_sha256: c2faa7b0c636f5c519b2afd58ca2fabeb78ab84056110b86c5e9799876bd003b
generated_at: 2026-12-15T06:05:38.064426+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/conditional-status.ts

## Purpose
Provides the single shared atomic "move it only if it is still in X" write used by every module lifecycle. The status condition is placed in the query filter rather than checked in a prior read, so racing writers can't both succeed. A copy that omitted `status` from the filter would risk a silent double-ship or double-refund.

## Key elements
- `updateStatusIfIn(model, match, from, to, options?)`: runs a Mongoose `findOneAndUpdate` with the filter `{ ...match, status: { $in: from } }` and the update `$set: { ...set, status: to }`. It returns the updated document (`returnDocument: 'after'`), or `null` if the document wasn't matched or its status wasn't in `from`.
- `ConditionalStatusOptions`: optional extras for the write.
  - `set`: extra fields (e.g. `paidAt`, `committedAt`) written in the same statement.
  - `session`: a `ClientSession` that joins the write to the caller's transaction, so an outbox row can commit with it.

## Relationships
- Used by the repositories in `src/modules/delivery/repository.ts`, `src/modules/inventory/repository.ts`, `src/modules/notes/repository.ts`, `src/modules/payments/repository.ts`, `src/modules/returns/repository.ts` and `src/modules/tasks/repository.ts`. Each calls it to perform its status transitions.
- Covered by `tests/integration/persistence/conditional-status.test.ts`.

## Notes
- Of two concurrent writers, exactly one gets the document back. The other gets `null`, and callers must treat `null` as "not in an allowed state, or not found". The function doesn't distinguish the two cases.
- `match` should identify the document (`_id` or `orderId`, plus any scope filter). Any `status` key in `match` would be overridden by the `$in` condition, since the spread comes first.
- The `session` is only passed to Mongoose when it is truthy.
- Because `status` is applied last in `$set`, a `status` key inside `set` can't override `to`.
- The file's header links to `docs/understand/tactical-ddd.md#deciding-and-enforcing-stay-separate` for the design rationale.
