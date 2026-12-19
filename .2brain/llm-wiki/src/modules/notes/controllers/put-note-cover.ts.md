---
source: src/modules/notes/controllers/put-note-cover.ts
generated_at: 2026-12-19T11:35:41.693799+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/put-note-cover.ts

## Purpose
Express controller for `PUT /notes/:id/cover`. It reads the image that the upload middleware left on the request and passes it to the note service to replace the note's cover. It is the module's upload controller example. The file's header says to delete it, along with `src/modules/notes/services/cover.ts`, the route and the contract path, if the module has no upload.

## Key elements
- **`putNoteCover`**: a handler built with `namedHandler('putNoteCover', ...)`. In order, it:
  1. Gets the note id with `requireId`, using the `notes.not-found` message. If the id is missing, it returns without doing anything else, because `requireId` is passed the response.
  2. Reads `imageUrl`, `thumbnailUrl` and `pendingImageKey` with `readUploadedImage(request)`.
  3. Rejects with 422 and `t('notes.cover-missing')` if `imageUrl` is not a string. A body-only `imageUrl: null` therefore cannot clear a cover through this route.
  4. Calls `noteService.setCover(id, { imageUrl, thumbnailUrl, pendingImageKey }, callerContextOf(request))`.
  5. If the service result is refused (`refused(response, result)`), it returns. Otherwise it calls `claimUpload(request)` and responds 200 with `result.data` through `successResponse`.
  6. Maps any thrown error to a response with `catchAs(response, 'putNoteCover')`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `namedHandler`, `catchAs` and `refused`.
- `src/infrastructure/http/ids.ts`: `requireId` validates the `:id` param.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `rejectResponse` and `successResponse` write the responses.
- `src/infrastructure/http/uploads.ts`: `readUploadedImage` reads the upload result, and `claimUpload` marks the upload as kept.
- `src/infrastructure/i18n/index.ts`: `t` translates the `notes.cover-missing` message. `src/infrastructure/i18n/context.ts` is a neighbor, but this file does not use it directly.
- `src/modules/notes/services/index.ts`: provides `noteService`, whose `setCover` does the write.
- `src/modules/notes/routes.ts`: wires this handler to the route.

## Notes
- No `If-Match` check: there is no GET on this URL, and a cover upload replaces the file whole.
- Upload cleanup: the upload counts as unclaimed unless the write succeeds. The upload middleware's close hook deletes the upload when the request ends 4xx/5xx, so no branch in this controller deletes it. Only the success path calls `claimUpload`.
- The handler returns `Promise.resolve()` on its early exits, so it always returns a promise.
- See `docs/understand/image-processing.md#architecture`.
