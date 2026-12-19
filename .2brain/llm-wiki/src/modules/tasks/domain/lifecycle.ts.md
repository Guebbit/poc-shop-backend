---
source: src/modules/tasks/domain/lifecycle.ts
source_sha256: a0c446b4ee583dca29bbe28cf60a614893a0f002ce1f68625a6206ce1964957b
context_sha256: e3b2ce63d46917f1e285381ddfb6c2a246465263cde9da2ef7470cd50f49dec2
generated_at: 2026-12-19T12:14:17.212906+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/domain/lifecycle.ts

## Purpose
Defines a task's lifecycle as pure functions. `status` is read-only on the wire and changes only through three "doors" (`resolve`, `markSpam`, `reopen`) and through assignment (`new` <-> `in_progress`). Each door takes the task's facts and returns either the write it owes (a patch) or a refusal. Open statuses are `new` and `in_progress`. Closed statuses are `resolved` and `spam`.

## Key elements
- `TaskFacts`: the inputs a transition reads (`status`, `closedAt`, `respondedAt`, `assigned`, `openKey`, `kind`, optional `link`).
- `TaskPatch`: `{ set, unset }`, the fields to set and the fields to unset.
- `TaskRefusal`: `'already_resolved' | 'already_spam' | 'already_open'`.
- `Transition`: `{ patch } | { refusal }`.
- `DUE_SOON_MS`: 3 days (`3 * DAY_MS`). This is how far ahead of a deadline the single "due soon" reminder is sent. It is also the shortest task life that earns one, so a task opened with less time left than this gets none.
- `OPEN_STATUSES` / `isOpen(status)`: the statuses that still owe work, and a check against them.
- `openKeyOf(kind, link)`: builds the dedup key `kind:type:id`. A system task is allowed one open task per kind and record.
- `initialTaskStatus(suspectedSpam)`: returns `spam` (closed at birth) or `new`.
- `resolve(task, now)`: refuses with `already_resolved` if the task is already resolved. Otherwise it sets `status: resolved` and `resolution: 'staff'`. It keeps any existing `closedAt` and `respondedAt`, or stamps `now` if they are unset. It unsets `openKey`.
- `markSpam(task, now)`: refuses with `already_spam` if the task is already spam. Otherwise it sets `status: spam` and `resolution: 'spam'`, and keeps or stamps `closedAt`. It does not touch `respondedAt`. It unsets `openKey`.
- `reopen(task)`: refuses with `already_open` if the task is open. Otherwise it sets the status to `in_progress` if `assigned`, else `new`. If the task has a `link`, it restores `openKey`. It unsets `closedAt` and `resolution`.
- `clear(now)`: returns a patch for a system close. It sets `status: resolved`, `resolution: 'cleared'` and `closedAt: now`, and unsets `openKey`. It returns a bare `TaskPatch`, not a `Transition`, so it can't refuse.

## Relationships
- Imports `TaskStatus` from `src/types/index.ts` and `DAY_MS` from `src/domain-primitives/time.ts`.
- Its neighbors in `src/modules/tasks` are `src/modules/tasks/domain/actions.ts`, `src/modules/tasks/domain/index.ts`, `src/modules/tasks/presenter.ts`, `src/modules/tasks/repository.ts`, and `src/modules/tasks/services/contact.ts`, `src/modules/tasks/services/read.ts`, `src/modules/tasks/services/system.ts` and `src/modules/tasks/services/workflow.ts`. These are the likely consumers of the transitions, patches, `openKeyOf` and `DUE_SOON_MS`. Only the imports above are visible in this file.
- Tests: `src/modules/tasks/tests/unit/lifecycle.test.ts` and `src/modules/tasks/tests/unit/system-openings.test.ts`, plus `src/modules/account-tasks/tests/unit/openings.test.ts` and `src/modules/shop-tasks/tests/unit/openings.test.ts`.

## Notes
- Closing stamps `closedAt` (the retention clock), `resolution`, and unsets `openKey`. Reopening undoes all three.
- No door touches `dueAt`. The deadline belongs to the situation and does not restart on reopen.
- `resolve` and `markSpam` keep an existing `closedAt`, so moving between the two closed states doesn't reset the retention clock.
- `respondedAt` is stamped only by `resolve`, and only if it is unset.
- `clear` doesn't check status. The caller must apply it only to a task that is still open, so a task staff closed first is never touched. Notes are kept.
- The module doc points to `docs/modules/tasks.md#lifecycle`.
