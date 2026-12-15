---
source: tests/unit/infrastructure/adapters/top-app-frame.test.ts
source_sha256: df6063078aeb30d407838e6eb84ff445c6dade2506738287f317c05aac89defc
context_sha256: 1124d97f8c5410cb2bc6972dba4ab0c6e8f8b877e6500c46734a9740e15ae8ff
generated_at: 2026-12-14T16:18:23.601860+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/top-app-frame.test.ts

## Purpose
Unit tests for `topAppFrame`, the adapter that picks the first stack frame belonging to the repository's own code from an error stack string. The tests pin down which frames are skipped, how the result is shaped, and what the default root is.

## Key elements
- `ROOT` (`/app`): the repository root that frame paths are made relative to in most tests.
- `stackOf(...frames)`: helper that builds an `Error: boom` stack with one `    at <frame>` line per argument.
- `describe('topAppFrame')` cases:
  - A frame inside the root, such as a `createNote` frame under `/app/src/`, yields an object with `filepath` relative to the root, `lineno` and `function`.
  - Dependency frames (under `node_modules`) and `node:internal` frames are skipped, and the first app frame is returned.
  - Files outside the root are skipped.
  - `it.each` cases return `undefined` when the stack has no frames, only dependency or internal frames, or is `undefined`.
  - An anonymous frame (a bare path with line and column) returns no `function` key. An `async run (...)` frame returns `function: 'run'`, so the `async` prefix is stripped.
  - An ESM `file://` frame is parsed like a plain path.
  - With no root argument, the root defaults to the working directory.

## Relationships
- Imports `topAppFrame` from `@infrastructure/adapters/top-app-frame` (`src/infrastructure/adapters/top-app-frame.ts`) and tests only that function. The signature visible here is `topAppFrame(stack, root?)`.

## Notes
- The default-root test passes a real `new Error('here').stack` and expects `tests/unit/infrastructure/adapters/top-app-frame.test.ts`. It therefore depends on the test runner's working directory being the repository root, and on this test file not being treated as a dependency frame.
- The expected results use `toEqual` for exact shapes, so the `function` key must be absent, not just undefined, for anonymous frames. Other cases use `toMatchObject`, which only checks the listed properties.
