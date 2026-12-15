---
source: tests/unit/scripts/eslint/no-side-effects-outside-services.test.ts
source_sha256: 27bf68dcce88ba3db752dc98b1fb50a86ee183330a3441ca38eb5f2210ea2bc1
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T16:45:14.500844+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/no-side-effects-outside-services.test.ts

## Purpose
Verifies that the "side effects belong to the service layer" `no-restricted-imports` block in `eslint.config.ts` actually works. It runs the real `eslint` binary against the real flat config, using temporary probe files under `src/modules/notes/`, so that `parserOptions.project` resolves against the physical TypeScript program. It follows the same live-CLI approach as `no-factories-import-in-production.test.ts`.

## Key elements
- `ESLINT_BIN`: path to the local `eslint` executable, built from `REPO_ROOT`.
- `CONTROLLER_PROBE`: probe path in `src/modules/notes/controllers/`, named with a `randomUUID()`. It is a file the rule must cover.
- `SERVICE_PROBE`: probe path directly in `src/modules/notes/`, named with a `randomUUID()`. It stands in for a service-layer file, where the imports must stay allowed.
- `PROBE_SOURCE`: source that imports `enqueueEmail` (`@infrastructure/adapters/mailer`), `recordAudit` (`@infrastructure/observability/audit`), `emitAnalyticsEvent` (`@infrastructure/observability/analytics`) and `emitDomainEvent` (`@kernel/events`). It then references all four in a `void [...]` expression so none count as unused.
- `lintFile(relativePath, source)`: writes the source to disk, runs `eslint --format json --no-warn-ignored` with `cwd` set to `REPO_ROOT`, and resolves with the first file's `messages` (or `[]`). It rejects only if eslint's JSON output cannot be parsed. The non-zero exit code that comes with findings is ignored.
- Test suite:
  - `afterEach` force-removes both probe files.
  - "refuses all four in a controller" expects exactly 4 `no-restricted-imports` messages.
  - "allows them in a service-layer file" expects no `no-restricted-imports` messages.

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`) to build the eslint binary path, the probe file locations and the `cwd`.

## Notes
- Probe files are written into the real source tree and deleted in `afterEach`. If the process is killed mid-run, they may be left behind. The UUID in each name avoids collisions between runs.
- Only `ruleId === 'no-restricted-imports'` messages are counted, so other lint errors in the probes are ignored.
- The test passes the paths relative to the repo root to eslint, so the config's file-glob matching applies to them.
