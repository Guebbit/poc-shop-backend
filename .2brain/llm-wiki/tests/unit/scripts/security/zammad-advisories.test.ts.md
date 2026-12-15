---
source: tests/unit/scripts/security/zammad-advisories.test.ts
source_sha256: 3922ade9e48122b65ab45f7c60fab370054010092ccd46d2a7c42241ec666813
context_sha256: d40ccdc2c6a27a199b5e4ffadbcac2d911d039660cc7fe67c3e37891407f4691
generated_at: 2026-12-14T16:50:40.659527+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/security/zammad-advisories.test.ts

## Purpose
Unit tests for the Zammad advisory watcher's exit codes, exercised through its real entry point (the script runs its work on import). The pinned Zammad version comes from the real `compose.production.yaml`; only the GitHub page fetch is mocked. The version-comparison logic itself is tested elsewhere, in `zammad-exposure.test.ts`.

## Key elements
- `mockFetchPage`: a `jest.fn` standing in for GitHub's network read; each test sets what it resolves or rejects with.
- `jest.mock(.../zammad-exposure)`: keeps the real module via `requireActual` and overrides only `fetchPage`, so the real comparison and compose parsing still run. It uses an inline factory because `jest.mock` is hoisted.
- `advisoryWith(range)`: builds a GitHub-shaped advisory with one vulnerability. A `null` range means none was published.
- `runWatcher()`: resets `process.exitCode`, imports the script inside `jest.isolateModulesAsync` for a fresh load, then uses `eventually` to wait until the fetch was called and the script either set an exit code or logged. It returns `process.exitCode`.
- `beforeEach` / `afterEach`: reset the fetch mock, silence `console.log` and `console.error` (keeping a spy on `log`), then restore `process.exitCode` and all mocks.

## Relationships
- `scripts/security/zammad-advisories.ts`: the script under test, imported fresh for every case.
- `scripts/security/zammad-exposure`: its `fetchPage` is replaced. Everything else in it is the real implementation.
- `tests/support/eventually.ts` (imported as `@tests/eventually`): polling helper used to wait for the script's promise chain, which isn't exported.

## Notes
Expected exit codes, as the cases assert them:
- No advisory covers the pin: exit code stays `undefined` (0), and the log contains "no published advisory".
- The pin is in a vulnerable range: `2`.
- An advisory has no readable range (`null`): `1`.
- One advisory exposes the pin and another is unreadable: `2`, not `1`.
- The fetch rejects: `1`.

The second `eventually` call uses a 500 ms timeout argument. The docs reference is `docs/operate/zammad.md#security-releases`.
