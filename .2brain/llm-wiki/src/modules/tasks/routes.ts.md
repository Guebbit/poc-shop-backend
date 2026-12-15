---
source: src/modules/tasks/routes.ts
source_sha256: 66cc7dcebeb14120a3c0dec1be74bf5cf1defb895671c7e984016273b6efc923
context_sha256: 4e19472dd2fadde5da888710125f7af95d542f31059815dac79415f699d98f39
generated_at: 2026-12-14T14:25:16.932431+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/routes.ts

## Purpose
Route table for the tasks module. It exposes one public route, the visitor contact form. Every other route is the operator's view of submitted tasks, mounted behind a single `router.use(getAuth, isAuthOrCredential)` gate. Each admin route states the one permission its action needs.

## Key elements
- `router` — the exported Express `Router` for tasks endpoints.
- `POST /` — public contact form. Middleware chain: `contactLimiters`, `getAuth`, `humanChallengeGate`, `idempotencyKey`, `postTask`.
- `router.use(getAuth, isAuthOrCredential)` — the admin gate. It applies to everything declared after it.
- `POST /search` — the DTO form of the list, which carries filters in the body. Requires `read` on `Task`, uses `noStore`, calls `getTasks`.
- `GET /` — list. Requires `read` on `Task`, uses `privateNoCache`, calls `getTasks`.
- `GET /summary` — badge counts. Requires `read`, uses `noStore`, calls `getTaskSummary`.
- `GET /:id` — single task. Requires `read`, uses `privateNoCache`, calls `getTaskById`.
- `POST /:id/resolve`, `/mark-spam`, `/reopen` — status "doors", one action each, no body. Require `update` and use `noStore`. Handled by `postTaskResolve`, `postTaskMarkSpam` and `postTaskReopen`.
- `POST /:id/assign`, `/unassign` — assignment actions. Require `update` and use `noStore`. Handled by `postTaskAssign` and `postTaskUnassign`.
- `POST /:id/notes` — appends to the staff thread. Requires `update`, then `idempotencyKey`, then `noStore`, then `postTaskNote`.
- `DELETE /:id` — requires `delete` on `Task`, calls `deleteTask`.

## Relationships
- `@kernel/middlewares/authorizations` supplies `getAuth`, `isAuthOrCredential` and `requirePermission`.
- `./controllers/*` supplies the handlers: `post-task`, `get-tasks`, `get-task`, `get-task-summary`, `post-task-doors`, `post-task-assign`, `post-task-unassign`, `post-task-note` and `delete-task`.
- `@infrastructure/http/middlewares/cache` supplies `noStore` and `privateNoCache`.
- `@infrastructure/http/middlewares/human-challenge` supplies `humanChallengeGate` for the public form.
- `@infrastructure/http/middlewares/idempotency` supplies `idempotencyKey` for the contact form and for notes.
- `./rate-limits` supplies `contactLimiters` for the public form.

## Notes
- **The gate is positional.** `router.use(getAuth, isAuthOrCredential)` only guards routes declared below it. A route added in the wrong half becomes public or admin-only purely by its position. The file points to `tests/cross-cutting/authenticated-controllers.test.ts` as catching a misplaced route that also reads the caller.
- **Order on the public route:**
  - `contactLimiters` comes first so a spent budget doesn't cost a database write. Its three dimensions are address, submitted email and address block, and none skip successful requests.
  - `getAuth` comes before `humanChallengeGate`, so a stale sign-in is refused with 401 before the single-use antibot token is spent.
  - `humanChallengeGate` is off by default, controlled by `NODE_ANTIBOT_PROVIDER`.
- **Static paths must stay above `/:id`.** `/search` and `/summary` are declared before `/:id`, so they are never read as ids.
- **Cache policy:**
  - Lists and single reads use `privateNoCache`, so the browser may keep a copy but revalidates every time.
  - POSTs use `noStore`.
  - The staff queue is never held in a shared Redis cache (RFC 9111 §3.5).
- **No PATCH.** The status field is read-only and changes only through the action routes.
- **Repeat assignment.** Repeating an assign finds the state already reached and answers 409.
- **Idempotency on notes.** `idempotencyKey` sits after the permission check, because notes can't be deleted and a retry must replay rather than append twice.
- **No `noStore` on `DELETE /:id`.** Unlike the other write routes, it has no cache middleware.
- **Docs.** The file references `docs/modules/tasks.md`, `docs/understand/security.md` and `docs/understand/write-methods.md`.
