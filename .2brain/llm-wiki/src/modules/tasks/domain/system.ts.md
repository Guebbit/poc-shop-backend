---
source: src/modules/tasks/domain/system.ts
source_sha256: 6c55466d3046ce166160883bf47b5df79dd8739153cc95da13a865740b60a37f
context_sha256: ae9af792192f56780ddc8fafed8a3e58b36e7f8fe9cc61cd729a421d2d794e9f
generated_at: 2026-12-14T14:22:36.658185+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/domain/system.ts

## Purpose
Defines, as pure data, what each system-owned situation opens as a task: the kind, the record it concerns, the permission set that works it, the staff-facing text, and the due date. A producer's event goes in and a task's first facts come out. The dedup key and the database write belong to other files. Each opener names its own route set, so this file needs no jurisdiction table of kinds.

## Key elements
- `SystemOpening` (interface): the first facts of a system task.
  - `kind`: a `TaskKind`.
  - `routeSet`: the `PermissionSetName` that works it. Its holders are who hear of it.
  - `link`: `{ type: TaskLinkType; id }`, the record it is about.
  - `work?`: the staff-screen path under the frontend's locale (e.g. `orders/<id>`). It is opaque here.
  - `subjectId?`: the account concerned, which the export and erasure follow.
  - `subject`: the inbox line.
  - `message`: the task body.
  - `dueAt`: the overdue date.
  - `noDueSoon?: true`: suppresses the "due soon" reminder for tasks that wait weeks on someone else.
- `exportFailedOpening(failure, now)`: builds the opening for a failed data export.
  - It uses kind `TaskKind.export_failed`, route set `'UserErasure'`, and a link of type `TaskLinkType.export` with the `exportId`.
  - It sets `subjectId` to `userId` and uses the subject "Data export failed".
  - The message says the person is owed their file within a month.
  - `dueAt` is `now` plus 72 hours.
- `REVIEW_WINDOW_MS` (private): 72 × `HOUR_MS`, the time a person has to look at a failed export.

## Relationships
- `src/domain-primitives/time.ts`: provides `HOUR_MS`, used for the review window.
- `src/types/index.ts`: provides `TaskKind` and `TaskLinkType`.
- `src/modules/tasks/services/system.ts`: the service side. Per the module doc, `taskService` receives `SystemOpening` objects, including those from other modules.
- `src/modules/shop-tasks/tests/unit/openings.test.ts`: a related test. Per the module doc, `shop-tasks` adds its own kinds and supplies its own `SystemOpening`.
- `src/modules/tasks/domain/index.ts`: sits next to this file in the domain layer.
- Tests: `src/modules/tasks/tests/unit/system-openings.test.ts`, `src/modules/tasks/tests/unit/routing.test.ts` and `src/modules/tasks/tests/integration/system-sources.test.ts` are related tests.

## Notes
- The `PermissionSetName` import comes from `@api/permission-vocabulary` and is type-only.
- Texts are English and carry ids only, never a name or an address. They land in the inbox of every staff member who holds the set, and the linked record has the rest.
- `now` is passed in as a parameter (the clock), which keeps openers pure.
