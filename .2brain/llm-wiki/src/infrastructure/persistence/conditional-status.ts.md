---
source: src/infrastructure/persistence/conditional-status.ts
source_sha256: ed8f2ab8cbd50e38a1b969d3116ddd17ad5c65711fe98f712a84bb9eef7ac31e
context_sha256: 487805657cf08b38c9ce92f49a3bfa14ce69dcdc6b495840ade60cebb559c9b1
generated_at: 2026-12-14T11:11:22.116743+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/conditional-status.ts

## Purpose
Provides the single shared atomic "move to status X only if currently in one of Y" write used by module lifecycles. The status condition is placed in the query filter rather than checked by a prior read, so concurrent writers can't both succeed (avoiding, for example, a double-ship or double-refund).

## Key elements
- `ConditionalStatusOptions` — optional extras for the write:
  - `set`: additional fields (e.g. `paidAt`, `committedAt`) written in the same statement as the status change.
  - `session`: a Mongoose `ClientSession` that joins the write to the caller's transaction (so an outbox row can ride with it).
- `updateStatusIfIn(model, match, from, to, options?)` — runs `findOneAndUpdate` with filter `{ ...match, status: { $in: from } }` and update `{ $set: { ...set, status: to } }`, using `returnDocument: 'after'`. Returns the updated hydrated document, or `null` if no document matched or its status wasn't in `from`.

## Relationships
- Used by the repositories of the delivery, inventory, notes, orders, payments, returns, and tasks modules (`src/modules/delivery/repository.ts`, `src/modules/inventory/repository.ts`, `src/modules/notes/repository.ts`, `src/modules/orders/repository.ts`, `src/modules/payments/repository.ts`, `src/modules/returns/repository.ts`, `src/modules/tasks/repository.ts`) for their status transitions.
- Covered by `tests/integration/persistence/conditional-status.test.ts`.

## Notes
- Callers should treat a `null` result as "the move did not happen" (lost race, wrong starting status, or no match); it does not distinguish between these.
- `status` is applied last in `$set`, so a `status` key inside `set` would be overridden by `to`.
- `session` is only passed to Mongoose when truthy.
- Design rationale is referenced in `docs/understand/tactical-ddd.md#deciding-and-enforcing-stay-separate`.
