---
source: src/modules/tasks/services/remove.ts
source_sha256: 6f96f72022c1b0edac16d1299a5e25cf23fefab96c6b2d417b56a2d458b4d16c
context_sha256: dcba11dc88474f12cc0b8384541749c8b340585472433f39c90321f56963d2cc
generated_at: 2026-12-14T14:26:31.265339+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/remove.ts

## Purpose
Implements the staff-side delete for tasks. It loads a task, checks that the caller may see and delete it, permanently removes it, and records an audit entry on success.

## Key elements
- `removeById(id, context)` is the only export. It returns `Promise<ResponseSuccess<undefined> | ResponseReject>`.
  - It looks the task up through the task repository by id.
  - It returns a 404 (`generic.error-item-gone`) if the task doesn't exist or `inJurisdiction(context.caller, task)` fails.
  - It returns a 403 (`generic.error-forbidden`) if `mayDelete(context.caller, task)` fails.
  - Otherwise it deletes the task through the repository, calls `recordAudit` with the `ADMIN_TASK_DELETED` action, and returns `generateSuccess(undefined)`.

## Relationships
- `../repository`: the task repository provides the lookup by id and the removal.
- `../access`: `inJurisdiction` (visibility, gives 404) and `mayDelete` (permission, gives 403).
- `../audit`: supplies the tasks audit actions, including the `ADMIN_TASK_DELETED` action used here.
- `@infrastructure/observability/audit`: `recordAudit` writes the audit row with `outcome: 'success'`, `targetType: 'task'` and `targetId: id`.
- `@infrastructure/http/response`: `generateReject`, `generateSuccess` and the `ResponseSuccess`/`ResponseReject` types.
- `@infrastructure/i18n`: `t()` translates the error messages.
- `@types`: the `CallerContext` type for the `context` argument.

## Notes
- The jurisdiction check runs before the permission check. A caller who can't see a task gets a 404 and never learns it exists. A 403 is returned only when the caller can see the task but not delete it.
- The delete is permanent. The module has no soft-delete tier, so there is no `hardDelete` flag, unlike `orders`' `removeById`.
- The audit entry is recorded only on success. Rejections (404/403) are not audited here.
- The doc comment says deletion needs `delete:Task` and, for a system task, its route set. This file doesn't check those itself, so `mayDelete` presumably does.
