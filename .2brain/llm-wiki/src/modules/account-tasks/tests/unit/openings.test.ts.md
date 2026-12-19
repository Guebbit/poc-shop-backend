---
source: src/modules/account-tasks/tests/unit/openings.test.ts
source_sha256: fde45f6fbecc816bf47e7b5bdf58db9e1b871f022a49dcddb7a669354c0df637
context_sha256: 62b9d84ea6e327891bfe70711bc0193a6719d4455f374fd4da30dc0198f96883
generated_at: 2026-12-19T11:11:51.059290+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/tests/unit/openings.test.ts

## Purpose
Unit tests for `exportFailedOpening`, the domain function in `src/modules/account-tasks/domain/openings.ts` that builds the task opened when a user's data export fails. The tests are pure: no mocks and no database. The opening is judged at a fixed instant (`NOW` = 2030-05-01T10:00:00Z).

## Key elements
- **`NOW`**: fixed `Date` passed to `exportFailedOpening` so results are deterministic.
- **`describe('exportFailedOpening')`**: builds one opening with `{ userId: 'u1' }` and checks four behaviors:
  - **Shape and key**: `kind` is `TaskKind.export_failed`, `link` is `{ type: TaskLinkType.user, id: 'u1' }`, and `subjectId` is `'u1'`. `openKeyOf(kind, link)` returns `'export_failed:user:u1'`.
  - **Due date**: `dueAt` is exactly 72 hours after `NOW`.
  - **No PII**: `message` contains no `@`, so it carries ids only and no address or name.
  - **Routing**: `routeSet` is `'UserErasure'`. That set exists in `PERMISSION_SETS`, has at least one rule, and every rule is held by the `admin` role (via `permissionsOfRole('admin')`).

## Relationships
- **`src/modules/account-tasks/domain/index.ts`**: imported as `../../domain`. It supplies `exportFailedOpening`, the code under test, which is implemented in `src/modules/account-tasks/domain/openings.ts`.
- **`src/modules/tasks/index.ts`**: imported as `@modules/tasks`. It supplies `openKeyOf`, which builds the dedupe key.
- **`src/modules/tasks/domain/lifecycle.ts`**: part of the tasks module behind `@modules/tasks`. The test does not import it directly.
- **`src/kernel/permissions.ts`**: supplies `PERMISSION_SETS` and `permissionsOfRole`. They are used to check that the route set is declared and held by an admin.
- **`src/types/index.ts`**: imported as `@types`. It supplies the `TaskKind` and `TaskLinkType` enums.

## Notes
- The routing test ties the opening to the permission model. If `UserErasure` is renamed, emptied, or contains rules `admin` lacks, the test fails.
