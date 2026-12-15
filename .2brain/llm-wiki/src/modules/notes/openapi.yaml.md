---
source: src/modules/notes/openapi.yaml
source_sha256: 7a333fdfbde9946d259f9c9ec6862db7cd3f37888ff8fbbc4aecc7061f94e23a
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:00:49.163894+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the `notes` module (version `0.1.0`). It describes the module's HTTP operations, error codes and its slice of the account data export. The module is meant as the small, complete domain to copy when starting a new one. It is also the anchor of the core tests. It is standalone: it depends on no module and no module depends on it.

## Key elements
- **`tags`**: a single `Notes` tag (`x-family: Core`) that all operations file themselves under.
- **`x-error-codes`**: module-specific 409 codes for status transitions:
  - `NOTE_NOT_PUBLISHABLE`: only a draft can be published.
  - `NOTE_NOT_ARCHIVABLE`: only a draft or published note can be archived.
  - `NOTE_NOT_UNARCHIVABLE`: only an archived note can go back to draft.
  - Each returns `errors[].details` as `{ status }`, the note's current status. The matching `Note.actions.publish|archive|unarchive` flag says whether the transition is open.
- **`x-personal-data`**: adds a `notes` array (items `ExportNote`) to `AccountExportResponse` for `POST /account/export`. It covers every note the account owns, drafts and archived included, and is empty rather than absent.
- **Paths visible in this excerpt**:
  - `GET /notes` (`listNotes`): `read:Note`. It lists the caller's own notes, newest first by default. Callers with `display:Note` see everyone's. It takes page, page size, `sort`, `text` and `status` query parameters. `sort` uses JSON:API grammar such as `-createdAt,title`.
  - `POST /notes` (`createNote`): `create:Note`. It creates a draft owned by the caller and supports `Idempotency-Key`. It returns 201 with a `Location` header, and can also return 409 (key in flight), 422 (including a key reused with a different body) and 429.
  - `POST /notes/search` (`searchNotes`): the JSON-body form of the list filters, marked `x-alias-of: listNotes`.
  - `GET /notes/{id}` (`getNoteById`): open to anonymous callers, bearer and cookie auth. A published note is public. Drafts and archived notes are visible only to the owner or to a `display:Note` holder. Anything else returns 404, never 403.
  - `PUT /notes/{id}` (`replaceNoteById`): requires `title` and `body`. Status changes go through `POST /notes/{id}/publish|archive|unarchive`.
  - `PATCH /notes/{id}` (`updateNoteById`): RFC 7396 merge-patch, accepting `application/json` or `application/merge-patch+json`.
  - `DELETE /notes/{id}` (`deleteNoteById`): `delete:Note`. It removes the note and its cover image.
- **Schemas referenced**: `Note`, `NotesResponse`, `NoteSort`, `NoteStatus`, `CreateNoteRequest`, `SearchNotesRequest`, `ReplaceNoteRequest`, `UpdateNoteRequest` and `ExportNote`, all under `#/components/schemas`.

## Relationships
- The dependency graph lists no neighbors for this file.
- The file `$ref`s shared parameters, responses and headers (such as `PageParam`, `IdPathParam`, `Unauthorized` and `ValidationError`) from a shared root contract, but that file is not a graph neighbor.
- A bundler reads the `x-` extensions:
  - `x-versioned` adds `ETag` and `Content-Location` on `POST /notes` 2xx answers.
  - On `/notes/{id}`, `x-versioned` adds `If-Match` and 412 to the listed writes, and `ETag` to the 200s.
  - `x-personal-data` is merged into `AccountExportResponse`.

## Notes
- `x-cache: private-no-cache` is set on the `GET` operations. The by-id read varies by caller and language, so it is never shared-cached.
- `text` filtering matches a note's title and body, and its title in the request's language.
- 404 instead of 403 on by-id reads is deliberate, so an id reveals nothing about ownership or draft existence.
- A comment in the file says a `createNoteLimiter` rate limiter sits in front of `POST /notes`, which is why that operation documents 429.
- Per `x-personal-data`, removing the module removes its export section.
