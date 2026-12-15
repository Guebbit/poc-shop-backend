---
source: src/modules/notes/domain/lifecycle.ts
source_sha256: 47451946befc585fb3457534e6317319f28a3cd1fdf6e13d052666bcd58f21c3
context_sha256: 999e7d08c2e9e6ef3d8e1881945a87353532db425d0c16baafad0eaadbf91b30
generated_at: 2026-12-14T12:59:24.184359+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/domain/lifecycle.ts

## Purpose
Defines the note lifecycle (draft, published, archived) as pure, I/O-free domain rules. It declares the events a note can undergo, the status each leads to, and small derived predicates: what a caller may do, whether a note is public, and whether to stamp `publishedAt`. The file builds on the generic `defineLifecycle` primitive.

## Key elements
- `NoteEvent`: union type `'publish' | 'archive' | 'unarchive'`. Each event is named after its endpoint, `POST /notes/{id}/<event>`.
- `NOTE_EVENTS`: the `as const` event table of `from` statuses and a `to` status per event.
  - `publish`: draft → published.
  - `archive`: draft or published → archived.
  - `unarchive`: archived → draft.
- `initialNoteStatus`: the status of a new note, which is `draft`. It is read from the built lifecycle.
- `canApply(event, status)`: whether the event is allowed from that status.
- `statusAfter(event)`: the status the event leaves a note in.
- `noteActionsFor(status, permits)`: builds a `NoteActions` object. Each of `publish`, `archive` and `unarchive` is true only if `permits.update` is true and the lifecycle allows the event from `status`. `update` and `delete` are copied from `permits`.
- `isPublished(status)`: true when the status is `published`. The doc comment ties this to anyone being able to read a note.
- `shouldStampPublishedAt(nextStatus, alreadyPublishedAt)`: true only when the next status is `published` and no stamp exists yet.
- `fitsBodyLength(body, maximum)`: true when `body.length <= maximum`, for a deployment-specific limit that may be below the contract's.

## Relationships
- `src/domain-primitives/lifecycle.ts`: supplies `defineLifecycle` and the `LifecycleEvent` type. The table is validated once at module load and exposes `initial`, `allows` and `toOf`.
- `src/types/index.ts`: supplies `NoteStatus` and the `NoteActions` type.
- `src/modules/notes/domain/index.ts`: the domain barrel for the module.
- `src/modules/notes/services/` (`actions.ts`, `crud.ts`, `present.ts`, `transition.ts`): service-layer neighbors in the dependency graph that use these rules. Their exact usage isn't visible in this file.
- `src/modules/notes/tests/unit/domain.test.ts` and `lifecycle.property.test.ts`: unit and property tests for this module's domain logic.

## Notes
- Withdrawing a published note is done by archiving it. Only an archived note can return to draft, via `unarchive`, so there is no published → draft move.
- `noteActionsFor` takes the `update` key as the permission for all three lifecycle moves. The lifecycle decides which moves exist, and the caller's permission decides whether they may make them.
- `shouldStampPublishedAt` keeps the original publish date when a note is re-published after being archived.
- The contract carries the status enum and the `actions` flags, never the transition graph. The graph lives only in `NOTE_EVENTS`.
