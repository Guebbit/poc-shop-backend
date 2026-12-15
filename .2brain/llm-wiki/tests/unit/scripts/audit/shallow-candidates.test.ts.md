---
source: tests/unit/scripts/audit/shallow-candidates.test.ts
source_sha256: a91317dd34b2149655d7ba686bcdbd335f705d64cd8dac034e02f9dafa209cc1
context_sha256: a3a4d3d5765914fcb5107142d8357165272454da1d94ad0db90eef6a00e25779
generated_at: 2026-12-14T16:37:13.193392+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/shallow-candidates.test.ts

## Purpose
Unit tests for `findShallowCandidates`, the analysis behind the `code-shape` audit. Each case builds a tiny in-memory TypeScript program, so the expected counts can be verified by eye.

## Key elements
- `ROOT` — the virtual repo root (`/repo`) that all in-memory files live under.
- `analyse(files, scope = ['src'])` — builds a `ts.CompilerHost` over a map of repo-relative path → source text, creates a program, and returns the `ShallowReport` from `findShallowCandidates(program, ROOT, scope)`.
- `namesOf(entries)` — maps a candidate list to names (or file paths for file entries) for concise assertions.
- `describe('smallAndRare')` — a function with a short body (at most three lines) and one or two users is listed, with `file`, `line`, `bodyLines`, `references` and `referencedFrom`. Cases:
  - Renamed imports count as uses of the same function.
  - A function with more than two users is excluded.
  - An unused function is excluded (dead code is left to knip).
  - A body longer than three lines is excluded.
  - A test file counts as a user but is never itself listed.
  - Functions inside a module's own `tests/` folder are never listed.
- `describe('passThroughs')` — reports functions whose body only forwards its own parameters, with `forwardsTo` naming the callee (e.g. `repo.find`, `Math.max`). Partial applications, reorderings, and multi-statement block bodies are not pass-throughs.
- `describe('optionalNeverPassed')` — lists optional or defaulted parameters that no call site supplies. A function is excluded once any caller passes the parameter, or when it is also passed as a callback.
- `describe('lazyFiles')` — lists files with one or two exports and a single importer, with `exports`, `importedBy` and `published`. Files with more than two exports and files required by the module layout (`routes.ts`, `controllers/…`) are excluded.
- `describe('published')` — checks the `published` flag:
  - A module barrel's re-exports are followed through an intermediate `index`.
  - A named re-export publishes only that name, not the whole file.
  - An alias is followed back to the source name.
  - `export *` publishes the whole file.

## Relationships
Tests `findShallowCandidates` and the `ShallowReport` type from `scripts/audit/code-shape/scripts/shallow-candidates.ts`. It reaches the module only through its public function and checks the report fields it returns.

## Notes
- The compiler host uses `noLib: true`, which skips the standard library. Cross-file name resolution doesn't need it, so the tests stay fast.
- Source files are created with `setParentNodes = true` because the analysis walks up parent pointers.
- Scope defaults to `src`. Files outside it (e.g. `tests/…`) still count as users, which the test-as-user case relies on.
