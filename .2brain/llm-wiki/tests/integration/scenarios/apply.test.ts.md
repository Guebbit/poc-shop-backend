---
source: tests/integration/scenarios/apply.test.ts
source_sha256: d548066e716d22f55eda50c433462ace3e7247fb985a839b5a6c54e9e556800c
context_sha256: 284eaaa1f4b0d9a1935c652491548b6aa51be44af64cbd2f83b0e76da8ec4157
generated_at: 2026-12-14T15:47:59.094772+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/apply.test.ts

## Purpose
Integration suite for the gates of `scenarios/apply.ts`: refusal outside development/test, skipping a non-empty database, `--reset`, the seed-marker state (`done` / `running`), `--describe-to`, and lifting rate limits before any limiter is built. Each case runs the script as a real, asynchronously spawned `tsx` process against its own fresh database on the shared test Mongo server.

## Key elements
- `runApply(args, dbUri, nodeEnv = 'test', extraEnv)` — wraps `execFile` on the `tsx` binary running `scenarios/apply.ts`, setting `NODE_ENV` and `NODE_DB_URI`. Resolves `{ status, stdout, stderr }` on `close`; the `execFile` callback error is ignored because non-zero exits are tested.
- `ApplyResult` — the exit status (`null` if killed by a signal) plus captured stdout and stderr.
- `freshDbUri()` — builds a unique `apply-<uuid8>` database URI from `NODE_TEST_MONGO_URI` by setting `URL.pathname`, not by string concatenation, because the replica-set URI's `?replicaSet=` query would swallow an appended name.
- `NAMED_ACCOUNT_COUNT` — `Object.keys(seedCredentials).length`, the expected user count after a `blank` seed.
- `APPLY_TIMEOUT_MS` (30s) — per-case timeout, multiplied for cases that run the script more than once.
- `TSX_BIN` — path to the tsx binary under `REPO_ROOT`.

Cases in `describe('scenarios/apply.ts')`:
- Refuses `NODE_ENV` of `production`, `staging` or empty. Exit 1, message "not development or test", and the database has no collections.
- Seeds an empty database, then `--reset` ("Database emptied") reseeds to the same user count rather than doubling it.
- Skips a database holding a stray `users` document. Exit 0, logs "already holds data", and the document is untouched.
- Leaves `seed_marker` `_id: 'seed'` with `state: 'done'` after a seed, and still skips after all other collections are emptied.
- Seeds a database holding only `leases` rows.
- With a `running` marker, rebuilds from scratch ("died before it finished"), removes the stray row, and ends at `done`.
- `--describe-to=<path>` creates missing directories and writes JSON with `scenario: 'blank'` and every account in `seedCredentials`.
- Conditional on a `shop` scenario file existing in the checkout: a rate-limit-lifting test using the scenario that drives requests. Its body is not shown here.

## Relationships
- `scenarios/accounts.ts` — supplies `seedCredentials`, used for the expected user count and the account keys in the describe output.
- `tests/support/paths.ts` — supplies `REPO_ROOT`, used for the tsx path, the child's `cwd`, and the existence check for the shop scenario file.
- `tests/support/database.ts` — supplies `JEST_DRIVER_OPTIONS` for the Mongoose connections that seed and inspect the test databases.

## Notes
- The child is spawned asynchronously on purpose. `spawnSync` would block jest's event loop, and jest drains the shared `mongod` stdout. A seed fills that pipe, `mongod` blocks, and the child hangs.
- It is a real process because importing `scenarios/apply.ts` seeds on import using whatever `process.argv` and `process.env` hold, which cannot be controlled per case in a shared jest worker. It also exercises the same entry point as `npm run scenario:apply`.
- Requires `NODE_TEST_MONGO_URI` to be set (`freshDbUri` falls back to an empty string, which would fail in `URL`).
