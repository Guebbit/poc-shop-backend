---
source: src/modules/api-keys/controllers/post-api-key.ts
source_sha256: 9a22bcfac8c46e15be6275ab0b43f417aa90066a9b7705176e7f768f780f4910
context_sha256: 12d3625b695e9ac946fe722d31e46149b73a8ac35778557e11c8aa595843b2a6
generated_at: 2026-12-14T12:07:38.163181+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/controllers/post-api-key.ts

## Purpose
Express controller for `POST /api-keys`. It validates the request body, asks the API keys service to mint a credential, and replies with a 201 Created response containing the new key.

## Key elements
- `mintApiKey(request, response)`: the exported handler.
  - It parses `request.body` with the `CreateApiKeyBody` zod schema via `parseBody`. If parsing fails it returns without calling the service.
  - It calls `apiKeysService.mintApiKey(body, tenantCallerContextOf(request))`.
  - If `refused(response, result)` handles the result, it stops.
  - Otherwise it sends `createdResponse<ApiKeyCreated>` with `result.data` and the location `/api-keys/${result.data.id}`.
  - It attaches `.catch(catchAs(response, 'createApiKey'))` to handle unexpected errors.

## Relationships
- `src/infrastructure/http/controller.ts`: provides `parseBody`, `refused` and `catchAs`, which handle validation failures, service refusals and thrown errors.
- `src/infrastructure/http/request.ts`: provides `tenantCallerContextOf`, which builds the caller context from the request and passes it to the service.
- `src/infrastructure/http/response.ts`: provides `createdResponse`, which sends the success response.
- `src/modules/api-keys/services/index.ts`: provides `apiKeysService`, which does the minting.
- `src/types/index.ts`: provides the `CreateApiKeyRequest` and `ApiKeyCreated` types (imported as `@types`).
- `src/modules/api-keys/routes.ts`: the routes file in the same module. It is a graph neighbor of this file. This file does not import it, and the file content does not show how the route is registered.

## Notes
- The doc comment says `permissions` must be a subset of the caller's own permissions, and each one must be usable by a key. The service enforces this and answers 422 naming the offending keys. The controller does not check it.
- The handler returns `undefined` early, with no explicit send, when `parseBody` or `refused` has already written the response.
- The error-handler label is `'createApiKey'`, not `mintApiKey`.
- The `CreateApiKeyBody` schema comes from `@api/schemas.zod`.
