---
source: tests/unit/scripts/contracts/no-nullable-rule.test.ts
source_sha256: 4ea73e357be236319df54b284a4bed30641a254824dcef11f58f1e892775a8a1
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:40:15.694663+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/no-nullable-rule.test.ts

## Purpose

Jest-style test for the `no-nullable-keyword` Spectral rule. OpenAPI 3.1 silently ignores a stray `nullable: true`, so this lint rule is the only thing that turns that mistake into a failure. The test runs the real Spectral CLI against small generated OpenAPI fragments and checks which findings the rule reports.

## Key elements

- `run` – `execFile` wrapped with `promisify`, so the CLI (slow to start) doesn't block the event loop.
- `scratch` / `afterEach` – tracks temp folders created by each case and removes them after every test.
- `RULESET` – path to `shared/contracts/spectral.modules.yaml`, the ruleset used to lint module fragments (it extends the bundle's ruleset).
- `SPECTRAL` – path to the local Spectral binary, the same one `npm run lint:openapi:modules` uses.
- `nullableFindings(properties)` – helper that:
  - writes a minimal OpenAPI 3.1.0 document to a temp dir, with schema `A` whose `properties` are the supplied YAML (indented 8 spaces);
  - runs `spectral lint --ruleset … --format json`;
  - parses stdout and returns the dot-joined JSON paths of findings whose `code` is `no-nullable-keyword`.
- Test cases in `describe('no-nullable-keyword')`:
  - rejects both `nullable: true` and `nullable: false`, expecting findings at `components.schemas.A.properties.x.nullable` and `...y.nullable`;
  - accepts the 3.1 forms (`type: [string, 'null']` and `oneOf` with `{ type: 'null' }`), and a property that is merely *named* `nullable`, expecting no findings.

## Relationships

No graph neighbors; it interacts with nothing else in the dependency graph. At runtime it shells out to the Spectral CLI and the ruleset by filesystem path.

## Notes

- Spectral exits non-zero on error-severity findings. The helper catches the rejection and reads `stdout` from it, and it deliberately ignores the exit code because unrelated findings on the scratch document may fail the run.
- Only findings with code `no-nullable-keyword` are asserted. Other rules' output is filtered out.
- Paths are built relative to `__dirname` (four levels up to the repo root), so moving the file would break `RULESET` and `SPECTRAL`.
