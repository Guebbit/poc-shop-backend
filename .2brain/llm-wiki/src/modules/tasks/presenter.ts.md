---
source: src/modules/tasks/presenter.ts
source_sha256: fc8efcc1518733a855e06457a0f90b04ca2992fc9abcf8a3e393a8ae0f969258
context_sha256: 1164017ea1e7e35edd55ef6c3729c7d2b3ab7a5ebcb8c51e71d4b8cc18766f0d
generated_at: 2026-12-14T14:24:23.962324+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/presenter.ts

## Purpose
Turns a stored task into the wire shape declared in `openapi.yaml`. It takes the stored fields and adds what is computed per reader or per read: `overdue`, `actions`, the assignee's name and the earlier tasks. The staff reads and every door share it.

## Key elements
- `StoredTask`: the contract's `Task` without `actions`, `overdue`, `assigneeName` and `earlierTasks`.
- `TaskView`: what a reader adds to a stored task. It holds `actions` (`TaskActionFlags`) and optional `assigneeName` and `earlierTasks` (`TaskRef[]`).
- `storedTaskOf(document)`: calls `document.toJSON()` and casts the result to `StoredTask`. The model's JSON transform maps `_id` to `id`, converts dates to ISO strings and drops the dedup key.
- `withView(stored, view, now = new Date())`: returns a full `Task`.
  - `overdue` is computed at read time. It is true when the status is open (`isOpen`) and `dueAt` is before `now`.
  - `assigneeName` and `earlierTasks` are included only when defined.
- `presentTask(document, view)`: `storedTaskOf` followed by `withView`.
- `presentTaskListItem(task)`: builds a `TaskListItem` for the staff inbox from an already-viewed `Task`.
  - It copies the fields the inbox renders and replaces `message` with `messagePreview`.
  - Optional fields are included only when present.
  - It omits the full message, the notes and the sender's account. Those belong to the audited detail read.
- `previewOf` (private) and `PREVIEW_LENGTH` (160): truncate the message by grapheme cluster using `Intl.Segmenter`. A truncated preview ends in `…` and is 160 characters in total.

## Relationships
- `src/modules/tasks/domain/index.ts`: supplies `isOpen`, used for the overdue calculation, and the `TaskActionFlags` type used for the `actions` field of `TaskView`.
- `src/modules/tasks/model.ts`: supplies the `TaskDocument` type that `storedTaskOf` and `presentTask` accept.
- `src/types/index.ts`: supplies the contract types `Task`, `TaskListItem` and `TaskRef` (imported as `@types`).
- The other neighbors (`src/modules/tasks/domain/actions.ts`, `src/modules/tasks/domain/lifecycle.ts`, `src/modules/tasks/repository.ts`, `src/modules/tasks/services/read.ts`, `src/modules/tasks/services/workflow.ts`, `src/modules/tasks/views.ts`) are not imported here. The header says the staff reads and every door use this file's output. The code does not show which of these files call it.

## Notes
- `overdue` is never stored. It is derived on each presentation, so no sweep has to keep it true.
- The `toJSON() as StoredTask` cast relies on the model's transform. The comment says `serialize.ts` and the contract tests check the rest.
- `presentTaskListItem` takes a `Task` that already has its view. Run `withView` or `presentTask` first.
- The `now` parameter of `withView` can be passed in, which makes the overdue check testable.
