---
source: tests/unit/support/cases.test.ts
generated_at: 2026-12-19T12:51:35.095450+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/cases.test.ts

## Purpose
Unit test for the "module branch" of the cases harness in `tests/support/cases.ts`. It checks that `describeCases('<module>/<topic>', …)` reads `src/modules/<module>/cases/<topic>.cases.yaml`. The bare `<topic>` branch is run by every cross-cutting conformance test.

## Key elements
- `jest.mock('node:fs', …)`: wraps the real `fs`. `readFileSync` returns an inline YAML string for one virtual path, the `notes` module's `example.cases.yaml` under `src/modules/notes/cases/`. Every other path goes to the real `readFileSync`. The YAML holds one case named "the module branch reads the module folder" with `value: 1`.
- `describeCases('notes/example', caseBase.extend({ value: z.number() }), (one) => { expect(one.value).toBe(1); })`: the only test. It uses a zod schema that extends `caseBase` with a numeric `value`, and asserts that the loaded case has `value === 1`.

## Relationships
- Imports `caseBase` and `describeCases` from `@tests/cases`, which is `tests/support/cases.ts`. That file is the harness under test.
- It exercises the harness's path resolution from `<module>/<topic>` to the module's cases folder.

## Notes
- If the harness resolves a wrong path, the call reaches the real `readFileSync` and throws ENOENT, which fails this file.
- The virtual path is built inside the mock factory, because jest hoists `jest.mock` above the file's constants. It is joined from `__dirname` plus `..`, `..`, `..`, then the `src/modules/notes/cases/` path.
- The `notes/example` cases file does not need to exist on disk. The YAML is served from memory.
