---
source: tests/support/global-setup.ts
source_sha256: 72cd7b28a7d86bf84e4f5622e71ee31d527c80b6a34bf38bf7071010e5204b8b
context_sha256: ca8299e7b9b4643ceacebb8142ee87039c0d07563d1d7f4d207764edf150b1bc
generated_at: 2026-12-14T16:01:11.770081+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/global-setup.ts

## Purpose
Jest `globalSetup` that runs once per jest instance before any worker starts. It starts the single in-memory Mongo server for the run, claims a per-instance data root and file-sandbox root under the repo's `tmp/test/`, and publishes them to workers and to global teardown. Per-pid ownership of those directories (plus a sweep of dead instances' leftovers) keeps SIGKILLed runs, such as Stryker's, from stranding ~200 MB `dbpath` directories in system temp.

## Key elements
- **`default` export (`globalSetup`)**: the setup function. It does the following:
  - Defaults `NODE_PSEUDONYM_KEY` if unset, because `logger.ts` is on the import chain and `setup-environment` has not run.
  - Claims the files root and sets `FILE_SANDBOX_ROOT_VARIABLE`.
  - Claims the data root and sets `NODE_TEST_MONGO_ROOT`.
  - Creates `<root>/server` as the `dbPath`.
  - Starts Mongo with `startEphemeralMongo`, passing `startInProcessMongod`.
  - Sets `NODE_TEST_MONGO_URI` and stores the server handle on `globalThis.__testMongoServer`.
- **`TestGlobals`**: interface typing the `globalThis` channel, with an optional `__testMongoServer?: EphemeralMongo`. This is how setup hands the server to teardown.
- **`TEST_TMP_ROOT`**: `NODE_TEST_TMP_BASE` (trimmed) if set, otherwise `<repo>/tmp/test`.
- **`instanceDataRoot()`**: `TEST_TMP_ROOT/mongo/<pid>`.
- **`instanceFilesRoot()`**: `TEST_TMP_ROOT/files/<pid>`.
- **`sweepDeadInstances(mongoRoot)`** (internal): removes sibling directories whose all-digit name is a pid that is not the current process and is not alive. Removal errors are swallowed.
- **`claimInstanceRoot(root)`** (internal): sweeps dead siblings, then removes and recreates `root` so it is fresh and empty.

## Relationships
- **`scenarios/support/ephemeral-mongo.ts`**: provides `startEphemeralMongo` and the `EphemeralMongo` type. Per the file's comment, `startEphemeralMongo` skips starting a server when `NODE_TEST_MONGO_URI` is already set.
- **`scenarios/support/ephemeral-mongod.ts`**: provides `startInProcessMongod`, passed as the `startInProcess` option.
- **`tests/support/file-sandbox.ts`**: provides `FILE_SANDBOX_ROOT_VARIABLE`, the env var that publishes the files root. It is also the consumer of the per-test-file sandbox directories under that root.
- **`tests/support/global-teardown.ts`**: reads `globalThis.__testMongoServer` and stops it. It also deletes this instance's data root, per the `{@link globalTeardown}` doc references. It reuses the root helpers exported here.
- **`tests/support/process-alive.ts`**: provides `isProcessAlive`, used by the sweep to decide whether a pid directory is stale.

## Notes
- Imports are relative rather than the `@infrastructure`/`@tests` aliases. `globalSetup` loads outside jest's `moduleNameMapper`, so aliases would fail at runtime.
- `process.env` carries only strings, so the uri and roots travel there, and the server handle travels via `globalThis`.
- Cleanup after a SIGKILL: the dead instance's directory stays until a later instance sweeps it, or until `rm -rf tmp/test`. The comments say `scripts/mutation/stryker-run.ts` clears it first.
- The sweep is scoped to `tmp/test/`, not `tmp/`, to avoid touching `tmp/reports/` (Stryker's incremental cache).
- The sweep only runs over each root's parent directory (`mongo/` or `files/`), and only on entries named purely by digits.
