---
source: src/modules/users/services/image.ts
source_sha256: 67835f8433854ea66daf9bc5bd6027aa7186a97b567f1afeef17f40e1eb7b065
context_sha256: a831880813205ee42eac947037720f5f28c62102c6aa18f952107466dad1239a
generated_at: 2026-12-14T14:39:39.667330+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/image.ts

## Purpose
Implements the pending-image hand-off for users. After a user is persisted, it queues the image digest job if that write carried a pending upload. It is a thin wrapper that runs the enqueue step after the commit.

## Key elements
- `enqueueIfPending(user: UserDocument): Promise<UserDocument>`: the only export. It wraps `enqueueIfImagePending(user, 'users', userRepository.writebackImage)` in `afterCommit('image enqueue', ...)`. It passes the saved `user` as the fallback result and `{ userId: String(user._id) }` as log context.

## Relationships
- `src/infrastructure/adapters/image.worker.ts`: provides `enqueueIfImagePending`, which holds the real enqueue logic and decides what to do with `pendingImageKey`.
- `src/infrastructure/runtime/after-commit.ts`: provides `afterCommit`, which defers the enqueue until the commit has happened.
- `src/modules/users/repository.ts`: supplies `userRepository`, whose `writebackImage` is passed to the worker as the callback for writing the image result back.
- `src/modules/users/model.ts`: supplies the `UserDocument` type.
- `src/modules/users/services/create.ts` and `src/modules/users/services/update.ts`: neighbors in the graph. The file doesn't show their code, but the doc comment says it is for "just-persisted" users, so they presumably call it after saving.
- `src/modules/users/friends/account.ts`: also a graph neighbor. The file shows no direct interaction with it.

## Notes
- Failures are logged and the saved user is still returned. The account exists either way, and the placeholder image waits for the quarantine reaper.
- `pendingImageKey` is only set when the queue looked ready at upload time (see `quarantineUploadedImages`, which lives elsewhere), so the enqueue only applies to those writes.
