---
source: src/modules/notes/openapi.yaml
source_sha256: 7a333fdfbde9946d259f9c9ec6862db7cd3f37888ff8fbbc4aecc7061f94e23a
context_sha256: 63cca66716a399950ca7c1762e5596dc0feccb7bf8dea7e9a9cca4f2cbe285c6
generated_at: 2026-12-19T11:36:31.628678+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/openapi.yaml

## Purpose
The OpenAPI 3.1 contract for the `notes` module (version `0.1.0`). It declares the module's tag, error codes, account-export section and HTTP paths. The module is described as the small, complete reference domain to copy when starting a new one. It is the anchor of the core tests and stays standalone: it depends on no module, and no module depends on it.

## Key elements
- **`tags`**: a single `Notes` tag, `x-family: Core`.
- **`x-error-codes`**: module-specific 409 codes for state-transition conflicts. Each carries `errors[].details = { status }`, the note's current status.
  - `NOTE_NOT_PUBLISHABLE`: only a draft can be published.
  - `NOTE_NOT_ARCHIVABLE`: only a draft or published note can be archived.
  - `NOTE_NOT_UNARCHIVABLE`: only an archived note can go back to draft.
  - Each description points to the matching `Note.actions.*` field, which says whether the action is open.
- **`x-personal-data.notes`**: this module's section of `POST /account/export`. It is an array of `ExportNote` and covers every note the account owns, drafts and archived included. It is empty, never absent. The bundler adds it to `AccountExportResponse`.
- **`/notes`**
  - `GET listNotes` is `x-cache: private-no-cache` and needs `read:Note`. It takes page, page size, `sort` (JSON:API style, e.g. `-createdAt,title`), `text` and `status` parameters. Callers see their own notes unless they hold `display:Note`. It returns `NotesResponse`.
  - `POST createNote` needs `create:Note`. It creates a draft owned by the caller. It accepts an `Idempotency-Key` header and returns 201 with a `Location` header. It can return 409 `IDEMPOTENCY_IN_FLIGHT`, 422 `IDEMPOTENCY_KEY_MISMATCH` and 429 (a `createNoteLimiter` sits in front of it, per a comment pointing to `routes.ts`).
- **`/notes/search`**: `POST searchNotes` is the request-body form of `GET /notes` (`x-alias-of: listNotes`) and needs `read:Note`.
- **`/notes/{id}`**
  - `GET getNoteById` has `security: [{}, bearerAuth, cookieAuth]`, so it is open to anonymous callers. Published notes are readable by anyone. The owner, or a `display:Note` holder, can also read drafts and archived notes. Anything else returns 404, never 403.
  - `PUT replaceNoteById` needs `update:Note`. `title` and `body` are required, and status is not changed here.
  - `PATCH updateNoteById` needs `update:Note`. It does an RFC 7396 merge and accepts both `application/json` and `application/merge-patch+json`.
  - `DELETE deleteNoteById` needs `delete:Note`. It permanently removes the note and its cover image.
- **Referenced schemas**: `Note`, `NotesResponse`, `NoteSort`, `NoteStatus`, `CreateNoteRequest`, `SearchNotesRequest`, `ReplaceNoteRequest`, `UpdateNoteRequest` and `ExportNote`, all under `#/components/schemas`.

## Relationships
- The `/notes/{id}/publish|archive|unarchive` transitions are mentioned in the PUT description, so they are defined elsewhere in the contract.
- The neighbors `asyncapi.domain-events.yaml`, `authorization.yaml`, `frontend-links.yaml`, `module.yaml` and `rules.yaml` are not referenced directly in the visible content.
- The `read:Note`, `create:Note`, `update:Note`, `delete:Note` and `display:Note` scopes used in `security` are presumably defined alongside the module's authorization config, but that is not shown here.

## Notes
- `x-versioned` is declared on `/notes` (`[post]`) and `/notes/{id}` (`[get, put, patch, delete]`). The bundler adds `ETag`, `Content-Location`, the `If-Match` parameter and a 412 response for these. These are not written out in this file.
- Shared parameters, responses and headers (such as `PageParam`, `IdPathParam`, `IdempotencyKeyHeader`, `Unauthorized` and `ValidationError`) are pulled in by `$ref` from a shared root contract file under `shared/contracts`.
- Responses for the by-id read vary by caller and language, so they are never shared-cached.
- The 404-not-403 behavior on `GET /notes/{id}` is deliberate, so an id reveals nothing about ownership or whether a draft exists.
