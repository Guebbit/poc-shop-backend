---
source: scripts/db/index-sync.ts
source_sha256: 6b4b22bd1274141ee51f295e0ff9a776c06f4dfacd6541a7e361d4ac8ce6a2c1
context_sha256: 3786e93711bbc3945fd9df3978f85dbad337da7f84bb9b9716ff8c36b957f9ac
generated_at: 2026-12-14T10:20:58.366890+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/db/index-sync.ts

## Purpose
Reconciles the database's indexes with the indexes declared in module schemas (`model.ts`). It is the repo's entire "schema migration" mechanism. It adds missing indexes, replaces indexes whose options changed, and drops retired ones. Undeclared indexes are kept and reported unless the caller asks to prune. A desired state is re-applied on every deploy, with no changelog or versioning. It is split from `sync-indexes.ts` so tests can drive the reconciliation, because that file connects and runs on import.

## Key elements
- `enabledModules` import (`src/modules`): importing it registers every enabled module's models with Mongoose. Disabled modules' collections are never touched.
- `ReplacedIndex`: an index to drop by stored `name` and rebuild from the declared `key`.
- `IndexDiff`: one collection's plan, with `collection`, `toCreate`, `toReplace`, `toDropRetired`, `toDropUndeclared` and `kept`.
- `IndexSyncOptions`: has `prune?`. It drops every undeclared index. A deploy never sets it; a dev database does.
- `hasChanges(diff)`: true when applying the diff would create or drop anything. `kept` alone does not count.
- `RegisteredModel` (internal): a narrow structural type for the members used (`collection`, `schema.indexes`, `diffIndexes`, `createIndexes`). It keeps Mongoose's `any` types from leaking into the file.
- `assertModelsRegistered()`: throws if no models are registered, so an empty run cannot report "0 changes" and pass.
- `uniqueIndexes()`: lists the unique indexes the schemas declare, skipping partial indexes.
- `findDuplicates(collection, keys)`: runs an aggregation that groups documents by the key values and returns groups with more than one document. It is capped at `JOB_MAX_TIME_MS`.
- `findBlockingDuplicates(plan?)`: collects every duplicate group that would block a unique index build, as readable lines. With a `plan`, it scans only unique indexes that would be created or replaced. Without one, it audits all of them.
- `isNamespaceNotFound` and `storedIndexesOf`: list a model's stored indexes, and treat a missing collection (error code 26) as having none.
- `classify(model, diff, options)`: sorts Mongoose's `toDrop` names into replaced, retired and the rest. It pairs a `toDrop` name with a `toCreate` key through the stored key. The rest are dropped or kept depending on `prune`. The shown portion of the file ends partway through this function, and it returns an `IndexDiff`.

## Relationships
- `scripts/db/sync-indexes.ts`: the entry point that opens the connection and runs on import. This file holds the reconciliation logic it relies on.
- `src/modules.ts`: provides `enabledModules`, the registry that causes models to register.
- `src/infrastructure/runtime/database.ts`: provides `JOB_MAX_TIME_MS`, used as `maxTimeMS` on the raw duplicate-scan aggregation.
- `src/infrastructure/persistence/retired-indexes.ts`: provides `retiredIndexesOf(schema)`, which names the indexes a model has retired.
- `tests/integration/scripts/db/index-sync.test.ts`: drives the reconciliation directly.
- `src/infrastructure/adapters/logger.ts` and `tests/unit/scripts/contracts/client-collections-values.test.ts` are graph neighbors. The visible portion of this file shows no interaction with either.

## Notes
- Duplicate scans are costly (a full grouping aggregation per collection). The `plan` argument exists because `db:bootstrap` runs on every container boot and should not re-prove indexes that already exist.
- Documents missing a unique key, or holding `null` for it, are excluded from duplicate detection.
- Rename, backfill and dedupe work is not handled here. Those are manual one-off scripts under `ops/`.
- Not pruning by default is deliberate. It stops an older release, running after a rollback, from deleting a newer release's indexes.
