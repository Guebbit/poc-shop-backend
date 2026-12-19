---
source: src/modules/notes/controllers/put-note-cover.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:17:36.139147+00:00
=======
generated_at: 2026-12-19T06:22:17.450901+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/put-note-cover.ts

## Purpose
<<<<<<< HEAD
Express controller for `PUT /notes/:id/cover`. It reads the image that the upload middleware left on the request and passes it to the note service to replace the note's cover. It also serves as the template for upload controllers in any module. The file header says to delete it, along with `src/modules/notes/services/cover.ts`, the route and the contract path, if a module has no upload.

## Key elements
- `putNoteCover`: the exported handler, wrapped in `namedHandler('putNoteCover', ...)`. Its flow is:
  1. Validate the `:id` param with `requireId`. A missing or invalid id returns the `notes.not-found` error and stops.
  2. Read `{ imageUrl, thumbnailUrl, pendingImageKey }` from the request with `readUploadedImage`.
  3. If `imageUrl` isn't a string, respond 422 with `t('notes.cover-missing')`.
  4. Call `setCover` on the imported `noteService`, passing the id, the image fields and `callerContextOf(request)`.
  5. If `refused(response, result)` is true, return. Otherwise call `claimUpload(request)` and respond 200 with `result.data`.
  6. Any rejection goes to `catchAs(response, 'putNoteCover')`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `namedHandler`, `catchAs` and `refused`, which wrap the handler and handle refusals and errors.
- `src/infrastructure/http/ids.ts`: `requireId` validates the route id.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` and `rejectResponse` send the 200 and 422 responses.
- `src/infrastructure/http/uploads.ts`: `readUploadedImage` reads the upload that the middleware left on the request. `claimUpload` marks it as kept after a successful write.
- `src/infrastructure/i18n/index.ts`: provides `t`, which translates the `notes.cover-missing` message.
- `src/infrastructure/i18n/context.ts`: a graph neighbor of this file. The file doesn't import it directly.
- `src/modules/notes/services/index.ts`: exports `noteService`, whose `setCover` performs the cover update.
- `src/modules/notes/routes.ts`: the route layer that exposes this handler at `PUT /notes/:id/cover`. The upload middleware runs before the controller, though this file doesn't show how the route is wired.

## Notes
- The upload is claimed only after a successful write. The upload middleware's close hook deletes an upload whose request ended 4xx/5xx, so no failure branch here has to clean up.
- There is no `If-Match` check. The URL has no GET, and an upload replaces the cover whole.
- A body-only `imageUrl: null` can't clear a cover. A request without a file gets 422.
- The handler returns `Promise.resolve()` on early exits, so it always returns a promise.
=======
Express controller for `PUT /notes/:id/cover`. It reads the image that the upload middleware left on the request and passes it to the note service to replace the note's cover. It serves as the template for an upload controller in any module. Per its header, it can be deleted if the module has no upload, along with `src/modules/notes/services/cover.ts`, the route and the contract path.

## Key elements
- `putNoteCover`: the handler, wrapped in `namedHandler('putNoteCover', ...)`. Its steps are:
  1. Validate the `:id` param with `requireId`. A missing id is answered with the `notes.not-found` message and the handler stops.
  2. Read `{ imageUrl, thumbnailUrl, pendingImageKey }` with `readUploadedImage(request)`.
  3. If `imageUrl` is not a string, respond 422 with `t('notes.cover-missing')`.
  4. Call `noteService.setCover(id, { imageUrl, thumbnailUrl, pendingImageKey }, callerContextOf(request))`.
  5. If the result is refused (`refused(response, result)`), return. Otherwise call `claimUpload(request)` and send `successResponse(response, result.data, 200)`.
  6. Rejections go to `catchAs(response, 'putNoteCover')`.

## Relationships
- `src/infrastructure/http/controller.ts`: supplies `namedHandler`, `refused` and `catchAs`.
- `src/infrastructure/http/ids.ts`: `requireId` parses and validates the route id.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `rejectResponse` and `successResponse` write the replies.
- `src/infrastructure/http/uploads.ts`: `readUploadedImage` reads the upload data. `claimUpload` marks the upload as kept.
- `src/infrastructure/i18n/index.ts`: `t` translates the `notes.cover-missing` message.
- `src/infrastructure/i18n/context.ts`: it is a graph neighbor, but the file doesn't use it directly.
- `src/modules/notes/services/index.ts`: exports `noteService`, whose `setCover` does the write.
- `src/modules/notes/routes.ts`: the route that mounts this handler. The file doesn't show how.

## Notes
- The handler sends no `If-Match` header. The comment gives the reason: there is no GET on this URL, and a cover upload replaces the file whole.
- A body-only `imageUrl: null` can't clear the cover. A request with no uploaded file gets a 422.
- Cleanup is not done here. An upload stays unclaimed unless `claimUpload` runs after a successful write. The upload middleware's close hook deletes uploads from requests that ended 4xx/5xx, so no failure branch needs to delete the file.
- Both early exits return `Promise.resolve()`, so the handler always returns a promise.
- See `docs/understand/image-processing.md#architecture`.
>>>>>>> core
