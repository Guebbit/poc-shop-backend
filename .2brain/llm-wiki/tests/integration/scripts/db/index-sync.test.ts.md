---
source: tests/integration/scripts/db/index-sync.test.ts
generated_at: 2026-12-19T12:38:03.125536+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scripts/db/index-sync.test.ts

## Purpose
Integration test for the `db:sync` index reconciliation script. Other suites run on a fresh `mongodb-memory-server`, where Mongoose's `autoIndex` builds every declared index unopposed. None of them sees a database whose stored indexes disagree with the schemas. This file builds that state on purpose, for example an undeclared leftover index or a declared index with changed options. It asserts that the sync resolves it. It also guards against embedded schemas leaking indexes onto a parent model.

## Key elements
- `nativeDb()`: returns the raw driver `db` handle from `mongoose.connection`. It throws if the connection isn't open. Tests use it to create states only the driver can build.
- `dropAllIndexes()`: drops every index (except `_id_`) on every collection, so each case starts from a known state.
- `RegisteredModel`: a locally declared interface covering only the parts of a model the tests read (`collection.name`, `collection.indexes()`, `schema.indexes()`). It avoids laundering `any` from `mongoose.models`.
- `storedKeys(model)`: the stored index keys as JSON strings, excluding `_id_`. A missing collection (error code 26) counts as having none.
- `declaredKeys(model)`: the index keys the model's schema declares, as JSON strings.
- `models()`: every model registered in `mongoose.models`, typed as `RegisteredModel[]`.
- `probe()` / `probeModels()`: register two throwaway models, `IndexSyncProbe` and `IndexSyncOther`. Each has one unique index, and `probeModels()` waits for `init()` so index builds don't race later drops. This lets pre-flight checks work without depending on a shipped model. They are defined in the part of the file shown.
- `describe('db:sync')` cases visible:
  - A canary that models from every enabled module with a `model.ts` were registered. It counts against the disk (`MODULES_ROOT`), not a hard-coded number.
  - Builds all declared indexes from an empty database.
  - After a sync from nothing, each collection holds exactly the declared indexes, compared by key rather than name.
  - Keeps an undeclared index (an orphan TTL index on `notes`) and reports it in the plan's `kept` list. Kept indexes are not "changes", so `hasChanges` is false.
  - Drops an undeclared index when `prune: true`.
  - Replaces a declared index whose options changed. It builds a `sparse` variant by hand and expects `toReplace` in the plan. After applying, `planIndexSync()` resolves to `[]`.
  - A case about dropping a retired index name and only that name. It starts on `notes` and is cut off in the content shown.

## Relationships
- `scripts/db/index-sync.ts`: the system under test. The file uses `planIndexSync`, `applyIndexSync` and `hasChanges`, and imports `findBlockingDuplicates`. Importing it also registers models, since it walks `enabledModules`.
- `src/modules.ts`: provides `enabledModules`. The canary test uses it to decide which module directories should own a `model.ts`.
- `src/infrastructure/persistence/retired-indexes.ts`: provides `retireIndexes`, which is imported for the retired-name case.
- `tests/support/database.ts`: provides `connect` and `disconnect`, run in `beforeAll` and `afterAll`.
- `tests/support/paths.ts`: provides `MODULES_ROOT`, the directory scanned for module `model.ts` files.

## Notes
- The tests mutate shared database state, so each one starts with `dropAllIndexes()` followed by `applyIndexSync()`. Ordering assumptions are handled by `storedKeys` tolerating dropped collections.
- The header says the file tests one author of indexes: a module's `model.ts` declaring them and `db:sync` making them so. It does not cover a hand-written migration that creates the same key under another name.
- The embedded-schema case is described in the header, where Mongoose copies an embedded schema's indexes onto the parent. Its assertion is not visible in the content shown.
- `mongoose.models` is shared across the whole file, so probe models are registered only once.
- Docs reference: `docs/reference/data.md#schema-db-sync`.
