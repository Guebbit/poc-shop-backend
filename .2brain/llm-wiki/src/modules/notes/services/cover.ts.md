---
source: src/modules/notes/services/cover.ts
source_sha256: 0c5907c9a2aa46d291c38404b88080fb254cdc470f54c32039d4c54ecfe8b992
context_sha256: 6b14de27fa7a78fd9f2361d160af4529c4d7dc31f1dc07aa8149a51474580f26
generated_at: 2026-12-14T13:02:53.988786+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/cover.ts

## Purpose
Implements the "set cover image" capability for notes. It applies the image fields produced by the upload middleware to a note, hands a still-pending image to the digest pipeline, deletes the cover it replaced, and records an audit entry. The module header marks it as deletable if the module has no upload (along with the controller, route, contract path and manifest entry).

## Key elements
- `NOTE_IMAGE_COLLECTION` (`'notes'`): the collection key carried in the image digest job payload. It must match the string `module.ts` registers its `imageTargets` entry under.
- `setCover(id, image, context)`: the exported entry point.
  - It loads the note with `noteRepository.findScoped`, filtered by `accessibleFilterFor(caller, 'Note', 'update')`.
  - It returns a 404 reject (`t('notes.not-found')`) if the note isn't found or the caller can't update it.
  - Otherwise it calls `applyCover`.
- `applyCover(note, image, context)` (module-private) runs these steps in order:
  1. `applyImageWriteback` sets the url, thumbnail and pending key on the note together and returns the replaced url.
  2. `noteRepository.save`.
  3. `afterCommit('image enqueue', …)` runs `enqueueIfImagePending` with `noteRepository.writebackImage`. A failed hand-off is logged and doesn't fail the request.
  4. The old cover is deleted (`imageStore.remove(replaced)`).
  5. `recordAudit` writes `notesAuditActions.NOTE_COVER_CHANGED` (outcome `success`, target type `note`).
  6. It returns `generateSuccess(presentForCaller(saved, context), 200)`.

## Relationships
- `src/infrastructure/adapters/image-store.ts`: supplies `applyImageWriteback` and `imageStore`, used to delete the replaced cover.
- `src/infrastructure/adapters/image.worker.ts`: supplies `enqueueIfImagePending`, which queues the digest job.
- `src/infrastructure/http/uploads.ts`: supplies the `ImageChanges` type for the middleware output.
- `src/infrastructure/http/response.ts`: supplies `generateSuccess` and `generateReject` and the response types.
- `src/infrastructure/i18n/index.ts`: `t` provides the 404 message.
- `src/infrastructure/i18n/context.ts`: a neighbor in the dependency graph; the file doesn't show how it is used.
- `src/infrastructure/observability/audit.ts`: `recordAudit` writes the audit entry.
- `src/modules/notes/audit.ts`: `notesAuditActions` supplies the action constant.
- `src/infrastructure/runtime/after-commit.ts`: `afterCommit` wraps the enqueue.
- `src/kernel/access/query.ts`: `accessibleFilterFor` scopes the note lookup to what the caller may update.
- `src/modules/notes/repository.ts`: `findScoped`, `save` and `writebackImage`.
- `src/modules/notes/model.ts`: the `NoteDocument` type.
- `src/modules/notes/services/present.ts`: `presentForCaller` shapes the response.
- `src/modules/notes/module.ts`: registers the `imageTargets` entry that `NOTE_IMAGE_COLLECTION` must match.
- `src/modules/notes/services/index.ts`: a neighbor in the dependency graph; the file doesn't show how it is used.

## Notes
- The old image is removed only after the save succeeds, never before.
- The enqueue runs after the commit and is isolated from failures, so the saved cover is still returned if the hand-off fails.
- A missing note and a note the caller can't update both give the same 404.
