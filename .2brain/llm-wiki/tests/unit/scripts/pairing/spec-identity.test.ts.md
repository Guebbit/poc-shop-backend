---
source: tests/unit/scripts/pairing/spec-identity.test.ts
source_sha256: 4d6e61d561231cdcf105b4d340d291104e7be5354e51f64173b347b496c89630
context_sha256: 0ef27a8460766505b35c91636901b86532d67e566e77b06924cb234400ac6064
generated_at: 2026-12-14T16:48:50.482405+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/pairing/spec-identity.test.ts

## Purpose
Unit tests for `scripts/pairing/spec-identity.ts`, the cross-repo contract check that verifies shared files (OpenAPI, AsyncAPI, generated rules, TLS fixtures) are byte-identical between this backend repo and its paired frontend checkout. The logic is tested against synthetic temp-directory roots so it runs even when the sibling repo is absent. A separate conditional case (beyond the visible portion) checks the real neighbouring repo and is meant to report as skipped, not silently pass, when the sibling is missing.

## Key elements
- **`makeRoot` / `root`**: create a temp directory populated with given files. `root` also records it in `roots`, and `afterAll` removes all of them.
- **`sharedFiles(role, suffix?)`**: builds fixture contents for every `SHARED_FILES` entry, spelled per `RepoRole`. Contents are keyed by the pair's *index*, not its path, because the two repos name some files differently but the bytes must match.
- **`sharedFilesWith` / `withoutFile`**: fixture variants with one entry replaced or removed.
- **Constants**: `OPENAPI`, `ASYNCAPI`, `CONVENIENCE` (`shared/contracts/spectral.yaml`, deliberately not shared), `HERE = 'backend'`, `THERE = 'frontend'`, and `CROSS_PATH` (the first `SHARED_FILES` pair whose backend and frontend paths differ).
- **`describe('SHARED_FILES')`**:
  - It contains exactly 8 backend paths, including the openapi, asyncapi, authorization-keys, frontend-links and cookies files and three webhook-sink TLS PEMs.
  - It excludes a generated asyncapi types output, which either repo regenerates from a file already in the list.
  - It holds at least one cross-path pair.
  - It has no duplicates on either side.
- **`describe('compareSharedFiles')`**: calls `compareSharedFiles(there, here, HERE)` and asserts:
  - Identical copies report `match` for every file, and `sharedFileProblems` returns `[]`.
  - A cross-path pair matches across its two names (`siblingFile` is set).
  - A one-sided edit or a one-byte difference reports `drift`, with differing `ours` and `theirs`.
  - A file that is merely identical by convention (`CONVENIENCE`) is ignored.
  - An empty sibling root yields `missing-there` for every file, with `theirs` undefined.
  - A file deleted on this side is also covered (the test is cut off in the visible portion).

## Relationships
- **`scripts/pairing/spec-identity.ts`**: the unit under test. It supplies `SHARED_FILES`, `compareSharedFiles`, `formatSharedFileProblems`, `hashFile`, `sharedFileProblems` and the `RepoRole` type.
- **`scripts/pairing/paired-frontend-path.ts`**: `resolveFrontendPath` is imported. It is presumably used by the real-pair case, which is not in the visible portion.
- **`tests/support/expect-warning.ts`**: `expectWarning` is imported via the `@tests/expect-warning` alias. Its use is not visible in the portion shown.

## Notes
- Fixtures are derived from `SHARED_FILES`, so a newly listed file is automatically covered by every case, and cannot be added without being covered.
- File names are held in constants, and some fixtures use computed keys. This avoids the naming-convention lint rule that fires on literal keys like `'openapi.yaml'`.
- `ASYNCAPI` is the backend-side name of the public async contract only. The frontend calls it `asyncapi.yaml`, so fixtures writing the sibling's copy must use `CROSS_PATH`.
- Membership rule in the tests: files are "produced here, copied there". Convenience mirrors and regenerated outputs are intentionally excluded.
