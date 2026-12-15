---
source: src/modules/users/controllers/post-user-role.ts
source_sha256: 98fb712e34903fb6148638a68a34a00bc29516eda42cc67aa88c67e2c807d194
context_sha256: f67f5c6c9b18747865f6cec8dd2513cb15e80ac925db799fc6376bb9b05702a1
generated_at: 2026-12-14T14:34:21.719375+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/post-user-role.ts

## Purpose
Express controllers for `POST /users/:id/assign-role` and `POST /users/:id/revoke-role`. The controllers validate input and shape the response. `userService` makes the decisions. It owns the 404, 403, 422 (a role name that can't be given), 409 (a repeat) and the audit row.

## Key elements
- **`answer(name, request, response, done)`** (internal): shared result handler for both routes.
  - If `refused(response, result)` returns true, it stops, because the refusal has already been written.
  - Otherwise it calls `userService.toUserContract(result.data, caller)`, with the caller taken from `callerContextOf(request)`. This produces the user with the flags that caller is allowed to see.
  - It calls `answerAsResource(response, user, '/users/<id>')` to set the user's real tag and resource location (RFC 9110 §8.8.3).
  - It sends `successResponse(response, user, 200)`.
  - Any rejection goes to `catchAs(response, name)`, where `name` is the operationId used for the error log.
- **`postAssignRole`**: handler named `assignUserRole`.
  - It resolves the id with `requireId`, using `users.not-found` as the not-found code.
  - It parses the body with `parseBody(AssignUserRoleBody, ...)`.
  - It calls `userService.assignUserRole(id, body.role, callerContext)`. The role named replaces the one the account holds.
- **`postRevokeRole`**: handler named `revokeUserRole`.
  - It resolves the id the same way, but reads no body.
  - It calls `userService.revokeUserRole(id, callerContext)` to take the account's staff role away.

## Relationships
- `src/infrastructure/http/controller.ts` provides `namedHandler` (wraps each handler), `parseBody` (schema validation), `refused` (detects and writes a service refusal) and `catchAs` (error handling).
- `src/infrastructure/http/ids.ts` provides `requireId`, which validates the `:id` param.
- `src/infrastructure/http/preconditions.ts` provides `answerAsResource`, which sets the resource's tag and location on the response.
- `src/infrastructure/http/request.ts` provides `callerContextOf`, which extracts the caller and its context from the request.
- `src/infrastructure/http/response.ts` provides `successResponse`, which writes the 200 body.
- `src/modules/users/services/index.ts` exports `userService`, which supplies `assignUserRole`, `revokeUserRole` and `toUserContract`.
- `src/modules/users/role-routes.ts` is a graph neighbor. It presumably wires these handlers to the two routes, but that wiring is not visible in this file.

## Notes
- Each handler returns `Promise.resolve()` early when `requireId` or `parseBody` returns a falsy value. Those helpers have already written the error response.
- `answer` is typed with `ReturnType<typeof userService.revokeUserRole>`. The assign call is passed through the same parameter, so the two service calls must resolve to the same result shape.
- Both routes return 200 with the updated user, not 204.
- The request body schema `AssignUserRoleBody` comes from `@api/schemas.zod`.
- The module doc points to `docs/modules/users.md#the-role-door`.
