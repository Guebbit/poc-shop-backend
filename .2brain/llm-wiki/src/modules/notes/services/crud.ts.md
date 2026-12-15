---
source: src/modules/notes/services/crud.ts
source_sha256: 0b8248713fe7adc3f900f06ce80a7c50cec314ef3a8d3415074aac0fffac9773
context_sha256: 6d745b92c4f54a36e4b2dc381784459a7ec57217af69482eb580e7efaffbf573
generated_at: 2026-12-14T13:03:15.931961+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/crud.ts

## Purpose
The notes service's create, read, search, update and delete operations. Controllers and sibling modules call it. It applies domain rules, talks to the repository, and records audit entries and metrics. Row-level access is not checked by hand. The caller's keys are compiled into the query by `accessibleFilterFor`, so a row the caller may not touch is treated as not found. Status changes are not handled here; they belong to `./transition.ts`.

## Key elements
- `create(payload, context)`: creates a draft owned by the caller.
  - Returns 401 if the caller has no id.
  - Returns 422 if the body is over the configured maximum.
  - Trims the title and body, and sets the status to `initialNoteStatus`.
  - Increments `noteCreatedTotal`, records a `NOTE_CREATED` audit entry, and returns 201.
- `getById(id, context)`: loads a note scoped by the caller's `read` keys. If that finds nothing, it falls back to a published note with that id, which anyone can read. The result is translated. Returns `null` when the caller may not see the note, so a draft that isn't theirs looks the same as a missing id.
- `search(filters, context)`: paginated search over the notes the caller may read.
  - `page` and `pageSize` may arrive as strings.
  - `status` is applied as a scope, not as a search field.
  - When `text` is given, it also matches notes whose translated `title` matches, using `searchTranslatedEntityIds`. That match is OR-ed beside the scope, never inside it, so a translated match cannot open a note the scope hides.
  - Rows go through `presentNoteRow` with per-row actions from `actionsForRows`, then through `applyTranslations`.
- `updateById(id, changes, context)`: used by both PUT and PATCH.
  - Returns 422 for an over-long body.
  - Loads the note with the `update` scope and returns 404 if none is found.
  - Otherwise calls `applyUpdate`.
- `removeById(id, context)`: loads the note with the `delete` scope, returns 404 if none is found, and otherwise calls `deleteLoaded`.
- Internal helpers:
  - `scopeOf`: compiles the access filter for `read`, `update` or `delete`.
  - `bodyTooLong`: checks the body against `notesConfig().NODE_NOTE_BODY_MAX_LENGTH`.
  - `publishedById`: finds a published note with that id.
  - `translatedOne`: applies translations to a single note.
  - `applyUpdate`: trims and assigns title and body, saves, and records a `NOTE_UPDATED` audit entry. It computes `auditChanges` metadata before the assignments, and title and body are recorded by name only, not by value.
  - `deleteLoaded`: deletes the note and its translations in one transaction, then removes the cover image, then records a `NOTE_DELETED` audit entry and returns 200.

## Relationships
- **Persistence** (`create-repository`, `search`, `versioning`, `database`):
  - `toObjectId` and `withScope` build the queries.
  - `toSearchPattern` and `PaginatedMeta` support search.
  - `withTransaction` wraps deletion.
  - `rearmPrecondition` is called inside that transaction.
  - The `noteRepository` itself comes from `../repository`.
- **Access** (`@kernel/access/query`): `accessibleFilterFor` supplies the `Note` scope for each action.
- **Translation** (`@kernel/translation`): `applyTranslations`, `removeTranslations`, `searchTranslatedEntityIds` and `previewDraftTag`.
- **i18n** (`@infrastructure/i18n`): `t`, `getCurrentLocale` and `localeCandidatesFor` supply error messages and locale candidates.
- **Responses** (`http/response`): `generateSuccess` and `generateReject` build the `ResponseSuccess` and `ResponseReject` results.
- **Observability**: `recordAudit` and `auditChanges`, with action names from `../audit` (`notesAuditActions`).
- **Config** (`../config`): `notesConfig` provides the body-length ceiling.
- **Image store** (`adapters/image-store`): the `imageStore` export is used to remove the note's cover file after the delete transaction commits.
- **Sibling files**: `./present`, `./actions`, `../presenter`, `../domain`, `../metrics`, `../model`.

## Notes
- The delete transaction calls `rearmPrecondition()` so that a driver re-run compares the caller's `If-Match` again. Without it, the retried delete would go through unchecked.
- The cover image is removed after the transaction commits, because it is a file and cannot take part in the transaction.
- The configured body ceiling is an environment setting and can be lower than the contract's own limit.
- Ordinary updates cannot change the status.
