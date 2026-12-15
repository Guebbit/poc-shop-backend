---
source: src/modules/tasks/controllers/delete-task.ts
source_sha256: 4102c52d07b8b527e89005c530f6c2be4c6487b80a2ac636604e21984c9e16ee
context_sha256: b829b56fa8105b7873fc9331ef627b57da2239b6ad1a72d53e632625af5d6514
generated_at: 2026-12-14T14:21:45.776751+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/controllers/delete-task.ts

## Purpose
Express controller for `DELETE /tasks/:id` (permission `delete:Task`, staff). It permanently removes a task. It is written by hand instead of using `createDeleteController`, because that factory serves the soft/hard delete triplet and the tasks module has no soft-delete tier.

## Key elements
- `deleteTask(request, response)`: the only export. The handler works in these steps:
  - Validates the `:id` param with `requireId`, passing `notFound: 'generic.error-item-gone'`. If there is no valid id it returns an already-resolved promise, since `requireId` has already written the response.
  - Calls `taskService.removeById(id, callerContextOf(request))`.
  - If `refused(response, result)` reports a refusal, it stops. Otherwise it sends `noContentResponse(response)`.
  - Failures are handled by `.catch(catchAs(response, 'deleteTask'))`.

## Relationships
- `src/infrastructure/http/ids.ts`: `requireId` parses and validates the route id and answers 404 itself on failure.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `noContentResponse` sends the success reply.
- `src/infrastructure/http/controller.ts`: `refused` handles service results that are refusals, and `catchAs` is the error handler for rejected promises.
- `src/modules/tasks/services/index.ts`: supplies `taskService`, whose `removeById` method is called to do the actual deletion.
- `src/modules/tasks/routes.ts`: presumably mounts `deleteTask` on the route. The mounting is not visible in this file.

## Notes
- A malformed, unknown or out-of-jurisdiction id all answer 404, per the doc comment.
- The handler uses promise chaining and always returns a promise, rather than using `async`/`await`.
- The doc comment links to `docs/modules/tasks.md#the-story`.
