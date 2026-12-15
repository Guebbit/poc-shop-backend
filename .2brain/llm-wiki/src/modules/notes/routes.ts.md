---
source: src/modules/notes/routes.ts
source_sha256: 958ebce0ff0b1e784c42d599bde62b0715371d31907128439275f097162c5c4e
context_sha256: 39ee3e7ce34fc5f3386f3105bf091356087e0bf74ea113e2c97b9d210fee627b
generated_at: 2026-12-14T13:02:02.395528+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/routes.ts

## Purpose
The Express route table for the notes module. It exports a single `router` that wires each note endpoint to its middleware chain and controller. Access control depends on position: the one public route sits above a single `router.use(getAuth, isAuth)`, and every route below that call requires a signed-in user.

## Key elements
- `router`: the exported Express `Router`.
- `GET /:id`: the open read. It runs `getAuth` only, with no `isAuth`, then `previewDraftLanguage` and `privateNoCache`, then `getNote`. A published note is readable by anyone and a draft only by its owner, and the service scopes the answer.
- `router.use(getAuth, isAuth)`: the auth guard. Everything declared after it requires a session.
- `POST /search`: needs `read` on `Note`. It runs `previewDraftLanguage` and `noStore`, then `getNotes`.
- `GET /`: needs `read` on `Note`. It runs `previewDraftLanguage` and `privateNoCache`, then `getNotes`. It returns the caller's own notes, filtered by the query string.
- `POST /`: needs `create`. It runs `createNoteLimiter`, then `idempotencyKey`, then `postNote`.
- `PUT /:id`: needs `update`, handled by `replaceNote`, which replaces the whole note.
- `PATCH /:id`: needs `update`, handled by `updateNote`, which changes only the fields sent.
- `POST /:id/publish`, `/archive` and `/unarchive`: each needs `update` and maps to `postNotePublish`, `postNoteArchive` or `postNoteUnarchive`.
- `DELETE /:id`: needs `delete`, handled by `deleteNote`.
- `PUT /:id/cover`: needs `update`. It runs `uploadLimiter`, then the `upload` middleware's `image()` handler, then `putNoteCover`.

## Relationships
- `@kernel/middlewares/authorizations` provides `getAuth`, `isAuth` and `requirePermission`. These supply the auth split and the per-route permission checks.
- `@kernel/middlewares/locale-preview` provides `previewDraftLanguage`, used on the three read routes (`GET /:id`, `POST /search` and `GET /`).
- `infrastructure/http/middlewares/cache` provides `privateNoCache` for the GET reads and `noStore` for the search POST.
- `infrastructure/http/middlewares/idempotency` provides `idempotencyKey`, used on note creation.
- `infrastructure/http/middlewares/rate-limit` provides `uploadLimiter` for the cover upload.
- `infrastructure/http/middlewares/upload` provides `upload`, whose `image()` handler is used for the cover upload.
- `./rate-limits` provides `createNoteLimiter` for note creation.
- `./controllers/*` hold the handlers: `get-note`, `get-notes`, `post-note`, `post-note-event`, `update-note` (which exports `replaceNote` and `updateNote`), `delete-note` and `put-note-cover`.

## Notes
- **Order matters.** Moving a route above or below `router.use(getAuth, isAuth)` changes whether it is public. `POST /search` is declared before the `/:id` routes so "search" is not read as an id.
- **Guard choice.** The guard is `isAuth`, not `isAuthOrCredential`. The own-rows rules narrow by who is asking, and an API key resolves to no session to narrow by.
- **Create ordering.** `createNoteLimiter` comes before `idempotencyKey` on purpose. The idempotency ledger records any JSON answer, so a 429 placed behind it would be replayed as the result. The limiter also means a spent budget costs no database write.
- **Upload ordering.** `uploadLimiter` runs before the upload handler, so a refused request never writes a file.
- **Lifecycle routes.** They use no `If-Match`. The write is conditional on the status read, so of two racing moves exactly one lands.
- **Caching.** Reads use `privateNoCache` because the answer varies by caller and by `Accept-Language`, and revalidation stops an archived note being served. `POST /search` uses `noStore`.
