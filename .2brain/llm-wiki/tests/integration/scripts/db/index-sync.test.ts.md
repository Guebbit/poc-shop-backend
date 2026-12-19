---
source: tests/integration/scripts/db/index-sync.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:40:11.507547+00:00
=======
generated_at: 2026-12-19T06:30:42.579810+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scripts/db/index-sync.test.ts

## Purpose
<<<<<<< HEAD
Integration suite for the `db:sync` index reconciliation. Other suites run on a fresh `mongodb-memory-server`, where Mongoose's `autoIndex` builds every declared index unopposed. This file instead builds databases whose stored indexes disagree with the schemas (a declared index that is missing, or an index deleted from a schema but still in the collection) and asserts that `db:sync` resolves them. The header states it tests one author: a module's `model.ts` declares an index and `db:sync` makes it so. It does not test a hand-written migration creating the same key under another name. It also covers the embedded-schema case, where Mongoose copies an embedded schema's indexes onto the parent. It references `docs/reference/data.md#schema-db-sync`.

## Key elements
- `nativeDb()`: returns the native driver `db` handle from `mongoose.connection`. It throws if the connection is not open.
- `dropAllIndexes()`: drops every droppable index on every collection, so a case can set up its starting state by hand.
- `RegisteredModel`: a narrow local interface (`collection.name`, `collection.indexes()`, `schema.indexes()`). It is declared so `mongoose.models`' `Model<any>` doesn't leak `any` into the assertions.
- `storedKeys(model)`: the set of stored index key specs, `_id_` excluded. It treats a missing collection (error code 26) as having none.
- `declaredKeys(model)`: the set of key specs the model's schema declares.
- `models()`: every registered model, narrowed to `RegisteredModel[]`.
- `probe()` and `probeModels()`: register two throwaway models (`IndexSyncProbe` on `email`, `IndexSyncOther` on `tag`), each with one unique index. They are registered once and their `init()` is awaited. They exist so the pre-flight (unique-index duplicate check) doesn't depend on a shipped model.
- `describe('db:sync')` cases visible here:
  - Canary: the registry holds at least as many models as enabled modules that have a `model.ts` on disk. The count comes from the disk, not a literal.
  - Building every declared index from an empty state.
  - Each collection holds exactly its declared indexes, compared by key rather than name.
  - An undeclared index (a TTL index on `notes`) is kept and reported in `kept`. Keeping it is not a change, so `hasChanges` is false.
  - `prune: true` drops the undeclared index.
  - A declared index whose options changed (made `sparse` by hand) is replaced. Afterwards `planIndexSync()` resolves to `[]`.
  - A case about dropping a name its model retired, and only that name (starts at the end of the visible content).

## Relationships
- `scripts/db/index-sync.ts`: the unit under test. The file uses `applyIndexSync`, `planIndexSync` (with `{ prune }`), `hasChanges` and `findBlockingDuplicates`. Plan entries expose `collection`, `kept`, `toDropUndeclared` and `toReplace`.
- `src/infrastructure/persistence/retired-indexes.ts`: imports `retireIndexes`, which supports the retired-name case.
- `src/modules.ts`: `enabledModules` supplies the module names for the registry canary. Models register through the sync script's import of it.
- `tests/support/database.ts`: `connect` and `disconnect` are wired to `beforeAll` and `afterAll`.
- `tests/support/paths.ts`: `MODULES_ROOT` is where the canary looks for `model.ts` files.

## Notes
- Indexes are compared by key spec (JSON-stringified), not by name.
- Cases run against shared state, since `mongoose.models` is shared across the file. They start by calling `dropAllIndexes()` and `applyIndexSync()`. An earlier case may have dropped a collection, which is why `storedKeys` tolerates code 26.
- Mongo cannot change options such as `expireAfterSeconds` in place. The sync therefore drops and rebuilds the index, and the test simulates the difference with `sparse`.
- The add-only default keeps undeclared indexes. They are removed only with `prune`.
=======
Integration test for the `db:sync` script (`scripts/db/index-sync.ts`). Other suites run on a fresh `mongodb-memory-server`, where Mongoose's `autoIndex` builds every declared index with nothing to conflict with. This file instead builds databases whose stored indexes disagree with the schemas, which is the normal state of a real deployment. It then asserts that the sync reconciles them. It assumes a single author for indexes (each module's model file declares them and `db:sync` applies them). It does not test hand-written migrations that create the same key under another name. It also guards against embedded schemas silently adding indexes to a parent schema. The file points to `docs/reference/data.md#schema-db-sync`.

## Key elements
- `nativeDb()`: returns the raw driver `db` handle from `mongoose.connection`. It throws if the connection is not open. Tests use it to build states only the driver can create.
- `dropAllIndexes()`: drops every index on every collection except `_id_`, so a case can set up its own starting state.
- `RegisteredModel`: a local interface for the parts of a model the tests read (`collection.name`, `collection.indexes()`, `schema.indexes()`). It avoids spreading `any` from `mongoose.models`.
- `storedKeys(model)`: the set of stored index keys as JSON strings, with `_id_` excluded. It treats a missing collection (error code 26, NamespaceNotFound) as having no indexes.
- `declaredKeys(model)`: the set of index keys the model's schema declares.
- `models()`: every model registered in `mongoose.models`, typed as `RegisteredModel[]`.
- `probe()` / `probeModels()`: register two throwaway models (`IndexSyncProbe` with unique `email`, `IndexSyncOther` with unique `tag`) once each and wait for `init()`. They are defined so tests do not depend on a shipped model having a unique index.
- `beforeAll(connect)` / `afterAll(disconnect)`: open and close the test database connection.
- `describe('db:sync')` cases visible here:
  - Canary: the number of registered models is at least the number of enabled modules that have a `model.ts` on disk.
  - From an empty database, `applyIndexSync` builds every declared index.
  - A fresh sync leaves each collection with exactly its declared indexes.
  - An undeclared index (a TTL index `notes_orphan` on `notes`) is kept and reported in `kept`. Because keeping is not a change, `hasChanges` is false for it.
  - With `prune: true`, `planIndexSync` lists the orphan under `toDropUndeclared`, and `applyIndexSync` drops it.
  - A declared index whose options changed (made `sparse` by hand) is listed in `toReplace`, then rebuilt. After the rebuild, `planIndexSync()` resolves to `[]`.
  - A retired index name is dropped, and only that name. This case starts with the `notes` model and its body is not shown here.

## Relationships
- `scripts/db/index-sync.ts`: the system under test. The file imports `applyIndexSync`, `findBlockingDuplicates`, `hasChanges` and `planIndexSync` from it.
- `src/infrastructure/persistence/retired-indexes.ts`: supplies `retireIndexes`, used by the retired-name case.
- `src/modules.ts`: supplies `enabledModules`. The canary test uses it to decide which modules should own a `model.ts`.
- `tests/support/database.ts`: supplies `connect` and `disconnect` (imported as `@tests/database`).
- `tests/support/paths.ts`: supplies `MODULES_ROOT` (imported as `@tests/paths`). The canary test scans this directory on disk.

## Notes
- The canary test counts modules by scanning the disk instead of using a hard-coded number. That way a new domain does not make the test go stale, and a module that stops registering its model is caught.
- Tests share one Mongoose connection and `mongoose.models`, and they mutate indexes. Each case therefore starts by calling `dropAllIndexes()` and `applyIndexSync()`.
- Indexes are compared by key spec, not by name, so the result does not depend on how names are derived.
- The sync is add-only by default. Undeclared indexes are kept unless `prune` is set.
- Mongo cannot change options such as `expireAfterSeconds` in place, so the sync drops and recreates the index.
>>>>>>> core
