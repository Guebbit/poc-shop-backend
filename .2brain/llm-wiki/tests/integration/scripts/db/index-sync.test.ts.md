---
source: tests/integration/scripts/db/index-sync.test.ts
generated_at: 2026-12-14T15:49:37.976176+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scripts/db/index-sync.test.ts

## Purpose
Integration suite for `db:sync`, the only thing that shapes the database. Other suites run on a fresh `mongodb-memory-server` where Mongoose's `autoIndex` builds every declared index unopposed, so none sees a database whose stored indexes disagree with the schemas. This file constructs that drift (missing, undeclared, option-changed, retired indexes) and asserts the sync reconciles it. It also covers the embedded-schema case, where Mongoose copies an embedded schema's indexes onto the parent and can silently index a frozen product snapshot.

## Key elements
- `nativeDb()`: returns the raw driver `db` from `mongoose.connection`; throws if the connection isn't open. Used to build states only the driver can create.
- `dropAllIndexes()`: drops all indexes (except `_id_`) on every collection to set up a starting state.
- `RegisteredModel`: a local interface (collection + `schema.indexes()`), declared to avoid laundering `any` from `mongoose.models`.
- `storedKeys(model)` / `declaredKeys(model)`: sets of JSON-stringified key specs actually stored vs. declared by the schema. `storedKeys` excludes `_id_` and treats a missing collection (error code 26) as empty.
- `models()`: every registered Mongoose model, typed as `RegisteredModel[]`.
- `probe()` / `probeModels()`: register two throwaway models (`IndexSyncProbe`, `IndexSyncOther`) with one unique index each, so tests don't depend on a shipped model. Registered once, with `init()` awaited so index builds don't race later drops.
- `describe('db:sync')` cases visible here:
  - Canary: the registry walk registered a model for every enabled module that has a `model.ts`, counted against the disk, not a literal.
  - Builds every declared index from an empty database.
  - Each collection holds exactly what its schema declares (compared by key, not name).
  - Keeps an undeclared index (including a TTL one) and reports it in `kept`. `hasChanges` is false for it, so `--check` wouldn't fail.
  - Drops an undeclared index when `prune: true`.
  - Replaces a declared index whose options changed (made `sparse`). It appears in `toReplace`, is rebuilt, and a follow-up plan is `[]`.
  - Drops a name its model retired, and only that name (the case is cut off in the visible content).

## Relationships
- `scripts/db/index-sync.ts`: the unit under test. Uses `applyIndexSync`, `planIndexSync` (with `{ prune }`), `hasChanges` and `findBlockingDuplicates`. Plans are per-collection diffs with `kept`, `toDropUndeclared` and `toReplace`.
- `src/modules.ts`: `enabledModules` supplies the module names for the canary. The test relies on this registry walk bringing in each enabled module's models, which is how models get registered.
- `src/infrastructure/persistence/retired-indexes.ts`: `retireIndexes` is imported for the retired-index case.
- `tests/support/database.ts` (`@tests/database`): `connect`/`disconnect` run in `beforeAll`/`afterAll`.
- `tests/support/paths.ts` (`@tests/paths`): `MODULES_ROOT` is the modules directory scanned for `model.ts` files.

## Notes
- Cases share one database and the shared `mongoose.models` map, so each starts with `dropAllIndexes()` plus `applyIndexSync()`.
- The suite tests add-only behaviour with one author for indexes (the model declarations). A hand-written migration creating the same key under another name is explicitly out of scope.
- Index comparison is by key spec, not name. Some cases deliberately use names such as `notes_orphan` on the `notes` collection.
- Spec reference: `docs/reference/data.md#schema-db-sync`.
