---
source: src/modules/tasks/tests/unit/lifecycle.test.ts
source_sha256: edd4c3bbf1c97a75642da0133266d9769f44046834fa643fec93ff9b9d7acb50
context_sha256: da8a44cbe2d9fcb9682b46973fa41230f5a07f5a6b0cac155173b173069c9878
generated_at: 2026-12-14T14:31:01.781826+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/lifecycle.test.ts

## Purpose
Unit tests for the task lifecycle in `src/modules/tasks/domain/lifecycle.ts`. The tests are pure, with no mocks and no database. They cover which status transitions are allowed, which timestamps and fields each transition sets or clears, and how the dedup key is built.

## Key elements
- `NOW` / `EARLIER`: fixed dates (2030-05-01 and 2030-04-01) used as the "current" time and as a previously stamped time.
- `facts(overrides)`: builds a `TaskFacts` object. Defaults are `status: new`, `assigned: false`, `kind: 'contact'`.
- `initialTaskStatus`: `true` (suspected spam) gives `spam`. `false` gives `new`.
- `isOpen`: `new` and `in_progress` are open. `resolved` and `spam` are not.
- `resolve`:
  - Allowed from `new`, `in_progress` and `spam`.
  - Returns a patch that sets `status: resolved`, `resolution: 'staff'`, `closedAt` and `respondedAt`, and unsets `openKey`.
  - Keeps an existing `closedAt` and `respondedAt` rather than overwriting them.
  - Refuses an already-resolved task with `already_resolved`.
- `markSpam`:
  - Allowed from `new`, `in_progress` and `resolved`.
  - Sets `status: spam`, `resolution: 'spam'` and `closedAt`, with no `respondedAt`, and unsets `openKey`.
  - Refuses an already-spam task with `already_spam`.
- `reopen` (called with the task facts only, no timestamp argument):
  - Goes to `new` when the task has no assignee and to `in_progress` when it has one.
  - Unsets `closedAt` and `resolution`.
  - Sets `openKey` only for tasks with a `link`, not for plain visitor messages.
  - Refuses an open task with `already_open`.
- `openKeyOf`: builds `kind:linkType:linkId`, for example `export_failed:export:e9`.

## Relationships
- Imports `initialTaskStatus`, `isOpen`, `markSpam`, `openKeyOf`, `reopen`, `resolve` and the `TaskFacts` type from `src/modules/tasks/domain/index.ts`, which re-exports the implementation in `src/modules/tasks/domain/lifecycle.ts`.
- Imports the `TaskStatus` enum from `@types`, which maps to `src/types/index.ts`.
- `src/modules/shop-tasks/module.ts` is a graph neighbor, but this test does not reference it directly.

## Notes
- Decisions are plain results of the form `{ patch: { set, unset } }` or `{ refusal: '<reason>' }`. They are never thrown errors.
- Reopening clears `closedAt` and `resolution`, and the test describes this as stopping the retention clock.
