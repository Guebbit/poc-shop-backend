---
source: src/modules/notes/services/transition.ts
source_sha256: 8d4240ecc8718bab279689355ca71432b1c26b7e385ae3791fdc294d0e36fec0
context_sha256: 99f0589063468c00982e25596818b301471b67f2c1b1c4e78f8f783ede985506
generated_at: 2026-12-14T13:04:05.793743+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/transition.ts

## Purpose
Implements the note lifecycle "action doors": moving a note between `draft`, `published` and `archived`, with one service function per event (`publish`, `archive`, `unarchive`). Each door decides with the domain rules, enforces with a conditional write so only one of two racing requests wins, and runs side effects only for the winner. The file is a template for modules with a lifecycle beyond create, edit and delete.

## Key elements
- `publishById(id, context)`: applies the `publish` event to a draft note.
- `archiveById(id, context)`: applies the `archive` event to a draft or published note.
- `unarchiveById(id, context)`: applies the `unarchive` event, returning an archived note to draft.
- `applyEvent` (private): the shared flow.
  1. Load the note with the repository's `findScoped`, filtered by `accessibleFilterFor(caller, 'Note', 'update')`.
  2. Return 404 if the note is not found.
  3. Return 409 if `canApply(event, from)` is false.
  4. Compute the target status with `statusAfter`.
  5. Write with `writeMove`.
  6. Return 409 if the write lost the race.
  7. Record an audit entry.
  8. Return 200 with `presentForCaller(saved, context)`.
- `writeMove` (private): writes through the repository's `moveFrom(id, note.status, fields[, session])`, conditional on the status that was read. `publishedAt` is stamped via `shouldStampPublishedAt`. A move into `published` runs inside `announceInTransaction`, which writes the `NOTE_PUBLISHED` outbox event (`noteId`, `userId`, `title`) in the same transaction. After a successful publish it calls `analysePublished`.
- `analysePublished` (private): emits the notes module's `NOTE_PUBLISHED` analytics event with `note_id`.
- `REFUSALS` / `notAllowed` (private): map each event to its 409 error code (`NOTE_NOT_PUBLISHABLE`, `NOTE_NOT_ARCHIVABLE`, `NOTE_NOT_UNARCHIVABLE`) and i18n message key. The response details carry the current `status`.
- `TransitionResult` (private type): `ResponseSuccess<Note> | ResponseReject`.

## Relationships
- **Domain** (`../domain`): `canApply`, `statusAfter`, `isPublished`, `shouldStampPublishedAt` and the `NoteEvent` type supply the lifecycle rules.
- **Repository / model** (`../repository`, `../model`): the note repository's `findScoped` and `moveFrom`, and the `NoteDocument` type.
- **Access** (`@kernel/access/query`): `accessibleFilterFor` scopes the lookup to notes the caller may update.
- **Outbox** (`@kernel/outbox`, `../events`): `announceInTransaction` with `NOTE_PUBLISHED`.
- **Observability**: `recordAudit` (from `@infrastructure/observability/audit`) is called with the notes module's `NOTE_STATUS_CHANGED` audit action, from `../audit`. `emitAnalyticsEvent` and `buildAnalyticsBase` (from `@infrastructure/observability/analytics`) are used with the notes module's `NOTE_PUBLISHED` analytics event, from `../analytics`.
- **HTTP / i18n**: `generateReject` and `generateSuccess` (from `@infrastructure/http/response`) build the responses, and `t` (from `@infrastructure/i18n`) localises the messages.
- **Presentation** (`./present`): `presentForCaller` shapes the returned note.

## Notes
- Visibility is checked before legality. A note the caller cannot edit returns 404, which reveals nothing about it.
- There is no `If-Match`. Concurrency is handled by the status-conditional write, so a lost race returns the same 409 as an illegal move.
- Only publishing writes an outbox row and emits analytics. Archive and unarchive do neither, but all three record an audit entry with `{ event, from, to }`.
- `publishedAt` is stamped only when `shouldStampPublishedAt` says so. Otherwise the existing value is kept.
- The module header points to `orders` (`src/modules/orders/services/override.ts`) for a step-up-gated door, and to `docs/understand/outbox.md#using-it`.
