---
source: tests/unit/support/cases.test.ts
<<<<<<< HEAD
source_sha256: f71b424f50e3bd915ff355b2e199f1809e5d74ea40e8d107212bd1f0dd48b73d
context_sha256: 6d35aa42d5817051634a5494dbd7fd04951377319a3ad933c43e6dd46884acdf
generated_at: 2026-12-14T16:52:16.840003+00:00
=======
generated_at: 2026-12-19T06:39:31.841576+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/cases.test.ts

## Purpose
<<<<<<< HEAD
Unit test for the module branch of the cases harness in `tests/support/cases.ts`. It checks that `describeCases('<module>/<topic>', …)` reads `src/modules/<module>/cases/<topic>.cases.yaml`, using a mocked `fs` that serves one virtual file at that path.

## Key elements
- **`jest.mock('node:fs', …)`**: Spreads the real `fs` and overrides `readFileSync`. It returns inline YAML only when the first argument equals the virtual path `src/modules/products/cases/availability.cases.yaml`. Every other path goes to the real `readFileSync`.
- **Virtual file content**: A single case, `the module branch reads the module folder`, with `value: 1`.
- **`describeCases('products/availability', caseBase.extend({ value: z.number() }), …)`**: Runs the harness against that virtual file. The schema extends `caseBase` with a numeric `value`, and the callback asserts `one.value` is `1`.

## Relationships
- Imports `caseBase` and `describeCases` from `@tests/cases`, which maps to `tests/support/cases.ts`, the harness under test.
- Uses `zod` to define the per-case schema.

## Notes
- If the harness resolves a wrong path, the call falls through to the real `readFileSync`. That throws ENOENT and fails this file.
- The virtual path is built inside the mock factory, because jest hoists `jest.mock` above the file's top-level constants.
- The header comment says the bare `<topic>` branch is exercised by every cross-cutting conformance test. This file covers only the `<module>/<topic>` branch.
=======
Unit test for the "module branch" of the cases harness in `tests/support/cases.ts`. It checks that `describeCases('<module>/<topic>', …)` reads `src/modules/<module>/cases/<topic>.cases.yaml`. It does this against a virtual YAML file served from a mocked `fs`, so no real cases file is needed.

## Key elements
- **`jest.mock('node:fs', …)`**: keeps the real `fs` but overrides `readFileSync`. It returns inline YAML only when the argument equals the virtual path `src/modules/notes/cases/example.cases.yaml`. That path is a virtual file that exists only inside the mock, not on disk. Every other path goes to the real implementation. The virtual path is built inside the factory with `jest.requireActual` of `node:path`, because jest hoists the factory above the file's constants.
- **Virtual YAML**: a single case named "the module branch reads the module folder" with `value: 1`.
- **`describeCases('notes/example', caseBase.extend({ value: z.number() }), …)`**: runs the harness against that virtual file. The schema extends `caseBase` with a numeric `value`. The callback asserts `one.value` is `1`.

## Relationships
- Imports `caseBase` and `describeCases` from `@tests/cases`, which is `tests/support/cases.ts`. It tests that module's module-branch path resolution and YAML loading.
- Uses `zod` to define the case schema.

## Notes
- If path resolution is wrong, the call reaches the real `readFileSync` and throws ENOENT, which fails this file. That failure is the test's signal.
- The bare `<topic>` branch is not covered here. According to the header comment, every cross-cutting conformance test runs it.
>>>>>>> core
