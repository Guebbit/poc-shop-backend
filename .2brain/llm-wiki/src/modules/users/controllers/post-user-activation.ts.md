---
source: src/modules/users/controllers/post-user-activation.ts
source_sha256: 97d11c8eeace4934bb87bdb58e501b5215bebad0471f0fe492eb282e318979aa
context_sha256: b0071aa47edbbf46173ed542af34c55d35e166a8730794ca457ebeed093ec3d5
generated_at: 2026-12-14T14:34:03.350118+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/post-user-activation.ts

## Purpose
Express controllers for `POST /users/:id/activate` and `POST /users/:id/deactivate`, which let staff switch an account on or off. The controller is a thin HTTP layer. Per the file's docs, `userService` owns the 404, the 403 for a staff account, the 409 for a repeat, and the audit row. See `docs/modules/users.md#activating-and-deactivating`.

## Key elements
- `switchHandler(name, move)` (internal): builds a named handler shared by both endpoints. It does the following:
  1. Reads the id with `requireId`, using the `users.not-found` error key. It returns early if there is no valid id.
  2. Builds the caller context with `callerContextOf(request)`.
  3. Calls `move(id, context)`. If `refused(response, result)` is true, it stops, because the refusal has already been answered.
  4. Otherwise it converts `result.data` with `userService.toUserContract(..., context.caller)`.
  5. It calls `answerAsResource(response, user, '/users/<id>')` to set the user's tag and the resource it belongs to (RFC 9110 §8.8.3).
  6. It sends `successResponse(response, user, 200)`.
  7. Any rejection goes to `catchAs(response, name)`.
- `postActivate`: exported handler with operationId `activateUserById`. It calls `userService.activate`, letting a deactivated account sign in again.
- `postDeactivate`: exported handler with operationId `deactivateUserById`. It calls `userService.deactivate`, locking the account out and ending its sessions.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `namedHandler` (wraps the handler under the operationId), `catchAs` (error response and log) and `refused` (detects a refusal result and answers it).
- `src/infrastructure/http/ids.ts`: `requireId` extracts and validates the `:id` param.
- `src/infrastructure/http/request.ts`: `callerContextOf` derives the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` writes the 200 body.
- `src/infrastructure/http/preconditions.ts`: `answerAsResource` sets the resource's tag and location headers on the response.
- `src/modules/users/services/index.ts`: provides `userService` (`activate`, `deactivate`, `toUserContract`), which holds all business rules and errors.
- `src/modules/users/routes.ts`: the neighbor that wires these two exports to the routes.

## Notes
- `name` is the operationId and is used both for the named handler and in error logging.
- `move` is typed as `typeof userService.activate`, so `deactivate` must have a compatible signature.
- Responses are always 200 with the user contract, even though the user is already loaded and its state changed.
