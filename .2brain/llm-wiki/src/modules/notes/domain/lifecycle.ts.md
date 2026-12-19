---
source: src/modules/notes/domain/lifecycle.ts
source_sha256: 47451946befc585fb3457534e6317319f28a3cd1fdf6e13d052666bcd58f21c3
context_sha256: 3891f963c9421cfe190648e019afb4d96e2ad9ea67559c0fe59ab7e109adcd07
generated_at: 2026-12-19T11:35:55.253568+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/domain/lifecycle.ts

## Purpose
Defines the note lifecycle (draft, published, archived) as pure, I/O-free domain rules. It declares the event table, builds a checked lifecycle from it, and exposes small questions about it. These cover which transitions are allowed, which actions a caller may take, and two related facts: when to stamp `publishedAt` and whether a body fits a length limit.

## Key elements
- `NoteEvent`: the union `'publish' | 'archive' | 'unarchive'`. Each event is named after the endpoint that triggers it (`POST /notes/{id}/<event>`).
- `NOTE_EVENTS`: the `as const` event table (checked with `satisfies`) mapping each event to its `from` statuses and its `to` status:
  - `publish`: draft → published
  - `archive`: draft or published → archived
  - `unarchive`: archived → draft
- `initialNoteStatus`: the starting status for new notes (`draft`), read from the lifecycle.
- `canApply(event, status)`: whether the lifecycle allows the event from that status.
- `statusAfter(event)`: the status the event leaves a note in.
- `noteActionsFor(status, permits)`: builds a `NoteActions` object. Each of `publish`, `archive` and `unarchive` is true only if `permits.update` is true and `canApply` allows it. `update` and `delete` copy the caller's permits.
- `isPublished(status)`: true when the status is `published`, meaning anyone may read the note.
- `shouldStampPublishedAt(nextStatus, alreadyPublishedAt)`: true only when the next status is `published` and no stamp exists yet.
- `fitsBodyLength(body, maximum)`: checks `body.length <= maximum`.

## Relationships
- Uses `defineLifecycle` and the `LifecycleEvent` type from `src/domain-primitives/lifecycle.ts` to build and validate the status machine.
- Imports `NoteStatus` and the `NoteActions` type from `src/types/index.ts`.
- `src/modules/notes/domain/index.ts` is the domain folder's entry point for this file.
- The services in `src/modules/notes/services/crud.ts`, `actions.ts`, `present.ts` and `transition.ts` sit alongside it in the notes module and call into the domain layer. The file itself shows no import from them.
- Unit tests live in `src/modules/notes/tests/unit/domain.test.ts` and `src/modules/notes/tests/unit/lifecycle.property.test.ts`.
- `docs/understand/domain-layer-folder.md` and `docs/understand/tactical-ddd.md` describe the conventions it follows.

## Notes
- The contract carries only the status enum and the `actions` flags, not the transition graph. Each verb endpoint names its "from" statuses.
- A published note is withdrawn by archiving it, and only an archived note can go back to draft.
- `publishedAt` is stamped once. Re-publishing after an archive does not move the original date.
- `fitsBodyLength` takes a deployment-specific ceiling, which may be lower than the contract's.
- `noteActionsFor` leaves the authorization decision (`permits`) to the caller. It only combines that decision with the lifecycle.
