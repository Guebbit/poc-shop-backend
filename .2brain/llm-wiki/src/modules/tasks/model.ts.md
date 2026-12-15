---
source: src/modules/tasks/model.ts
source_sha256: 8f7576202a9ccc1e4ba9f1e1618c224fa4dfd11cb25dc120ed98acbf7a698062
context_sha256: d413cbc0acf672bb32e19254d38418919fc4f4ae7bc21b8c446a4f6df449087c
generated_at: 2026-12-14T14:23:38.577540+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/model.ts

## Purpose
Defines the Mongoose schema and model for the tasks module's single collection. A task is either a visitor's message or a situation the system opened. The file also declares the indexes, including the TTL (retention) indexes, and the serialization rules that turn stored documents into wire-format objects.

## Key elements
- `TaskNoteDocument`: an append-only staff note (`authorId`, `body`, `at`).
- `TaskDocument`: the Mongoose document type. It derives from the generated API `Task` type and replaces these fields:
  - dates become `Date`;
  - ids become `ObjectId`;
  - per-caller or per-read fields are dropped (`overdue`, `actions`, `earlierTasks`, `assigneeName`).
  
  It also adds internal-only fields: `openKey`, `work`, `eventIds`, `overdueNotifiedAt`, `dueSoonNotifiedAt` and `noDueSoon`.
- `TaskModel`: the `Model<TaskDocument>` type.
- `taskSchema`: the stored shape, with `timestamps: true`.
  - Enums come from `@types`: source, kind, category, status, resolution and link type.
  - `routeSet` is required and defaults to `CONTACT_ROUTE_SET`.
  - `notes` and `link` are `_id`-less subdocuments.
  - `source` defaults to visitor, `kind` to contact, `status` to new, and `seenCount` to 1.
- Indexes on `taskSchema`:
  - queue and sweep indexes: `{routeSet, status, dueAt}` and `{status, dueAt}`;
  - "mine": a partial index on `assigneeId` and `status`;
  - dedup: a partial unique index on `openKey`;
  - event-redelivery check: a partial index on `eventIds`;
  - data-subject lookups: partial indexes on `subjectId` and on `email`;
  - three TTL indexes (see Notes).
- `applyTaskTransform`: the serialization hook built with `applySerialization`.
  - It omits internal fields: `openKey`, `eventIds`, `overdueNotifiedAt`, `dueSoonNotifiedAt`, `noDueSoon` and `work`.
  - It converts `Date` and `ObjectId` values to strings, and maps `notes` into wire shape.
- `taskModel`: the registered `'Task'` model.

## Relationships
- `@infrastructure/persistence/serialize`: provides `applySerialization`, used for `applyTaskTransform`.
- `./config`: `tasksConfig().NODE_TASKS_RETENTION_DAYS` sets the TTL windows, read once at import.
- `./domain`: supplies `CONTACT_ROUTE_SET`, the default `routeSet`.
- `@domain-primitives/time`: supplies `DAY_SECONDS` for the TTL arithmetic.
- `./repository`: wraps `taskModel` and reuses `applyTaskTransform` for lean results, which bypass `toJSON`. The barrel does not expose the model.
- Per the schema comments, the overdue sweep (`src/modules/tasks/services/overdue.ts`) writes `overdueNotifiedAt`, and system event handling uses `openKey` and `eventIds`. Per the index comments, the data-subject query lives in `./domain/ownership`.

## Notes
- Retention is read at import time. Changing `NODE_TASKS_RETENTION_DAYS` fails the boot until `npm run db:sync` rebuilds the TTL indexes, because Mongo cannot change `expireAfterSeconds` in place.
- There are three TTL indexes:
  - `closedAt`: the default, 730 days. It runs from closure, so open tasks never expire, and a reopen unsets `closedAt`.
  - `createdAt`: partial on visitor-source tasks, so an unanswered message is deleted a retention window after it arrived.
  - `tasks_spam_ttl`: a named partial index on `closedAt` for `resolution: spam`, with a fixed 30-day window (`SPAM_RETENTION_DAYS`).
- Mongo honours `expireAfterSeconds` only on single-field indexes, so each TTL index stands alone.
- `email` is required for visitor tasks by the service, not the schema, because system tasks have none.
- Indexes on `email` serve only the exact-match subject query. The staff regex search scans regardless.
- Two racing system events open one task: the loser of the unique `openKey` gets E11000 and touches the existing task instead.
- The "already reminded" state is the `overdueNotifiedAt` or `dueSoonNotifiedAt` stamp itself. Both are internal and kept off the wire.
