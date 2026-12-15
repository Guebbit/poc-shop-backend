---
source: src/modules/notes/controllers/put-note-cover.ts
generated_at: 2026-12-14T12:58:52.105570+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/put-note-cover.ts

## Purpose
Express controller for `PUT /notes/:id/cover`. It reads the image that the upload middleware left on the request and passes it to the note service, which replaces the note's cover. It is the notes module's example of an upload controller. The header says to delete it, along with `src/modules/notes/services/cover.ts`, the route and the contract path, if the module has no upload.

## Key elements
- `putNoteCover`: the exported handler, wrapped with `namedHandler('putNoteCover', ...)`. In order, it:
  1. Validates the `:id` param with `requireId`, using the `notes.not-found` message. If there is no valid id, it returns without doing anything else.
  2. Reads `imageUrl`, `thumbnailUrl` and `pendingImageKey` with `readUploadedImage(request)`.
  3. If `imageUrl` is not a string, it responds 422 with `t('notes.cover-missing')`. A body-only `imageUrl: null` cannot clear a cover through this endpoint.
  4. Calls `noteService.setCover(id, { imageUrl, thumbnailUrl, pendingImageKey }, callerContextOf(request))`.
  5. If `refused(response, result)` is true, it stops. Otherwise it calls `claimUpload(request)` and responds 200 with `result.data`.
  6. Any rejection goes to `catchAs(response, 'putNoteCover')`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `namedHandler`, `catchAs` and `refused`.
- `src/infrastructure/http/ids.ts`: `requireId` parses and validates the route id.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` and `rejectResponse` write the responses.
- `src/infrastructure/http/uploads.ts`: `readUploadedImage` reads the upload result from the request, and `claimUpload` marks the upload as kept.
- `src/infrastructure/i18n/index.ts`: supplies `t`, which translates the `notes.cover-missing` message. `src/infrastructure/i18n/context.ts` is a neighbor, but this file does not use it directly.
- `src/modules/notes/services/index.ts`: supplies `noteService`, whose `setCover` performs the cover update.
- `src/modules/notes/routes.ts`: the route wiring for this handler. That file is not shown here.

## Notes
- The upload is claimed only after the service write succeeds. The upload middleware's close hook deletes an upload when the request ends 4xx/5xx, so no failure branch here needs to clean up.
- There is no `If-Match` check. The URL has no GET, and a cover upload replaces the file whole.
- The handler returns `Promise.resolve()` on early exits, so it always returns a promise.
