---
source: tests/replicas/support/write-notification.ts
source_sha256: b888628c6f4f7050b7c439c49d4b016637b6c163d8f3243c04016086fb47fda1
context_sha256: ea048cf73e3fc4e10c3e998fa26752d1c3215b9d58804dc271998f0f5b274ab1
generated_at: 2026-12-14T15:56:16.915790+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/write-notification.ts

## Purpose
A standalone script that writes a single notification and exits. It stands in for what a cron container's sweep does to the notifications module. It shares only Mongo and Redis with the replica copies under test, so a live stream on a copy can only see the notification through those stores. Run it as `node --import tsx <this file> <userId>` with the copies' environment.

## Key elements
- `userId`: read from `process.argv[2]`, the id of the user the notification is for.
- Top-level `runScript(undefined, run, cleanup)` call:
  - **Run:** `startJob()`, then `notificationsService.create([...])` with one notification for `new Types.ObjectId(userId)`. The notification has code `notifications.staff.outbox-dead`, severity `warning`, and params `{ eventName: 'order.paid', aggregateId: 'from-the-cron-process' }`.
  - **Cleanup:** `Promise.all([stopDatabase(), stopPubSub()])`.

## Relationships
- `scripts/run-script.ts`: provides `runScript`, which wraps the run and cleanup steps. Per the inline eslint comment, it never rejects.
- `src/infrastructure/config/dotenv.ts`: imported for its side effect of loading the environment.
- `src/infrastructure/runtime/mongoose-boot.ts`: imported for its side effect of applying Mongoose defaults.
- `src/infrastructure/runtime/database.ts`: supplies `startJob` (startup) and `stopDatabase` (shutdown).
- `src/infrastructure/adapters/pubsub.ts`: supplies `stopPubSub`, called on shutdown.
- `src/modules/notifications/index.ts`: exports `notificationsService`, which creates the notification.
- `src/modules/notifications/services/index.ts`: the service layer behind `notificationsService`.

## Notes
- Import order matters. `dotenv` loads first, then `mongoose-boot`, which must run before any model loads because Mongoose defaults are read at schema build.
- The file starts with a `// requires-module: notifications` marker, so it depends on that module being present.
- The `userId` argument is not validated. A missing or invalid value makes `new Types.ObjectId(userId)` throw inside the run step.
- The file's doc comment points to the "the-multi-copy-suite" section of a replicas-testing document under `docs/build/`.
