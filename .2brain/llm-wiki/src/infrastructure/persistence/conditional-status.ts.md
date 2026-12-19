---
source: src/infrastructure/persistence/conditional-status.ts
source_sha256: ed8f2ab8cbd50e38a1b969d3116ddd17ad5c65711fe98f712a84bb9eef7ac31e
context_sha256: 487805657cf08b38c9ce92f49a3bfa14ce69dcdc6b495840ade60cebb559c9b1
generated_at: 2026-12-19T11:04:07.763813+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/conditional-status.ts

## Purpose
Provides the single shared atomic "move to status Y only if currently in X" write used by every module's lifecycle. The status condition is placed in the query filter of one `findOneAndUpdate`, never in a prior read. This prevents racing writers from both succeeding, which would cause a double-ship or double-refund.

## Key elements
- **`ConditionalStatusOptions`**: optional extras for the write.
  - `set`: other fields (e.g. `paidAt`, `committedAt`) written in the same statement as the status change.
  - `session`: a Mongoose `ClientSession`, so the write joins the caller's transaction (for example, so an outbox row commits with it).
- **`updateStatusIfIn(model, match, from, to, options?)`**: runs `findOneAndUpdate` with the filter `{ ...match, status: { $in: from } }` and the update `{ $set: { ...set, status: to } }`.
  - `match` selects the document, e.g. by `_id` or `orderId`, plus any scope filter.
  - It returns the updated document (`returnDocument: 'after'`), or `null` if the document wasn't matched or wasn't in one of the `from` statuses.

## Relationships
- Used by the repositories for status transitions: `src/modules/delivery/repository.ts`, `src/modules/inventory/repository.ts`, `src/modules/notes/repository.ts`, `src/modules/orders/repository.ts`, `src/modules/payments/repository.ts`, `src/modules/returns/repository.ts` and `src/modules/tasks/repository.ts`.
- `tests/integration/persistence/conditional-status.test.ts` covers it at the integration level.

## Notes
- A `null` result means "not in an allowed source state, or no match". Callers cannot tell these two cases apart from the return value alone.
- `status` is spread last in `$set`, so a `status` key in `set` cannot override `to`.
- `status` is applied after `match` in the filter, so a `status` key in `match` is overwritten by the `$in` condition.
- `session` is only passed to Mongoose when truthy.
- The module docs point to `docs/understand/tactical-ddd.md#deciding-and-enforcing-stay-separate`.
