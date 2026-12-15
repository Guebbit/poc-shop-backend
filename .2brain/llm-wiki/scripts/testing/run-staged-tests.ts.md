---
source: scripts/testing/run-staged-tests.ts
source_sha256: 4571df36305a0a3a8330701a9ff0b33e1423343053e81f5220df4d6d53fbe30c
context_sha256: 2471b04d47e12dca4a007c5d7d452bd744631d3063abf6ceff07d71c93229561
generated_at: 2026-12-14T10:34:11.899675+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/run-staged-tests.ts

## Purpose
Runs, file by file, every staged test that the light gate (`complete:light:gates`) does not cover: the integration, contract and fuzz files. It backs `npm run test:staged`, the last step of `.husky/pre-commit`. The light gate skips suites that need `mongod`, so without this step a new integration test would first run at merge time, far from the commit that broke it.

## Key elements
This is a top-level script with no exports. It runs these steps in order:
- **Staged file listing:** `spawnSync('git', ['diff', '--cached', '--name-only', '--diff-filter=AMR', '-z'])` lists added, modified and renamed staged paths. The output is NUL-separated so filenames aren't mangled by quoting. Deleted files are excluded because there is nothing left to run.
- **git failure:** a non-zero git exit prints the error to stderr and exits 1, so a failed `git` fails the commit rather than reading as "nothing staged".
- **Filtering:** `files` keeps paths where `isOutsideLightGate(path)` is true and the file still exists on disk. The existence check covers a partial stage that dropped a file.
- **Nothing to run:** if `files` is empty, it logs `[test:staged] no staged integration/contract/fuzz test` and exits 0.
- **Jest run:** it runs `npx jest --runInBand --passWithNoTests --runTestsByPath ...files` with `stdio: 'inherit'`. It exits with jest's status, or 1 if there is no status.

## Relationships
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`. This is the `cwd` for both git and jest, and the base for the on-disk existence check.
- `scripts/testing/suites.ts`: supplies `isOutsideLightGate`, which decides which staged paths this script runs.

## Notes
- Jest runs in band because these layers share one in-memory mongod, so their files must not run in parallel.
- `--runTestsByPath` takes exact paths, not regexes, and still honours `testPathIgnorePatterns`. A staged file under `tests/replicas`, `tests/broker` or `tests/storage` is dropped. `--passWithNoTests` lets that empty run pass, because those suites need their own config and real services.
- All log output is prefixed `[test:staged]`.
- Further docs: `docs/reference/package-scripts.md#test-scripts`.
