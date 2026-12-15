---
source: src/modules/notes/controllers/get-note.ts
source_sha256: b8faa6c5e66efd6d70e162501151a40db66db0e6a6fde2e25324212876ba18d1
context_sha256: 9d84f22a314eff42986e2b18fe7293ea0a040c7c73a68e62935d22b69f604ed3
generated_at: 2026-12-14T12:58:08.436528+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/get-note.ts

## Purpose
Defines the read-one controller for `GET /notes/:id`. It is a single call to the shared item-controller factory, which handles the 404 response. An unknown id and a malformed one get the same answer. The route sits above the auth gate because a published note is open to anyone.

## Key elements
- **`getNote`**: the exported controller, built with `createItemController`. Its config is:
  - `entity: 'note'`
  - `notFoundKey: 'notes.not-found'`, the key for the 404 message
  - `fetch(id, request)`, which calls `noteService.getById(id, callerContextOf(request))`

Visibility, per the doc comment: anyone can read a published note. The owner can read their own note, and any note is readable with `display:Note`. The check itself happens in the service, not in this file.

## Relationships
- **`src/infrastructure/surfaces/create-item-controller.ts`**: supplies `createItemController`, which turns the config into the controller and owns the not-found handling.
- **`src/infrastructure/http/request.ts`**: supplies `callerContextOf`, which builds the caller context from the request for the service call.
- **`src/modules/notes/services/index.ts`**: supplies `noteService`, whose `getById` does the lookup and visibility enforcement.
- **`src/modules/notes/routes.ts`**: the neighbor listed for this file. The module doc says the route is mounted above the auth gate, so routes.ts is the likely consumer of `getNote`, but this file doesn't show how it is wired.

## Notes
- The controller holds no logic of its own. Changes to the 404 behavior belong in the shared factory, and changes to access rules belong in `noteService.getById`.
- Placing the route above the auth gate means the caller context may describe an unauthenticated caller. Access control relies entirely on the service.
