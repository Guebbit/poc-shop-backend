---
source: src/modules/tasks/domain/system.ts
source_sha256: 448cb5e9e4ecba83b73af55979c9a4393ef6f0ae8a32afdcb72f07842c698807
context_sha256: f93f0be047a0d2374cd2d4914210bba961e2678256d095265eecd2e4dbaa5e89
generated_at: 2026-12-19T12:14:27.851431+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/domain/system.ts

## Purpose
Defines the pure-data shape of what a system task starts with. A producer's event goes in, and the task's first facts come out: the kind, the record it concerns, the permission set that works it, the staff-facing text and the due date. The dedup key and the database write are handled elsewhere.

## Key elements
- `SystemOpening` (interface, the only export) is the first facts of a system task:
  - `kind: TaskKind`: the situation.
  - `routeSet: PermissionSetName`: the permission set that works the task. Its holders are the staff who hear of it.
  - `link: { type: TaskLinkType; id: string }`: the record the task is about.
  - `work?`: an opaque path to the staff screen that does the work, relative to the staff frontend's locale (for example `orders/<id>`).
  - `subjectId?`: the account the task is about, if any. The export and erasure follow it.
  - `subject`: the inbox line.
  - `message`: the task body.
  - `dueAt: Date`: when the task is overdue.
  - `noDueSoon?: true`: for tasks that wait on someone else for weeks. It suppresses the "due soon" reminder.

## Relationships
- It imports `PermissionSetName` from `@api/permission-vocabulary` and `TaskKind` and `TaskLinkType` from `@types` (`src/types/index.ts`).
- `src/modules/tasks/domain/index.ts` sits beside it in the domain folder, and `src/modules/tasks/services/system.ts` is the matching service file. The service side takes these openings (via `taskService`) and does the dedup and write.
- `src/modules/shop-tasks` supplies its own `SystemOpening` values for the kinds it adds. Its test `src/modules/shop-tasks/tests/unit/openings.test.ts` is a neighbor.
- `src/modules/tasks/tests/unit/system-openings.test.ts` and `src/modules/tasks/tests/integration/system-sources.test.ts` are the neighboring tests in the tasks module.

## Notes
- Each opener names its own `routeSet`, so there is no central table mapping kinds to jurisdiction. A module that adds kinds hands its own `SystemOpening` to `taskService`.
- Task texts are English and carry ids only, with no names or addresses. They land in the inbox of every staff member who holds the set, and the linked record holds the rest.
- `work` is deliberately opaque here. Only the opener knows its screens.
