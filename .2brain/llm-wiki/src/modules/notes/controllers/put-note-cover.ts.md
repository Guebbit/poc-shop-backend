---
source: src/modules/notes/controllers/put-note-cover.ts
generated_at: 2026-12-15T06:17:36.139147+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/put-note-cover.ts

## Purpose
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
