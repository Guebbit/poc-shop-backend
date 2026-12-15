---
source: tests/cross-cutting/permission-model-version-conformance.test.ts
source_sha256: c9dbed5907ae72932ba3cfec91c2e3c153936fadba77973a868c3a2131880ca0
context_sha256: e6c888faf267ac27fbc04956f0012267ce7a5bfe3b441af7443a23308be5b5ee
generated_at: 2026-12-14T15:27:22.545573+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/permission-model-version-conformance.test.ts

## Purpose
A conformance test that checks `permissionModelVersion` against a shared set of cases, `shared/cases/permission-model-version.cases.yaml`. The same cases are meant to be answered identically by the PHP twin implementation, so the two codebases stay in agreement on the permission-model version a client sees for a given set of rule ids.

## Key elements
- `versionCase`: a zod schema that extends `caseBase` with two fields. `ids` is an array of strings (rule ids). `version` is a non-negative integer (the expected version).
- `describeCases('permission-model-version', versionCase, ...)`: registers the test suite. For each case it asserts `permissionModelVersion(one.ids)` equals `one.version`.

## Relationships
- `src/kernel/permissions.ts`: provides `permissionModelVersion`, the function under test (imported via the `@kernel/permissions` alias).
- `tests/support/cases.ts`: provides `caseBase` and `describeCases` (imported via the `@tests/cases` alias). The helper handles case loading and suite generation. This file only supplies the schema and the assertion.

## Notes
- The test file has no case data of its own. The cases live in the shared YAML file, which is shared with the PHP implementation.
- The `@tests/cases` import alias resolves to the `tests/support/cases.ts` neighbor. This is inferred from the dependency graph, not visible in the file itself.
- The `expect` calls are global, with no import, so the test runner must expose them as globals.
