---
source: tests/integration/scripts/db/index-sync.test.ts
generated_at: 2026-12-15T06:40:11.507547+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scripts/db/index-sync.test.ts

## Purpose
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
