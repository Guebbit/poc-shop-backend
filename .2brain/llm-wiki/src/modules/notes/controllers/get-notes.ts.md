---
source: src/modules/notes/controllers/get-notes.ts
source_sha256: b561911b35a28290ca6c47470c5e06b4cd5af6ef2e5281e72f24c554923d1966
context_sha256: 337838c8b68d359ea2b976c913402e6375fde7b6edfee5979fdcc83ab4187c04
generated_at: 2026-12-14T12:58:13.823011+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/get-notes.ts

## Purpose
Controller for the notes search. A single search is exposed in two spellings: `GET /notes` (query string) and `POST /notes/search` (JSON body). The file is thin wiring: it builds the request schema and delegates the search to `noteService`, using the shared search-controller factory.

## Key elements
- **`searchNotesQuerySchema`** (module-private): the generated `SearchNotesBody` schema, extended so that `page` and `pageSize` use `pageSchema` and `pageSizeSchema`. This coerces them from strings, because the GET form sends them as query text rather than JSON numbers.
- **`getNotes`** (exported): the controller, created with `createSearchController`. Its config is:
  - `entity: 'notes'`
  - `schema: searchNotesQuerySchema`
  - `runSearch`, which calls `noteService.search(parsed, callerContextOf(request))`

  Per the doc comment, it returns the caller's own notes, or everyone's with `display:Note`.

## Relationships
- `src/infrastructure/surfaces/create-search-controller.ts`: supplies `createSearchController`, which builds the controller from `entity`, `schema` and `runSearch`.
- `src/infrastructure/http/schemas.ts`: supplies `pageSchema` and `pageSizeSchema` for the string-to-number coercion.
- `src/infrastructure/http/request.ts`: supplies `callerContextOf`, which derives the caller context from the request and passes it to the service.
- `src/modules/notes/services/index.ts`: supplies `noteService`, whose `search` does the actual work.
- `src/modules/notes/routes.ts`: this is the route wiring for the module. Going by the doc comment, it is where `getNotes` is attached to both the GET and POST endpoints.

## Notes
- `SearchNotesBody` is imported from `@api/schemas.zod`, a generated module, so changes to the body shape belong there and not in this file.
- The same controller handles both HTTP forms. Only `page` and `pageSize` are overridden for the GET case.
