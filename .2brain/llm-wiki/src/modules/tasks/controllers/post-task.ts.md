---
source: src/modules/tasks/controllers/post-task.ts
source_sha256: f9e4d2f137a3d92960c3e862dfda1d0bffcd83f8b98cf0ab311faca91bfc92a1
context_sha256: fc4de04884590ad31355d737127b9c1bf4b9fb803ced73a4d7aa9e00b3f44ee8
generated_at: 2026-12-14T14:22:13.522289+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/controllers/post-task.ts

## Purpose
Express controller for `POST /tasks`, the tasks module's single public write endpoint. It validates a contact-form body, hands it to the task service, and answers `202` with no body. Per the module docs, the route is mounted above the admin gate in `../routes` rather than exempted from it.

## Key elements
- **`createContactTaskSchema`** (module-private): the generated `CreateContactTaskBody` extended so `name`, `email`, `subject`, `message` and `reference` are trimmed first via `trimmedInto`, so whitespace-only input counts as empty. `name` and `reference` stay optional. Length and other bounds come from the generated contract and are not restated here.
- **`postTask`** (exported): the request handler.
  1. Validates `request.body` with `parseBody`. If validation fails it returns early, and `parseBody` is passed `response` to handle the failure.
  2. Calls `taskService.submit(body, request.authContext?.id)`.
  3. On success, replies with `acceptedResponse(response)`.
  4. On failure, `.catch(catchAs(response, 'postTask'))` handles the error.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `parseBody` (validation) and `catchAs` (error handling).
- `src/infrastructure/http/schemas.ts`: supplies `trimmedInto`, which wraps the generated field schemas.
- `src/infrastructure/http/response.ts`: supplies `acceptedResponse`, which sends the 202.
- `src/modules/tasks/services/index.ts` (`taskService`): `submit` stores the task. It also sends the support notification, so who is told and in which language is decided there, not in the controller.
- `src/types/index.ts`: supplies `CreateContactTaskRequest`, which types the request body.
- `src/modules/tasks/routes.ts`: mounts this handler. Per the module header, it sits above the admin gate.

## Notes
- Public but identity-aware: `request.authContext` is set only for a signed-in session, via `getAuth` upstream. An expired or missing token leaves it unset and the post is treated as anonymous. When present, its id becomes the task's `subjectId`, so export and erasure follow the message to the account.
- The handler returns no body on success. The message is stored and queued for the main mailbox, so there is nothing to return.
- The base `CreateContactTaskBody` schema comes from the generated `@api/schemas.zod` contract.
