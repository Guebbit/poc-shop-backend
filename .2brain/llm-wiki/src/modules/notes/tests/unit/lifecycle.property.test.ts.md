---
source: src/modules/notes/tests/unit/lifecycle.property.test.ts
source_sha256: 2b15dd91b6c772441c31fc9cb070117760b627579ff95c6dad5ec250c9767e18
context_sha256: 7a3614ae3900c3dbd2ca8a360fdc9750f0c1180673332ffd06d20dfa12979dfe
generated_at: 2026-12-14T13:06:39.011935+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/lifecycle.property.test.ts

## Purpose
Property-based tests (fast-check) for the note lifecycle in `src/modules/notes/domain/lifecycle.ts`. The lifecycle's event table is private, so the tests check only what callers see, through `canApply` and `noteActionsFor`. They pin invariants that clients rely on: an offered event is always legal, no event leaves the note in the same status, and a caller who can't edit is offered nothing.

## Key elements
- `RUN`: shared fast-check options. It uses a fixed seed (`20_261_022`), `numRuns` from `PROPERTY_RUNS`, and `endOnFailure: true`. The file's comment says a counterexample found should be written back as an ordinary `it()`.
- `EVENTS`: the list of lifecycle events: `publish`, `archive`, `unarchive`.
- `anyStatus()`: an arbitrary that picks any value of `NoteStatus`.
- `anyPermits()`: an arbitrary record of `{ update: boolean, delete: boolean }`.
- The `describe` block holds five properties:
  - Every event that `noteActionsFor` opens satisfies `canApply(event, status)`.
  - No opened event has `statusAfter(event) === status`.
  - With `update: false`, `publish`, `archive` and `unarchive` are all `false`, whatever `delete` is.
  - With `update: true`, each event's action equals `canApply(event, status)`.
  - `actions.update` and `actions.delete` echo the input permits unchanged.

## Relationships
- `src/modules/notes/domain/index.ts`: source of `canApply`, `noteActionsFor`, `statusAfter` and the `NoteEvent` type. These are the functions under test.
- `src/modules/notes/domain/lifecycle.ts`: the module under test, per the file's header comment. The test file does not import it directly.
- `src/types/index.ts`: provides the `NoteStatus` enum, imported as `@types`. It is used to generate statuses.
- `tests/support/knobs.ts`: provides `PROPERTY_RUNS`, imported as `@tests/knobs`. It sets the run count, which the `TEST_PROPERTY_RUNS` setting controls.

## Notes
- The seed is fixed, so runs are reproducible. Change `RUN` in one place to adjust it for the whole file.
- `statusAfter` takes only the event, with no status argument. The "stays put" check compares its result to the current status.
