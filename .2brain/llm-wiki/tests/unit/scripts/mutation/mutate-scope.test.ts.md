---
source: tests/unit/scripts/mutation/mutate-scope.test.ts
source_sha256: 90a3424ef84682f37b1ebb6517f988639631205efd347d58005ade4328300529
context_sha256: a63ccaa96fad492a67dd37a0f6912ac9e2f8b35ddf9fa469a194b78d2a0647fa
generated_at: 2026-12-14T16:47:36.318240+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/mutate-scope.test.ts

## Purpose
Unit tests for `scripts/mutation/mutate-scope.ts`, which decides whether a path is inside Stryker's `mutate` scope and computes the intersection of a git diff with that scope (the files `run-diff.ts`'s CLI wrapper passes to `--mutate`). The functions are tested as pure input/output, so the CLI wrapper itself stays thin and untested. This mirrors the neighboring `local-policy.test.ts`.

## Key elements
- `PATTERNS`: a small stand-in for `stryker.json`'s `mutate` array. It includes `src/infrastructure/**/*.ts`, `src/kernel/**/*.ts` and `src/modules/*/**/*.ts`. It excludes `!src/modules/*/index.ts` and `!src/modules/*/tests/**`.
- `describe('isMutable')`:
  - Accepts module, infrastructure and kernel files covered by the include globs.
  - Rejects module barrels (`index.ts`) and module `tests/` files, even though the include globs would match them.
  - Rejects files no include glob covers, such as `src/types/...` and `src/app.ts`.
- `describe('changedMutable')`:
  - Keeps only files that appear in both the changed list and the mutable list.
  - Returns `[]` when the two lists share no file.

## Relationships
- Imports `isMutable` and `changedMutable` from `scripts/mutation/mutate-scope.ts`, the only module under test.

## Notes
- The `changedMutable` test deliberately includes a changed file that is not in the mutable list (`src/modules/orders/index.ts`). It stands for two distinct cases: the file was deleted since the diff, so `mutableFiles()` never walked it, or Stryker's own globs exclude it. The test only confirms such a file is dropped.
- `changedMutable` takes the already-resolved mutable file list as its second argument. It does not evaluate patterns itself.
