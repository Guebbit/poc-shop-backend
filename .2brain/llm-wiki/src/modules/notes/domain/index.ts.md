---
source: src/modules/notes/domain/index.ts
source_sha256: 06a53fcf17bd7ba950ebcb91d096791038f317d0d64b2d569a39a2a8cb78db94
context_sha256: b65348dc1d51f236b313bf63c5dc2b2ee3b98e69ba883bda3fb4d0ac6ed0641d
generated_at: 2026-12-14T12:59:16.414109+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/domain/index.ts

## Purpose
Barrel file for the notes module's domain layer. The layer holds pure rules only. Lint guarantees it is free of Express, Mongoose and every tier. This file re-exports the public surface of `./lifecycle`: the status lifecycle and the two small facts that hang off it. Consumers import from `domain` and not from the internal file.

## Key elements
Everything is re-exported from `./lifecycle`. The file defines no logic of its own.
- `canApply` – lifecycle rule check for applying an event.
- `NOTE_EVENTS` – the closed vocabulary of note events.
- `NoteEvent` (type) – the event type.
- `noteActionsFor` – the actions available for a note.
- `statusAfter` – the status that results from an event.
- `initialNoteStatus` – the starting status of a note.
- `isPublished` – published-status predicate.
- `shouldStampPublishedAt` – decides whether a published timestamp should be stamped.
- `fitsBodyLength` – body-length rule.

The descriptions above are inferred from the export names. The implementations are in the lifecycle file.

## Relationships
- `src/modules/notes/domain/lifecycle.ts` is the only source of the re-exported symbols.
- `src/modules/notes/services/actions.ts`, `src/modules/notes/services/crud.ts`, `src/modules/notes/services/present.ts` and `src/modules/notes/services/transition.ts`, plus the module's `src/modules/notes/index.ts`, are graph neighbors that depend on this domain surface.
- `src/modules/notes/tests/unit/domain.test.ts` and `src/modules/notes/tests/unit/lifecycle.property.test.ts` are unit and property tests of the lifecycle rules exposed here.

## Notes
- To expose a new domain rule, export it here as well as in the lifecycle file.
- Background: `docs/understand/domain-layer.md#_1-the-folder`.
