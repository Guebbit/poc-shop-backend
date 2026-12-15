---
source: src/modules/notes/services/actions.ts
source_sha256: 4e7ef471bacf82fb2a29b2a343d3c9920bfca602799e8abaf7c12d4c4b5ebd12
context_sha256: 5ffa6a4eb68c151a2253918d14085a33f45593d0d2a3ecff0a313290a0535174
generated_at: 2026-12-14T13:02:36.508635+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/actions.ts

## Purpose
Computes, per note row, what the caller may do to it (`NoteActions`), so clients don't re-derive permissions themselves. It asks the kernel which of the `update`/`delete` keys (as stated in `authorization.yaml`, own rows or all) the caller holds on each row, then lets the domain layer add the note lifecycle's moves.

## Key elements
- `actionsForRows(context)`: takes a `CallerContext` and returns a function `(row: ActionRow) => NoteActions`. The ability is built once via `permitsOnRows(context.caller, 'Note', ['update', 'delete'])`, then reused for every row, so a page of rows costs one ability.
- `ActionRow` (internal interface): the slice of a row that is read. `userId` is the owner, compared to the caller by own-rows conditions. `status` is the `NoteStatus` lifecycle state.

## Relationships
- `@kernel/ability` (`src/kernel/ability.ts`): provides `permitsOnRows`, which does the per-row permission check for `Note` on `update` and `delete`.
- `../domain` (`src/modules/notes/domain/index.ts`): provides `noteActionsFor(status, permits)`, which combines the row's status with the permission result to produce `NoteActions`. The lifecycle logic is in `src/modules/notes/domain/lifecycle.ts`.
- `@types` (`src/types/auth-context.ts`, `src/types/index.ts`): supply the `CallerContext`, `NoteActions` and `NoteStatus` types.

## Notes
- The module doc says to delete this file if the module has nothing a client must grey out per row.
- Permissions are evaluated with only `{ userId: row.userId }` as the row condition input.
